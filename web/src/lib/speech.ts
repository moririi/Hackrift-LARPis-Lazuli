"use client";

// Browser speech: free, no API key. Azure / MERaLiON can replace these later.

import { LANGS, type Lang } from "./lang";

/** Best voice for a language: exact match from LANGS first, then any voice of that language family. */
function pickVoice(lang: Lang): SpeechSynthesisVoice | undefined {
  const voices = window.speechSynthesis.getVoices();
  const norm = (v: SpeechSynthesisVoice) => v.lang.replace("_", "-").toLowerCase();
  for (const want of LANGS[lang].voices) {
    const v = voices.find((v) => norm(v) === want.toLowerCase());
    if (v) return v;
  }
  return voices.find((v) => LANGS[lang].voices.some((w) => norm(v).startsWith(w.split("-")[0].toLowerCase())));
}

export function canSpeak() {
  return typeof window !== "undefined" && "speechSynthesis" in window;
}

let current: SpeechSynthesisUtterance | null = null;

/**
 * Speak `text` in `lang`, replacing anything already being spoken.
 * `onEnd` fires once, unless something else replaced it.
 */
export function speak(text: string, onEnd?: () => void, lang: Lang = "en") {
  if (!canSpeak()) return onEnd?.();
  const synth = window.speechSynthesis;
  current = null; // the utterance being replaced must not report "ended" for us
  synth.cancel();
  const u = new SpeechSynthesisUtterance(text);
  const voice = pickVoice(lang);
  if (voice) u.voice = voice;
  // No matching voice: still tag the language so the phone can use a downloadable/online voice
  u.lang = voice?.lang ?? LANGS[lang].voices[0];
  u.rate = 1.05;
  const done = () => {
    if (current !== u) return;
    current = null;
    onEnd?.();
  };
  u.onend = done;
  u.onerror = done;
  current = u;
  synth.speak(u);
}

export function stopSpeaking() {
  current = null;
  if (canSpeak()) window.speechSynthesis.cancel();
}

/** Short two-note chime: "there is a briefing, it will play when you slow down". */
export function chime() {
  try {
    const ctx = new AudioContext();
    [660, 880].forEach((f, i) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, ctx.currentTime + i * 0.18);
      g.gain.exponentialRampToValueAtTime(0.3, ctx.currentTime + i * 0.18 + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + i * 0.18 + 0.25);
      o.connect(g).connect(ctx.destination);
      o.start(ctx.currentTime + i * 0.18);
      o.stop(ctx.currentTime + i * 0.18 + 0.3);
    });
  } catch {
    /* no audio: ignore */
  }
}

// ---- speech-to-text (search by voice) ----

type Recognition = {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((e: { results: ArrayLike<{ 0: { transcript: string } }> }) => void) | null;
  onerror: ((e: { error: string }) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
};

function Recognizer(): (new () => Recognition) | undefined {
  if (typeof window === "undefined") return undefined;
  const w = window as unknown as Record<string, unknown>;
  return (w.SpeechRecognition ?? w.webkitSpeechRecognition) as (new () => Recognition) | undefined;
}

export function canListen() {
  return !!Recognizer();
}

const LISTEN_ERRORS: Record<string, string> = {
  "not-allowed": "Microphone blocked. Allow it in the browser settings.",
  "service-not-allowed": "Microphone blocked. Allow it in the browser settings.",
  "audio-capture": "No microphone found.",
  network: "Voice input needs an internet connection.",
};

/**
 * Listen for one phrase. `result` resolves with the text ("" if nothing was heard).
 * Call `stop()` to finish early: whatever was heard so far is used. Stops by itself after `maxMs`.
 */
export function listen(lang = "en-SG", maxMs = 8000): { result: Promise<string>; stop: () => void } {
  const R = Recognizer();
  if (!R) return { result: Promise.reject(new Error("Voice input isn't supported in this browser")), stop: () => {} };
  const r = new R();
  let text = "";
  let timer: ReturnType<typeof setTimeout> | undefined;
  const stop = () => {
    clearTimeout(timer);
    try {
      r.stop();
    } catch {
      /* already stopped */
    }
  };
  const result = new Promise<string>((resolve, reject) => {
    r.lang = lang;
    r.interimResults = true; // keep what was heard so far, so stopping early still gives text
    r.maxAlternatives = 1;
    r.onresult = (e) => (text = Array.from(e.results, (res) => res[0].transcript).join(" ").trim());
    r.onerror = (e) => {
      clearTimeout(timer);
      if (e.error === "no-speech" || e.error === "aborted") resolve(text);
      else reject(new Error(LISTEN_ERRORS[e.error] ?? `Voice input failed (${e.error})`));
    };
    r.onend = () => {
      clearTimeout(timer);
      resolve(text);
    };
    r.start();
    timer = setTimeout(stop, maxMs);
  });
  return { result, stop };
}
