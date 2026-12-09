import type { Field, SignExtraction, TipClaims, Tone } from "../types";

// Output shapes for Gemini, from ai/schemas/*.json, using only JSON Schema features
// Gemini's responseJsonSchema supports (no $schema, nullable written as anyOf).

export const FIELDS: Field[] = [
  "parking",
  "ride_in",
  "drop_off",
  "guardhouse_accepts",
  "access_steps",
  "lift_access",
  "lift_lobby",
  "gate",
  "grace_period",
  "lockers",
  "note",
];

const confidence = { type: "number", minimum: 0, maximum: 1 };
// How a rule feels to a rider. Drives the rule colour, the verdict line and the Delivery-Friendly Score,
// so the AI decides it (it understands "no charge" or "no problem"), and the rider can still change it.
const TONES: Tone[] = ["good", "warn", "bad"];
const tone = {
  type: "string",
  enum: TONES,
  description: "good = makes the delivery easier, warn = a hassle or a condition, bad = a blocker for riders",
};
const nullableString = { anyOf: [{ type: "string" }, { type: "null" }] };

export const SIGN_SCHEMA = {
  type: "object",
  properties: {
    sign_type: {
      type: "string",
      enum: ["site_plan", "directory", "lift_lobby", "parking_rule", "delivery_rule", "other"],
    },
    building_name: nullableString,
    fields: {
      type: "array",
      items: {
        type: "object",
        properties: {
          field: { type: "string", enum: FIELDS },
          value: { type: "string", description: "Short plain-English rule, e.g. 'Lobby B serves units 111-120'" },
          confidence,
          tone,
          evidence_text: { type: "string", description: "The exact words read from the sign" },
        },
        required: ["field", "value", "tone", "confidence", "evidence_text"],
      },
    },
    unreadable_parts: { type: "array", items: { type: "string" } },
    overall_confidence: confidence,
  },
  required: ["sign_type", "building_name", "fields", "overall_confidence"],
};

export const TIP_SCHEMA = {
  type: "object",
  properties: {
    transcript: { type: "string", description: "What the rider said, as heard" },
    language: { type: "string", description: "Detected language(s), e.g. 'en', 'zh', 'ms', 'en+zh'" },
    claims: {
      type: "array",
      items: {
        type: "object",
        properties: {
          field: { type: "string", enum: FIELDS },
          value: { type: "string", description: "Short plain-English rule" },
          tone,
          time_condition: nullableString,
          confidence,
        },
        required: ["field", "value", "tone", "confidence"],
      },
    },
    not_a_rule: { type: "boolean" },
  },
  required: ["transcript", "language", "claims"],
};

export const BRIEFING_SCHEMA = {
  type: "object",
  properties: { briefing: { type: "string", description: "At most 25 words" } },
  required: ["briefing"],
};

// ---- clean up whatever comes back, so a bad answer can't crash the screens ----

const clamp = (n: unknown) => (typeof n === "number" && Number.isFinite(n) ? Math.min(1, Math.max(0, n)) : 0.5);
const str = (s: unknown) => (typeof s === "string" ? s.trim() : "");
const isField = (f: unknown): f is Field => FIELDS.includes(f as Field);
// A missing or unknown tone is left out, so the app falls back to its own guess (confirm-claims.tsx)
const toneOf = (t: unknown): Tone | undefined => (TONES.includes(t as Tone) ? (t as Tone) : undefined);
const arr = (a: unknown): Record<string, unknown>[] => (Array.isArray(a) ? a.filter((x) => x && typeof x === "object") : []);

export function cleanSign(raw: Record<string, unknown>): SignExtraction {
  const types = SIGN_SCHEMA.properties.sign_type.enum as SignExtraction["sign_type"][];
  return {
    sign_type: types.includes(raw.sign_type as SignExtraction["sign_type"]) ? (raw.sign_type as SignExtraction["sign_type"]) : "other",
    building_name: str(raw.building_name) || null,
    fields: arr(raw.fields)
      .filter((f) => isField(f.field) && str(f.value))
      .map((f) => ({
        field: f.field as Field,
        value: str(f.value),
        tone: toneOf(f.tone),
        confidence: clamp(f.confidence),
        evidence_text: str(f.evidence_text),
      })),
    unreadable_parts: Array.isArray(raw.unreadable_parts) ? raw.unreadable_parts.map(str).filter(Boolean) : [],
    overall_confidence: clamp(raw.overall_confidence),
  };
}

export function cleanTip(raw: Record<string, unknown>): TipClaims {
  const claims = arr(raw.claims)
    .filter((c) => isField(c.field) && str(c.value))
    .map((c) => ({
      field: c.field as Field,
      value: str(c.value),
      tone: toneOf(c.tone),
      time_condition: str(c.time_condition) || null,
      confidence: clamp(c.confidence),
    }));
  return {
    transcript: str(raw.transcript),
    language: str(raw.language) || "unknown",
    claims,
    not_a_rule: raw.not_a_rule === true || claims.length === 0,
  };
}
