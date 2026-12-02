# Stack — WordPress to React

A prototype for crawling a public website, previewing its captured pages, editing text in place, and downloading a React project ZIP.

## Run locally

Requirements: Node.js 20 or newer.

```sh
npm install
npx playwright install chromium
npm run dev
```

Open the Vite address shown in the terminal. The UI runs on Vite and the Node/Express API runs on port 3001. For production, run `npm run build` and then `npm start`.

## Current scope

- The crawler follows same-origin links up to 12 pages and captures each full HTML document, stylesheet links, relative asset base URL, and a full-page screenshot. The page list shows how many pages were captured and flags when the 12-page crawl limit is reached.
- The editor previews the captured document itself. Links to captured pages switch the preview to that page; other links navigate normally. Double-click text to edit it in Settings.
- Page scripts are removed from the snapshots, so JavaScript-driven site controls may not work in the preview. Ordinary links and form navigation remain available.
- The ZIP contains a runnable React/Vite project with the captured page documents, page switching, and text edits made in the editor.
- Captured CSS, images, and fonts are still referenced from their original public website URLs. This preserves the original appearance without copying those assets into the ZIP; the exported pages depend on the source website continuing to serve them.
- Crawl jobs live in memory and are intended for a single-process prototype. Public deployment needs durable jobs, per-user project storage, crawl limits, authentication/rate limits, and stronger network egress protections.

The crawler only accepts public HTTP(S) URLs and rejects common private IPv4 ranges. This is a prototype guard, not a complete production SSRF defense.
