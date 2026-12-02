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
- Snapshots retain text, styling, and ordinary safe links. Scripts, inline event handlers, embedded frames, and form submission are disabled in the preview and export.
- The ZIP contains a runnable React/Vite project with the captured page documents, page switching, and text edits made in the editor.
- Captured CSS, images, and fonts are still referenced from their original public website URLs. This preserves the original appearance without copying those assets into the ZIP; the exported pages depend on the source website continuing to serve them.
- Crawl jobs live in memory and are intended for a single-process prototype. Public deployment needs durable jobs, per-user project storage, crawl limits, authentication/rate limits, and stronger network egress protections.

## Security and deployment

- Chromium sends HTTP requests and HTTPS tunnels through a per-crawl loopback proxy. The proxy validates IP literals and every DNS result, rejects local and special-use ranges, and opens the outbound socket using a checked numeric IP. Each new connection is checked, including redirects and third-party assets. HTTPS certificate validation remains in Chromium.
- Deploy Chromium with its sandbox enabled under an unprivileged account. For public operation, enforce network isolation outside the app. Restrict Chromium's direct IPv4 and IPv6 egress to the crawl proxy. Restrict the proxy to a trusted DNS resolver and public TCP destinations. Block access to host and cluster services, private networks, metadata routes, and internal services exposed through public IPs or address translation. Keep credentials and other sensitive services outside the crawler environment. Browser proxy settings and IP classification alone cannot enforce these deployment boundaries.
- Capture is sanitized in a separate offline browser context. The generated content policy disables scripts, connections from scripts, embeds, and form submission. The editor iframe keeps same-origin access for editing with scripts disabled. The exported iframe uses a sandboxed opaque origin. Some widgets, embedded media, and unconventional responsive image URLs will be omitted. Public stylesheets, images, and fonts still load from their original hosts in the viewer's browser, outside the server-side crawl proxy.
- The ZIP endpoint accepts a JSON object containing a file map of relative portable paths and string contents, with an optional archive name. Malformed paths or content, conflicting entries, and oversized exports are rejected before streaming. File contents are archived as supplied. The endpoint does not inspect the behavior of user-provided project code.
