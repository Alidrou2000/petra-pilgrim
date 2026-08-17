import os from "node:os";
import path from "node:path";

const defaultStateDir = path.join(os.homedir(), ".notebooklm-mcp");

export const config = {
  /** Where the logged-in Google session (cookies/storage) is saved by `npm run login`. */
  authFile: process.env.NOTEBOOKLM_AUTH_FILE ?? path.join(defaultStateDir, "auth.json"),
  /** Run Chromium headless (default) or headed (for debugging: NOTEBOOKLM_HEADLESS=false). */
  headless: process.env.NOTEBOOKLM_HEADLESS !== "false",
  /** Default timeout for waits/navigations, in ms. */
  timeoutMs: Number(process.env.NOTEBOOKLM_TIMEOUT_MS ?? 30_000),
  /** How long to wait for a chat answer to finish streaming, in ms. */
  answerTimeoutMs: Number(process.env.NOTEBOOKLM_ANSWER_TIMEOUT_MS ?? 120_000),
  /** Screenshots are dropped here whenever a page action fails, to help fix selectors. */
  debugDir: process.env.NOTEBOOKLM_DEBUG_DIR ?? path.join(defaultStateDir, "debug"),
};

export const NOTEBOOKLM_URL = "https://notebooklm.google.com/";
