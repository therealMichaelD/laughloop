import { mkdirSync } from "node:fs";
import path from "node:path";

import { chromium, type Page } from "playwright";

const baseUrl = process.env.CAPTURE_BASE_URL ?? "http://127.0.0.1:3109";
const publicDirectory = path.resolve(process.cwd(), "public");
const recordingDirectory = path.resolve(
  process.cwd(),
  "test-results/submission-media",
);

mkdirSync(recordingDirectory, { recursive: true });

async function pause(page: Page, milliseconds: number) {
  await page.waitForTimeout(milliseconds);
}

async function caption(page: Page, text: string) {
  await page.evaluate((nextText) => {
    const existing = document.querySelector<HTMLElement>(
      "[data-capture-caption]",
    );
    const element = existing ?? document.createElement("div");
    element.dataset.captureCaption = "true";
    element.textContent = nextText;
    Object.assign(element.style, {
      position: "fixed",
      zIndex: "99999",
      right: "40px",
      bottom: "34px",
      left: "40px",
      border: "1px solid rgba(216, 238, 120, 0.5)",
      borderRadius: "16px",
      background: "rgba(18, 67, 50, 0.94)",
      boxShadow: "0 18px 60px rgba(0, 0, 0, 0.28)",
      color: "#ffffff",
      padding: "18px 24px",
      font: "700 22px/1.35 system-ui, sans-serif",
      textAlign: "center",
    });
    if (!existing) document.body.append(element);
  }, text);
}

async function main() {
  const browser = await chromium.launch({
    channel: "chrome",
    headless: true,
  });
  const context = await browser.newContext({
    viewport: { width: 1_440, height: 900 },
    colorScheme: "light",
    reducedMotion: "reduce",
    recordVideo: {
      dir: recordingDirectory,
      size: { width: 1_440, height: 900 },
    },
  });
  const page = await context.newPage();

  try {
    await page.goto(baseUrl, { waitUntil: "networkidle" });
    await page.evaluate(() => {
      window.localStorage.clear();
      window.sessionStorage.clear();
    });
    await page.reload({ waitUntil: "networkidle" });

    await caption(page, "One premise. Two rooms. Watch the winner change.");
    await pause(page, 2_000);

    await page
      .getByRole("button", { name: /run reviewed two-room demo/i })
      .click();
    await page
      .getByRole("heading", { name: "Same premise, different room" })
      .waitFor();

    const comparison = page.locator(".comparison-section");
    await comparison.scrollIntoViewIfNeeded();
    await caption(
      page,
      "Gemma writes distinct directions, then a separate blinded panel reads each room.",
    );
    await pause(page, 2_500);

    await page
      .locator("[data-capture-caption]")
      .evaluate((element) => element.remove());
    await comparison.screenshot({
      path: path.join(publicDirectory, "product-screenshot.png"),
    });

    await caption(
      page,
      "Same premise. Different room. The winning joke—and why it wins—changes.",
    );
    await pause(page, 3_000);

    await page.locator("#punch-up").scrollIntoViewIfNeeded();
    await caption(page, "The human chooses one deliberate punch-up operation.");
    await pause(page, 2_000);
    await page.getByRole("button", { name: "Rewrite once" }).click();
    await page
      .getByRole("heading", { name: "Original beside rewrite" })
      .waitFor();

    await page.locator("#rewrite").scrollIntoViewIfNeeded();
    await caption(
      page,
      "The rewrite keeps authorship visible with a word-level diff and timing delta.",
    );
    await pause(page, 3_000);

    await page.locator("#feedback").scrollIntoViewIfNeeded();
    await caption(
      page,
      "Real reactions—not Gemma scores—are the evidence LaughLoop learns from.",
    );
    await pause(page, 3_000);

    await page.setContent(`
      <!doctype html>
      <html lang="en">
        <head>
          <meta charset="utf-8" />
          <title>LaughLoop architecture</title>
          <style>
            * { box-sizing: border-box; }
            body {
              display: grid;
              min-height: 100vh;
              margin: 0;
              place-items: center;
              background: #124332;
              padding: 28px 34px 112px;
            }
            img {
              width: min(100%, 1370px);
              max-height: 740px;
              border-radius: 22px;
              box-shadow: 0 22px 70px rgba(0, 0, 0, 0.3);
            }
          </style>
        </head>
        <body>
          <img
            src="${baseUrl}/architecture.svg"
            alt="LaughLoop writer, blinded evaluator, rewriter, and human evidence architecture"
          />
        </body>
      </html>
    `);
    await page.waitForFunction(() => {
      const image = document.querySelector("img");
      return image?.complete && image.naturalWidth > 0;
    });
    await caption(
      page,
      "gemma-4-26b-a4b-it writes, evaluates, and rewrites; deterministic code blinds, ranks, and protects data.",
    );
    await pause(page, 3_000);
    await caption(
      page,
      "Order test: 4/6 stable top choices. Human study: 0—so LaughLoop makes no human win-rate claim yet.",
    );
    await pause(page, 3_000);
  } finally {
    const video = page.video();
    await page.close();
    await context.close();
    if (video) {
      await video.saveAs(path.join(publicDirectory, "laughloop-demo.webm"));
    }

    const validationContext = await browser.newContext({
      viewport: { width: 1_440, height: 900 },
    });
    const validationPage = await validationContext.newPage();
    await validationPage.goto(`${baseUrl}/laughloop-demo.webm`);
    await validationPage.waitForFunction(() => {
      const element = document.querySelector("video");
      return element && Number.isFinite(element.duration);
    });
    const durationSeconds = await validationPage
      .locator("video")
      .evaluate((element) => (element as HTMLVideoElement).duration);
    if (durationSeconds > 120) {
      throw new Error(
        `Captured video is ${durationSeconds.toFixed(1)} seconds; the limit is 120.`,
      );
    }
    await validationPage.locator("video").evaluate(
      (element, midpoint) =>
        new Promise<void>((resolve) => {
          const videoElement = element as HTMLVideoElement;
          videoElement.addEventListener("seeked", () => resolve(), {
            once: true,
          });
          videoElement.currentTime = midpoint;
        }),
      durationSeconds / 2,
    );
    await validationPage.screenshot({
      path: path.join(recordingDirectory, "video-midpoint.png"),
    });
    await validationPage.locator("video").evaluate(
      (element, nearEnd) =>
        new Promise<void>((resolve) => {
          const videoElement = element as HTMLVideoElement;
          videoElement.addEventListener("seeked", () => resolve(), {
            once: true,
          });
          videoElement.currentTime = nearEnd;
        }),
      durationSeconds * 0.92,
    );
    await validationPage.screenshot({
      path: path.join(recordingDirectory, "video-end.png"),
    });
    await validationContext.close();
    console.log(`Verified video duration: ${durationSeconds.toFixed(1)} seconds`);
    await browser.close();
  }
}

main()
  .then(() => {
    console.log(
      "Captured public/product-screenshot.png and public/laughloop-demo.webm",
    );
  })
  .catch((error: unknown) => {
    console.error(error);
    process.exitCode = 1;
  });
