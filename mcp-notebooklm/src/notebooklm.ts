import type { Page } from "playwright";
import { config, NOTEBOOKLM_URL } from "./config.js";
import { NotLoggedInError } from "./browser.js";

/**
 * NotebookLM has no public API — everything below drives the real web UI with
 * Playwright, targeting elements by ARIA role/visible text wherever possible
 * (more resilient to Google's frequent markup changes than CSS selectors).
 *
 * This is inherently best-effort: if Google ships a UI change, a locator here
 * can stop matching. When that happens a screenshot + the failing URL are
 * written to NOTEBOOKLM_DEBUG_DIR (see browser.ts) — use those to see what
 * changed and patch the relevant locator below.
 */

export interface NotebookSummary {
  title: string;
  url: string;
}

export interface SourceInput {
  /** "text" pastes raw text as a source; "url" adds a website/article link; "youtube" adds a video link. */
  type: "text" | "url" | "youtube";
  /** The URL (for type url/youtube) or the raw text content (for type text). */
  content: string;
  /** Optional display title, mainly useful for type "text". */
  title?: string;
}

async function assertLoggedIn(page: Page): Promise<void> {
  const url = page.url();
  if (url.includes("accounts.google.com")) {
    throw new NotLoggedInError();
  }
}

/** Navigates to the NotebookLM home/notebook list. */
export async function gotoHome(page: Page): Promise<void> {
  await page.goto(NOTEBOOKLM_URL, { waitUntil: "domcontentloaded" });
  await assertLoggedIn(page);
  // The notebook grid loads asynchronously; give it a moment to render before
  // callers start querying it. "New notebook" is present as soon as it does.
  await page
    .getByRole("button", { name: /create new|new notebook/i })
    .first()
    .waitFor({ state: "visible", timeout: config.timeoutMs })
    .catch(() => undefined);
}

export async function listNotebooks(page: Page): Promise<NotebookSummary[]> {
  await gotoHome(page);

  // Notebook cards render as links/buttons carrying the notebook title as
  // their accessible name and an href into /notebook/<id>.
  const links = page.locator('a[href*="/notebook/"]');
  const count = await links.count();

  const seen = new Map<string, NotebookSummary>();
  for (let i = 0; i < count; i++) {
    const link = links.nth(i);
    const href = await link.getAttribute("href");
    if (!href) continue;
    const url = new URL(href, NOTEBOOKLM_URL).toString();
    const title = (await link.innerText().catch(() => "")).trim().split("\n")[0] || "(untitled)";
    if (!seen.has(url)) seen.set(url, { title, url });
  }
  return [...seen.values()];
}

/** Resolves a notebook reference (a full URL, a notebook id, or a title substring) to its URL. */
export async function resolveNotebookUrl(page: Page, ref: string): Promise<string> {
  if (ref.startsWith("http")) return ref;
  if (/^[a-zA-Z0-9-]{10,}$/.test(ref)) {
    return new URL(`notebook/${ref}`, NOTEBOOKLM_URL).toString();
  }

  const notebooks = await listNotebooks(page);
  const match = notebooks.find((n) => n.title.toLowerCase().includes(ref.toLowerCase()));
  if (!match) {
    throw new Error(
      `No notebook found matching "${ref}". Known notebooks: ${notebooks.map((n) => n.title).join(", ") || "(none)"}`,
    );
  }
  return match.url;
}

/** Navigates into a specific notebook, given a URL/id/title reference. */
export async function openNotebook(page: Page, ref: string): Promise<void> {
  const url = await resolveNotebookUrl(page, ref);
  await page.goto(url, { waitUntil: "domcontentloaded" });
  await assertLoggedIn(page);
  await page.waitForTimeout(1000);
}

