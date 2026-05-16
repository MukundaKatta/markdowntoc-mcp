import { strict as assert } from 'node:assert';
import { test } from 'node:test';

import { extractHeadings, renderToc, slugify } from '../src/server.js';

test('slugify produces GitHub-style anchors', () => {
  assert.equal(slugify('Hello World'), 'hello-world');
  assert.equal(slugify('What is `MCP`?'), 'what-is-mcp');
  assert.equal(slugify('Foo & Bar (v2)'), 'foo-bar-v2');
});

test('extracts headings with levels', () => {
  const md = '# A\n## B\n### C\nbody\n## D';
  const h = extractHeadings(md);
  assert.equal(h.length, 4);
  assert.deepEqual(h.map((x) => x.level), [1, 2, 3, 2]);
  assert.deepEqual(h.map((x) => x.text), ['A', 'B', 'C', 'D']);
});

test('skips headings inside fenced code blocks', () => {
  const md = '# A\n```\n# not a heading\n```\n## B';
  const h = extractHeadings(md);
  assert.equal(h.length, 2);
  assert.equal(h[0].text, 'A');
  assert.equal(h[1].text, 'B');
});

test('disambiguates duplicate slugs with -N suffix', () => {
  const md = '# Setup\n## Setup\n## Setup';
  const h = extractHeadings(md);
  assert.equal(h[0].slug, 'setup');
  assert.equal(h[1].slug, 'setup-1');
  assert.equal(h[2].slug, 'setup-2');
});

test('respects max_level', () => {
  const md = '# A\n## B\n### C\n#### D';
  const h = extractHeadings(md, 2);
  assert.equal(h.length, 2);
});

test('renderToc emits nested bullets', () => {
  const md = '# A\n## B\n### C\n## D';
  const headings = extractHeadings(md);
  const toc = renderToc(headings);
  const lines = toc.split('\n');
  assert.equal(lines[0], '- [A](#a)');
  assert.equal(lines[1], '  - [B](#b)');
  assert.equal(lines[2], '    - [C](#c)');
  assert.equal(lines[3], '  - [D](#d)');
});

test('empty markdown returns empty TOC', () => {
  assert.equal(renderToc(extractHeadings('')), '');
});
