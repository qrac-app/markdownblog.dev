import { v } from "convex/values";

export const toneValidator = v.union(
  v.literal("authoritative"),
  v.literal("conversational"),
  v.literal("educational"),
  v.literal("technical"),
  v.literal("analytical"),
  v.literal("inspirational"),
  v.literal("empathetic")
);

export const povValidator = v.union(
  v.literal("second-person"),
  v.literal("first-person-plural"),
  v.literal("third-person")
);

export const confidenceValidator = v.union(
  v.literal("high"),
  v.literal("medium"),
  v.literal("low")
);

export const extractionResultValidator = v.object({
  companyName: v.string(),
  companyDescription: v.string(),
  language: v.string(),
  toneOfVoice: toneValidator,
  pointOfView: povValidator,
  hasExistingBlog: v.boolean(),
  blogCategories: v.array(v.string()),
  confidence: confidenceValidator,
});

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
