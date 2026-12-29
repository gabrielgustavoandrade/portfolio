/**
 * Playwright's Chromium (`bunx playwright-core install chromium`) or any Chrome
 * via CHROME_PATH. WebGL runs on SwiftShader, so it works without a GPU.
 */
import { chromium } from 'playwright-core';

export function launchBrowser() {
  return chromium.launch({
    executablePath: process.env.CHROME_PATH || undefined,
    args: [
      '--use-angle=swiftshader',
      '--enable-unsafe-swiftshader',
      '--ignore-gpu-blocklist',
    ],
  });
}
