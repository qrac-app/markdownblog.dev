"use node";
import { v } from "convex/values";
import { internalAction } from "./_generated/server";
import { internal } from "./_generated/api";
import { extractionResultValidator } from "./firecrawl.schema";

export type ExtractedWebsiteData = {
  companyName: string;
  companyDescription: string;
  language: string;
  toneOfVoice:
  | "authoritative"
  | "conversational"
  | "educational"
  | "technical"
  | "analytical"
  | "inspirational"
  | "empathetic";
  pointOfView: "second-person" | "first-person-plural" | "third-person";
  hasExistingBlog: boolean;
  blogCategories: Array<string>;
  confidence: "high" | "medium" | "low";
};

const EXTRACTION_SCHEMA = {
  type: "object",
  properties: {
    companyName: {
      type: "string",
      description: "Company/brand name from title, logo, or about section",
    },
    companyDescription: {
      type: "string",
      description: "1-2 sentence description of what the company does",
    },
    language: {
      type: "string",
      description: "ISO 639-1 language code (e.g., 'en', 'es', 'de')",
    },
    toneOfVoice: {
      type: "string",
      enum: [
        "authoritative",
        "conversational",
        "educational",
        "technical",
        "analytical",
        "inspirational",
        "empathetic",
      ],
      description: "Overall writing tone based on content analysis",
    },
    pointOfView: {
      type: "string",
      enum: ["second-person", "first-person-plural", "third-person"],
      description: "Perspective used in content based on pronoun usage",
    },
    hasExistingBlog: {
      type: "boolean",
      description: "Whether the website has an existing blog section",
    },
    blogCategories: {
      type: "array",
      items: { type: "string" },
      description: "Blog category names if blog exists (max 5)",
      maxItems: 5,
    },
    confidence: {
      type: "string",
      enum: ["high", "medium", "low"],
      description: "Confidence level in the tone analysis",
    },
  },
  required: [
    "companyName",
    "companyDescription",
    "language",
    "toneOfVoice",
    "pointOfView",
    "hasExistingBlog",
    "blogCategories",
    "confidence",
  ],
} as const;

const EXTRACTION_PROMPT = `You are analyzing a website to extract brand voice for an automated blog generation system.

COMPANY INFORMATION:
- Extract company/brand name from title, logo, or about section
- Write 1-2 sentence description from meta description or about page
- If name unclear, extract from domain

LANGUAGE: Detect primary content language (ISO 639-1)

TONE ANALYSIS (analyze homepage + blog posts if available):
- "authoritative": Expert, confident (enterprise, finance)
- "conversational": Friendly, casual (consumer apps, lifestyle)
- "educational": Teaching-focused, explanatory (tutorials)
- "technical": Precise, jargon-heavy (dev tools, scientific)
- "analytical": Data-driven, logical (research, BI)
- "inspirational": Motivational, emotional (coaching)
- "empathetic": Understanding, supportive (healthcare)
DEFAULT: "conversational" if unclear

PERSPECTIVE (analyze pronoun usage):
- "second-person": "you", "your" (most blogs)
- "first-person-plural": "we", "our" (company voice)
- "third-person": "they", "it" (news style)
DEFAULT: "second-person" if unclear

BLOG STRUCTURE:
- Check if blog exists
- Extract up to 5 category names if yes, empty array if no

CONFIDENCE:
- "high": Multiple consistent examples, clear patterns
- "medium": Some variation but visible tendency
- "low": Minimal content, using defaults

RULES:
1. Be conservative - use defaults when uncertain
2. Extract only verifiable information
3. Accuracy > completeness
4. Company name/description are critical`;

function normalizeUrl(input: string): string {
  const t = input.trim();
  const withProto = /^https?:\/\//i.test(t) ? t : `https://${t}`;
  const u = new URL(withProto);
  return u.toString();
}

export const extractWebsiteData = internalAction({
  args: { url: v.string() },
  returns: extractionResultValidator,
  handler: async (ctx, args) => {
    const apiKey = process.env.FIRECRAWL_API_KEY;
    if (!apiKey || !apiKey.trim()) {
      throw new Error("Missing FIRECRAWL_API_KEY");
    }

    const targetUrl = normalizeUrl(args.url);
    let result: any;
    try {
      const { default: Firecrawl } = await import("@mendable/firecrawl-js");
      const app = new Firecrawl({ apiKey });
      const response = await app.extract({
        urls: [targetUrl],
        prompt: EXTRACTION_PROMPT,
        schema: EXTRACTION_SCHEMA as any,
        showSources: false,
      });
      const data = (response as any)?.data;
      const item = Array.isArray(data) ? data[0] : data;
      if (!item) {
        throw new Error("Extraction failed");
      }
      result = item;
    } catch (e) {
      await ctx.runMutation(internal.usage.record, {
        userId: "unknown",
        operationType: "extract",
        status: "failed",
        creditsUsed: 0,
        tokensUsed: undefined,
        modelName: "Firecrawl V2",
        metadata: JSON.stringify({ url: targetUrl, error: String(e) }),
      });
      throw e;
    }

    const companyName = typeof result?.companyName === "string" && result.companyName.trim().length > 0
      ? result.companyName
      : new URL(targetUrl).hostname;
    const companyDescription = typeof result?.companyDescription === "string" && result.companyDescription.trim().length > 0
      ? result.companyDescription
      : "";
    const language = typeof result?.language === "string" && result.language.trim().length > 0
      ? result.language
      : "en";
    const toneOfVoice = [
      "authoritative",
      "conversational",
      "educational",
      "technical",
      "analytical",
      "inspirational",
      "empathetic",
    ].includes(result?.toneOfVoice)
      ? result.toneOfVoice
      : "conversational";
    const pointOfView = [
      "second-person",
      "first-person-plural",
      "third-person",
    ].includes(result?.pointOfView)
      ? result.pointOfView
      : "second-person";
    const hasExistingBlog = Boolean(result?.hasExistingBlog);
    const blogCategories = Array.isArray(result?.blogCategories)
      ? (result.blogCategories as Array<string>).filter((s) => typeof s === "string" && s.trim().length > 0).slice(0, 5)
      : [];
    const confidence = ["high", "medium", "low"].includes(result?.confidence)
      ? result.confidence
      : "low";

    await ctx.runMutation(internal.usage.record, {
      userId: "unknown",
      operationType: "extract",
      status: "completed",
      creditsUsed: 0,
      tokensUsed: undefined,
      modelName: "Firecrawl V2",
      metadata: JSON.stringify({
        url: targetUrl,
        data: {
          companyName,
          companyDescription,
          language,
          toneOfVoice,
          pointOfView,
          hasExistingBlog,
          blogCategories,
          confidence,
        },
      }),
    });

    return {
      companyName,
      companyDescription,
      language,
      toneOfVoice,
      pointOfView,
      hasExistingBlog,
      blogCategories,
      confidence,
    };
  },
});
