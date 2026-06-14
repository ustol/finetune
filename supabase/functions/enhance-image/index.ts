const ALLOWED_TYPES = new Set(["image/jpeg", "image/png", "image/webp"]);
const MAX_FILE_SIZE = 10 * 1024 * 1024;
const SIGNED_URL_TTL_SECONDS = 60 * 60;
const BUCKET = "fine-tune-images";

const corsHeaders = {
  "Access-Control-Allow-Origin": Deno.env.get("ALLOWED_ORIGIN") || "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

function json(body: Record<string, unknown>, status = 200) {
  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
}

function cleanSegment(value: string) {
  return value.replace(/[^a-zA-Z0-9-_]/g, "").slice(0, 80);
}

function extensionFor(type: string) {
  if (type === "image/png") return "png";
  if (type === "image/webp") return "webp";
  return "jpg";
}

Deno.serve(async (request) => {
  if (request.method === "OPTIONS") return new Response("ok", { headers: corsHeaders });
  if (request.method !== "POST") return json({ error: "Method not allowed." }, 405);

  const supabaseUrl = Deno.env.get("SUPABASE_URL");
  const serviceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
  const openAiKey = Deno.env.get("OPENAI_API_KEY");
  if (!supabaseUrl || !serviceRoleKey || !openAiKey) {
    console.error("Missing required server environment variables.");
    return json({ error: "The image service is not configured." }, 500);
  }

  try {
    const contentLength = Number(request.headers.get("content-length") || 0);
    if (contentLength > MAX_FILE_SIZE + 512_000) return json({ error: "The uploaded image is too large." }, 413);

    const form = await request.formData();
    const image = form.get("image");
    const requestedSessionId = cleanSegment(String(form.get("sessionId") || ""));
    const sessionId = requestedSessionId || crypto.randomUUID();

    if (!(image instanceof File)) return json({ error: "No image was supplied." }, 400);
    if (!ALLOWED_TYPES.has(image.type)) return json({ error: "Only JPG, PNG, and WEBP images are accepted." }, 415);
    if (image.size === 0 || image.size > MAX_FILE_SIZE) return json({ error: "Images must be between 1 byte and 10 MB." }, 413);

    const fileId = crypto.randomUUID();
    const originalPath = `${sessionId}/original/${fileId}.${extensionFor(image.type)}`;
    const enhancedPath = `${sessionId}/enhanced/${fileId}.jpg`;

    const storageHeaders = {
      Authorization: `Bearer ${serviceRoleKey}`,
      apikey: serviceRoleKey,
    };

    const uploadOriginal = await fetch(`${supabaseUrl}/storage/v1/object/${BUCKET}/${originalPath}`, {
      method: "POST",
      headers: { ...storageHeaders, "Content-Type": image.type, "x-upsert": "false" },
      body: image,
    });
    if (!uploadOriginal.ok) {
      console.error("Original upload failed", await uploadOriginal.text());
      return json({ error: "Could not store the original image." }, 502);
    }

    const openAiForm = new FormData();
    openAiForm.append("model", Deno.env.get("OPENAI_IMAGE_MODEL") || "gpt-image-2");
    openAiForm.append("image", image, image.name || `photo.${extensionFor(image.type)}`);
    openAiForm.append("quality", "high");
    openAiForm.append("size", "auto");
    openAiForm.append("output_format", "jpeg");
    openAiForm.append("output_compression", "90");
    openAiForm.append(
      "prompt",
      [
        "Professionally enhance this exact photograph for publication.",
        "Preserve the people, faces, identity, objects, text, framing, perspective, and composition exactly as provided.",
        "Do not add, remove, replace, reshape, beautify, or invent any subject or detail.",
        "Apply restrained photographic corrections only: improve exposure and dynamic range, correct white balance and color cast, balance natural color, reduce sensor noise and compression artifacts, recover realistic detail, and apply subtle output sharpening.",
        "Keep skin tones natural and texture realistic. Avoid HDR halos, oversaturation, plastic skin, artificial blur, and a generated or illustrated appearance.",
        "The result should look like the same photo carefully finished by a professional photo editor.",
      ].join(" "),
    );

    const openAiResponse = await fetch("https://api.openai.com/v1/images/edits", {
      method: "POST",
      headers: { Authorization: `Bearer ${openAiKey}` },
      body: openAiForm,
    });

    if (!openAiResponse.ok) {
      const detail = await openAiResponse.text();
      console.error("OpenAI image edit failed", openAiResponse.status, detail);
      return json({ error: openAiResponse.status === 429 ? "The enhancement service is busy. Please retry shortly." : "OpenAI could not enhance this image." }, 502);
    }

    const openAiPayload = await openAiResponse.json();
    const base64 = openAiPayload?.data?.[0]?.b64_json;
    if (!base64) {
      console.error("OpenAI response did not contain image data.");
      return json({ error: "The enhancement service returned an empty image." }, 502);
    }

    const binary = Uint8Array.from(atob(base64), (character) => character.charCodeAt(0));
    const uploadEnhanced = await fetch(`${supabaseUrl}/storage/v1/object/${BUCKET}/${enhancedPath}`, {
      method: "POST",
      headers: { ...storageHeaders, "Content-Type": "image/jpeg", "x-upsert": "false" },
      body: binary,
    });
    if (!uploadEnhanced.ok) {
      console.error("Enhanced upload failed", await uploadEnhanced.text());
      return json({ error: "Could not store the enhanced image." }, 502);
    }

    const sign = async (path: string) => {
      const response = await fetch(`${supabaseUrl}/storage/v1/object/sign/${BUCKET}/${path}`, {
        method: "POST",
        headers: { ...storageHeaders, "Content-Type": "application/json" },
        body: JSON.stringify({ expiresIn: SIGNED_URL_TTL_SECONDS }),
      });
      if (!response.ok) throw new Error(`Signing failed for ${path}`);
      const payload = await response.json();
      return `${supabaseUrl}/storage/v1${payload.signedURL}`;
    };

    const [originalUrl, enhancedUrl] = await Promise.all([sign(originalPath), sign(enhancedPath)]);
    return json({ originalUrl, enhancedUrl, expiresIn: SIGNED_URL_TTL_SECONDS });
  } catch (error) {
    console.error("Unhandled enhancement error", error);
    return json({ error: "Something went wrong while processing the image." }, 500);
  }
});
