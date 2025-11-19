export const toneOfVoiceOptions = [
  "authoritative",
  "conversational",
  "educational",
  "technical",
  "analytical",
  "inspirational",
  "empathetic",
] as const;

export const pointOfViewOptions = [
  "second-person",
  "first-person-plural",
  "third-person",
] as const;

export const confidenceOptions = ["high", "medium", "low"] as const;

export const generationStatusOptions = [
  "initialized",
  "gathering_information",
  "outlining",
  "generating_content",
  "done",
  "failed",
] as const;
