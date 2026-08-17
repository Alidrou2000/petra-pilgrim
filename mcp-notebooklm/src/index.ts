import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { notebookLmSession } from "./browser.js";
import { registerTools } from "./tools.js";

const server = new McpServer({ name: "notebooklm", version: "0.1.0" });
registerTools(server);

async function shutdown() {
  await notebookLmSession.close();
  process.exit(0);
}
process.on("SIGINT", shutdown);
process.on("SIGTERM", shutdown);

const transport = new StdioServerTransport();
await server.connect(transport);
