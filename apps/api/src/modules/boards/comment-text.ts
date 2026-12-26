// A comment's Markdown as one short line of text, for emails and the activity log
export function commentExcerpt(markdown: string, max = 200) {
  const plain = markdown
    .replace(/!\[[^\]]*\]\([^)]*\)/g, "[image]")
    .replace(/\[([^\]]+)\]\([^)]*\)/g, "$1")
    .replace(/^\s*(#{1,6}|>|[-*]( \[[ x]\])?)\s+/gm, "")
    .replace(/\*\*|~~|`+/g, "")
    .replace(/\s+/g, " ")
    .trim();
  return plain.length > max ? `${plain.slice(0, max).trimEnd()}…` : plain;
}
