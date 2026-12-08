// npm run ai:check  ->  checks GEMINI_API_KEY + GEMINI_MODEL from web/.env.local in ~10 seconds.
import { readFileSync } from "node:fs";
import { GoogleGenAI } from "@google/genai";

try {
  for (const line of readFileSync(new URL("../.env.local", import.meta.url), "utf8").split("\n")) {
    const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*?)\s*(#.*)?$/);
    if (m && !process.env[m[1]]) process.env[m[1]] = m[2].replace(/^["']|["']$/g, "");
  }
} catch {
  console.error("✗ web/.env.local not found. Create it with GEMINI_API_KEY=your-key");
  process.exit(1);
}

const key = process.env.GEMINI_API_KEY;
const model = process.env.GEMINI_MODEL || "gemini-flash-latest";
if (!key) {
  console.error("✗ GEMINI_API_KEY is empty in web/.env.local");
  process.exit(1);
}

const ai = new GoogleGenAI({ apiKey: key });

try {
  const pager = await ai.models.list();
  const names = [];
  for await (const m of pager) {
    if (m.name?.includes("flash") && m.supportedActions?.includes("generateContent")) names.push(m.name.replace("models/", ""));
  }
  console.log(`✓ Key works. Flash models you can use:\n  ${names.join("\n  ") || "(none listed)"}`);
} catch (e) {
  console.error("✗ Key check failed:", e.message);
  process.exit(1);
}

try {
  const res = await ai.models.generateContent({
    model,
    contents: "Reply with ok",
    config: {
      responseMimeType: "application/json",
      responseJsonSchema: { type: "object", properties: { reply: { type: "string" } }, required: ["reply"] },
    },
  });
  console.log(`✓ Model "${model}" answered: ${res.text}`);
} catch (e) {
  console.error(`✗ Model "${model}" failed: ${e.message}\n  Pick one from the list above and set GEMINI_MODEL=... in web/.env.local`);
  process.exit(1);
}
