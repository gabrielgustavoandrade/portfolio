#!/usr/bin/env node
/**
 * 1200x630 share card: the real hero, rendered by the page's own capture mode
 * (?capture=1) with only the name, the role and the address on it.
 *
 *   bun run dev        # in another terminal
 *   bun run assets:og  # -> public/og-image.jpg
 */
import { writeFile } from 'node:fs/promises';
import { launchBrowser } from './lib/browser.mjs';

const url = new URL(process.argv[2] ?? 'http://localhost:5173/');
url.searchParams.set('capture', '1');

const browser = await launchBrowser();
try {
  const page = await browser.newPage({
    viewport: { width: 1200, height: 630 },
    deviceScaleFactor: 1,
  });
  await page.goto(url.href, { waitUntil: 'load' });
  await page.waitForFunction(() => window.sceneReady === true, null, {
    timeout: 90_000,
  });
  await page.addStyleTag({
    content: `
      .maw-bar, .maw-cue, .ship { display: none !important; }
      .maw .maw-role-1 { font-size: 30px !important; line-height: 1.2; }
      .maw .maw-role-2 { font-size: 22px !important; margin-top: 8px; color: #f3ebd8; }
      .og-site { position: absolute; right: 48px; top: 40px; z-index: 5;
        font: 600 22px/1 Archivo, sans-serif; color: #f3ebd8; }
    `,
  });
  await page.evaluate(async () => {
    const site = document.createElement('span');
    site.className = 'og-site';
    site.textContent = 'andradegabriel.com';
    document.querySelector('.maw-overlay').append(site);
    await document.fonts.ready;
    // the sky is dimmed behind small text: measure it at its new size
    window.MAW.measure?.();
    window.renderAt(9);
  });
  const image = await page.screenshot({ type: 'jpeg', quality: 86 });
  await writeFile('public/og-image.jpg', image);
  console.log(`public/og-image.jpg  ${image.length.toLocaleString()} B`);
} finally {
  await browser.close();
}
