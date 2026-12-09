// App languages. Riders in a 2022 survey: 52% Chinese, 42% Malay, so English, Malay and Mandarin.
// One setting (the picker in the header) changes the screen text (lib/i18n.ts), the spoken briefing
// and voice search. Shared by the browser and the server (/api/briefing prompt).

export type Lang = "en" | "ms" | "zh";

export const LANGS: Record<
  Lang,
  {
    short: string; // label on the header picker
    name: string; // full name, in the picker list and notices
    locale: string; // for dates ("5 Dec" / "5 Dis" / "12月5日") and <html lang>
    listen: string; // speech-recognition language for voice search
    voices: string[]; // speech voices to try, best first
    aiName: string; // how the AI prompt names the language
    lengthRule: string; // length limit in the prompt (Chinese has no spaces, so count characters)
  }
> = {
  en: {
    short: "EN",
    name: "English",
    locale: "en-SG",
    listen: "en-SG",
    voices: ["en-SG", "en-GB", "en-AU", "en-US"],
    aiName: "English",
    lengthRule: "Maximum 25 words",
  },
  ms: {
    short: "BM",
    name: "Bahasa Melayu",
    locale: "ms-SG",
    listen: "ms-MY",
    // Few phones have a Malay voice; Indonesian is the closest and reads Malay well
    voices: ["ms-MY", "ms-SG", "id-ID"],
    aiName: "Malay (Bahasa Melayu as spoken in Singapore)",
    lengthRule: "Maximum 25 words",
  },
  zh: {
    short: "中文",
    name: "中文 (Mandarin)",
    locale: "zh-SG",
    listen: "zh-CN",
    voices: ["zh-SG", "zh-CN", "cmn-Hans-CN", "zh-TW", "zh-HK"],
    aiName: "Simplified Chinese (Mandarin as used in Singapore)",
    lengthRule: "Maximum 45 Chinese characters",
  },
};

export function isLang(x: unknown): x is Lang {
  return x === "en" || x === "ms" || x === "zh";
}
