import fs from "node:fs/promises";
import path from "node:path";
import { chromium } from "playwright-core";

const root = "D:/openclaw/proofflow-ai";
const artifactsDir = path.join(root, "artifacts");
const videoDir = path.join(artifactsDir, "minute-recording");
const chromePath = "C:/Program Files/Google/Chrome/Application/chrome.exe";

async function wait(ms) {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

async function waitForMissionToFinish(page, timeoutMs = 90000) {
  const startedAt = Date.now();

  while (Date.now() - startedAt < timeoutMs) {
    const snapshot = await page.evaluate(() => {
      const runText = document.querySelector('[data-testid="run-mission"]')?.textContent?.trim() || "";
      const executionValues = Array.from(
        document.querySelectorAll('[data-testid="execution-layer"] .bundle-value')
      ).map((node) => node.textContent?.trim() || "");
      const anchorValues = Array.from(
        document.querySelectorAll('[data-testid="anchor-layer"] .bundle-value')
      ).map((node) => node.textContent?.trim() || "");

      return {
        runText,
        executionState: executionValues[0] || "",
        anchorState: anchorValues[0] || "",
      };
    });

    if (
      snapshot.runText === "Run demo mission" &&
      snapshot.executionState === "submitted" &&
      snapshot.anchorState === "submitted"
    ) {
      return snapshot;
    }

    await wait(1500);
  }

  throw new Error("Mission did not finish with submitted execution and anchor states in time.");
}

async function record() {
  await fs.mkdir(videoDir, { recursive: true });

  const browser = await chromium.launch({
    executablePath: chromePath,
    headless: true,
  });

  const context = await browser.newContext({
    viewport: { width: 1600, height: 900 },
    recordVideo: {
      dir: videoDir,
      size: { width: 1600, height: 900 },
    },
    colorScheme: "dark",
  });

  const page = await context.newPage();
  await page.goto("http://127.0.0.1:3000", { waitUntil: "load", timeout: 30000 });
  await wait(3500);

  await page.click('[data-testid="scenario-arb-scout"]');
  await wait(1600);
  await page.click('[data-testid="run-mission"]');
  await wait(3000);

  await page.locator('[data-testid="live-proof-feed"]').scrollIntoViewIfNeeded();
  await wait(5000);

  await page.locator('[data-testid="proof-bundle"]').scrollIntoViewIfNeeded();
  await wait(4500);

  await page.locator('[data-testid="network-snapshot"]').scrollIntoViewIfNeeded();
  await wait(4500);

  await page.locator('[data-testid="execution-layer"]').scrollIntoViewIfNeeded();
  await wait(4500);

  await page.locator('[data-testid="anchor-layer"]').scrollIntoViewIfNeeded();
  await wait(5500);

  await page.locator('[data-testid="deepbook-layer"]').scrollIntoViewIfNeeded();
  await wait(4500);

  await waitForMissionToFinish(page);

  await page.locator('[data-testid="verification-layer"]').scrollIntoViewIfNeeded();
  await wait(2000);

  await page.locator('[data-testid="verify-execution"]').click();
  await wait(8000);

  await page.locator('[data-testid="verification-layer"]').scrollIntoViewIfNeeded();
  await wait(6000);

  await page.locator("body").evaluate(() => window.scrollTo({ top: 0, behavior: "smooth" }));
  await wait(6500);

  const video = page.video();
  await context.close();
  await browser.close();

  if (!video) {
    throw new Error("No Playwright video handle was created.");
  }

  const saved = await video.path();
  const output = path.join(artifactsDir, "minute-demo-raw.webm");
  await fs.copyFile(saved, output);
  console.log(output);
}

record().catch((error) => {
  console.error(error);
  process.exit(1);
});
