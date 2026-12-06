import { expect, test } from "@playwright/test"

test("landing: hero, flow diagram, indexable, footer", async ({ page }) => {
  await page.goto("/")
  await expect(page.getByRole("heading", { level: 1 })).toContainText("Every enquiry in the CRM")
  await expect(page.getByRole("img", { name: /form submission flows into the CRM/ })).toBeVisible()
  await expect(page.locator('meta[name="robots"]')).toHaveCount(0)
  await expect(page.locator("footer")).toContainText("Formwire is a Boolean Works product · booleanworks.com")
  await page.getByRole("link", { name: "Open the flow builder" }).first().click()
  await expect(page).toHaveURL(/\/app$/)
})

test("builder: a normal test run animates every step and is logged", async ({ page }) => {
  await page.goto("/app")
  await expect(page.getByTestId("flow-health")).toContainText("ready to run")
  await page.getByTestId("test-run").click()
  await expect(page.getByTestId("node-c1")).toHaveAttribute("data-status", /running|success/)
  await expect(page.getByTestId("run-log")).toContainText("run succeeded", { timeout: 20_000 })
  for (const id of ["t1", "c1", "f1", "w1", "e1", "s1"]) await expect(page.getByTestId(`node-${id}`)).toHaveAttribute("data-status", "success")
  await expect(page.getByText(/Run succeeded in/)).toBeVisible()
  await page.getByTestId("view-last-run").click()
  await expect(page.getByTestId("run-detail")).toBeVisible()
  await expect(page.getByTestId("step-row")).toHaveCount(6)
})

test("builder: flaky CRM retries with backoff, then succeeds", async ({ page }) => {
  await page.goto("/app")
  await page.getByTestId("scenario-flaky").click()
  await page.getByTestId("test-run").click()
  await expect(page.getByTestId("node-c1")).toHaveAttribute("data-status", "retrying", { timeout: 10_000 })
  await expect(page.getByTestId("run-log")).toContainText("retrying in")
  await expect(page.getByTestId("run-log")).toContainText("run succeeded", { timeout: 20_000 })
  await expect(page.getByTestId("node-c1")).toContainText("attempt 3/3")
})

test("builder: CRM down fails the run, skips downstream steps and raises an alert", async ({ page }) => {
  await page.goto("/app")
  await page.getByTestId("scenario-down").click()
  await page.getByTestId("test-run").click()
  await expect(page.getByTestId("run-log")).toContainText("run failed", { timeout: 20_000 })
  await expect(page.getByTestId("node-c1")).toHaveAttribute("data-status", "failed")
  await expect(page.getByTestId("node-s1")).toHaveAttribute("data-status", "skipped")
  await expect(page.getByText("Run failed", { exact: true })).toBeVisible()
  await expect(page.getByTestId("alerts-count")).toHaveText("1")
  await page.getByTestId("alerts-bell").click()
  await page.getByRole("link", { name: /Run failed: Website enquiry to CRM/ }).click()
  await expect(page.getByTestId("run-detail")).toContainText("timed out")
})

test("builder: add, configure and delete a step; validation flags a loose step", async ({ page }) => {
  await page.goto("/app")
  await page.getByTestId("node-s1").click()
  await page.getByTestId("palette-delay").click()
  await expect(page.getByTestId("node-config")).toBeVisible()
  await page.getByLabel("Step name").fill("Wait before follow-up")
  await expect(page.locator('[data-testid^="node-delay-"]')).toContainText("Wait before follow-up")
  await expect(page.getByTestId("flow-health")).toContainText("ready to run")
  await page.getByTestId("delete-node").click()
  await expect(page.locator('[data-testid^="node-delay-"]')).toHaveCount(0)
  // A step with no connection is flagged
  await page.locator(".react-flow__pane").click({ position: { x: 20, y: 20 } })
  await page.getByTestId("palette-webhook").click()
  await expect(page.getByTestId("flow-health")).toContainText("problem")
})

