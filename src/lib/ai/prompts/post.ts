type PostContext = {
  company: { name: string; website?: string };
  project: { title: string; url?: string };
  blog: { title: string; description?: string };
  post: {
    title: string;
    topicDescription?: string;
    lengthInWords?: number;
    toneOfVoice?: string;
    pointOfView?: string;
    targetAudience?: string;
    language?: string;
    creativity?: number;
    importantNotes?: string;
    includeTables: boolean;
    includeBulletPoints: boolean;
    includeQuotes: boolean;
    dontUseEmDashes: boolean;
    inlineSources: boolean;
  };
  keywords: string[];
  guidelines: Array<{ guidelineType: string; content?: string; order: number }>;
  sources: Array<{ scope: "company" | "project" | "blog" | "post"; url: string; title?: string; description?: string; order: number }>;
  preferences: {
    language?: string;
    toneOfVoice?: string;
    pointOfView?: string;
    length?: number;
    creativity?: number;
    includeTables?: boolean;
    includeBulletPoints?: boolean;
    includeQuotes?: boolean;
    dontUseEmDashes?: boolean;
    inlineSources?: boolean;
  };
  outline: Array<{ heading: string; level: number; order: number }>;
};

export function buildPostPrompt(ctx: PostContext): string {
  const q = (s: string) => {
    const needsQuote =
      s === "" ||
      /^\s|\s$/.test(s) ||
      /^(true|false|null)$/i.test(s) ||
      /^-?\d+(?:\.\d+)?(?:e[+-]?\d+)?$/i.test(s) ||
      /^0\d+$/.test(s) ||
      /[\\\"\n\r\t:\[\]\{\}]/.test(s) ||
      s.startsWith("-");
    return needsQuote ? `"${s.replace(/\\/g, "\\\\").replace(/\"/g, '\\"').replace(/\n/g, "\\n").replace(/\r/g, "\\r").replace(/\t/g, "\\t")}"` : s;
  };

  const lines: string[] = [];

  lines.push("meta:");
  lines.push("  company:");
  lines.push(`    name: ${q(ctx.company.name)}`);
  if (ctx.company.website) lines.push(`    website: ${q(ctx.company.website)}`);
  lines.push("  project:");
  lines.push(`    title: ${q(ctx.project.title)}`);
  if (ctx.project.url) lines.push(`    url: ${q(ctx.project.url)}`);
  lines.push("  blog:");
  lines.push(`    title: ${q(ctx.blog.title)}`);
  if (ctx.blog.description) lines.push(`    description: ${q(ctx.blog.description)}`);

  lines.push("post:");
  lines.push(`  title: ${q(ctx.post.title)}`);
  if (ctx.post.topicDescription) lines.push(`  topicDescription: ${q(ctx.post.topicDescription)}`);
  const lengthInWords = typeof ctx.post.lengthInWords === "number" && ctx.post.lengthInWords > 0
    ? ctx.post.lengthInWords
    : (typeof ctx.preferences.length === "number" && ctx.preferences.length > 0 ? ctx.preferences.length : 1000);
  if (typeof lengthInWords === "number") lines.push(`  lengthInWords: ${Number(lengthInWords)}`);
  const toneOfVoice = ctx.post.toneOfVoice || ctx.preferences.toneOfVoice || "educational";
  if (toneOfVoice) lines.push(`  toneOfVoice: ${q(toneOfVoice)}`);
  const pointOfView = ctx.post.pointOfView || ctx.preferences.pointOfView || "second-person";
  if (pointOfView) lines.push(`  pointOfView: ${q(pointOfView)}`);
  if (ctx.post.targetAudience) lines.push(`  targetAudience: ${q(ctx.post.targetAudience)}`);
  const language = (ctx.post.language && ctx.post.language.trim()) || ctx.preferences.language || "";
  if (language) lines.push(`  language: ${q(language)}`);
  const creativity = typeof ctx.post.creativity === "number"
    ? ctx.post.creativity
    : (typeof ctx.preferences.creativity === "number" ? ctx.preferences.creativity : 1);
  if (typeof creativity === "number") lines.push(`  creativity: ${Number(creativity)}`);
  if (ctx.post.importantNotes) lines.push(`  importantNotes: ${q(ctx.post.importantNotes)}`);
  const includeTables = (
    ctx.post.includeTables === true ||
    ctx.preferences.includeTables === true ||
    (ctx.post.includeTables === false && ctx.preferences.includeTables === undefined)
  );
  const includeBulletPoints = (
    ctx.post.includeBulletPoints === true ||
    ctx.preferences.includeBulletPoints === true ||
    (ctx.post.includeBulletPoints === false && ctx.preferences.includeBulletPoints === undefined)
  );
  const includeQuotes = (
    ctx.post.includeQuotes === true ||
    ctx.preferences.includeQuotes === true ||
    (ctx.post.includeQuotes === false && ctx.preferences.includeQuotes === undefined)
  );
  const dontUseEmDashes = (
    ctx.post.dontUseEmDashes === true ||
    ctx.preferences.dontUseEmDashes === true ||
    (ctx.post.dontUseEmDashes === false && ctx.preferences.dontUseEmDashes === undefined)
  );
  const inlineSources = ctx.post.inlineSources === true || ctx.preferences.inlineSources === true;
  lines.push(`  includeTables: ${includeTables ? "true" : "false"}`);
  lines.push(`  includeBulletPoints: ${includeBulletPoints ? "true" : "false"}`);
  lines.push(`  includeQuotes: ${includeQuotes ? "true" : "false"}`);
  lines.push(`  dontUseEmDashes: ${dontUseEmDashes ? "true" : "false"}`);
  lines.push(`  inlineSources: ${inlineSources ? "true" : "false"}`);

  const keywords = ctx.keywords.map((k) => q(k));
  lines.push(`keywords[${keywords.length}]: ${keywords.join(",")}`);

  const guidelines = ctx.guidelines.slice().sort((a, b) => a.order - b.order);
  lines.push("guidelines[" + guidelines.length + "]{guidelineType,content,order}:");
  for (const g of guidelines) {
    lines.push(`  ${q(g.guidelineType)},${q(g.content ?? "")},${Number(g.order)}`);
  }

  const sources = ctx.sources.slice().sort((a, b) => a.order - b.order);
  lines.push("sources[" + sources.length + "]{scope,url,title,description,order}:");
  for (const s of sources) {
    const scope = q(s.scope);
    const url = q(s.url);
    const title = s.title ? q(s.title) : "";
    const description = s.description ? q(s.description) : "";
    const order = Number(s.order);
    const cells = [scope, url, title || q(""), description || q(""), String(order)];
    lines.push("  " + cells.join(","));
  }

  const outline = ctx.outline.slice().sort((a, b) => a.order - b.order);
  lines.push("outline[" + outline.length + "]{level,heading,order}:");
  for (const o of outline) {
    lines.push("  " + [String(Number(o.level)), q(o.heading), String(Number(o.order))].join(","));
  }

  lines.push("preferences:");
  if (ctx.preferences.language) lines.push(`  language: ${q(ctx.preferences.language)}`);
  if (ctx.preferences.toneOfVoice) lines.push(`  toneOfVoice: ${q(ctx.preferences.toneOfVoice)}`);
  if (ctx.preferences.pointOfView) lines.push(`  pointOfView: ${q(ctx.preferences.pointOfView)}`);
  if (ctx.preferences.includeTables !== undefined) lines.push(`  includeTables: ${ctx.preferences.includeTables ? "true" : "false"}`);
  if (ctx.preferences.includeBulletPoints !== undefined) lines.push(`  includeBulletPoints: ${ctx.preferences.includeBulletPoints ? "true" : "false"}`);
  if (ctx.preferences.includeQuotes !== undefined) lines.push(`  includeQuotes: ${ctx.preferences.includeQuotes ? "true" : "false"}`);
  if (ctx.preferences.dontUseEmDashes !== undefined) lines.push(`  dontUseEmDashes: ${ctx.preferences.dontUseEmDashes ? "true" : "false"}`);

  lines.push("instruction: Generate a well-structured blog post.");
  lines.push("output:");
  lines.push("  format: markdown");

  return lines.join("\n");
}
