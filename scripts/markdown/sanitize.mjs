// Cleanup for Markdown fetched from other repos (READMEs, governance docs).

import { fromMarkdown } from 'mdast-util-from-markdown';

const LEADING_HTML = /^\s*<div[\s\S]*?<\/div>\n*/i;
const BADGES =
  /^(\[!\[[^\]]*\](?:\[[^\]]*\]|\([^)]*\))\]\s*(?:\[[^\]]*\]|\([^)]*\))\s*)+$/gm;
const EXTRA_BLANK_LINES = /\n{3,}/g;
const BOILERPLATE = /^#{1,6}\s*(?:Contributing|License)\b.*$/im;
const RELATIVE_LINK =
  /(\]\(<?|\]:\s*<?)(?!<)(?![a-z][\w+.-]*:)(?!\/)(?!#)(?:\.{1,2}\/)?([^)\s>#]+)/g;

const walk = (node, visitor) => {
  visitor(node);
  if (node.children) {
    for (const child of node.children) walk(child, visitor);
  }
};

// Drop the leading <div> logo banner.
export const stripLeadingHtml = content => content.replace(LEADING_HTML, '');

// Drop badge-only lines.
export const stripBadges = content =>
  content.replace(BADGES, '').replace(EXTRA_BLANK_LINES, '\n\n');

// Cut the trailing Contributing/License sections (and anything after) off the end,
// preserving any reference definitions still used in the remaining content.
export const stripBoilerplate = content => {
  const match = content.match(BOILERPLATE);
  if (!match) return content;

  const cutoff = match.index;
  const body = content.slice(0, cutoff).trimEnd();
  const usedIds = new Set();
  const bodyDefIds = new Set();
  const tailDefs = [];

  walk(fromMarkdown(content), node => {
    const start = node.position?.start?.offset;
    const end = node.position?.end?.offset;
    if (start === undefined || end === undefined) return;

    if (
      start < cutoff &&
      (node.type === 'linkReference' || node.type === 'imageReference')
    ) {
      usedIds.add(node.identifier);
    } else if (node.type === 'definition') {
      if (start < cutoff) {
        bodyDefIds.add(node.identifier);
      } else {
        tailDefs.push({ id: node.identifier, raw: content.slice(start, end) });
      }
    }
  });

  const keptDefs = tailDefs
    .filter(({ id }) => usedIds.has(id) && !bodyDefIds.has(id))
    .map(({ raw }) => raw);

  return keptDefs.length ? `${body}\n\n${keptDefs.join('\n')}\n` : `${body}\n`;
};

// Rewrite relative links via resolve(); skips full URLs, root-relative and anchors.
export const rewriteRelativeLinks = (content, resolve) =>
  content.replace(RELATIVE_LINK, (match, prefix, target) => {
    const url = resolve(target);
    return url ? `${prefix}${url}` : match;
  });

const STEPS = [stripLeadingHtml, stripBadges, stripBoilerplate];

// Run the full cleanup pipeline.
const cleanupMarkdown = (content, resolve) => {
  const result = STEPS.reduce((acc, step) => step(acc), content);
  return resolve ? rewriteRelativeLinks(result, resolve) : result;
};

export default cleanupMarkdown;
