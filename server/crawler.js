import { chromium } from 'playwright';

const pageLimit = 12;

function captureDocument() {
  const doc = document.documentElement.cloneNode(true);
  doc.querySelectorAll('script,noscript').forEach(element => element.remove());
  let base = doc.querySelector('head base');
  if (!base) {
    base = document.createElement('base');
    doc.querySelector('head')?.prepend(base);
  }
  base.href = location.href;

  const scrollFix = document.createElement('style');
  scrollFix.textContent = 'html,body{height:auto!important;min-height:100%!important;overflow-x:hidden!important;overflow-y:auto!important;touch-action:auto!important}html.fp-enabled,body.fp-enabled,.fp-enabled body{height:auto!important;overflow:auto!important;touch-action:auto!important}#fullpage{height:auto!important;transform:none!important}.fp-section{position:relative!important;height:auto!important;min-height:100vh!important;transform:none!important}.fp-tableCell{display:table-cell!important;height:100vh!important;vertical-align:middle!important}.fp-scrollable{height:auto!important;overflow:visible!important}.fp-scroller{transform:none!important;transition:none!important}';
  doc.querySelector('head')?.append(scrollFix);

  return {
    title: document.title,
    description: document.querySelector('meta[name="description"]')?.content || '',
    html: '<!doctype html>\n' + doc.outerHTML,
    css: Array.from(document.querySelectorAll('link[rel="stylesheet"]'), link => link.href),
    links: Array.from(document.querySelectorAll('a[href]'), link => link.href),
  };
}

export async function crawlWebsite(origin, onPage) {
  let browser;
  try {
    browser = await chromium.launch({ headless: true });
    const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    const queue = [origin.href];
    const visited = new Set();

    while (queue.length && visited.size < pageLimit) {
      const url = queue.shift();
      if (visited.has(url)) continue;
      visited.add(url);

      try {
        await page.goto(url, { waitUntil: 'domcontentloaded', timeout: 25000 });
        await page.waitForTimeout(700);
        const { links, ...capture } = await page.evaluate(captureDocument);
        const image = await page.screenshot({ type: 'jpeg', quality: 60, fullPage: true });

        for (const href of links) {
          try {
            const target = new URL(href);
            if (
              target.origin === origin.origin && !visited.has(target.href) &&
              !queue.includes(target.href) && !target.hash &&
              !/\.(pdf|zip|png|jpe?g|gif|webp)$/i.test(target.pathname)
            ) {
              queue.push(target.href);
            }
          } catch {
            // Ignore invalid links and continue following the remaining URLs.
          }
        }
        onPage({ url, ...capture, screenshot: 'data:image/jpeg;base64,' + image.toString('base64') });
      } catch (error) {
        onPage({ url, title: new URL(url).pathname, error: error.message, html: '', css: [] });
      }
    }
  } finally {
    await browser?.close().catch(() => {});
  }
}
