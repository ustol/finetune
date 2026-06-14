# Fine-Tune

Fine-Tune is an open, no-account React application that enhances up to 20 photos with OpenAI's image edit API. It uses a Supabase Edge Function so the OpenAI key never reaches the browser, private Supabase Storage for temporary files, and JSZip for bulk downloads.

## Features

- Drag-and-drop upload for JPG, JPEG, PNG, and WEBP
- Up to 20 images, with a 10 MB per-image limit
- Per-image upload and processing states
- OpenAI-powered lighting, colour, clarity, noise, and sharpness corrections
- Before-and-after comparison slider
- Individual JPEG downloads and bulk ZIP download
- Private temporary storage with one-hour signed URLs
- Responsive, accessible React and Tailwind interface

## Architecture

1. The React client validates selected files and sends one image per request to `enhance-image`.
2. The public Edge Function repeats file validation and stores the original in a private bucket.
3. The function calls OpenAI's `/v1/images/edits` endpoint with a preservation-focused prompt.
4. The resulting JPEG is written to the same private bucket.
5. The function returns signed URLs that expire after one hour.
6. ZIP files are assembled in the user's browser; images are not routed through another server.

The Edge Function is intentionally public because the app has no authentication. For a high-traffic production launch, add infrastructure-level rate limiting or a CAPTCHA/Turnstile check to reduce automated abuse.

## Prerequisites

- Node.js 20+
- A Supabase project and the Supabase CLI
- An OpenAI API key with image API access and billing enabled

## 1. Install and configure the frontend

```bash
npm install
copy .env.example .env.local
```

Set these public values in `.env.local`:

```env
VITE_SUPABASE_URL=https://YOUR_PROJECT.supabase.co
VITE_SUPABASE_ANON_KEY=YOUR_PUBLIC_ANON_KEY
```

The anon key is expected to be public. Never place `OPENAI_API_KEY` or `SUPABASE_SERVICE_ROLE_KEY` in a `VITE_` variable.

## 2. Create private storage

Open the Supabase SQL editor and run [`supabase/storage.sql`](supabase/storage.sql). It creates a private `fine-tune-images` bucket with server-side file type and 10 MB size restrictions.

In **Storage > Configuration > Lifecycle**, add a rule that deletes objects in `fine-tune-images` after one day. Signed links already expire after one hour; the lifecycle rule removes the underlying temporary objects.

## 3. Configure and deploy the Edge Function

Log in and link the local folder to your project:

```bash
npx supabase login
npx supabase link --project-ref YOUR_PROJECT_REF
```

Set server-only secrets:

```bash
npx supabase secrets set OPENAI_API_KEY=YOUR_REAL_OPENAI_KEY
npx supabase secrets set OPENAI_IMAGE_MODEL=gpt-image-2
npx supabase secrets set ALLOWED_ORIGIN=http://localhost:5173
```

`SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY` are automatically available inside hosted Supabase Edge Functions. Deploy:

```bash
npx supabase functions deploy enhance-image --no-verify-jwt
```

For production, update `ALLOWED_ORIGIN` to the exact deployed frontend origin, such as `https://finetune.example.com`, then redeploy. Do not include a trailing slash.

## 4. Run locally

```bash
npm run dev
```

Open `http://localhost:5173`. The hosted Edge Function can be used from the local frontend once `ALLOWED_ORIGIN` permits that origin.

## Quality checks

```bash
npm run lint
npm run build
```

## Deploy the frontend

Deploy the Vite `dist` output to Vercel, Netlify, Cloudflare Pages, or Supabase Hosting. Configure these build settings:

- Build command: `npm run build`
- Output directory: `dist`
- Environment variables: `VITE_SUPABASE_URL`, `VITE_SUPABASE_ANON_KEY`

Then set the Edge Function's `ALLOWED_ORIGIN` secret to the deployed URL.

## Operational notes

- OpenAI image edits generate a new rendition. The prompt strongly asks the model to preserve identity and composition, but any generative image workflow can introduce subtle changes. Users should review the comparison before publication.
- The browser sends at most two enhancement requests concurrently to reduce rate-limit pressure.
- Signed URLs last one hour. A stale page may need the affected photo to be processed again.
- Failed OpenAI calls leave an original temporary object. The recommended one-day lifecycle rule clears it automatically.
- Monitor Edge Function logs, OpenAI usage, storage growth, and HTTP 429/5xx rates before increasing traffic.

## OpenAI implementation reference

The server uses the OpenAI Image API edit endpoint with `gpt-image-2`, high quality, automatic sizing, and JPEG output. See the official [OpenAI image generation and editing guide](https://developers.openai.com/api/docs/guides/image-generation).
