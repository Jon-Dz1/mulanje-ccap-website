# Mulanje CCAP website

Official parish web presence for **Mulanje CCAP** (Church of Central Africa Presbyterian, Mulanje congregation). Built with React, Vite, and Tailwind CSS.

## Prerequisites

- Node.js 20 or newer recommended
- npm, pnpm, or yarn

## Local development

```bash
npm install
npm run dev
```

Visit the URL shown in the terminal (usually `http://localhost:5173`).

## Production build

```bash
npm run build
npm run preview
```

Static files are written to `dist/`. Deploy that folder to any static host (Netlify, Cloudflare Pages, church hosting, nginx, IIS static site, etc.).

### Git (first time)

From the project folder, with [Git](https://git-scm.com/downloads) installed:

```bash
git init -b main
git add .
git commit -m "Initial commit: Mulanje CCAP parish site"
```

Create an empty repository on GitHub (no README if you already have one locally), then:

```bash
git remote add origin https://github.com/YOUR_USER/YOUR_REPO.git
git push -u origin main
```

### Netlify (Git-connected deploy)

1. Sign in at [Netlify](https://www.netlify.com/) and choose **Add new site** → **Import an existing project**.
2. Connect **GitHub** and pick this repository.
3. Netlify reads **`netlify.toml`**: build `npm run build`, publish **`dist`**, Node **20**, and SPA redirects for React Router.
4. Click **Deploy site**. After the build finishes, Netlify gives you a live `*.netlify.app` URL.

You can add a custom domain under **Domain management** when ready.

### Sub-path hosting

If the site will not live at the domain root (for example `https://example.org/parish/`), set the base path when building:

```bash
set VITE_BASE_PATH=/parish/
npm run build
```

(On macOS/Linux use `export VITE_BASE_PATH=/parish/`.)

### Before launch

1. Edit **`src/app/site.ts`**: postal address, telephone, parish email (replace `parish@example.com`), worship times.
2. Add a proper map embed on the Contact page if desired.
3. Wire contact and prayer forms to your email service or parish backend—the forms currently use client markup only.

## Type checking

```bash
npm run typecheck
```

## Licence and credits

Third-party licences are listed in [ATTRIBUTIONS.md](./ATTRIBUTIONS.md).
