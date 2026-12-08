"use client";

// Browser speech: free, no API key. Azure / MERaLiON can replace these later.

function pickVoice(): SpeechSynthesisVoice | undefined {
  const voices = window.speechSynthesis.getVoices();
  for (const lang of ["en-SG", "en-GB", "en-AU", "en-US"]) {
    const v = voices.find((v) => v.lang.replace("_", "-") === lang);
    if (v) return v;
  }
  return voices.find((v) => v.lang.startsWith("en"));
}

export function canSpeak() {
  return typeof window !== "undefined" && "speechSynthesis" in window;
}

export function speak(text: string, onEnd?: () => void) {
  if (!canSpeak()) return onEnd?.();
  const synth = window.speechSynthesis;
  synth.cancel();
  const u = new SpeechSynthesisUtterance(text);
  const voice = pickVoice();
  if (voice) u.voice = voice;
  u.lang = voice?.lang ?? "en-SG";
  u.rate = 1.05;
  u.onend = () => onEnd?.();
  u.onerror = () => onEnd?.();
  synth.speak(u);
}

export function stopSpeaking() {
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
  onresult: ((e: { results: { 0: { transcript: string } }[] }) => void) | null;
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

/** Listen for one phrase. Resolves with the text ("" if nothing was heard). */
export function listenOnce(lang = "en-SG"): Promise<string> {
  const R = Recognizer();
  if (!R) return Promise.reject(new Error("Voice input isn't supported in this browser"));
  return new Promise((resolve, reject) => {
    const r = new R();
    let text = "";
    r.lang = lang;
    r.interimResults = false;
    r.maxAlternatives = 1;
    r.onresult = (e) => (text = e.results[0][0].transcript);
    r.onerror = (e) => (e.error === "no-speech" ? resolve("") : reject(new Error(e.error)));
    r.onend = () => resolve(text);
    r.start();
  });
}
