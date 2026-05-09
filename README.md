# obsidian-mcp

A Model Context Protocol (MCP) server that wraps the [Obsidian](https://obsidian.md) command-line interface, allowing MCP clients to search, read, create, and manage notes programmatically.

## Prerequisites

- [Obsidian](https://obsidian.md) installed
- The **Command line interface** option enabled in Obsidian settings (Settings → General → Advanced → Command line interface)
- Click **Register** in Obsidian to add the `obsidian` binary to your PATH
- Node.js 18 or later

## Installation

```bash
npm install
npm run build
```

## Configuration

Set the `OBSIDIAN_BIN` environment variable if the `obsidian` binary is not on your PATH:

```bash
export OBSIDIAN_BIN=/Applications/Obsidian.app/Contents/MacOS/Obsidian
```

## Usage

Add the server to your MCP client configuration (e.g., Claude Desktop, Cline, etc.):

```json
{
  "mcpServers": {
    "obsidian": {
      "command": "node",
      "args": ["/path/to/obsidian-mcp/dist/index.js"]
    }
  }
}
```

## Available Tools

### Vault Tools

| Tool | Description |
|------|-------------|
| `search` | Full-text search the active vault |
| `read_current` | Read the currently open file |
| `create_note` | Create a new note (optionally from a template) |
| `daily` | Open today's daily note |
| `daily_append` | Append markdown to today's daily note |
| `list_files` | List files sorted by modified/created/name |
| `tags` | List all tags with usage counts |
| `tasks_daily` | List tasks from today's daily note |
| `unresolved_links` | List links pointing to non-existent notes |
| `diff` | Compare two versions of a file from local history |

### Developer Tools

| Tool | Description |
|------|-------------|
| `eval_js` | Execute JavaScript inside Obsidian |
| `open_devtools` | Open Obsidian's developer tools |
| `dev_screenshot` | Capture a screenshot of the Obsidian window |
| `dev_errors` | Show recent JavaScript errors |
| `dev_css` | Inspect computed CSS for a selector |
| `dev_dom` | Query DOM elements matching a selector |
| `plugin_reload` | Reload an Obsidian plugin by ID |

### Escape Hatch

| Tool | Description |
|------|-------------|
| `obsidian_run` | Run any arbitrary Obsidian CLI command |

## Development

```bash
npm run dev      # Run with tsx
npm run build    # Compile TypeScript
npm test         # Run the test suite
```

## License

MIT
