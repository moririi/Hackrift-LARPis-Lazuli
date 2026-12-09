"use client";

import { useSyncExternalStore } from "react";
import { isLang, LANGS, type Lang } from "./lang";

// The briefing language this phone picked, kept in localStorage so it sticks between visits.

const KEY = "rider-copilot:lang";
const listeners = new Set<() => void>();

function read(): Lang {
  try {
    const v = localStorage.getItem(KEY);
    return isLang(v) ? v : "en";
  } catch {
    return "en";
  }
}

function subscribe(l: () => void) {
  listeners.add(l);
  return () => {
    listeners.delete(l);
  };
}

/** React hook: [current language, setter]. English on the server and first paint. */
export function useLang(): [Lang, (l: Lang) => void] {
  const lang = useSyncExternalStore(subscribe, read, () => "en" as Lang);
  const set = (l: Lang) => {
    try {
      localStorage.setItem(KEY, l);
    } catch {
      /* storage blocked: only this visit */
    }
    listeners.forEach((fn) => fn());
  };
  return [lang, set];
}

// ---- Is there a speech voice for this language on this phone? ----
// Voices load a moment after the page, so we listen for "voiceschanged".

function subscribeVoices(l: () => void) {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return () => {};
  window.speechSynthesis.addEventListener("voiceschanged", l);
  return () => window.speechSynthesis.removeEventListener("voiceschanged", l);
}

export function hasVoiceFor(lang: Lang): boolean {
  if (typeof window === "undefined" || !("speechSynthesis" in window)) return false;
  const voices = window.speechSynthesis.getVoices();
  if (!voices.length) return true; // not loaded yet: don't warn too early
  const wanted = LANGS[lang].voices.map((v) => v.toLowerCase());
  return voices.some((v) => wanted.some((w) => v.lang.replace("_", "-").toLowerCase().startsWith(w.split("-")[0])));
}

/** React hook: true when the phone has a voice for `lang`. */
export function useHasVoice(lang: Lang): boolean {
  return useSyncExternalStore(subscribeVoices, () => hasVoiceFor(lang), () => true);
}
