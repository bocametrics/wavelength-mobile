import assert from 'node:assert/strict';
import { spawn } from 'node:child_process';
import { createHash } from 'node:crypto';
import { access, mkdtemp, readFile, rm } from 'node:fs/promises';
import { createServer } from 'node:http';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { Browser, computeExecutablePath } from '@puppeteer/browsers';
import { launch, PUPPETEER_REVISIONS } from 'puppeteer-core';

const root = new URL('../', import.meta.url);
const pathPrefix = '/wavelength-mobile/';
const media = new Map([
  ['index.html', 'text/html; charset=utf-8'],
  ['sw.js', 'application/javascript'],
  ['manifest.webmanifest', 'application/manifest+json'],
  ['icons/apple-touch-icon.png', 'image/png'],
  ['icons/icon-192.png', 'image/png'],
  ['icons/icon-512.png', 'image/png'],
  ['icons/icon-maskable-512.png', 'image/png'],
  ['icons/favicon.ico', 'image/x-icon'],
]);
const files = new Map(await Promise.all([...media.keys()].map(async name => [name, await readFile(new URL(name, root))])));
const hash = bytes => createHash('sha256').update(bytes).digest('hex');
const executablePath = process.env.WAVELENGTH_BROWSER || computeExecutablePath({
  cacheDir: fileURLToPath(new URL('./node_modules/.cache/chrome-for-testing', root)),
  browser: Browser.CHROME,
  buildId: PUPPETEER_REVISIONS.chrome,
});
await access(executablePath);
const area = await mkdtemp(join(tmpdir(), 'favorable-pages-'));
const server = createServer((req, res) => {
  const route = new URL(req.url, 'http://loopback').pathname;
  const name = route.startsWith(pathPrefix) ? route.slice(pathPrefix.length) || 'index.html' : '';
  if (!['GET', 'HEAD'].includes(req.method) || !files.has(name)) { res.writeHead(404).end(); return; }
  const bytes = files.get(name);
  res.writeHead(200, { 'Content-Type': media.get(name), 'Content-Length': bytes.length, 'Cache-Control':'no-cache' });
  res.end(req.method === 'HEAD' ? undefined : bytes);
});
let browser;
try {
  await new Promise((resolve, reject) => server.once('error', reject).listen(0, '127.0.0.1', resolve));
  const projectURL = `http://127.0.0.1:${server.address().port}${pathPrefix}`;
  const swHash = hash(files.get('sw.js'));
  const sourceHash = hash(files.get('index.html'));
  for (const name of ['', ...files.keys()]) {
    const result = await fetch(new URL(name + '?release-check=bytes', projectURL));
    assert.equal(result.status, 200, name);
    assert.deepEqual(Buffer.from(await result.arrayBuffer()), files.get(name || 'index.html'), name);
  }
  assert.equal((await fetch(new URL('/index.html', projectURL))).status, 404, 'requires the Pages project subpath');
  browser = await launch({executablePath, headless:true, args:['--no-sandbox'], userDataDir:join(area, 'offline-profile'), defaultViewport: {width:390,height:844}});
  const page = await browser.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  const response = await page.goto(projectURL, {waitUntil:'networkidle0'});
  assert.equal(hash(await response.buffer()), sourceHash);
  await page.waitForFunction(() => Boolean(navigator.serviceWorker.controller));
  assert.equal(await page.evaluate(() => navigator.serviceWorker.getRegistration().then(r=>r.scope)), projectURL);
  const names = await page.evaluate(() => caches.keys());
  assert.deepEqual(names, ['wavelength-mobile-v53']);
  const cached = await page.evaluate(async name => (await (await caches.open(name)).keys()).map(r=>r.url), names[0]);
  for (const name of ['', ...[...files.keys()].filter(n=>n!=='sw.js')]) assert.ok(cached.includes(new URL(name, projectURL).href), name);
  await page.evaluate(() => localStorage.setItem('wavelength_theme', 'dark'));
  await page.setOfflineMode(true);
  const offline = await page.reload({waitUntil:'networkidle0'});
  assert.equal(offline.fromServiceWorker(), true);
  assert.equal(hash(await offline.buffer()), sourceHash);
  assert.equal(await page.title(), 'Favorable — Habits that adapt');
  assert.equal(await page.evaluate(() => document.documentElement.dataset.theme), 'dark');
  await page.click('#navInsights'); await page.waitForFunction(() => !document.querySelector('#insightsView').hidden);
  await page.click('#navSettings'); await page.waitForFunction(() => !document.querySelector('#settingsView').hidden);
  assert.deepEqual(errors, []);
  await browser.close(); browser = undefined;
  console.log(`Pages bytes, v53 worker, offline reload and navigation passed: HTML ${sourceHash}; SW ${swHash}`);
  for (const theme of ['light','dark']) {
    await new Promise((resolve,reject) => {
      const proc = spawn(process.execPath, ['tests/browser/favorable-branding-e2e.cjs'], {
        stdio:'inherit', cwd:root, timeout:90_000,
        env:{...process.env, WAVELENGTH_THEME:theme, WAVELENGTH_BROWSER:executablePath, WAVELENGTH_ORIGIN:projectURL.slice(0,-1), WAVELENGTH_SOURCE_SHA256:sourceHash, WAVELENGTH_SHOT_DIR:area, TEMP:area},
      });
      proc.once('error',reject).once('exit',(code,signal)=>code===0 ? resolve() : reject(new Error(`Branding ${theme}: ${code ?? signal}`)));
    });
  }
} finally {
  await browser?.close();
  server.close();
  await rm(area, {recursive:true,force:true});
}
