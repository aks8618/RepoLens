import { chromium } from "@playwright/test";
import assert from "node:assert/strict";
const browser = await chromium.launch({ channel: "chrome" });
try {
  const page = await browser.newPage({
    viewport: { width: 1440, height: 850 },
  });
  const errors = [];
  page.on("pageerror", (e) => errors.push(e.message));
  page.setDefaultTimeout(8000);
  await page.goto("http://127.0.0.1:4173");
  await page.locator(".selected").waitFor();
  await page.waitForTimeout(400);
  await page.screenshot({ path: "preview.png" });
  await page.locator(".node").filter({ hasText: "pricing.ts" }).click();
  await page.getByText("View source").click();
  assert.match(await page.locator("pre").innerText(), /tax/);
  await page.keyboard.press("Escape");
  await page.getByPlaceholder("Find a file…").fill("pricing");
  assert.equal(await page.locator(".row").count(), 1);
  await page
    .getByLabel("Repository", { exact: true })
    .fill("sindresorhus/slugify");
  await page.getByText("Analyze", { exact: true }).click();
  await page.waitForSelector('nav strong:text("slugify"), [role=alert]', {
    timeout: 32000,
  });
  console.log(await page.locator("nav,[role=alert]").allInnerTexts());
  assert.equal(await page.locator("[role=alert]").count(), 0);
  await page.waitForTimeout(300);
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
