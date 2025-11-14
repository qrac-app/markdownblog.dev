import type { Doc } from "../../../../convex/_generated/dataModel";

export function buildPostPrompt(post: Doc<"blogPosts">): string {
  const td = post.topicDescription ? `\nTopic: ${post.topicDescription}` : "";
  const tagsLine = "";
  return [
    `Write a blog post in ${post.language}.`,
    `Length: about ${post.lengthInWords} words.`,
    `Tone: ${post.toneOfVoice}.`,
    `Point of view: ${post.pointOfView}.`,
    td,
    `Use Google Search to gather up-to-date facts and cite sources inline when appropriate.`,
    `Title: ${post.title}.`,
    `Return clean Markdown only.`,
    tagsLine,
  ].filter(Boolean).join("\n");
}
