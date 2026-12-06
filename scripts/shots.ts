/**
 * Screenshots (light and dark), walkthrough video and cover images.
 *   BASE_URL=https://formwire-automation.vercel.app pnpm shots
 *   pnpm shots compose
 */
import { chromium, type Browser, type BrowserContext, type Page } from "@playwright/test"
import { mkdir, readdir, rename, rm, copyFile } from "node:fs/promises"
import path from "node:path"
import { pathToFileURL } from "node:url"
import { execFileSync } from "node:child_process"

const BASE = process.env.BASE_URL ?? "http://localhost:3500"
const ROOT = process.cwd()
const OUT = path.join(ROOT, "screenshots")
const UPWORK = path.join(ROOT, "upwork")
const RETRIED_RUN = "run_s04"

async function go(page: Page, url: string) {
  for (let i = 1; ; i++) {
    try {
      await page.goto("about:blank")
      await page.goto(url, { waitUntil: "domcontentloaded", timeout: 60_000 })
      return
    } catch (e) {
      if (i >= 3) throw e
      await page.waitForTimeout(1500)
    }
  }
}
async function prep(page: Page) {
  await page.waitForLoadState("networkidle", { timeout: 30_000 }).catch(() => {})
  await page.addStyleTag({ content: "nextjs-portal{display:none!important} *{caret-color:transparent!important}" })
  await page.evaluate(() => document.fonts.ready)
  await page.waitForTimeout(700)
}
const shot = async (page: Page, name: string, full = false) => {
  await page.screenshot({ path: path.join(OUT, `${name}.png`), fullPage: full })
  console.log("  ✓", name)
}
async function midflight(page: Page) {
  await page.getByTestId("scenario-flaky").click()
  await page.getByTestId("test-run").click()
  await page.getByTestId("node-c1").and(page.locator('[data-status="retrying"]')).waitFor({ timeout: 20_000 })
  await page.waitForTimeout(260)
}
const hideToasts = (page: Page) => page.addStyleTag({ content: "[data-scope=toast]{display:none!important}" })

async function desktop(browser: Browser, scheme: "light" | "dark") {
  console.log(`desktop ${scheme}`)
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 2, colorScheme: scheme, reducedMotion: "no-preference" })
  const page = await ctx.newPage()
  const sfx = scheme === "dark" ? "-dark" : ""
  await go(page, BASE + "/")
  await prep(page)
  await page.waitForTimeout(3600) // let the hero log finish printing
  await shot(page, `desktop-landing${sfx}`)
  if (!sfx) await shot(page, "desktop-landing-full", true)

  await go(page, BASE + "/app")
  await prep(page)
  await shot(page, `desktop-canvas${sfx}`)
  await midflight(page)
  await shot(page, `desktop-run-midflight${sfx}`)
  if (sfx) {
    await page.getByTestId("canvas").screenshot({ path: path.join(OUT, "detail-canvas-dark.png") })
    console.log("  ✓ detail-canvas-dark")
  }
  await page.getByTestId("view-last-run").waitFor({ timeout: 20_000 })
  await hideToasts(page)

  for (const [name, url] of [["runs", "/app/runs"], ["run-detail", `/app/runs/${RETRIED_RUN}`], ["leads", "/app/leads"], ["integrations", "/app/integrations"]] as const) {
    if (sfx && name !== "run-detail") continue
    await go(page, BASE + url)
    await prep(page)
    await hideToasts(page)
    await shot(page, `desktop-${name}${sfx}`)
  }
  await ctx.close()
}

async function mobileCtx(browser: Browser, scheme: "light" | "dark", video?: string): Promise<BrowserContext> {
  return browser.newContext({
    viewport: { width: 390, height: 844 }, deviceScaleFactor: video ? 2 : 3, isMobile: true, hasTouch: true, colorScheme: scheme,
    userAgent: "Mozilla/5.0 (iPhone; CPU iPhone OS 18_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/18.0 Mobile/15E148 Safari/604.1",
    ...(video ? { recordVideo: { dir: video, size: { width: 780, height: 1688 } } } : {}),
  })
}

async function mobile(browser: Browser) {
  console.log("mobile")
  for (const scheme of ["light", "dark"] as const) {
    const ctx = await mobileCtx(browser, scheme)
    const page = await ctx.newPage()
    const sfx = scheme === "dark" ? "-dark" : ""
    await go(page, BASE + "/app")
    await prep(page)
    await shot(page, `mobile-canvas${sfx}`)
    if (!sfx) {
      await midflight(page)
      await shot(page, "mobile-run-midflight")
      await page.getByTestId("view-last-run").waitFor({ timeout: 20_000 })
      await hideToasts(page)
      for (const [name, url] of [["landing", "/"], ["run-detail", `/app/runs/${RETRIED_RUN}`], ["runs", "/app/runs"], ["leads", "/app/leads"]] as const) {
        await go(page, BASE + url)
        await prep(page)
        if (name === "landing") await page.waitForTimeout(3600)
        await hideToasts(page)
        await shot(page, `mobile-${name}`)
      }
    }
    await ctx.close()
  }
}

