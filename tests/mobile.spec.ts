import { expect, test } from "@playwright/test"

const pages = ["/", "/app", "/app/runs", "/app/runs/run_s07", "/app/leads", "/app/integrations"]

for (const width of [360, 390]) {
  test(`no horizontal scroll at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 })
    for (const p of pages) {
      await page.goto(p)
      await page.waitForLoadState("networkidle")
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
      expect(overflow, `${p} overflows by ${overflow}px`).toBeLessThanOrEqual(0)
    }
  })
}

test("mobile builder: vertical layout, test run and the step list", async ({ page }) => {
  await page.goto("/app")
  const t = await page.getByTestId("node-t1").boundingBox()
  const s = await page.getByTestId("node-s1").boundingBox()
  expect(s!.y).toBeGreaterThan(t!.y + 100) // flows top to bottom on phones
  await page.getByTestId("test-run").click()
  await expect(page.getByTestId("run-log")).toContainText("run succeeded", { timeout: 20_000 })
  await expect(page.getByTestId("step-list")).toContainText("Success")
})

test("mobile builder: add a step from the sheet, it connects after the selected step", async ({ page }) => {
  await page.goto("/app")
  await page.getByTestId("step-list").getByRole("button").last().click()
  await expect(page.getByTestId("config-sheet")).toBeVisible()
  await page.getByRole("button", { name: "Close" }).click()
  await page.getByTestId("add-step").click()
  await page.getByRole("dialog").getByTestId("palette-email").click()
  await expect(page.getByTestId("config-sheet")).toBeVisible()
  await page.getByRole("button", { name: "Close" }).click()
  await expect(page.getByTestId("flow-health")).toHaveCount(1)
  await expect(page.getByTestId("step-list").getByRole("button")).toHaveCount(7)
})
