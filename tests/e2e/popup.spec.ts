import { test, expect, chromium } from "playwright/test";
import { resolve } from "node:path";
test("installed popup, preferences and automatic claims across tabs", async ({}, info) => {
  const dir = resolve(".output/chrome-mv3");
  const context = await chromium.launchPersistentContext("", {
    channel: "chromium",
    args: ["--disable-extensions-except=" + dir, "--load-extension=" + dir],
    viewport: { width: 1280, height: 800 },
  });
  try {
    await context.route(/^https?:/, (route) =>
      route.request().url().startsWith("https://www.twitch.tv/")
        ? route.fulfill({
            path: "tests/fixtures/channel.html",
            contentType: "text/html",
          })
        : route.abort(),
    );
    const worker =
      context.serviceWorkers()[0] ??
      (await context.waitForEvent("serviceworker"));
    const popup = await context.newPage();
    await popup.goto(
      "chrome-extension://" + new URL(worker.url()).host + "/popup.html",
    );
    const toggle = popup.getByRole("switch");
    await expect(toggle).toBeChecked();
    await expect(popup.locator("#total")).toHaveText("0");
    for (const colorScheme of ["light", "dark"] as const) {
      await popup.emulateMedia({ colorScheme });
      await expect(popup.locator("body")).toHaveCSS(
        "background-color",
        colorScheme === "dark" ? "rgb(21, 20, 27)" : "rgb(246, 246, 250)",
      );
      await popup.screenshot({ path: info.outputPath(colorScheme + ".png") });
    }
    await expect(popup.getByRole("button")).toHaveCount(0);
    await context.addInitScript(() => {
      document.addEventListener("click", (event) => {
        const target = (event.target as Element).closest("button");
        if (target)
          target.dataset.clicks = String(
            Number(target.dataset.clicks ?? 0) + 1,
          );
      });
    });
    const tabs = await Promise.all(
      ["one", "two"].map(async (name) => {
        const page = await context.newPage();
        await page.goto("https://www.twitch.tv/" + name);
        await expect(page.locator("#free")).toHaveAttribute("data-clicks", "1");
        return page;
      }),
    );
    await expect(popup.locator("#total")).toHaveText("2");
    await expect(popup.locator("tbody th")).toHaveText(["one", "two"]);
    await popup.getByRole("button", { name: "Channel" }).click();
    await popup.getByRole("button", { name: "Channel" }).click();
    await expect(popup.locator("tbody th")).toHaveText(["two", "one"]);
    const stream = tabs[0]!;
    await stream.locator(".community-points-summary").evaluate((root) => {
      const balance = document.createElement("span");
      balance.dataset.testSelector = "balance-string";
      balance.textContent = "800";
      root.append(balance);
    });
    const row = popup.getByRole("row").filter({ hasText: "one" });
    await expect(row.getByText("800", { exact: true })).toBeVisible();
    await stream
      .locator('[data-test-selector="balance-string"]')
      .evaluate((el) => (el.textContent = "860"));
    await expect(row.getByText("60", { exact: true })).toBeVisible();
    await toggle.uncheck();
    await expect(popup.locator("#status")).toHaveText("Paused");
    await popup.reload();
    await expect(toggle).toBeEnabled();
    await expect(toggle).not.toBeChecked();
    for (const page of tabs) {
      await page.reload();
      await expect(page.locator("#free")).toBeVisible();
      await expect(page.locator("[data-clicks]")).toHaveCount(0);
    }
    await toggle.check();
    await expect(popup.locator("#total")).toHaveText("4");
    for (const page of tabs) {
      await expect(page.locator("[data-clicks]")).toHaveCount(1);
      await expect(page.locator("#free")).toHaveAttribute("data-clicks", "1");
    }
    await expect(popup.locator("tbody td:first-of-type")).toHaveText([
      "2",
      "2",
    ]);
    await expect(popup.locator("#latest")).not.toHaveText("Never");
  } finally {
    await context.close();
  }
});