async function video(browser: Browser) {
  console.log("video")
  for (const u of ["/", "/app", "/app/runs", `/app/runs/${RETRIED_RUN}`, "/app/leads"]) await fetch(BASE + u).catch(() => {})
  const dir = path.join(OUT, "_video")
  await rm(dir, { recursive: true, force: true })
  const ctx = await mobileCtx(browser, "light", dir)
  const page = await ctx.newPage()
  const pause = (ms: number) => page.waitForTimeout(ms)
  const smooth = (y: number) => page.evaluate((top) => window.scrollTo({ top, behavior: "smooth" }), y)
  await page.goto(BASE + "/", { waitUntil: "load" })
  await pause(3200)
  await smooth(700)
  await pause(1400)
  await page.goto(BASE + "/app", { waitUntil: "load" })
  await pause(1600)
  await page.getByTestId("scenario-flaky").tap()
  await pause(600)
  await page.getByTestId("test-run").tap()
  await page.getByTestId("view-last-run").waitFor({ timeout: 30_000 })
  await pause(900)
  await smooth(420)
  await pause(1500)
  await page.getByTestId("view-last-run").tap()
  await page.getByTestId("run-detail").waitFor()
  await pause(1500)
  await smooth(380)
  await pause(1800)
  await page.goto(BASE + "/app/leads", { waitUntil: "load" })
  await pause(2200)
  await ctx.close()
  const file = (await readdir(dir)).find((f) => f.endsWith(".webm"))
  if (file) await rename(path.join(dir, file), path.join(OUT, "walkthrough.webm"))
  await rm(dir, { recursive: true, force: true })
  console.log("  ✓ walkthrough.webm")
  fitVideo(path.join(OUT, "walkthrough.webm"), 28)
  try {
    execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-i", path.join(OUT, "walkthrough.webm"), "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "20", "-movflags", "+faststart", path.join(OUT, "walkthrough.mp4")])
    console.log("  ✓ walkthrough.mp4")
  } catch {
    console.log("  - ffmpeg not found, skipped mp4")
  }
}

/** Live network time can push the recording past 30s; speed it up evenly to fit. */
function fitVideo(file: string, maxSeconds: number) {
  try {
    const d = Number(execFileSync("ffprobe", ["-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", file]).toString().trim())
    if (!(d > maxSeconds)) return
    const tmp = file.replace(/\.webm$/, ".fit.webm")
    execFileSync("ffmpeg", ["-y", "-loglevel", "error", "-i", file, "-filter:v", `setpts=PTS*${(maxSeconds / d).toFixed(4)}`, "-an", "-c:v", "libvpx-vp9", "-b:v", "0", "-crf", "34", "-row-mt", "1", tmp])
    execFileSync("mv", [tmp, file])
    console.log(`  ✓ walkthrough sped up ${d.toFixed(1)}s → ${maxSeconds}s`)
  } catch {
    console.log("  - ffmpeg/ffprobe not found, video length not adjusted")
  }
}

async function compose(browser: Browser) {
  console.log("compose")
  const html = pathToFileURL(path.join(ROOT, "scripts", "cover.html")).href
  const jobs: { mode: string; out: string; w: number; h: number; q?: Record<string, string> }[] = [
    { mode: "cover", out: path.join(OUT, "cover.png"), w: 1600, h: 1200 },
    { mode: "fiverr", out: path.join(OUT, "fiverr.png"), w: 1280, h: 769 },
    { mode: "og", out: path.join(ROOT, "public", "og.png"), w: 1200, h: 630 },
    { mode: "dribbble", out: path.join(OUT, "dribbble.png"), w: 1600, h: 1200 },
    { mode: "frame", out: path.join(UPWORK, "02-flow-builder.png"), w: 1600, h: 1200, q: { shot: "desktop-canvas", tag: "builder", title: "A visual flow builder", sub: "Drag triggers, filters, CRM, WhatsApp, email, delay, webhook and Slack steps onto a canvas and wire them up." } },
    { mode: "frame", out: path.join(UPWORK, "03-test-run.png"), w: 1600, h: 1200, q: { shot: "desktop-run-midflight-dark", tag: "test run", title: "Watch a run, retries and all", sub: "Test runs stream from a real Node executor. Here the CRM times out and retries with backoff." } },
    { mode: "frame", out: path.join(UPWORK, "04-run-log.png"), w: 1600, h: 1200, q: { shot: "desktop-run-detail", tag: "run log", title: "Every step, timed and logged", sub: "Attempts, errors, inputs and outputs for each step, plus the idempotency key that stops duplicates." } },
    { mode: "phones", out: path.join(UPWORK, "05-mobile.png"), w: 1600, h: 1200, q: { shots: "mobile-canvas,mobile-run-midflight,mobile-run-detail", tag: "mobile", title: "Built for the phone, too", sub: "The flow turns vertical on small screens, with a readable step list and live statuses." } },
    { mode: "frame", out: path.join(UPWORK, "06-leads-and-runs.png"), w: 1600, h: 1200, q: { shot: "desktop-runs", tag: "runs", title: "Runs, failures and synced leads", sub: "A run history with retries and failures, and every lead that reached the CRM." } },
  ]
  for (const j of jobs) {
    const ctx = await browser.newContext({ viewport: { width: j.w, height: j.h }, deviceScaleFactor: 1 })
    const page = await ctx.newPage()
    await page.goto(`${html}?${new URLSearchParams({ mode: j.mode, ...(j.q ?? {}) })}`)
    await page.evaluate(() => document.fonts.ready)
    await page.waitForFunction(() => [...document.images].every((i) => i.complete))
    await page.waitForTimeout(400)
    await page.screenshot({ path: j.out })
    await ctx.close()
    console.log("  ✓", path.relative(ROOT, j.out))
  }
  await copyFile(path.join(OUT, "cover.png"), path.join(UPWORK, "01-cover.png"))
}

async function main() {
  const only = process.argv[2]
  const browser = await chromium.launch()
  await mkdir(OUT, { recursive: true })
  await mkdir(UPWORK, { recursive: true })
  if (!only || only === "screens") {
    await desktop(browser, "light")
    await desktop(browser, "dark")
    await mobile(browser)
  }
  if (!only || only === "video") await video(browser)
  if (!only || only === "compose") await compose(browser)
  await browser.close()
}
main().catch((e) => {
  console.error(e)
  process.exit(1)
})
