type PostContext = {
  company: { name: string; website?: string };
  project: { title: string; url?: string };
  blog: { title: string; description?: string };
  post: {
    title: string;
    topicDescription?: string;
    lengthInWords: number;
    toneOfVoice: string;
    pointOfView: string;
    targetAudience?: string;
    language: string;
    creativity: number;
    importantNotes?: string;
    includeTables: boolean;
    includeBulletPoints: boolean;
    includeQuotes: boolean;
    dontUseEmDashes: boolean;
    inlineSources: boolean;
  };
  keywords: string[];
  guidelines: Array<{ guidelineType: string; content: string; order: number }>;
  sources: Array<{ scope: "company" | "project" | "blog" | "post"; url: string; title?: string; description?: string; order: number }>;
  preferences: {
    language?: string;
    toneOfVoice?: string;
    pointOfView?: string;
    includeTables?: boolean;
    includeBulletPoints?: boolean;
    includeQuotes?: boolean;
    dontUseEmDashes?: boolean;
  };
};

export function buildPostPrompt(ctx: PostContext): string {
  const lines: string[] = [];
  lines.push(`Write a blog post in ${ctx.post.language}.`);
  lines.push(`Length: about ${ctx.post.lengthInWords} words.`);
  lines.push(`Tone: ${ctx.post.toneOfVoice}.`);
  lines.push(`Point of view: ${ctx.post.pointOfView}.`);
  if (ctx.post.targetAudience) lines.push(`Target audience: ${ctx.post.targetAudience}.`);
  if (ctx.post.topicDescription) lines.push(`Topic: ${ctx.post.topicDescription}`);
  if (ctx.keywords.length) lines.push(`Keywords: ${ctx.keywords.join(", ")}.`);
  if (ctx.post.importantNotes) lines.push(`Important notes: ${ctx.post.importantNotes}`);
  lines.push(`Title: ${ctx.post.title}.`);
  if (ctx.guidelines.length) {
    lines.push(`Follow these blog guidelines:`);
    for (const g of ctx.guidelines) lines.push(`- ${g.guidelineType}: ${g.content}`);
  }
  const includeTables = ctx.post.includeTables || ctx.preferences.includeTables === true;
  const includeBulletPoints = ctx.post.includeBulletPoints || ctx.preferences.includeBulletPoints === true;
  const includeQuotes = ctx.post.includeQuotes || ctx.preferences.includeQuotes === true;
  const dontUseEmDashes = ctx.post.dontUseEmDashes || ctx.preferences.dontUseEmDashes === true;
  if (includeTables) lines.push(`Include tables where appropriate.`);
  if (includeBulletPoints) lines.push(`Use bullet points for lists where helpful.`);
  if (includeQuotes) lines.push(`Include relevant quotes with attribution.`);
  if (dontUseEmDashes) lines.push(`Avoid using em dashes.`);
  lines.push(`Use Google Search to gather up-to-date facts and cite sources inline when appropriate.`);
  if (ctx.sources.length) {
    lines.push(`Consider these reference sources if relevant:`);
    for (const s of ctx.sources) lines.push(`- ${s.url}${s.title ? ` (${s.title})` : ""}`);
  }
  if (ctx.post.creativity > 1.0) lines.push(`Be creative but remain accurate and grounded.`);
  if (ctx.post.inlineSources) lines.push(`Cite sources inline with links.`);
  lines.push(`Return clean Markdown only.`);
  return lines.join("\n");
}
