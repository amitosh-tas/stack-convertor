import assert from 'node:assert/strict';
import { test } from 'node:test';
import express from 'express';
import { chromium } from 'playwright';
import { build } from 'vite';
import api from '../server/routes.js';

function capture(url, title, body) {
  return { url, title, html: `<!doctype html><html><head><base href="${url}"></head><body><h1>${title}</h1>${body}</body></html>` };
}

test('imported editor keeps project changes isolated and exports edited pages', async t => {
  const bundle = await build({ logLevel: 'error', build: { write: false } });
  const assets = new Map(bundle.output.map(file => ['/' + file.fileName, file.code ?? file.source]));
  const app = express();
  app.use(express.json({ limit: '30mb' }));
  app.use('/api', api);
  app.use((request, response) => {
    const path = request.url === '/' ? '/index.html' : request.url;
    const type = path.endsWith('.js') ? 'text/javascript' : path.endsWith('.css') ? 'text/css' : 'text/html';
    const asset = assets.get(path);
    response.writeHead(asset === undefined ? 404 : 200, { 'Content-Type': type });
    response.end(asset);
  });
  const server = app.listen(0, '127.0.0.1');
  await new Promise((resolve, reject) => {
    server.once('listening', resolve);
    server.once('error', reject);
  });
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
    return route.continue();
  });
  const baseUrl = 'http://127.0.0.1:' + server.address().port;
  await page.goto(baseUrl);
  const preview = page.frameLocator('iframe');
  const settings = page.getByRole('textbox', { name: 'Text', exact: true });

  await t.test('preserves invalid crawl and missing job response contracts', async () => {
    const invalid = await fetch(baseUrl + '/api/crawl', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url: 'invalid' }),
    });
    assert.equal(invalid.status, 400);
    assert.deepEqual(await invalid.json(), { error: 'Enter a valid website URL.' });

    const missing = await fetch(baseUrl + '/api/jobs/missing');
    assert.equal(missing.status, 404);
    assert.deepEqual(await missing.json(), { error: 'Project not found.' });

    const invalidZip = await fetch(baseUrl + '/api/export', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ files: { '../note.txt': 'fixture' } }),
    });
    assert.equal(invalidZip.status, 400);
    assert.deepEqual(await invalidZip.json(), { error: 'Invalid export file path.' });
    assert.equal(invalidZip.headers.has('content-disposition'), false);
  });

  async function importSite(url) {
    await page.getByRole('textbox', { name: 'WordPress website URL' }).fill(url);
    await page.getByRole('button', { name: 'Convert website' }).click();
  }

  await importSite(alpha);
  await preview.getByRole('heading', { name: 'Alpha home' }).waitFor();

  await t.test('reports session status and disables imported history controls', async () => {
    await page.getByText('No session edits').waitFor();
    assert.equal(await page.locator('.preview iframe').getAttribute('sandbox'), 'allow-same-origin');
    assert.equal(await page.getByRole('button', { name: 'Undo' }).isDisabled(), true);
    assert.equal(await page.getByRole('button', { name: 'Redo' }).isDisabled(), true);
  });

  await t.test('zooms the canvas without changing viewport dimensions and fits it again', async () => {
    const iframe = page.locator('.preview iframe');
    const zoom = page.locator('.canvas-zoom-value');
    await page.waitForFunction(() => document.querySelector('.canvas-zoom-value').textContent !== '100%');
    const fitted = Number.parseInt(await zoom.textContent(), 10);
    await page.getByRole('button', { name: 'Zoom in', exact: true }).click();
    assert.ok(Number.parseInt(await zoom.textContent(), 10) > fitted);
    assert.equal(await iframe.evaluate(node => node.clientWidth), 1440);
    assert.equal(await page.getByRole('button', { name: 'Fit to canvas' }).getAttribute('aria-pressed'), 'false');
    await page.getByRole('button', { name: 'Fit to canvas' }).click();
    await page.waitForFunction(expected => document.querySelector('.editor-metrics').textContent.endsWith(expected), fitted + '%');
    assert.equal(Number.parseInt(await zoom.textContent(), 10), fitted);
  });

  await t.test('applies the desktop, tablet, and mobile iframe sizes', async () => {
    const buttons = page.locator('.devices button');
    for (const [index, width, height] of [[1, 768, 1024], [2, 390, 844], [0, 1440, 900]]) {
      await buttons.nth(index).click();
      await page.waitForFunction(({ width, height }) => {
        const frame = document.querySelector('.preview iframe');
        return frame.clientWidth === width && frame.clientHeight === height;
      }, { width, height });
      await preview.getByRole('heading', { name: 'Alpha home' }).waitFor();
    }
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
    await page.getByText('Changes kept for this session').waitFor();
  });

  await t.test('matches query-specific links and keeps edits across page switches', async () => {
    await preview.getByRole('link', { name: 'Team' }).click();
    await preview.getByRole('heading', { name: 'Alpha team' }).waitFor();
    assert.equal(await settings.count(), 0);
    await preview.locator('#team').dblclick();
    await settings.fill('Edited team');
    await page.getByRole('button', { name: 'Alpha home', exact: true }).click();
    await preview.getByText('Previously empty').waitFor();
    assert.equal(await preview.locator('#formatted strong').textContent(), 'strong');
  });

  await t.test('previews edited content with panels hidden and editing disabled', async () => {
    await page.getByRole('button', { name: 'Preview', exact: true }).click();
    assert.equal(await page.getByRole('tab', { name: 'Pages' }).isVisible(), false);
    assert.equal(await page.getByRole('complementary', { name: 'Property inspector' }).isVisible(), false);
    await preview.locator('#formatted').dblclick();
    assert.equal(await preview.locator('#formatted').getAttribute('contenteditable'), null);
    await page.getByRole('button', { name: 'Exit preview' }).click();
    await preview.locator('#formatted').dblclick();
    assert.equal(await settings.inputValue(), 'Keep strong and italic.');
  });

  await t.test('exposes workspace tabs and inserts existing sections', async () => {
    const pages = page.getByRole('tab', { name: 'Pages' });
    await pages.focus();
    await pages.press('ArrowRight');
    await page.getByText('Layers aren’t available yet').waitFor();
    await page.getByRole('tab', { name: 'Insert' }).click();
    const search = page.getByRole('textbox', { name: 'Search insert library' });
    await search.fill('no matching item');
    await page.getByText('No items match your search.').waitFor();
    await search.fill('hero');
    await page.getByRole('button', { name: 'Hero', exact: true }).click();
    await preview.getByRole('heading', { name: 'Your new headline' }).waitFor();
    assert.equal(await settings.inputValue(), 'Your new headline');
    await pages.click();
  });

  await t.test('keeps the canvas and both panels accessible on a narrow screen', async () => {
    await page.setViewportSize({ width: 390, height: 844 });
    try {
      const canvas = await page.locator('.editor-canvas').boundingBox();
      const sidebar = await page.getByRole('complementary', { name: 'Site workspace' }).boundingBox();
      const inspector = await page.getByRole('complementary', { name: 'Property inspector' }).boundingBox();
      assert.ok(sidebar.y >= canvas.y + canvas.height);
      assert.ok(Math.abs(sidebar.y - inspector.y) <= 1);
      assert.ok(inspector.x + inspector.width <= 390);
    } finally {
      await page.setViewportSize({ width: 1440, height: 900 });
    }
  });

  await t.test('downloads edited active and inactive pages without editor markers', async () => {
    const download = page.waitForEvent('download');
    const zipResponse = page.waitForResponse('**/api/export');
    await page.getByRole('button', { name: 'Export React ZIP' }).click();
    assert.equal((await download).suggestedFilename(), 'alpha-test-react.zip');
    const response = await zipResponse;
    assert.equal(response.status(), 200);
    assert.equal(response.headers()['content-disposition'], 'attachment; filename="alpha-test-react.zip"');
    const zip = await response.body();
    assert.equal(zip.subarray(0, 4).toString('hex'), '504b0304');
    assert.equal(zip.includes(Buffer.from('src/pages.js')), true);
    assert.match(exported.files['src/App.jsx'], /sandbox="allow-popups allow-popups-to-escape-sandbox"/);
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
    await page.locator('.devices button').nth(2).click();
    await page.getByRole('button', { name: 'Back to import' }).click();
    await importSite(beta);
    await preview.getByRole('heading', { name: 'Beta home' }).waitFor();
    await page.getByText('Page 1 of 1').waitFor();
    await page.getByText('No session edits').waitFor();
    assert.equal(await settings.count(), 0);
    assert.equal(await page.locator('.mock-site').count(), 0);
    assert.equal(await preview.getByText('Previously empty').count(), 0);
    assert.equal(await page.locator('.preview.desktop').count(), 1);
  });

  await t.test('handles a result without captured pages on the import screen', async () => {
    await page.getByRole('button', { name: 'Back to import' }).click();
    await importSite('https://empty.test/');
    await page.getByText('No pages could be captured.').waitFor();
    assert.equal(await page.locator('.editor').count(), 0);
  });
});
