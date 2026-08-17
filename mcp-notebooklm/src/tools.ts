import { z } from "zod";
import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { notebookLmSession } from "./browser.js";
import * as notebookLm from "./notebooklm.js";

function text(payload: unknown) {
  const value = typeof payload === "string" ? payload : JSON.stringify(payload, null, 2);
  return { content: [{ type: "text" as const, text: value }] };
}

function errorText(err: unknown) {
  const message = err instanceof Error ? err.message : String(err);
  return { content: [{ type: "text" as const, text: `Error: ${message}` }], isError: true };
}

export function registerTools(server: McpServer): void {
  server.tool(
    "notebooklm_list_notebooks",
    "List all notebooks in the signed-in Google account's NotebookLM.",
    {},
    async () => {
      try {
        const notebooks = await notebookLmSession.withPage((page) => notebookLm.listNotebooks(page));
        return text(notebooks);
      } catch (err) {
        return errorText(err);
      }
    },
  );

  server.tool(
    "notebooklm_create_notebook",
    "Create a new, empty NotebookLM notebook, optionally giving it a title.",
    { title: z.string().optional().describe("Title to give the new notebook") },
    async ({ title }) => {
      try {
        const notebook = await notebookLmSession.withPage((page) => notebookLm.createNotebook(page, title));
        return text(notebook);
      } catch (err) {
        return errorText(err);
      }
    },
  );

  server.tool(
    "notebooklm_add_source",
    "Add a source (pasted text, a website URL, or a YouTube link) to a notebook.",
    {
      notebook: z.string().describe("Notebook URL, id, or a substring of its title"),
      type: z.enum(["text", "url", "youtube"]).describe("Kind of source to add"),
      content: z.string().describe("The URL to add, or the raw text to paste, depending on type"),
      title: z.string().optional().describe("Optional display title for the source"),
    },
    async ({ notebook, type, content, title }) => {
      try {
        await notebookLmSession.withPage((page) =>
          notebookLm.addSource(page, notebook, { type, content, title }),
        );
        return text(`Source added to "${notebook}".`);
      } catch (err) {
        return errorText(err);
      }
    },
  );

  server.tool(
    "notebooklm_list_sources",
    "List the sources currently attached to a notebook.",
    { notebook: z.string().describe("Notebook URL, id, or a substring of its title") },
    async ({ notebook }) => {
      try {
        const sources = await notebookLmSession.withPage((page) => notebookLm.listSources(page, notebook));
        return text(sources);
      } catch (err) {
        return errorText(err);
      }
    },
  );

  server.tool(
    "notebooklm_delete_source",
    "Remove a source from a notebook by (partial) title match.",
    {
      notebook: z.string().describe("Notebook URL, id, or a substring of its title"),
      sourceTitle: z.string().describe("Title, or substring of the title, of the source to remove"),
    },
    async ({ notebook, sourceTitle }) => {
      try {
        await notebookLmSession.withPage((page) => notebookLm.deleteSource(page, notebook, sourceTitle));
        return text(`Removed source matching "${sourceTitle}" from "${notebook}".`);
      } catch (err) {
        return errorText(err);
      }
    },
  );

  server.tool(
    "notebooklm_ask",
    "Ask a question in a notebook's chat and return NotebookLM's grounded answer.",
    {
      notebook: z.string().describe("Notebook URL, id, or a substring of its title"),
      question: z.string().describe("The question to ask, grounded in the notebook's sources"),
    },
    async ({ notebook, question }) => {
      try {
        const answer = await notebookLmSession.withPage((page) => notebookLm.ask(page, notebook, question));
        return text(answer);
      } catch (err) {
        return errorText(err);
      }
    },
  );
}
