# ToonMela Arena

## Deploying on Vercel

Set the project root to the repository root, use `npm run build` as the build command, and set `dist` as the output directory. Vite copies `public/ads.txt` to the site root, while the AdSense account verification tag and loader are in `index.html`.

After deployment, verify that the homepage source contains the `google-adsense-account` meta tag and that `/ads.txt` returns the publisher record from `public/ads.txt`.