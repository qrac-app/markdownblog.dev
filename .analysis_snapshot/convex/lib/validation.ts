import { pointOfViewOptions, toneOfVoiceOptions } from "./constants";

export function validatePostCreationBody(body: any) {
  const errors: string[] = [];
  const blogId = body?.blogId;
  const title = body?.title;
  const topicDescription = body?.topicDescription;
  const lengthInWords = body?.lengthInWords;
  const toneOfVoice = body?.toneOfVoice;
  const pointOfView = body?.pointOfView;
  const targetAudience = body?.targetAudience;
  const language = body?.language;
  const creativity = body?.creativity;

  if (!blogId || typeof blogId !== "string") errors.push("Invalid blogId");
  if (!title || typeof title !== "string") errors.push("Invalid title");
  if (typeof topicDescription !== "undefined" && typeof topicDescription !== "string") errors.push("Invalid topicDescription");
  if (typeof lengthInWords !== "number") errors.push("Invalid lengthInWords");
  if (!toneOfVoice || typeof toneOfVoice !== "string" || !(toneOfVoiceOptions as readonly string[]).includes(toneOfVoice)) errors.push("Invalid toneOfVoice");
  if (!pointOfView || typeof pointOfView !== "string" || !(pointOfViewOptions as readonly string[]).includes(pointOfView)) errors.push("Invalid pointOfView");
  if (typeof targetAudience !== "undefined" && typeof targetAudience !== "string") errors.push("Invalid targetAudience");
  if (!language || typeof language !== "string") errors.push("Invalid language");
  if (typeof creativity !== "number" || creativity < 0 || creativity > 2) errors.push("Invalid creativity");

  return { valid: errors.length === 0, errors };
}
