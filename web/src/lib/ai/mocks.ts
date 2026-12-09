import type { Field, SignExtraction, TipClaims } from "../types";

// Used only when GEMINI_API_KEY is not set, so the app still works for teammates without a key.
// Every mock answer has mock: true, and the screens show a yellow "Mock AI result" notice.

export const MOCK_SIGN: SignExtraction = {
  sign_type: "delivery_rule",
  building_name: null,
  fields: [
    {
      field: "parking",
      value: "Riders park at the motorcycle lots beside Gate 2",
      tone: "good",
      confidence: 0.93,
      evidence_text: "DELIVERY RIDERS: PLEASE PARK AT M/CYCLE LOTS NEAR GATE 2",
    },
    { field: "ride_in", value: "No riding into the compound", tone: "bad", confidence: 0.88, evidence_text: "NO RIDING WITHIN ESTATE" },
    { field: "lift_lobby", value: "Lobby B serves units 11-20", tone: "warn", confidence: 0.41, evidence_text: "LOBBY B: #xx-11 TO #xx-2?" },
  ],
  unreadable_parts: ["last digit of the Lobby B unit range"],
  overall_confidence: 0.8,
  mock: true,
};

const KEYWORDS: [RegExp, Field][] = [
  [/guard/i, "guardhouse_accepts"],
  [/lift|lobby/i, "lift_lobby"],
  [/park|lot/i, "parking"],
  [/ride in|ride inside|riding/i, "ride_in"],
  [/gate/i, "gate"],
  [/locker/i, "lockers"],
  [/register|intercom|qr/i, "access_steps"],
];

export function mockTip(text: string): TipClaims {
  if (!text) {
    return {
      transcript: "Guard say cannot leave at guardhouse, must go up",
      language: "en",
      claims: [{ field: "guardhouse_accepts", value: "Guardhouse won't hold orders. Deliver to the door", tone: "bad", confidence: 0.85 }],
      mock: true,
    };
  }
  const field = KEYWORDS.find(([re]) => re.test(text))?.[1];
  return {
    transcript: text,
    language: "en",
    claims: field ? [{ field, value: text, confidence: 0.6 }] : [],
    not_a_rule: !field,
    mock: true,
  };
}
