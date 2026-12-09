"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import type { TipClaims } from "@/lib/types";
import { ConfirmClaims, guessField } from "./confirm-claims";
import { BackPill, MockNotice, PageTitle } from "./ui";
import { IconMic, IconStop } from "./icons";
import { toWav } from "@/lib/wav";
import { apiError, toApiError } from "@/lib/api-error";
import { useT } from "@/lib/lang-store";

/** Rules the rider types by hand when the AI is down: their own words, not yet confirmed by anyone. */
const MANUAL_CONFIDENCE = 0.7;

type Input = { audio?: Blob; text?: string };

const SECONDS = 5;

export function TipRecorder({ building }: { building: { id: string; name: string } }) {
  const router = useRouter();
  const { t, tx } = useT();
  // "manual": the AI couldn't answer, so the rider picks the field and types the rule themselves
  const [status, setStatus] = useState<"idle" | "starting" | "recording" | "thinking" | "review" | "error" | "manual">("idle");
  const [left, setLeft] = useState(SECONDS);
  const [typed, setTyped] = useState("");
  const [result, setResult] = useState<TipClaims | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [manualText, setManualText] = useState(""); // what the rider typed, to start the manual form with
  const lastInput = useRef<Input | null>(null); // for "Try the AI again"
  const recorder = useRef<MediaRecorder | null>(null);
  const timer = useRef<ReturnType<typeof setInterval> | null>(null);
  const alive = useRef(true);

  // Leaving the page mid-recording: stop the mic and ignore the result
  useEffect(() => {
    alive.current = true;
    return () => {
      alive.current = false;
      if (timer.current) clearInterval(timer.current);
      const rec = recorder.current;
      if (rec && rec.state === "recording") rec.stop();
    };
  }, []);

  function stopRecording() {
    if (timer.current) clearInterval(timer.current);
    timer.current = null;
    const rec = recorder.current;
    if (rec && rec.state === "recording") rec.stop();
  }

  async function send(input: Input) {
    if (!alive.current) return;
    lastInput.current = input;
    setStatus("thinking");
    setError(null);
    try {
      const body = new FormData();
      if (input.audio) body.append("audio", input.audio, input.audio.type === "audio/wav" ? "tip.wav" : "tip.audio");
      if (input.text) body.append("text", input.text);
      body.append("building_id", building.id);
      const res = await fetch("/api/structure-tip", { method: "POST", body });
      if (!res.ok) throw await apiError(res);
      const json = await res.json();
      if (!alive.current) return;
      setResult(json);
      setStatus("review");
    } catch (e) {
      if (!alive.current) return;
      const err = toApiError(e);
      if (err.aiDown) {
        // Busy, daily limit, no internet...: don't lose the tip, let the rider save it by hand
        console.warn("AI unavailable, switching to manual entry:", err.message);
        setManualText(input.text ?? "");
        setStatus("manual");
      } else {
        setError(err.message);
        setStatus("error");
      }
    }
  }

  async function record() {
    if (status === "starting" || status === "recording") return; // a double tap must not start two recordings
    setError(null);
    setStatus("starting");
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      if (!alive.current) return stream.getTracks().forEach((t) => t.stop());
      const rec = new MediaRecorder(stream);
      const chunks: Blob[] = [];
      rec.ondataavailable = (e) => e.data.size && chunks.push(e.data);
      rec.onstop = async () => {
        stream.getTracks().forEach((t) => t.stop());
        if (!alive.current) return;
        const raw = new Blob(chunks, { type: rec.mimeType || "audio/webm" });
        if (!raw.size) {
          setError("Nothing was recorded. Try again, or type the tip below.");
          setStatus("error");
          return;
        }
        setStatus("thinking");
        // WAV works with every speech model; fall back to the raw recording if conversion fails
        const audio = await toWav(raw).catch(() => raw);
        send({ audio });
      };
      recorder.current = rec;
      rec.start();
      setStatus("recording");
      setLeft(SECONDS);
      let s = SECONDS;
      timer.current = setInterval(() => {
        s -= 1;
        setLeft(s);
        if (s <= 0) stopRecording();
      }, 1000);
    } catch {
      setError("Microphone blocked. Allow it in the browser, or type the tip below.");
      setStatus("error");
    }
  }

  return (
    <div className="flex flex-col gap-4">
      {/* Back to the building: same pill as the building page's "All buildings" */}
      <BackPill href={`/b/${building.id}`}>{building.name}</BackPill>
      <div>
        <PageTitle eyebrow={t("After drop-off")}>
          {t("Add a")} <span className="text-accent">{t("tip")}</span>
        </PageTitle>
        <p className="mt-2 text-muted">{t("5 seconds. Any language, Singlish OK. e.g. “Guard say cannot leave at guardhouse, must go up.”")}</p>
      </div>

      {(status === "idle" || status === "error" || status === "starting" || status === "recording") && (
        <>
          <button
            type="button"
            onClick={() => (status === "recording" ? stopRecording() : record())}
            className={`flex h-24 items-center justify-center gap-3 rounded-[32px] text-base font-bold uppercase tracking-[0.18em] ${
              status === "recording" ? "animate-pulse bg-bad text-bg" : "bg-accent text-accent-ink"
            }`}
          >
            {status === "recording" ? (
              <>
                <IconStop className="h-5 w-5" /> {t("Recording… {s}s", { s: left })}
              </>
            ) : status === "starting" ? (
              t("Starting mic…")
            ) : (
              <>
                {/* Black circle with the orange mic, like the Play briefing button */}
                <span aria-hidden className="grid h-11 w-11 place-items-center rounded-full bg-bg text-accent">
                  <IconMic className="h-5 w-5" strokeWidth={2.2} />
                </span>
                {t("Tap to record tip")}
              </>
            )}
          </button>
          {error && <p className="text-bad">{tx(error)}</p>}

          <form
            onSubmit={(e) => {
              e.preventDefault();
              // Read the box itself, not just state: text typed before the page finished loading still counts
              const box = e.currentTarget.elements.namedItem("typed") as HTMLTextAreaElement;
              const text = (box.value || typed).trim();
              if (text) send({ text });
              else box.focus();
            }}
            className="flex flex-col gap-2"
          >
            <label htmlFor="typed" className="text-xs font-semibold uppercase tracking-[0.18em] text-muted">
              {t("Or type it")}
            </label>
            <textarea
              id="typed"
              name="typed"
              rows={2}
              value={typed}
              onChange={(e) => setTyped(e.target.value)}
              placeholder={t("e.g. Park at the motorcycle lots behind Block B")}
              className="rounded-[22px] border border-transparent bg-panel px-4 py-3 text-base placeholder:text-muted focus:border-accent focus:outline-none"
            />
            <button
              type="submit"
              className={`h-12 rounded-full text-xs font-bold uppercase tracking-[0.18em] ${
                typed.trim() ? "bg-accent text-accent-ink" : "bg-panel text-ink"
              }`}
            >
              {t("Send tip")}
            </button>
          </form>
        </>
      )}

      {status === "thinking" && <p className="animate-pulse text-lg text-accent-soft">{t("Understanding your tip…")}</p>}

      {/* AI down: same save as usual, but the rider picks the field and types the rule */}
      {status === "manual" && (
        <>
          <p role="status" className="rounded-2xl bg-warn/10 px-3 py-2 text-sm text-warn">
            {t("The AI can't help right now (busy or at its daily limit). You can still save your tip: pick what it's about and type the rule.")}
          </p>
          <ConfirmClaims
            manual
            buildingId={building.id}
            proposed={[
              {
                field: guessField(manualText),
                value: manualText,
                confidence: MANUAL_CONFIDENCE,
                evidence_text: manualText || undefined, // the rider's own words, if they typed the tip
              },
            ]}
            source={{ tier: 3, type: "rider_tip" }}
            onSaved={() => router.push(`/b/${building.id}`)}
          />
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => lastInput.current && send(lastInput.current)}
              className="h-12 rounded-full bg-panel text-xs font-bold uppercase tracking-[0.14em]"
            >
              {t("Try the AI again")}
            </button>
            <button
              type="button"
              onClick={() => setStatus("idle")}
              className="h-12 rounded-full bg-panel text-xs font-bold uppercase tracking-[0.14em]"
            >
              {t("Start over")}
            </button>
          </div>
        </>
      )}

      {status === "review" && result && (
        <>
          {result.mock && <MockNotice what="Fixed or keyword-based example." />}
          {result.transcript && (
            <p className="rounded-[22px] bg-panel p-3.5 text-muted">
              {t("Heard")}: <q className="italic text-ink">{result.transcript}</q>
            </p>
          )}
          {result.not_a_rule || !result.claims.length ? (
            <div className="flex flex-col gap-3">
              <p className="text-warn">{t("No building rule in that tip. Try saying where to park, the gate, or the lift.")}</p>
              <button type="button" onClick={() => setStatus("idle")} className="h-12 rounded-full bg-panel text-xs font-bold uppercase tracking-[0.18em]">
                {t("Try again")}
              </button>
            </div>
          ) : (
            <>
              <ConfirmClaims
                buildingId={building.id}
                // What the rider said goes with every rule from this tip, saved as its evidence
                proposed={result.claims.map((c) => ({ ...c, evidence_text: result.transcript }))}
                source={{ tier: 3, type: "rider_tip" }}
                onSaved={() => router.push(`/b/${building.id}`)}
              />
              <button
                type="button"
                onClick={() => setStatus("idle")}
                className="h-12 rounded-full bg-panel text-xs font-bold uppercase tracking-[0.18em]"
              >
                {t("Start over")}
              </button>
            </>
          )}
        </>
      )}
    </div>
  );
}
