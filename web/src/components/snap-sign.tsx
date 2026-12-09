"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import type { SignExtraction } from "@/lib/types";
import { ConfirmClaims } from "./confirm-claims";
import { MockNotice } from "./ui";

/** Phone photos are huge: shrink to 1600px JPEG before upload (faster, cheaper for the AI). */
async function shrink(file: File, max = 1600): Promise<Blob> {
  try {
    const bmp = await createImageBitmap(file);
    const scale = Math.min(1, max / Math.max(bmp.width, bmp.height));
    const canvas = document.createElement("canvas");
    canvas.width = Math.round(bmp.width * scale);
    canvas.height = Math.round(bmp.height * scale);
    canvas.getContext("2d")!.drawImage(bmp, 0, 0, canvas.width, canvas.height);
    return await new Promise((res) => canvas.toBlob((b) => res(b ?? file), "image/jpeg", 0.85));
  } catch {
    return file;
  }
}

export function SnapSign({ building }: { building: { id: string; name: string } }) {
  const router = useRouter();
  const [preview, setPreview] = useState<string | null>(null);
  const [status, setStatus] = useState<"pick" | "reading" | "review" | "error">("pick");
  const [result, setResult] = useState<SignExtraction | null>(null);
  const [error, setError] = useState<string | null>(null);

  // free the previous photo preview from memory
  useEffect(() => () => {
    if (preview) URL.revokeObjectURL(preview);
  }, [preview]);

  async function onFile(file: File | undefined) {
    if (!file) return;
    setResult(null);
    setPreview(URL.createObjectURL(file));
    setStatus("reading");
    setError(null);
    try {
      const body = new FormData();
      body.append("image", await shrink(file), "sign.jpg");
      body.append("building_id", building.id);
      const res = await fetch("/api/extract-sign", { method: "POST", body });
      if (!res.ok) throw new Error((await res.text()) || `Error ${res.status}`);
      setResult(await res.json());
      setStatus("review");
    } catch (e) {
      setError(e instanceof Error ? e.message : "Couldn't read the sign");
      setStatus("error");
    }
  }

  return (
    <div className="flex flex-col gap-4">
      {/* Back to the building: same pill as the building page's "All buildings" */}
      <Link href={`/b/${building.id}`} className="flex h-10 max-w-full items-center gap-1 self-start rounded-full border border-line bg-panel pl-3 pr-4 text-sm font-medium text-muted active:bg-panel-2">
        <span aria-hidden>←</span> <span className="truncate">{building.name}</span>
      </Link>
      <div>
        <h1 className="text-2xl font-bold">Snap a sign</h1>
        <p className="text-muted">Site plan, lift lobby, parking or delivery rules. The AI reads it, you check it.</p>
      </div>

      {preview && (
        // eslint-disable-next-line @next/next/no-img-element -- local blob preview
        <img src={preview} alt="Your sign photo" className="max-h-72 w-full rounded-2xl object-contain bg-panel" />
      )}

      {status !== "reading" && (
        <label
          className={`flex cursor-pointer items-center justify-center gap-2 rounded-xl font-bold ${
            status === "review"
              ? "order-last h-12 border border-line bg-panel-2 text-base text-ink"
              : "h-16 bg-gradient-to-r from-accent to-accent-2 text-accent-ink shadow-lg shadow-accent/30 text-xl"
          }`}
        >
          📷 {preview ? "Retake photo" : "Take a photo"}
          <input
            type="file"
            accept="image/*"
            capture="environment"
            className="sr-only"
            onChange={(e) => {
              onFile(e.target.files?.[0]);
              e.target.value = ""; // so picking the same photo again still works
            }}
          />
        </label>
      )}
      {status === "error" && <p className="text-bad">{error}</p>}
      {status === "reading" && <p className="animate-pulse text-lg text-accent-soft">Reading the sign…</p>}

      {status === "review" && result && (
        <>
          {result.mock && <MockNotice what="This is a fixed example, not your photo." />}
          {result.sign_type === "other" || !result.fields.length ? (
            <p className="text-bad">No rider rules found on this photo. Try a closer, straighter shot.</p>
          ) : (
            <>
              {!!result.unreadable_parts?.length && (
                <p className="rounded-lg bg-warn/10 px-3 py-2 text-sm text-warn">
                  Couldn&apos;t read: {result.unreadable_parts.join(", ")}
                </p>
              )}
              <ConfirmClaims
                buildingId={building.id}
                proposed={result.fields}
                source={{ tier: 2, type: "sign_photo" }}
                onSaved={() => router.push(`/b/${building.id}`)}
              />
            </>
          )}
        </>
      )}
    </div>
  );
}
