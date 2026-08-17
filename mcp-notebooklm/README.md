# mcp-notebooklm

خادم MCP (غير رسمي) يربط Claude بـ NotebookLM من غوغل. بما إنو NotebookLM ما عندها API رسمي عام، هالخادم بيشغّل متصفح Chromium بالخلفية (عبر Playwright) وبيتحكم بواجهة NotebookLM نفسها بحساب Google تبعك. لازم تسجل دخول مرة وحدة يدويًا (`npm run login`)، وبعدين Claude بيقدر يفتح نوتبوكات، يضيف مصادر، ويسأل أسئلة عن طريق أدوات MCP.

**تنبيه:** هاد الأسلوب بيعتمد على أتمتة واجهة الويب لأنو ما في API رسمي لحسابات NotebookLM العادية (غير المؤسسية). هاد يعني إنو ممكن ينكسر إذا غيّرت غوغل الواجهة، وتقنيًا هو خارج شروط الاستخدام الرسمية لـ Google، فاستخدمه على مسؤوليتك وبحساب تبعك الشخصي فقط.

## Why this exists (and its limits)

NotebookLM has no public, documented API for consumer Google accounts. This
package works around that by automating the real web app with
[Playwright](https://playwright.dev/), using your own logged-in Google
session. That makes it:

- **Unofficial and fragile.** If Google changes NotebookLM's UI, the
  locators in `src/notebooklm.ts` can stop matching until someone updates
  them. Every failed page action drops a screenshot + the page URL into
  `NOTEBOOKLM_DEBUG_DIR` (default `~/.notebooklm-mcp/debug/`) to make that
  easy to diagnose.
- **A ToS gray area.** Automating a logged-in Google web session is outside
  NotebookLM's intended usage. Use it against your own account, understand
  the risk, and don't run it at any scale that looks like abuse.
- **Not the enterprise API.** If you have Google Cloud + NotebookLM
  Enterprise, the officially supported route is the Vertex AI / Discovery
  Engine API instead — this project is for regular consumer NotebookLM.

## Setup

```bash
cd mcp-notebooklm
npm install
npm run playwright:install   # downloads the Chromium build Playwright drives
npm run login                # opens a real browser window — sign in by hand
```

`npm run login` waits for you to complete Google sign-in (including 2FA) in
a visible browser window, then saves the session to
`~/.notebooklm-mcp/auth.json` (overridable via `NOTEBOOKLM_AUTH_FILE`). That
file is a session credential — it's git-ignored and should never be
committed or shared. Re-run `npm run login` whenever the saved session
expires (tools will fail with a clear "not logged in" error when that
happens).

Build and run the server directly to sanity-check it starts:

```bash
npm run build
npm start
```

## Wiring it into Claude

**Claude Code** — add to your MCP config (e.g. `.mcp.json` or via
`claude mcp add`):

```json
{
  "mcpServers": {
    "notebooklm": {
      "command": "node",
      "args": ["/absolute/path/to/mcp-notebooklm/dist/src/index.js"]
    }
  }
}
```

**Claude Desktop** — add the same block to
`claude_desktop_config.json`. Run `npm run build` first so
`dist/src/index.js` exists, then restart Claude.

## Environment variables

| Variable                       | Default                         | Purpose                                   |
| ------------------------------- | -------------------------------- | ------------------------------------------ |
| `NOTEBOOKLM_AUTH_FILE`          | `~/.notebooklm-mcp/auth.json`    | Saved Google session (from `npm run login`) |
| `NOTEBOOKLM_HEADLESS`           | `true`                           | Set `false` to watch the browser while debugging |
| `NOTEBOOKLM_TIMEOUT_MS`         | `30000`                          | Default Playwright action/navigation timeout |
| `NOTEBOOKLM_ANSWER_TIMEOUT_MS`  | `120000`                         | Max time to wait for a chat answer to finish streaming |
| `NOTEBOOKLM_DEBUG_DIR`          | `~/.notebooklm-mcp/debug/`       | Where failure screenshots/logs are written |

## Tools exposed

| Tool                       | Description                                              |
| --------------------------- | ---------------------------------------------------------- |
| `notebooklm_list_notebooks` | List all notebooks in the account                          |
| `notebooklm_create_notebook`| Create a new notebook (optional title)                     |
| `notebooklm_add_source`     | Add a source: pasted text, a website URL, or a YouTube link|
| `notebooklm_list_sources`   | List sources attached to a notebook                         |
| `notebooklm_delete_source`  | Remove a source by (partial) title match                    |
| `notebooklm_ask`            | Ask a question in a notebook's chat, grounded in its sources|

Every tool accepts a `notebook` reference that can be a full URL, a bare
notebook id, or a substring of the notebook's title.

## If a tool starts failing

Google ships NotebookLM UI changes without notice, and the locators here
are best-effort (role/text based, not brittle CSS paths, but still tied to
today's UI). If a tool call errors out:

1. Check `NOTEBOOKLM_DEBUG_DIR` for the screenshot + URL captured at the
   moment of failure.
2. Run with `NOTEBOOKLM_HEADLESS=false npm run dev` and reproduce the call
   interactively to see exactly what changed.
3. Patch the relevant locator in `src/notebooklm.ts` — they're grouped by
   function (`listNotebooks`, `createNotebook`, `addSource`, `ask`, etc.)
   so the fix is usually a one-line change.
