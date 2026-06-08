#!/usr/bin/env node
/**
 * markdown-toc MCP server. One tool: `toc`.
 *
 * Extracts ATX-style headings (`# heading`) from a Markdown document and
 * generates a nested bullet-list table of contents with GitHub-style slug
 * anchors. Heading levels inside fenced code blocks are ignored.
 */

import { Server } from '@modelcontextprotocol/sdk/server/index.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import {
  CallToolRequestSchema,
  ListToolsRequestSchema,
} from '@modelcontextprotocol/sdk/types.js';

const VERSION = '0.1.0';

export interface Heading {
  level: number;
  text: string;
  slug: string;
}

/** GitHub-style heading slug: lowercase, alphanumerics + hyphens. */
export function slugify(text: string): string {
  return text
    .toLowerCase()
    .replace(/[`*_~]/g, '')
    .replace(/[^\p{L}\p{N}\s-]/gu, '')
    .trim()
    .replace(/\s+/g, '-');
}

export function extractHeadings(markdown: string, maxLevel: number = 6): Heading[] {
  const lines = markdown.split('\n');
  const out: Heading[] = [];
  let inFence = false;
  const seen = new Map<string, number>();
  for (const line of lines) {
    if (/^\s*```/.test(line) || /^\s*~~~/.test(line)) {
      inFence = !inFence;
      continue;
    }
    if (inFence) continue;
    const m = line.match(/^(#{1,6})\s+(.+?)\s*#*\s*$/);
    if (!m) continue;
    const level = m[1].length;
    if (level > maxLevel) continue;
    const text = m[2].trim();
    const base = slugify(text);
    // GitHub-style disambiguation: the first occurrence keeps the base slug,
    // subsequent occurrences get `-N`. Crucially, a generated `-N` slug may
    // itself collide with a base slug elsewhere in the document (e.g. headings
    // "Foo", "Foo", "Foo 1" all map toward `foo-1`), so keep bumping N until
    // the candidate is genuinely unused.
    let n = seen.get(base) ?? 0;
    let slug = n === 0 ? base : `${base}-${n}`;
    while (seen.has(slug)) {
      n += 1;
      slug = `${base}-${n}`;
    }
    seen.set(base, n + 1);
    seen.set(slug, 1);
    out.push({ level, text, slug });
  }
  return out;
}

export function renderToc(headings: Heading[], minLevel: number = 1): string {
  if (headings.length === 0) return '';
  const base = Math.max(minLevel, Math.min(...headings.map((h) => h.level)));
  return headings
    .filter((h) => h.level >= base)
    .map((h) => `${'  '.repeat(h.level - base)}- [${h.text}](#${h.slug})`)
    .join('\n');
}

const server = new Server({ name: 'markdown-toc', version: VERSION }, { capabilities: { tools: {} } });

const TOOLS = [
  {
    name: 'toc',
    description:
      'Extract Markdown headings and emit a nested bullet-list TOC with GitHub-style slug anchors.',
    inputSchema: {
      type: 'object',
      properties: {
        markdown: { type: 'string' },
        max_level: { type: 'integer', default: 6, minimum: 1, maximum: 6 },
        min_level: { type: 'integer', default: 1, minimum: 1, maximum: 6 },
      },
      required: ['markdown'],
    },
  },
] as const;

server.setRequestHandler(ListToolsRequestSchema, async () => ({ tools: TOOLS }));

server.setRequestHandler(CallToolRequestSchema, async (req) => {
  const { name, arguments: args } = req.params;
  try {
    if (name !== 'toc') return errorResult('unknown tool: ' + name);
    const a = args as unknown as { markdown: string; max_level?: number; min_level?: number };
    const headings = extractHeadings(a.markdown, a.max_level ?? 6);
    return jsonResult({
      headings,
      toc: renderToc(headings, a.min_level ?? 1),
    });
  } catch (err) {
    return errorResult('toc failed: ' + (err as Error).message);
  }
});

function jsonResult(value: unknown) {
  return { content: [{ type: 'text', text: JSON.stringify(value, null, 2) }] };
}
function errorResult(message: string) {
  return { isError: true, content: [{ type: 'text', text: message }] };
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const transport = new StdioServerTransport();
  await server.connect(transport);
  process.stderr.write(`markdown-toc MCP server v${VERSION} ready on stdio\n`);
}
