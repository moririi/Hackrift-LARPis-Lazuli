"use client";

import Link from "next/link";
import { useEffect } from "react";
import { LANGS, type Lang } from "@/lib/lang";
import { useT } from "@/lib/lang-store";
import { stopSpeaking } from "@/lib/speech";
import { IconChart } from "./icons";

// Right side of the header, on every page (root layout): the language picker and the Scores link.
// The language is ONE setting for the whole app: screen text, the spoken briefing and voice search.

export function HeaderActions() {
  const { lang, setLang, t } = useT();

  // Tell the browser (and screen readers) which language the page is in now
  useEffect(() => {
    document.documentElement.lang = LANGS[lang].locale;
  }, [lang]);

  return (
    <div className="ml-auto flex items-center gap-2">
      {/* Shows the short label (EN / BM / 中文). A real <select> lies invisibly on top of it, so tapping
          opens the phone's own picker with the full language names, and screen readers get a normal list. */}
      <label className="relative grid h-11 min-w-11 place-items-center rounded-full bg-panel px-3 text-xs font-semibold uppercase tracking-[0.12em] active:bg-line">
        <span aria-hidden>{LANGS[lang].short}</span>
        <select
          aria-label={t("Language")}
          value={lang}
          onChange={(e) => {
            stopSpeaking(); // a briefing in the old language shouldn't keep talking
            setLang(e.target.value as Lang);
          }}
          // text-base (16 px): iPhones zoom the page in when a smaller text box or list is tapped
          className="absolute inset-0 cursor-pointer appearance-none text-base opacity-0"
        >
          {(Object.keys(LANGS) as Lang[]).map((l) => (
            <option key={l} value={l}>
              {LANGS[l].name}
            </option>
          ))}
        </select>
      </label>
      {/* Link to the Delivery-Friendly Score ranking. On very narrow phones (under 370 px) only the icon
          shows, so the logo, the language picker and this button still fit on one line. */}
      <Link
        href="/scores"
        aria-label={t("Scores")}
        className="flex h-11 min-w-11 items-center justify-center gap-1.5 rounded-full bg-panel px-3.5 text-xs font-semibold uppercase tracking-[0.18em] active:bg-line"
      >
        <IconChart className="h-4 w-4 shrink-0 text-accent" strokeWidth={2.4} />
        <span aria-hidden className="max-[369px]:hidden">
          {t("Scores")}
        </span>
      </Link>
    </div>
  );
}
