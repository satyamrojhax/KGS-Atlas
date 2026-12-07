# KGS Atlas

A mobile-first learning app for KGS students — courses, classroom lectures, video lessons, PDF notes, and progress tracking in one installable PWA.

**Live app:** [https://kgsatlas.cc.cd/](https://kgsatlas.cc.cd/)

## Features

- Personal dashboard with videos watched, PDFs opened, courses enrolled, and lectures completed
- Continue Learning shortcuts for recent activity
- Course browsing and enrollment
- My Courses with per-course progress tracking
- Classroom lectures with video and PDF/DPP notes
- Light and dark themes
- Installable PWA with offline app-shell support
- Native-feeling splash screen, page transitions, safe-area handling, and touch feedback
- Responsive desktop and mobile navigation

## Pages

| Page | Purpose |
| --- | --- |
| `index.html` | Welcome and name entry |
| `dashboard.html` | Learning overview and continue learning |
| `courses.html` | Browse and enroll in courses |
| `my-courses.html` | Enrolled courses and progress |
| `course-details.html` | Course details and enrollment |
| `classrooms.html` | Lectures, notes, and DPPs |
| `videos-player.html` | Video playback and PDF notes |

## Tech stack

- HTML5, CSS3, and vanilla JavaScript
- `localStorage` for client-side progress and preferences
- Web App Manifest and Service Worker for PWA support
- No backend, framework, or build step

## PWA setup

- `manifest.json` — install metadata, icons, and app shortcuts
- `service-worker.js` — app-shell caching and offline navigation
- `kgs-pwa.js` — splash screen, install prompt, and service worker registration
- `kgs-pwa.css` — splash, install prompt, safe-area, and transition polish

> Service workers and PWA installation require HTTPS or localhost.

## Run locally

Serve the folder with any static server:

```bash
npx serve .
# or
python -m http.server 8000
```

Then open `http://localhost:8000`.

> Opening `index.html` directly with `file://` will not enable the service worker or PWA installation.

## Deploy

This is a static site and can be hosted on GitHub Pages, Cloudflare Pages, Netlify, or any static host.

For GitHub Pages:

1. Push the repository to GitHub.
2. Open **Settings → Pages**.
3. Set the source to the `main` branch and `/ (root)`.
4. Save and wait for the deployment URL.

The included `sitemap.xml`, `robots.txt`, and `llms.txt` use `https://kgsatlas.cc.cd/` as the canonical domain.

## Project structure

```text
.
├── index.html
├── dashboard.html
├── courses.html
├── my-courses.html
├── course-details.html
├── classrooms.html
├── videos-player.html
├── kgs-data.js
├── kgs-pwa.css
├── kgs-pwa.js
├── manifest.json
├── service-worker.js
├── sitemap.xml
├── robots.txt
├── llms.txt
└── icons/
```

## Credits

Designed & developed by [Satyam RojhaX](https://t.me/satyamrojha).