export async function createNotebook(page: Page, title?: string): Promise<NotebookSummary> {
  await gotoHome(page);

  await page
    .getByRole("button", { name: /create new|new notebook/i })
    .first()
    .click();

  // Creating a notebook navigates into it; wait for the URL to settle.
  await page.waitForURL(/\/notebook\/[a-zA-Z0-9-]+/, { timeout: config.timeoutMs });
  await assertLoggedIn(page);

  if (title) {
    await renameCurrentNotebook(page, title);
  }

  const finalTitle = title ?? (await page.title()).replace(/\s*-\s*NotebookLM$/, "").trim();
  return { title: finalTitle || "(untitled)", url: page.url() };
}

async function renameCurrentNotebook(page: Page, title: string): Promise<void> {
  const titleField = page.getByRole("textbox", { name: /notebook title|title/i }).first();
  if (await titleField.count()) {
    await titleField.click();
    await titleField.fill(title);
    await titleField.press("Enter");
    return;
  }
  // Fallback: an editable heading is a common pattern for these titles.
  const heading = page.getByRole("heading").first();
  await heading.click().catch(() => undefined);
  await page.keyboard.press("Control+A").catch(() => undefined);
  await page.keyboard.type(title).catch(() => undefined);
  await page.keyboard.press("Enter").catch(() => undefined);
}

export async function addSource(page: Page, notebookRef: string, source: SourceInput): Promise<void> {
  await openNotebook(page, notebookRef);

  await page.getByRole("button", { name: /add source/i }).first().click();

  if (source.type === "url" || source.type === "youtube") {
    await page.getByText(/website|link/i).first().click().catch(() => undefined);
    const urlBox = page.getByRole("textbox", { name: /url|link/i }).first();
    await urlBox.fill(source.content);
    await page.getByRole("button", { name: /insert|add|submit/i }).first().click();
  } else {
    await page.getByText(/paste(d)? text|copied text/i).first().click().catch(() => undefined);
    const textBox = page.getByRole("textbox").last();
    await textBox.fill(source.content);
    await page.getByRole("button", { name: /insert|add|submit/i }).first().click();
  }

  // Source ingestion happens async server-side; give it time to appear in the list.
  await page.waitForTimeout(2000);
}

export async function listSources(page: Page, notebookRef: string): Promise<string[]> {
  await openNotebook(page, notebookRef);

  const items = page.locator('[aria-label*="source" i] li, [class*="source-list" i] li');
  const count = await items.count();
  const titles: string[] = [];
  for (let i = 0; i < count; i++) {
    const text = (await items.nth(i).innerText().catch(() => "")).trim();
    if (text) titles.push(text.split("\n")[0]);
  }
  return titles;
}

export async function deleteSource(page: Page, notebookRef: string, sourceTitle: string): Promise<void> {
  await openNotebook(page, notebookRef);

  const row = page.locator("li", { hasText: sourceTitle }).first();
  await row.hover();
  const moreButton = row.getByRole("button", { name: /more|options/i }).first();
  await moreButton.click();
  await page.getByRole("menuitem", { name: /remove|delete/i }).first().click();
  await page.getByRole("button", { name: /remove|delete/i }).first().click().catch(() => undefined);
}

export async function ask(page: Page, notebookRef: string, question: string): Promise<string> {
  await openNotebook(page, notebookRef);

  const chatBox = page.getByRole("textbox", { name: /ask|query|message notebooklm/i }).first();
  await chatBox.click();
  await chatBox.fill(question);
  await chatBox.press("Enter");

  // Answers stream in; poll until the response text stops changing instead of
  // guessing a fixed delay, bounded by answerTimeoutMs.
  const responses = page.locator('[class*="chat-message" i], [class*="response" i]');
  const deadline = Date.now() + config.answerTimeoutMs;
  let last = "";
  let stableSince = Date.now();

  while (Date.now() < deadline) {
    await page.waitForTimeout(1000);
    const count = await responses.count();
    if (count === 0) continue;
    const current = (await responses.last().innerText().catch(() => "")).trim();
    if (current && current === last) {
      if (Date.now() - stableSince > 2000) return current;
    } else {
      last = current;
      stableSince = Date.now();
    }
  }

  if (!last) {
    throw new Error("Timed out waiting for a NotebookLM response (no text detected).");
  }
  return last;
}
