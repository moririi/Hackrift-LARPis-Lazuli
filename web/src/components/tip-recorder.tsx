"use client";

import { useRouter } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import type { TipClaims } from "@/lib/types";
import { ConfirmClaims } from "./confirm-claims";
import { BackPill, MockNotice, PageTitle } from "./ui";
import { IconMic, IconStop } from "./icons";
import { toWav } from "@/lib/wav";

const SECONDS = 5;

export function TipRecorder({ building }: { building: { id: string; name: string } }) {
  const router = useRouter();
  const [status, setStatus] = useState<"idle" | "starting" | "recording" | "thinking" | "review" | "error">("idle");
  const [left, setLeft] = useState(SECONDS);
  const [typed, setTyped] = useState("");
  const [result, setResult] = useState<TipClaims | null>(null);
  const [error, setError] = useState<string | null>(null);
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

  async function send(input: { audio?: Blob; text?: string }) {
    if (!alive.current) return;
    setStatus("thinking");
    setError(null);
    try {
      const body = new FormData();
      if (input.audio) body.append("audio", input.audio, input.audio.type === "audio/wav" ? "tip.wav" : "tip.audio");
      if (input.text) body.append("text", input.text);
      body.append("building_id", building.id);
      const res = await fetch("/api/structure-tip", { method: "POST", body });
      if (!res.ok) throw new Error((await res.text()) || `Error ${res.status}`);
      const json = await res.json();
      if (!alive.current) return;
      setResult(json);
      setStatus("review");
    } catch (e) {
      if (!alive.current) return;
      setError(e instanceof Error ? e.message : "Couldn't process the tip");
      setStatus("error");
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
        <PageTitle eyebrow="After drop-off">
          Add a <span className="text-accent">tip</span>
        </PageTitle>
        <p className="mt-2 text-muted">5 seconds. Any language, Singlish OK. e.g. &ldquo;Guard say cannot leave at guardhouse, must go up.&rdquo;</p>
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
                <IconStop className="h-5 w-5" /> Recording… {left}s
              </>
            ) : status === "starting" ? (
              "Starting mic…"
            ) : (
              <>
                {/* Black circle with the orange mic, like the Play briefing button */}
                <span aria-hidden className="grid h-11 w-11 place-items-center rounded-full bg-bg text-accent">
                  <IconMic className="h-5 w-5" strokeWidth={2.2} />
                </span>
                Tap to record tip
              </>
            )}
          </button>
          {error && <p className="text-bad">{error}</p>}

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
              Or type it
            </label>
            <textarea
              id="typed"
              name="typed"
              rows={2}
              value={typed}
              onChange={(e) => setTyped(e.target.value)}
              placeholder="e.g. Park at the motorcycle lots behind Block B"
              className="rounded-[22px] border border-transparent bg-panel px-4 py-3 text-base placeholder:text-muted focus:border-accent focus:outline-none"
            />
            <button
              type="submit"
              className={`h-12 rounded-full text-xs font-bold uppercase tracking-[0.18em] ${
                typed.trim() ? "bg-accent text-accent-ink" : "bg-panel text-ink"
              }`}
            >
              Send tip
            </button>
          </form>
        </>
      )}

      {status === "thinking" && <p className="animate-pulse text-lg text-accent-soft">Understanding your tip…</p>}

      {status === "review" && result && (
        <>
          {result.mock && <MockNotice what="Fixed or keyword-based example." />}
          {result.transcript && (
            <p className="rounded-[22px] bg-panel p-3.5 text-muted">
              Heard: <q className="italic text-ink">{result.transcript}</q>
            </p>
          )}
          {result.not_a_rule || !result.claims.length ? (
            <div className="flex flex-col gap-3">
              <p className="text-warn">No building rule in that tip. Try saying where to park, the gate, or the lift.</p>
              <button type="button" onClick={() => setStatus("idle")} className="h-12 rounded-full bg-panel text-xs font-bold uppercase tracking-[0.18em]">
                Try again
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
                Start over
              </button>
            </>
          )}
        </>
      )}
    </div>
  );
}
