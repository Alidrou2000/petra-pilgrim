import fs from "node:fs";
import path from "node:path";
import { chromium } from "playwright";
import { config, NOTEBOOKLM_URL } from "../src/config.js";

/**
 * One-time (or occasional, once cookies expire) interactive login.
 *
 * Opens a real, visible Chromium window pointed at NotebookLM. You sign in
 * with the Google account that owns your notebooks — including any 2FA —
 * same as in a normal browser. Once the notebook list is visible, the
 * session's cookies/local storage are saved to disk so the headless MCP
 * server can reuse them without ever seeing your password.
 */
async function main() {
  fs.mkdirSync(path.dirname(config.authFile), { recursive: true });

  const browser = await chromium.launch({ headless: false });
  const context = await browser.newContext();
  const page = await context.newPage();

  console.log("Opening NotebookLM — sign in with your Google account in the browser window.");
  console.log("Waiting up to 10 minutes for the notebook list to load...");

  await page.goto(NOTEBOOKLM_URL, { waitUntil: "domcontentloaded" });

  await page
    .getByRole("button", { name: /create new|new notebook/i })
    .first()
    .waitFor({ state: "visible", timeout: 10 * 60_000 });

  await context.storageState({ path: config.authFile });
  console.log(`Session saved to ${config.authFile}`);

  await browser.close();
}

main().catch((err) => {
  console.error("Login failed:", err instanceof Error ? err.message : err);
  process.exit(1);
});