test("builder: export the flow as n8n JSON", async ({ page }) => {
  await page.goto("/app")
  const [download] = await Promise.all([page.waitForEvent("download"), page.getByTestId("export-n8n").click()])
  expect(download.suggestedFilename()).toBe("website-enquiry.n8n.json")
  const chunks: Buffer[] = []
  for await (const c of await download.createReadStream()) chunks.push(c as Buffer)
  const wf = JSON.parse(Buffer.concat(chunks).toString())
  expect(wf.nodes).toHaveLength(6)
  expect(wf.connections["Create HubSpot contact"].main[0]).toHaveLength(2)
})

test("command palette navigates and theme toggles", async ({ page }) => {
  await page.goto("/app")
  await page.getByTestId("cmdk-open").click()
  await expect(page.getByTestId("cmdk")).toBeVisible()
  await page.keyboard.type("Leads")
  await page.keyboard.press("Enter")
  await expect(page).toHaveURL(/\/app\/leads$/)
  const before = await page.evaluate(() => document.documentElement.classList.contains("dark"))
  await page.getByTestId("theme-toggle").click()
  expect(await page.evaluate(() => document.documentElement.classList.contains("dark"))).toBe(!before)
})

test("runs: sample log, chart and failed filter", async ({ page }) => {
  await page.goto("/app/runs")
  await expect(page.getByTestId("runs-table").locator("tbody tr")).toHaveCount(14)
  await expect(page.locator(".recharts-surface")).toBeVisible()
  await page.getByTestId("runs-filter-failed").click()
  const rows = page.getByTestId("runs-table").locator("tbody tr")
  await expect(rows).toHaveCount(2) // CRM down (retried 3x) and a lead with no phone for WhatsApp (not retried)
  for (const r of await rows.all()) await expect(r).toContainText("Failed")
  await rows.filter({ hasText: "Owen Patel" }).getByTestId("run-link").click()
  await expect(page.getByTestId("run-detail")).toContainText("Gave up after 3 attempts")
})

test("leads: synced from successful CRM steps, searchable", async ({ page }) => {
  await page.goto("/app/leads")
  await expect(page.getByTestId("lead-row").first()).toBeVisible()
  const count = await page.getByTestId("lead-row").count()
  expect(count).toBeGreaterThanOrEqual(8)
  await page.getByTestId("leads-search").fill("Raman")
  await expect(page.getByTestId("lead-row")).toHaveCount(1)
  await expect(page.getByTestId("lead-row")).toContainText("priya@example.com")
})

test("integrations: every card shows its env vars and simulated state", async ({ page }) => {
  await page.goto("/app/integrations")
  await expect(page.getByTestId("int-hubspot")).toHaveText(/Simulated|Connected/)
  await expect(page.getByTestId("integrations")).toContainText("SLACK_ALERT_WEBHOOK_URL")
})

test("webhook API: runs a flow and honours the idempotency key", async ({ request }) => {
  const key = `pw-${Date.now()}`
  const lead = { name: "Test Lead", email: `lead-${Date.now()}@example.com`, phone: "+1 (312) 555-0100", company: "Test Co", budget: 3000 }
  const first = await request.post("/api/hooks/website-enquiry", { data: lead, headers: { "Idempotency-Key": key } })
  expect(first.status()).toBe(200)
  const a = await first.json()
  expect(a.status).toBe("success")
  expect(a.steps).toHaveLength(6)
  const second = await request.post("/api/hooks/website-enquiry", { data: lead, headers: { "Idempotency-Key": key } })
  const b = await second.json()
  expect(b.status).toBe("duplicate")
  expect(b.duplicateOf).toBe(a.id)
  const bad = await request.post("/api/hooks/website-enquiry", { data: { name: "x" } })
  expect(bad.status()).toBe(400)
})

test("unknown pages return 404", async ({ page }) => {
  const res = await page.goto("/no-such-page")
  expect(res?.status()).toBe(404)
})
