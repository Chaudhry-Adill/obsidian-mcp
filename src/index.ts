#!/usr/bin/env node
import { McpServer } from "@modelcontextprotocol/sdk/server/mcp.js";
import { StdioServerTransport } from "@modelcontextprotocol/sdk/server/stdio.js";
import { execFile } from "node:child_process";
import { promisify } from "node:util";
import { z } from "zod";
import { validateArg } from "./validation.js";

const execFileP = promisify(execFile);

const OBSIDIAN_BIN = process.env.OBSIDIAN_BIN || "obsidian";
const MAX_BUFFER = 10 * 1024 * 1024;

async function run(args: string[]): Promise<string> {
  try {
    const { stdout, stderr } = await execFileP(OBSIDIAN_BIN, args, {
      maxBuffer: MAX_BUFFER,
      windowsHide: true,
    });
    const out = stdout?.toString() ?? "";
    const err = stderr?.toString() ?? "";
    return err ? `${out}${out ? "\n" : ""}[stderr]\n${err}` : out;
  } catch (e) {
    const err = e as NodeJS.ErrnoException & { stdout?: Buffer; stderr?: Buffer };
    if (err.code === "ENOENT") {
      throw new Error(
        `Could not find the '${OBSIDIAN_BIN}' binary on PATH. ` +
          `Install Obsidian, enable "Command line interface" in Settings → General, ` +
          `then click "Register" to add it to PATH. Set OBSIDIAN_BIN env var to override.`
      );
    }
    const stderr = err.stderr?.toString() ?? "";
    const stdout = err.stdout?.toString() ?? "";
    const detail = stderr || stdout || err.message;
    throw new Error(`obsidian CLI failed: ${detail.trim()}`);
  }
}

function ok(text: string) {
  return {
    content: [{ type: "text" as const, text: text.trim() || "(no output)" }],
  };
}

const server = new McpServer({
  name: "obsidian-mcp",
  version: "0.1.0",
});

// ---------- Vault tools ----------

server.registerTool(
  "search",
  {
    title: "Search vault",
    description:
      "Full-text search the active Obsidian vault. Returns JSON. Supports Obsidian search operators (e.g. 'tag:foo path:bar').",
    inputSchema: {
      query: z.string().describe("Search query"),
      vault: z.string().optional().describe("Vault name (defaults to active vault)"),
    },
  },
  async ({ query, vault }) => {
    const args = ["search", `query=${validateArg(query, "query")}`, "format=json"];
    if (vault) args.push(`vault=${validateArg(vault, "vault")}`);
    return ok(await run(args));
  },
);

server.registerTool(
  "read_current",
  {
    title: "Read current file",
    description: "Read the contents of the file currently open in Obsidian.",
    inputSchema: {},
  },
  async () => ok(await run(["read"])),
);

server.registerTool(
  "create_note",
  {
    title: "Create note",
    description: "Create a new note, optionally from a template.",
    inputSchema: {
      name: z.string().describe("Note name (without .md extension)"),
      template: z.string().optional().describe("Template name to use"),
    },
  },
  async ({ name, template }) => {
    const args = ["create", `name=${validateArg(name, "name")}`];
    if (template) args.push(`template=${validateArg(template, "template")}`);
    return ok(await run(args));
  },
);

server.registerTool(
  "daily",
  {
    title: "Open daily note",
    description: "Open today's daily note in Obsidian.",
    inputSchema: {},
  },
  async () => ok(await run(["daily"])),
);

server.registerTool(
  "daily_append",
  {
    title: "Append to daily note",
    description: "Append markdown content to today's daily note.",
    inputSchema: {
      content: z.string().describe("Markdown content to append"),
    },
  },
  async ({ content }) => ok(await run(["daily:append", `content=${validateArg(content, "content")}`])),
);

server.registerTool(
  "list_files",
  {
    title: "List files",
    description: "List files in the vault, sorted and limited.",
    inputSchema: {
      sort: z
        .enum(["modified", "created", "name"])
        .optional()
        .describe("Sort order, default 'modified'"),
      limit: z
        .number()
        .int()
        .positive()
        .optional()
        .describe("Maximum number of results, default 10"),
    },
  },
  async ({ sort = "modified", limit = 10 }) =>
    ok(await run(["files", `sort=${sort}`, `limit=${limit}`])),
);

