import { expect, test } from "@playwright/test";

test("reviewed replay completes both rooms, rewrite, feedback, and refresh", async ({
  page,
}) => {
  const modelRequests: Array<{
    path: string;
    body: Record<string, unknown>;
  }> = [];
  const browserErrors: string[] = [];
  let offlineLiveSubstitutions = 0;

  // Keep the browser in live mode for persistence coverage, but rewrite only
  // the test transport to the approved server fixture so no provider is called.
  await page.route(/\/api\/(?:generate|evaluate|rewrite)$/, async (route) => {
    const request = route.request();
    const body = request.postDataJSON() as Record<string, unknown>;
    if (body.mode !== "live") {
      await route.continue();
      return;
    }

    offlineLiveSubstitutions += 1;
    const response = await route.fetch({
      postData: JSON.stringify({ ...body, mode: "demo" }),
    });
    await route.fulfill({ response });
  });

  page.on("request", (request) => {
    const url = new URL(request.url());
    if (!/^\/api\/(generate|evaluate|rewrite)$/.test(url.pathname)) return;
    modelRequests.push({
      path: url.pathname,
      body: request.postDataJSON() as Record<string, unknown>,
    });
  });
  page.on("console", (message) => {
    if (message.type() === "error") browserErrors.push(message.text());
  });
  page.on("pageerror", (error) => browserErrors.push(error.message));

  const pageResponse = await page.goto("/");
  expect(pageResponse?.status()).toBe(200);
  const responseHeaders = pageResponse?.headers() ?? {};
  expect(responseHeaders["content-security-policy"]).toContain(
    "frame-ancestors 'none'",
  );
  expect(responseHeaders["x-frame-options"]).toBe("DENY");
  expect(responseHeaders["x-content-type-options"]).toBe("nosniff");
  expect(responseHeaders["permissions-policy"]).toContain("microphone=()");

  await expect(
    page.getByText("Reviewed offline replay — fixed cached output"),
  ).toBeVisible();
  await expect(page.locator("#demo-case option")).toHaveCount(4);

  await page
    .getByRole("button", {
      name: /run reviewed two-room demo|compare both rooms|generate & rank room a/i,
    })
    .click();

  await expect(
    page.getByRole("heading", { name: "Same premise, different room" }),
  ).toBeVisible();
  await expect(
    page.locator(".room-summary").filter({ hasText: "Room A" }),
  ).toBeVisible();
  await expect(
    page.locator(".room-summary").filter({ hasText: "Room B" }),
  ).toBeVisible();

  await page.getByText("Explore all six evaluated directions").click();
  const allDirections = page.locator(".all-directions-details");
  await expect(allDirections.locator(".evaluation-card")).toHaveCount(6);
  await expect(
    allDirections.getByRole("region", { name: /^Room A details:/ }),
  ).toBeVisible();
  await expect(
    allDirections.getByRole("region", { name: /^Room B details:/ }),
  ).toBeVisible();

  await expect(page.getByLabel(/One punch-up operation/)).toHaveValue(
    "shorten_setup",
  );
  await page.getByRole("button", { name: "Rewrite once" }).click();
  await expect(
    page.getByRole("heading", { name: "Original beside rewrite" }),
  ).toBeVisible();
  await expect(page.getByText("Reviewed offline replay rewrite")).toBeVisible();

  await expect(
    page.getByRole("button", { name: "Rehearsal — not saved" }),
  ).toBeDisabled();
  expect(
    await page.evaluate(() =>
      window.localStorage.getItem("laughloop.feedback.v1"),
    ),
  ).toBeNull();

  await page
    .getByRole("button", { name: "Return to live playground" })
    .click();
  await page.getByRole("button", { name: "Compare both rooms" }).click();
  await expect(
    page.getByRole("heading", { name: "Same premise, different room" }),
  ).toBeVisible();
  await page
    .getByLabel(/One punch-up operation/)
    .selectOption("shorten_setup");
  await page.getByRole("button", { name: "Rewrite once" }).click();
  await expect(
    page.getByRole("heading", { name: "Original beside rewrite" }),
  ).toBeVisible();

  await page.getByLabel("Reaction rating").selectOption("5");
  await page.getByLabel("Observed outcome").selectOption("laugh");
  await page.getByRole("button", { name: "Save reaction" }).click();
  await expect(page.getByText("Feedback saved in this browser.")).toBeVisible();
  await expect(page.getByText("1 locally saved record")).toBeVisible();

  const persistedFeedback = await page.evaluate(() =>
    window.localStorage.getItem("laughloop.feedback.v1"),
  );
  expect(JSON.parse(persistedFeedback ?? "[]")).toHaveLength(1);

  await page.reload();
  await expect(
    page.getByText("Reviewed offline replay — fixed cached output"),
  ).toBeVisible();
  expect(
    await page.evaluate(() =>
      JSON.parse(
        window.localStorage.getItem("laughloop.feedback.v1") ?? "[]",
      ).length,
    ),
  ).toBe(1);

  expect(offlineLiveSubstitutions).toBeGreaterThanOrEqual(5);
  expect(modelRequests.length).toBeGreaterThanOrEqual(10);
  expect(
    modelRequests.every(({ body }) => body.mode === "demo" || body.mode === "live"),
  ).toBe(true);
  expect(modelRequests.some(({ path }) => path === "/api/rewrite")).toBe(true);
  expect(browserErrors).toEqual([]);
});
