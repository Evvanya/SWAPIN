# SWAPIN production deployment

This project is the Next.js app in the `SWAPIN` directory. Deploy that directory as the Vercel project root.

## Deploy with Vercel

1. From this directory, run `npx vercel` and sign in to the Vercel account that should own the site.
2. Create a new Vercel project when prompted. Keep the detected Next.js framework and default build settings.
3. Add these Production environment variables in Vercel Project Settings → Environment Variables:
   - `NEXT_PUBLIC_SUPABASE_URL`
   - `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
4. Deploy production with `npx vercel --prod`.
5. Copy the production URL Vercel returns.

Do not add a Supabase `service_role` key to the frontend or to any `NEXT_PUBLIC_` variable.

## Supabase Auth URLs

After the first deployment, update Supabase Authentication → URL Configuration:

- Set Site URL to the production URL from Vercel.
- Add the exact production URLs `https://YOUR-VERCEL-DOMAIN/login?confirmed=true` and `https://YOUR-VERCEL-DOMAIN/update-password` to Redirect URLs.
- Keep `http://localhost:3003/**` in Redirect URLs for local development.

The production callback URLs must match the actual Vercel domain. Re-deploy after changing Vercel environment variables.
