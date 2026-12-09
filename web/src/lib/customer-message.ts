import type { CurrentRule } from "./trust";
import type { TKey } from "./i18n";

// "Message customer": when riders can't go up, the rider sends the customer a ready-made message
// instead of typing while standing at the gate. Decided from the current rules only (no AI).
// The message stays in English whatever language the app is in: the customer reads it, not the rider.

export type CustomerMessage = {
  kind: "left_at_guardhouse" | "come_down";
  reason: TKey; // why the card is showing, in plain words (translated on screen)
  text: string; // the message the rider sends
};

const COME_DOWN_WORDS = /guardhouse|guard house|lobby|come down|collect|security|residents only|not allowed|cannot go up|can't go up/i;

export function customerMessage(buildingName: string, rules: CurrentRule[]): CustomerMessage | null {
  const rule = (f: CurrentRule["field"]) => rules.find((r) => r.field === f);
  const guardhouse = rule("guardhouse_accepts");
  const dropOff = rule("drop_off");
  const lifts = rule("lift_access");
  const access = rule("access_steps");

  // 1. The guardhouse holds orders: leave it there and tell the customer where to collect
  if (guardhouse?.value.tone === "good") {
    return {
      kind: "left_at_guardhouse",
      reason: "Guardhouse holds orders",
      // Asks first: leaving food at the guardhouse is the customer's call, not the rider's
      text: `Hi! I'm at ${buildingName} with your order. Is it OK if I leave it at the guardhouse for you to collect? Thank you!`,
    };
  }

  // 2. Riders can't reach the door: ask the customer to come down
  const blocked =
    (dropOff && COME_DOWN_WORDS.test(dropOff.value.text) && dropOff.value.tone !== "good") ||
    lifts?.value.tone === "bad" ||
    (access?.value.tone === "bad" && COME_DOWN_WORDS.test(access.value.text));
  if (blocked) {
    return {
      kind: "come_down",
      reason: lifts?.value.tone === "bad" ? "Riders can't use the lifts" : "Drop-off is at the guardhouse / lobby",
      text: `Hi! I'm at the ${buildingName} guardhouse with your order. Riders aren't allowed up here. Could you come down to collect it? Thank you!`,
    };
  }
  return null;
}
