import Anthropic from "@anthropic-ai/sdk";

// Vision-capable. Sonnet is the cost/quality default for a public demo; override with AUDIT_MODEL.
const MODEL = process.env.AUDIT_MODEL || "claude-sonnet-4-6";

let anthropic: Anthropic | null = null;
function client(): Anthropic {
  if (anthropic) return anthropic;
  const apiKey = process.env.ANTHROPIC_API_KEY;
  if (!apiKey) throw new Error("Missing ANTHROPIC_API_KEY environment variable.");
  anthropic = new Anthropic({ apiKey });
  return anthropic;
}

/** Verify the key and model id are live. The models endpoint bills no tokens. */
export async function checkAnthropic(): Promise<void> {
  await client().models.retrieve(MODEL);
}

export interface PhotoNote {
  photo_number: number; // 1-based, matches upload order
  is_weak: boolean;
  comment: string;
}

export interface ActionItem {
  priority: "HIGH" | "MEDIUM" | "LOW";
  action: string;
}

export interface Audit {
  estimated_impact: string;
  photos: PhotoNote[];
  title_score: number; // 1-10
  description_score: number; // 1-10
  suggested_title: string;
  missing_keywords: string[];
  copy_suggestions: string[];
  action_summary: ActionItem[];
}

export interface AuditInput {
  title: string;
  description: string;
  images: { media_type: string; data: string }[]; // base64, no data: prefix
}

const SYSTEM_PROMPT = `You are an expert short-term-rental (Airbnb/Vrbo) listing consultant. You audit a listing's photos and copy and give specific, actionable improvements that increase bookings. Be concrete and honest. Reference photos by their number. Do not invent details you cannot see.

Writing style: never use the em dash or the en dash character anywhere in your output. Separate clauses with a period or a comma instead. For number ranges use a plain hyphen or the word "to" (for example, write "20-40%" or "20 to 40 percent", never with a dash character). Write in plain, human language.`;

const SHAPE = `Respond with ONLY a JSON object in this exact shape, no markdown, no commentary:
{
  "estimated_impact": "one or two sentences estimating the booking/conversion impact of the fixes",
  "photos": [
    { "photo_number": 1, "is_weak": true, "comment": "specific feedback for this photo, what to change and why" }
  ],
  "title_score": 7,
  "description_score": 5,
  "suggested_title": "a rewritten, stronger listing title",
  "missing_keywords": ["keyword the listing should include", "..."],
  "copy_suggestions": ["specific description improvement 1", "specific description improvement 2"],
  "action_summary": [
    { "priority": "HIGH", "action": "the single most important change" },
    { "priority": "MEDIUM", "action": "..." },
    { "priority": "LOW", "action": "..." }
  ]
}
Include one photos entry per photo provided, in order. priority must be HIGH, MEDIUM, or LOW. Scores are integers 1 to 10.`;

export async function auditListing(input: AuditInput): Promise<Audit> {
  const content: Anthropic.ContentBlockParam[] = [];

  content.push({
    type: "text",
    text: "Here are the listing photos, in order:",
  });
  input.images.forEach((img, i) => {
    content.push({ type: "text", text: `Photo #${i + 1}:` });
    content.push({
      type: "image",
      source: {
        type: "base64",
        media_type: img.media_type as "image/jpeg" | "image/png" | "image/webp" | "image/gif",
        data: img.data,
      },
    });
  });

  content.push({
    type: "text",
    text:
      `Listing title: ${input.title || "(none provided)"}\n\n` +
      `Listing description: ${input.description || "(none provided)"}\n\n` +
      `Audit this listing. Compare the photos and copy against what top-performing listings do well: ` +
      `strong hero shot, bright natural light, good staging and angles, clear room coverage, and a title/description ` +
      `that sells the experience with the right keywords. Be specific and actionable.\n\n` +
      SHAPE,
  });

  const response = await client().messages.create({
    model: MODEL,
    max_tokens: 2000,
    system: SYSTEM_PROMPT,
    messages: [{ role: "user", content }],
  });

  const text = response.content
    .filter((b): b is Anthropic.TextBlock => b.type === "text")
    .map((b) => b.text)
    .join("")
    .trim();

  return parseAudit(text);
}

function parseAudit(text: string): Audit {
  let json = text;
  if (json.includes("```json")) json = json.split("```json")[1].split("```")[0];
  else if (json.includes("```")) json = json.split("```")[1].split("```")[0];
  const data = JSON.parse(json.trim());
  return {
    estimated_impact: data.estimated_impact ?? "",
    photos: Array.isArray(data.photos) ? data.photos : [],
    title_score: Number(data.title_score) || 0,
    description_score: Number(data.description_score) || 0,
    suggested_title: data.suggested_title ?? "",
    missing_keywords: Array.isArray(data.missing_keywords) ? data.missing_keywords : [],
    copy_suggestions: Array.isArray(data.copy_suggestions) ? data.copy_suggestions : [],
    action_summary: Array.isArray(data.action_summary) ? data.action_summary : [],
  };
}
