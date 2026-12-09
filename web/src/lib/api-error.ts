// Turns a failed /api/structure-tip or /api/extract-sign call into one error the tip and sign pages
// can act on. Used on: tip page (/b/[id]/tip), snap-a-sign page (/b/[id]/snap).
//
// aiDown = the AI couldn't answer (busy, daily limit used up, key problem, no internet...).
// Then the page shows a friendly message and lets the rider pick the field and type the rule,
// so a tip is never lost because the AI is down.
// Not aiDown = something about the input itself (no audio, photo too big): show the message.

export class ApiError extends Error {
  aiDown: boolean;
  constructor(message: string, aiDown: boolean) {
    super(message);
    this.aiDown = aiDown;
  }
}

/** Read the error out of a failed response. The routes send JSON { error: code, message } when the AI failed. */
export async function apiError(res: Response): Promise<ApiError> {
  const body = await res.text().catch(() => "");
  try {
    const json = JSON.parse(body) as { error?: string; message?: string };
    if (json.error) return new ApiError(json.message ?? json.error, true);
  } catch {
    /* plain text answer */
  }
  // 400 / 413: the input was wrong (empty, too large). Anything else (server crash, timeout): treat as AI down.
  return new ApiError(body || `Error ${res.status}`, res.status !== 400 && res.status !== 413);
}

/** Any other failure (fetch threw: offline, request cancelled...) also counts as "AI down". */
export function toApiError(e: unknown): ApiError {
  return e instanceof ApiError ? e : new ApiError(e instanceof Error ? e.message : String(e), true);
}