server.registerTool(
  "tags",
  {
    title: "Tag counts",
    description: "List all tags in the vault with usage counts.",
    inputSchema: {},
  },
  async () => ok(await run(["tags", "counts"])),
);

server.registerTool(
  "tasks_daily",
  {
    title: "Daily note tasks",
    description: "List tasks from today's daily note.",
    inputSchema: {},
  },
  async () => ok(await run(["tasks", "daily"])),
);

server.registerTool(
  "unresolved_links",
  {
    title: "Unresolved links",
    description: "List links pointing to non-existent notes.",
    inputSchema: {},
  },
  async () => ok(await run(["unresolved"])),
);

server.registerTool(
  "diff",
  {
    title: "Diff file versions",
    description: "Compare two versions of a file from Obsidian's local history.",
    inputSchema: {
      file: z.string().describe("Path to file in the vault"),
      from: z.number().int().describe("From version index"),
      to: z.number().int().describe("To version index"),
    },
  },
  async ({ file, from, to }) =>
    ok(await run(["diff", `file=${validateArg(file, "file")}`, `from=${from}`, `to=${to}`])),
);

// ---------- Developer tools ----------

server.registerTool(
  "eval_js",
  {
    title: "Evaluate JavaScript",
    description:
      "Execute JavaScript inside the running Obsidian app. Powerful — can mutate vault state. Use only when no other tool fits.",
    inputSchema: {
      code: z.string().describe("JavaScript code to execute"),
    },
  },
  async ({ code }) => ok(await run(["eval", validateArg(code, "code")])),
);

server.registerTool(
  "open_devtools",
  {
    title: "Open DevTools",
    description: "Open Obsidian's developer tools window.",
    inputSchema: {},
  },
  async () => ok(await run(["devtools"])),
);

server.registerTool(
  "dev_screenshot",
  {
    title: "Capture screenshot",
    description: "Save a screenshot of the Obsidian window to the given file path.",
    inputSchema: {
      file: z.string().describe("Output file path (e.g. ./screenshot.png)"),
    },
  },
  async ({ file }) => ok(await run(["dev:screenshot", `file=${validateArg(file, "file")}`])),
);

server.registerTool(
  "dev_errors",
  {
    title: "Recent JS errors",
    description: "Show recent JavaScript errors from the Obsidian app.",
    inputSchema: {},
  },
  async () => ok(await run(["dev:errors"])),
);

server.registerTool(
  "dev_css",
  {
    title: "Inspect CSS",
    description: "Inspect computed CSS for elements matching a selector.",
    inputSchema: {
      selector: z.string().describe("CSS selector"),
    },
  },
  async ({ selector }) =>
    ok(await run(["dev:css", `selector=${validateArg(selector, "selector")}`])),
);

server.registerTool(
  "dev_dom",
  {
    title: "Query DOM",
    description: "Query DOM elements matching a CSS selector.",
    inputSchema: {
      selector: z.string().describe("CSS selector"),
    },
  },
  async ({ selector }) =>
    ok(await run(["dev:dom", `selector=${validateArg(selector, "selector")}`])),
);

server.registerTool(
  "plugin_reload",
  {
    title: "Reload plugin",
    description: "Reload an Obsidian plugin by id (useful for plugin development).",
    inputSchema: {
      plugin: z.string().describe("Plugin id"),
    },
  },
  async ({ plugin }) => ok(await run(["plugin:reload", validateArg(plugin, "plugin")])),
);

// ---------- Escape hatch ----------

server.registerTool(
  "obsidian_run",
  {
    title: "Run arbitrary Obsidian command",
    description:
      "Run any Obsidian CLI command with raw args, e.g. ['help'] or ['search','query=foo']. Use when no named tool fits.",
    inputSchema: {
      args: z
        .array(z.string())
        .describe("Args after `obsidian`, e.g. ['search','query=foo','format=json']"),
    },
  },
  async ({ args }) => ok(await run(args.map((a, i) => validateArg(a, `args[${i}]`)))),
);

// ---------- Boot ----------

const transport = new StdioServerTransport();
await server.connect(transport);
