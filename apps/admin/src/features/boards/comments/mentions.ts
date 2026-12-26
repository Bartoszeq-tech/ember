import { splitMentions } from "@ember/contracts";
import type { BoardMemberSummary } from "../content/use-board-data";

// People who can be mentioned, by lowercase username
export type Mentionable = ReadonlyMap<string, { name: string; me: boolean }>;

export function mentionable(members: BoardMemberSummary[], meId: string): Mentionable {
  return new Map(members.flatMap((member) => (member.username ? [[member.username.toLowerCase(), { name: member.name, me: member.id === meId }]] : [])));
}

// The parts of the rendered text's tree (hast) this touches
type Node = { type: string; tagName?: string; value?: string; properties?: Record<string, unknown>; children?: Node[] };

const SKIP = new Set(["a", "code", "pre"]);

function highlight(node: Node, people: Mentionable) {
  if (!node.children || SKIP.has(node.tagName ?? "")) return;
  node.children = node.children.flatMap((child) => {
    if (child.type !== "text" || !child.value) {
      highlight(child, people);
      return [child];
    }
    return splitMentions(child.value, people).map(({ text, username }): Node => {
      const person = username ? people.get(username) : undefined;
      if (!person) return { type: "text", value: text };
      return {
        type: "element",
        tagName: "span",
        properties: {
          title: person.name,
          className: person.me ? "rounded bg-primary px-0.5 font-medium text-primary-foreground" : "rounded bg-primary/10 px-0.5 font-medium text-primary",
        },
        children: [{ type: "text", value: text }],
      };
    });
  });
}

// Rehype plugin that marks @username of the given people, for <Markdown rehypePlugins>
export function rehypeMentions(people: Mentionable) {
  return (tree: Node) => highlight(tree, people);
}
