"use client";

import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import type { SignExtraction } from "@/lib/types";
import { ConfirmClaims } from "./confirm-claims";
import { BackPill, MockNotice, PageTitle } from "./ui";
import { IconCamera } from "./icons";
import { apiError, toApiError } from "@/lib/api-error";
import { useT } from "@/lib/lang-store";

/** A sign rule typed by hand when the AI is down: the rider read it, no AI check. */
const MANUAL_CONFIDENCE = 0.7;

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
  const { t, tx } = useT();
  const [preview, setPreview] = useState<string | null>(null);
  // "manual": the AI couldn't read the photo, so the rider types what the sign says
  const [status, setStatus] = useState<"pick" | "reading" | "review" | "error" | "manual">("pick");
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
      if (!res.ok) throw await apiError(res);
      setResult(await res.json());
      setStatus("review");
    } catch (e) {
      const err = toApiError(e);
      if (err.aiDown) console.warn("AI unavailable, switching to manual entry:", err.message);
      setError(err.message);
      setStatus(err.aiDown ? "manual" : "error");
    }
  }

  return (
    <div className="flex flex-col gap-4">
      {/* Back to the building: same pill as the building page's "All buildings" */}
      <BackPill href={`/b/${building.id}`}>{building.name}</BackPill>
      <div>
        <PageTitle eyebrow={t("Rules on a board or gate")}>
          {t("Snap a")} <span className="text-accent">{t("sign")}</span>
        </PageTitle>
        <p className="mt-2 text-muted">{t("Site plan, lift lobby, parking or delivery rules. The AI reads it, you check it.")}</p>
      </div>

      {preview && (
        // eslint-disable-next-line @next/next/no-img-element -- local blob preview
        <img src={preview} alt={t("Your sign photo")} className="max-h-72 w-full rounded-[22px] object-contain bg-panel" />
      )}

      {status !== "reading" && (
        <label
          className={`flex cursor-pointer items-center justify-center gap-2 rounded-full font-bold uppercase tracking-[0.18em] ${
            status === "review" || status === "manual"
              ? "order-last h-12 bg-panel text-xs text-ink"
              : "h-16 bg-accent text-sm text-accent-ink"
          }`}
        >
          <IconCamera className="h-5 w-5" />
          {preview ? t("Retake photo") : t("Take a photo")}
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
      {status === "error" && error && <p className="text-bad">{tx(error)}</p>}
      {status === "reading" && <p className="animate-pulse text-lg text-accent-soft">{t("Reading the sign…")}</p>}

      {/* AI down: the rider types what the sign says, picks the field, and saves as usual */}
      {status === "manual" && (
        <>
          <p role="status" className="rounded-2xl bg-warn/10 px-3 py-2 text-sm text-warn">
            {t("The AI can't read the photo right now (busy or at its daily limit). You can still save the rule: pick what it's about and type what the sign says.")}
          </p>
          <ConfirmClaims
            manual
            buildingId={building.id}
            proposed={[{ field: "note", value: "", confidence: MANUAL_CONFIDENCE }]}
            source={{ tier: 2, type: "sign_photo" }}
            onSaved={() => router.push(`/b/${building.id}`)}
          />
        </>
      )}

      {status === "review" && result && (
        <>
          {result.mock && <MockNotice what="This is a fixed example, not your photo." />}
          {result.sign_type === "other" || !result.fields.length ? (
            <p className="text-bad">{t("No rider rules found on this photo. Try a closer, straighter shot.")}</p>
          ) : (
            <>
              {!!result.unreadable_parts?.length && (
                <p className="rounded-2xl bg-warn/10 px-3 py-2 text-sm text-warn">
                  {t("Couldn't read")}: {result.unreadable_parts.join(", ")}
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
