"use client";

import { useState } from "react";
import type { CustomerMessage } from "@/lib/customer-message";
import { IconChat, IconCheck, IconSend } from "./icons";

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
    <section className="flex flex-col gap-3 rounded-[28px] border border-accent/40 bg-panel p-4" aria-labelledby="msg-h">
      <div>
        <h2 id="msg-h" className="flex items-center gap-2 text-sm font-semibold uppercase tracking-[0.2em]">
          <IconChat className="h-[18px] w-[18px] text-accent" />
          Message the customer
        </h2>
        <p className="mt-1 text-sm text-accent-soft">{message.reason}</p>
      </div>
      <p className="rounded-[20px] bg-bg px-3.5 py-3 text-base leading-snug">“{message.text}”</p>
      <button
        type="button"
        onClick={send}
        className="flex h-14 items-center justify-center gap-2 rounded-full bg-accent text-sm font-bold uppercase tracking-[0.16em] text-accent-ink active:opacity-90"
      >
        {status === "copied" ? (
          <>
            <IconCheck className="h-5 w-5" /> Copied, paste it in the chat
          </>
        ) : (
          <>
            <IconSend className="h-5 w-5" /> Send message
          </>
        )}
      </button>
      {status === "failed" && <p className="text-sm text-bad">Couldn&apos;t copy. Press and hold the message above to copy it.</p>}
    </section>
  );
}
