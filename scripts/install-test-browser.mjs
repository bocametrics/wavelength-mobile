import { Browser, install } from '@puppeteer/browsers';
import { PUPPETEER_REVISIONS } from 'puppeteer-core';
import { fileURLToPath } from 'node:url';

const { executablePath } = await install({
  cacheDir: fileURLToPath(new URL('../node_modules/.cache/chrome-for-testing', import.meta.url)),
  browser: Browser.CHROME,
  buildId: PUPPETEER_REVISIONS.chrome,
});
console.log(`Installed Chrome for Testing ${PUPPETEER_REVISIONS.chrome}: ${executablePath}`);
