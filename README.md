# markdowntoc-mcp

[![npm](https://img.shields.io/npm/v/@mukundakatta/markdowntoc-mcp.svg)](https://www.npmjs.com/package/@mukundakatta/markdowntoc-mcp)
[![mcp](https://img.shields.io/badge/protocol-MCP-blue.svg)](https://modelcontextprotocol.io)

MCP server: generate a table of contents from Markdown headings. Skips
headings inside fenced code blocks. Uses GitHub-style slug anchors with
duplicate-slug disambiguation (`-1`, `-2`, …).

## Tool

### `toc`

```json
{ "markdown": "# Intro\n## Setup\n## Usage", "max_level": 3 }
```

→

```json
{
  "headings": [
    { "level": 1, "text": "Intro", "slug": "intro" },
    { "level": 2, "text": "Setup", "slug": "setup" },
    { "level": 2, "text": "Usage", "slug": "usage" }
  ],
  "toc": "- [Intro](#intro)\n  - [Setup](#setup)\n  - [Usage](#usage)"
}
```

## Configure

```json
{ "mcpServers": { "markdowntoc": { "command": "npx", "args": ["-y", "@mukundakatta/markdowntoc-mcp"] } } }
```

## License

MIT.
