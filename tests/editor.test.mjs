import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { test } from 'node:test';
import { chromium } from 'playwright';
import { build } from 'vite';

function capture(url, title, body) {
  return { url, title, html: `<!doctype html><html><head><base href="${url}"></head><body><h1>${title}</h1>${body}</body></html>` };
}

test('imported editor keeps project changes isolated and exports edited pages', async t => {
  const bundle = await build({ logLevel: 'error', build: { write: false } });
  const assets = new Map(bundle.output.map(file => ['/' + file.fileName, file.code ?? file.source]));
  const server = createServer((request, response) => {
    const path = request.url === '/' ? '/index.html' : request.url;
    const type = path.endsWith('.js') ? 'text/javascript' : path.endsWith('.css') ? 'text/css' : 'text/html';
    const asset = assets.get(path);
    response.writeHead(asset === undefined ? 404 : 200, { 'Content-Type': type });
    response.end(asset);
  });
  await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
  t.after(() => server.close());
  const browser = await chromium.launch({ executablePath: process.env.TEST_CHROMIUM_PATH });
  t.after(() => browser.close());

  const alpha = 'https://alpha.test/';
  const beta = 'https://beta.test/';
  const projects = {
    alpha: [
      capture(alpha, 'Alpha home', '<p id="formatted">Keep <strong>bold</strong> and <em>italic</em>.</p><p id="empty"></p><a href="/about?view=team">Team</a>'),
      capture(alpha + 'about?view=work', 'Alpha work', ''),
      capture(alpha + 'about?view=team', 'Alpha team', '<p id="team">Team text</p>'),
    ],
    beta: [capture(beta, 'Beta home', '<p>Unedited Beta text</p>')],
    empty: [{ url: 'https://empty.test/', html: '' }],
  };
  const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  page.setDefaultTimeout(5000);
  await page.route('https://fonts.googleapis.com/**', route => route.abort());
  await page.route('**/api/crawl', route => {
    const { url } = route.request().postDataJSON();
    const id = new URL(url).hostname.split('.')[0];
    return route.fulfill({ status: 202, json: { id } });
  });
  await page.route('**/api/jobs/*', route => {
    const id = new URL(route.request().url()).pathname.split('/').pop();
    return route.fulfill({ json: { status: 'complete', pages: projects[id] } });
  });
  let exported;
  await page.route('**/api/export', route => {
    exported = route.request().postDataJSON();
    return route.fulfill({ body: 'ZIP response fixture' });
  });
  await page.goto('http://127.0.0.1:' + server.address().port);
  const preview = page.frameLocator('iframe');
  const settings = page.getByRole('textbox', { name: 'TEXT', exact: true });
  const blocks = page.getByRole('button', { name: 'Blocks', exact: true });

  async function importSite(url) {
    await page.getByRole('textbox', { name: 'WordPress website URL' }).fill(url);
    await page.getByRole('button', { name: 'Convert website' }).click();
  }

  await importSite(alpha);
  await preview.getByRole('heading', { name: 'Alpha home' }).waitFor();

  await t.test('reports session status and disables imported history controls', async () => {
    await page.getByText('NO SESSION EDITS').waitFor();
    assert.equal(await page.getByRole('button', { name: 'Undo' }).isDisabled(), true);
    assert.equal(await page.getByRole('button', { name: 'Redo' }).isDisabled(), true);
  });

  await t.test('preserves inline markup and edits empty elements', async () => {
    await preview.locator('#formatted').dblclick();
    await settings.fill('Keep strong and italic.');
    assert.equal(await preview.locator('#formatted strong').textContent(), 'strong');
    assert.equal(await preview.locator('#formatted em').textContent(), 'italic');
    await preview.locator('#empty').dblclick();
    assert.equal(await settings.inputValue(), '');
    await settings.fill('Previously empty');
    await settings.fill('');
    await settings.fill('Previously empty');
    assert.equal(await preview.locator('#empty').textContent(), 'Previously empty');
    await page.getByText('CHANGES KEPT FOR THIS SESSION').waitFor();
  });

  await t.test('matches query-specific links and keeps edits across page switches', async () => {
    await preview.getByRole('link', { name: 'Team' }).click();
    await preview.getByRole('heading', { name: 'Alpha team' }).waitFor();
    assert.equal(await settings.count(), 0);
    await preview.locator('#team').dblclick();
    await settings.fill('Edited team');
    await blocks.click();
    await page.getByRole('button', { name: 'Alpha home', exact: true }).click();
    await preview.getByText('Previously empty').waitFor();
    assert.equal(await preview.locator('#formatted strong').textContent(), 'strong');
  });

  await t.test('downloads edited active and inactive pages without editor markers', async () => {
    const download = page.waitForEvent('download');
    await page.getByRole('button', { name: 'Download React ZIP' }).click();
    assert.equal((await download).suggestedFilename(), 'alpha-test-react.zip');
    const { default: pages } = await import('data:text/javascript;base64,' + Buffer.from(exported.files['src/pages.js']).toString('base64'));
    assert.match(pages[0].html, /<strong>strong<\/strong>/);
    assert.match(pages[0].html, /Previously empty/);
    assert.match(pages[2].html, /Edited team/);
    assert.doesNotMatch(pages.map(p => p.html).join(''), /data-stack-editor-|data-stack-selected|contenteditable/);
  });

  await t.test('starts a different, smaller import at its first page with clean state', async () => {
    await page.getByRole('button', { name: 'Alpha team', exact: true }).click();
    await preview.getByText('Edited team').waitFor();
    await preview.locator('#team').dblclick();
    await settings.waitFor();
    await page.locator('.editor-top .brand').click();
    await importSite(beta);
    await preview.getByRole('heading', { name: 'Beta home' }).waitFor();
    await page.getByText('PAGE 01 OF 01').waitFor();
    await page.getByText('NO SESSION EDITS').waitFor();
    assert.equal(await settings.count(), 0);
    assert.equal(await page.locator('.mock-site').count(), 0);
    assert.equal(await preview.getByText('Previously empty').count(), 0);
  });

  await t.test('handles a result without captured pages on the import screen', async () => {
    await page.locator('.editor-top .brand').click();
    await importSite('https://empty.test/');
    await page.getByText('No pages could be captured.').waitFor();
    assert.equal(await page.locator('.editor').count(), 0);
  });
});
