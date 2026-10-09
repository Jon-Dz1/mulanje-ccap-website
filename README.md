# Mulanje CCAP website

Official parish web presence for **Mulanje CCAP** (Church of Central Africa Presbyterian, Mulanje congregation). Built with React, Vite, and Tailwind CSS.

## Prerequisites

- Node.js 20 or newer recommended
- npm 11.11.0 (the project uses `package-lock.json` as its sole lockfile)

## Local development

```bash
npm install
npm run dev
```

Open `http://localhost` on this computer. To test from another device on the same Wi-Fi, open `http://<computer-ip>` (for example, `http://192.168.1.109`) on that device. The development server listens on port 80 so the port can be omitted. Allow inbound TCP port 80 from the local subnet in the computer's firewall if needed.

The development server transpiles JavaScript for Safari 12. For an older iPhone that still shows a blank page, stop the development server, run `npm run build`, then run `npm run preview` to serve a production build with legacy Safari support on port 80.

### Automatic website translation

The public site can automatically translate visible interface and published content into Chichewa or Lomwe. Copy `env.example` to `.env`, configure the database and session settings plus `OPENAI_API_KEY`, then run `npm run server:dev` alongside `npm run dev`. The key is used only by the server; do not expose it as a `VITE_` variable. English remains available without the translation service.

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

### Render (complete website and admin deployment)

The Render Blueprint in **`render.yaml`** deploys the React website and Fastify API together on one origin. This keeps admin session cookies working without cross-site cookie configuration and stores the SQLite database and uploaded media on a persistent disk.

1. Push this project to GitHub and sign in at [Render](https://render.com/).
2. Choose **New** → **Blueprint**, connect the repository, and review the resources and billing before applying.
3. When prompted, provide `BOOTSTRAP_ADMIN_EMAIL` and a unique `BOOTSTRAP_ADMIN_PASSWORD` of at least 12 characters. Keep the password private.
4. Deploy. Render builds the frontend, prepares the database, creates the first admin account, and starts the website and API.
5. Open `/admin/login` on the assigned Render URL. Add a custom domain in Render when ready.

This Blueprint uses a paid web service and a 20 GB persistent disk; review Render's current pricing before deployment. The persistent disk is important: without it, database records and uploaded media would be lost on service replacement. Do not configure a `VITE_API_URL`; the frontend and API are served from the same origin.

### Admin sign-in security alerts

The admin login endpoint is limited to 10 attempts per IP address every 15 minutes. Failed credential checks are recorded in the audit log without recording passwords. Once an IP reaches 3 failed attempts within 7 minutes, the server sends one alert for that IP during the alert window; successful admin sign-ins also trigger an email notice.

To receive alerts, configure `SMTP_HOST`, `SMTP_PORT`, `SMTP_SECURE`, `SMTP_USER`, `SMTP_PASSWORD`, and `SMTP_FROM`, plus `SECURITY_ALERT_EMAIL` for the administrator's destination. `SECURITY_ALERT_THRESHOLD` defaults to `3` failures and `SECURITY_ALERT_WINDOW_MINUTES` defaults to `7`; configure these in the hosting provider's private environment settings. The Render Blueprint prompts for `SECURITY_ALERT_EMAIL`; add the SMTP credentials privately in the Render service environment. Alert delivery depends on the SMTP provider being reachable and correctly configured. Delivery failures are written to the server log.

Alerts and audit records can include an attempted account email, source IP address, user-agent, and timestamp. These are technical request indicators only: they cannot reliably establish a person's real name or identity, and IP addresses may represent shared networks, proxies, or VPNs. No website can guarantee that it cannot be hacked; keep dependencies, hosting, credentials, backups, and administrator accounts maintained and secured.

Netlify's existing **`netlify.toml`** only deploys the static frontend and is not a complete deployment for this project: the admin, live content, and uploads also require the Fastify API and persistent storage.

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
