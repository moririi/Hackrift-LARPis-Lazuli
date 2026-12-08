import type { SignExtraction } from "@/lib/types";

// POST /api/extract-sign   form-data: image (jpeg), building_id
// Returns SignExtraction (ai/schemas/sign_extraction.schema.json).
//
// AI teammate: replace the MOCK below with a Gemini call:
//   prompt = ai/prompts/sign_extraction.md, JSON mode, response schema = ai/schemas/sign_extraction.schema.json,
//   key from process.env.GEMINI_API_KEY (server only). Keep the response shape and drop `mock`.

export async function POST(req: Request) {
  const form = await req.formData();
  const image = form.get("image");
  if (!(image instanceof Blob) || image.size === 0) {
    return new Response("No image uploaded", { status: 400 });
  }

  await new Promise((r) => setTimeout(r, 900)); // feel of a real AI call

  const MOCK: SignExtraction = {
    sign_type: "delivery_rule",
    building_name: null,
    fields: [
      {
        field: "parking",
        value: "Riders park at the motorcycle lots beside Gate 2",
        confidence: 0.93,
        evidence_text: "DELIVERY RIDERS: PLEASE PARK AT M/CYCLE LOTS NEAR GATE 2",
      },
      {
        field: "ride_in",
        value: "No riding into the compound",
        confidence: 0.88,
        evidence_text: "NO RIDING WITHIN ESTATE",
      },
      {
        field: "lift_lobby",
        value: "Lobby B serves units 11-20",
        confidence: 0.41,
        evidence_text: "LOBBY B: #xx-11 TO #xx-2?",
      },
    ],
    unreadable_parts: ["last digit of the Lobby B unit range"],
    overall_confidence: 0.8,
    mock: true,
  };
  return Response.json(MOCK);
}
