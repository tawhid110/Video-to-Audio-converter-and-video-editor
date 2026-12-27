# Offline Studio

Offline Studio is a free, ad-free browser toolkit for editing and converting audio, video, and images. Files are processed on your device and are not uploaded.

## Run locally

```sh
npm install
npm run dev
```

## Build and search indexing

Set `SITE_URL` to the exact public app URL before building. It must include `https://` and any hosting path, such as `https://example.com/` or `https://username.github.io/project/`.

PowerShell:

```powershell
$env:SITE_URL = "https://your-public-site.example/"
npm run build
```

The build writes `robots.txt` and `sitemap.xml` into `dist/`; it also adds the canonical URL, social URL, and structured app metadata when `SITE_URL` is set. Deploy the contents of `dist/`, then submit `https://your-public-site.example/sitemap.xml` in Google Search Console. Search engines decide when and whether to index a site; publishing these files does not guarantee a search listing.

No ads are displayed. No media files are uploaded to a server.
