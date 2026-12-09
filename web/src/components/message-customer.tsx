"use client";

import { useState } from "react";
import type { CustomerMessage } from "@/lib/customer-message";

// Building page: "Message customer" card, shown only when riders can't go up (see lib/customer-message.ts).
// Tapping opens the phone's share sheet (WhatsApp, Telegram, the delivery app chat...).
// Where sharing isn't available, the message is copied so the rider can paste it.

export function MessageCustomer({ message }: { message: CustomerMessage }) {
  const [status, setStatus] = useState<"idle" | "copied" | "failed">("idle");

  async function send() {
    try {
      if (navigator.share) {
        await navigator.share({ text: message.text });
        return;
      }
      await navigator.clipboard.writeText(message.text);
      setStatus("copied");
    } catch (e) {
      // The rider closed the share sheet: not an error
      if (e instanceof DOMException && e.name === "AbortError") return;
      try {
        await navigator.clipboard.writeText(message.text);
        setStatus("copied");
      } catch {
        setStatus("failed");
      }
    }
  }

  return (
    <section className="flex flex-col gap-3 rounded-3xl border border-accent/50 bg-accent/10 p-4" aria-labelledby="msg-h">
      <div>
        <h2 id="msg-h" className="text-lg font-semibold">
          <span aria-hidden>💬 </span>Message the customer
        </h2>
        <p className="text-sm text-accent-soft">{message.reason}</p>
      </div>
      <p className="rounded-2xl bg-panel px-3 py-2.5 text-base leading-snug">“{message.text}”</p>
      <button
        type="button"
        onClick={send}
        className="flex h-14 items-center justify-center gap-2 rounded-2xl bg-accent text-lg font-bold text-accent-ink active:opacity-90"
      >
        {status === "copied" ? "✓ Copied, paste it in the chat" : "📤 Send message"}
      </button>
      {status === "failed" && <p className="text-sm text-bad">Couldn&apos;t copy. Press and hold the message above to copy it.</p>}
    </section>
  );
}
