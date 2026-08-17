import fs from "node:fs";
import path from "node:path";
import { chromium, type Browser, type BrowserContext, type Page } from "playwright";
import { config } from "./config.js";

/** Thrown when there is no saved Google session yet, or it has expired. */
export class NotLoggedInError extends Error {
  constructor() {
    super(
      "No valid NotebookLM session found. Run `npm run login` in the mcp-notebooklm " +
        `folder (auth file: ${config.authFile}) and sign in with the Google account ` +
        "that owns your NotebookLM notebooks, then try again.",
    );
    this.name = "NotLoggedInError";
  }
}

/** Serializes async work onto a single queue so page actions never race each other. */
class TaskQueue {
  private tail: Promise<unknown> = Promise.resolve();

  run<T>(fn: () => Promise<T>): Promise<T> {
    const result = this.tail.then(fn, fn);
    this.tail = result.then(
      () => undefined,
      () => undefined,
    );
    return result;
  }
}

/**
 * Owns a single headless Chromium context + page for the lifetime of the MCP server
 * process, reused across tool calls and serialized through a queue (Playwright pages
 * are not safe for concurrent navigations from multiple callers at once).
 */
class NotebookLmSession {
  private browser: Browser | null = null;
  private context: BrowserContext | null = null;
  private page: Page | null = null;
  private readonly queue = new TaskQueue();

  private async ensurePage(): Promise<Page> {
    if (this.page && !this.page.isClosed()) return this.page;

    if (!fs.existsSync(config.authFile)) {
      throw new NotLoggedInError();
    }

    this.browser ??= await chromium.launch({ headless: config.headless });
    this.context ??= await this.browser.newContext({ storageState: config.authFile });
    this.context.setDefaultTimeout(config.timeoutMs);

    const page = await this.context.newPage();
    this.page = page;
    return page;
  }

  /** Runs `fn` against the shared page, queued behind any in-flight action. */
  async withPage<T>(fn: (page: Page) => Promise<T>): Promise<T> {
    return this.queue.run(async () => {
      const page = await this.ensurePage();
      try {
        return await fn(page);
      } catch (err) {
        await this.captureDebugState(page, err);
        throw err;
      }
    });
  }

  private async captureDebugState(page: Page, err: unknown): Promise<void> {
    try {
      fs.mkdirSync(config.debugDir, { recursive: true });
      const stamp = new Date().toISOString().replace(/[:.]/g, "-");
      const base = path.join(config.debugDir, stamp);
      await page.screenshot({ path: `${base}.png`, fullPage: true }).catch(() => undefined);
      const message = err instanceof Error ? err.stack ?? err.message : String(err);
      fs.writeFileSync(`${base}.txt`, `URL: ${page.url()}\n\n${message}`);
    } catch {
      // Debugging aid only — never let it mask the original error.
    }
  }

  async close(): Promise<void> {
    await this.page?.close().catch(() => undefined);
    await this.context?.close().catch(() => undefined);
    await this.browser?.close().catch(() => undefined);
    this.page = null;
    this.context = null;
    this.browser = null;
  }
}

export const notebookLmSession = new NotebookLmSession();
