import type { ReactNode } from "react";

// Line icons that replace the emoji (Mission + Treat design).
// Used on: every page. Each icon is a 24x24 stroke drawing that takes the text colour (currentColor),
// so `text-accent` makes it orange. Pass className for size, e.g. <IconPin className="h-4 w-4" />.
// All are decorative (aria-hidden): the button or text next to them says what they mean.

type P = { className?: string; strokeWidth?: number };

function Svg({ className = "h-5 w-5", strokeWidth = 2, children }: P & { children: ReactNode }) {
  return (
    <svg
      aria-hidden
      viewBox="0 0 24 24"
      className={`shrink-0 ${className}`}
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      {children}
    </svg>
  );
}

/** Map pin: logo, Near me, "You're at", addresses */
export const IconPin = (p: P) => (
  <Svg {...p}>
    <path d="M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11z" />
    <circle cx="12" cy="10" r="2.5" />
  </Svg>
);

/** Magnifier: search bar */
export const IconSearch = (p: P) => (
  <Svg {...p}>
    <circle cx="11" cy="11" r="7" />
    <path d="m20 20-3.5-3.5" />
  </Svg>
);

/** Microphone: voice search, Add a tip, record tip */
export const IconMic = (p: P) => (
  <Svg {...p}>
    <rect x="9" y="3" width="6" height="12" rx="3" />
    <path d="M5 11a7 7 0 0 0 14 0M12 18v3" />
  </Svg>
);

/** Filled square: stop (listening, recording, speaking) */
export const IconStop = ({ className = "h-4 w-4" }: P) => (
  <svg aria-hidden viewBox="0 0 24 24" className={`shrink-0 ${className}`}>
    <rect x="6" y="6" width="12" height="12" rx="2" fill="currentColor" />
  </svg>
);

/** Filled triangle: play briefing */
export const IconPlay = ({ className = "h-3 w-3" }: P) => (
  <svg aria-hidden viewBox="0 0 24 24" className={`shrink-0 ${className}`}>
    <path d="M6 3v18l15-9z" fill="currentColor" />
  </svg>
);

/** Camera: snap a sign */
export const IconCamera = (p: P) => (
  <Svg {...p}>
    <path d="M4 8h3l2-3h6l2 3h3v11H4z" />
    <circle cx="12" cy="13" r="3.5" />
  </Svg>
);

/** Left chevron: back pills */
export const IconBack = (p: P) => (
  <Svg {...p}>
    <path d="m15 6-6 6 6 6" />
  </Svg>
);

/** Right arrow: "see more" links */
export const IconArrow = (p: P) => (
  <Svg {...p}>
    <path d="M5 12h14M13 6l6 6-6 6" />
  </Svg>
);

/** Down chevron: open/close the score checklist */
export const IconChevronDown = (p: P) => (
  <Svg {...p}>
    <path d="m6 9 6 6 6-6" />
  </Svg>
);

/** Tick: copied, still true */
export const IconCheck = (p: P) => (
  <Svg {...p}>
    <path d="m5 12 5 5 9-10" />
  </Svg>
);

/** Cross: wrong */
export const IconX = (p: P) => (
  <Svg {...p}>
    <path d="M6 6l12 12M18 6 6 18" />
  </Svg>
);

/** Bar chart: Scores link in the header */
export const IconChart = (p: P) => (
  <Svg {...p}>
    <path d="M5 20V11M12 20V5M19 20v-6" />
  </Svg>
);

/** Compass: navigate, 404 */
export const IconCompass = (p: P) => (
  <Svg {...p}>
    <circle cx="12" cy="12" r="9" />
    <path d="m15.5 8.5-2 5-5 2 2-5z" />
  </Svg>
);

/** Speech bubble: message the customer, notes */
export const IconChat = (p: P) => (
  <Svg {...p}>
    <path d="M4 5h16v11H9l-5 4z" />
  </Svg>
);

/** Paper plane: send message */
export const IconSend = (p: P) => (
  <Svg {...p}>
    <path d="M21 3 3 10l7 3 3 7z" />
    <path d="m10 13 4-4" />
  </Svg>
);

/** Scooter: ride mode, ride-in rule, motorcycle lots */
export const IconScooter = (p: P) => (
  <Svg {...p}>
    <circle cx="6" cy="17" r="3" />
    <circle cx="18" cy="17" r="3" />
    <path d="M9 17h6l-2-8h3M13 9l-1-3H9M6 14l3-5" />
  </Svg>
);

// ---- Building types (round tiles on the lists) ----

/** HDB block: tall slab with windows */
export const IconBlock = (p: P) => (
  <Svg {...p}>
    <path d="M5 21V4h10v17M15 9h4v12M3 21h18M8 8h2M8 12h2M8 16h2" />
  </Svg>
);

/** Condo: house shape with a gate */
export const IconCondo = (p: P) => (
  <Svg {...p}>
    <path d="M4 21V9l8-5 8 5v12M3 21h18M9 21v-6h6v6" />
  </Svg>
);

/** Office: building with grid of windows */
export const IconOffice = (p: P) => (
  <Svg {...p}>
    <rect x="5" y="3" width="14" height="18" rx="1" />
    <path d="M9 7h2M13 7h2M9 11h2M13 11h2M9 15h2M13 15h2" />
  </Svg>
);

/** Mall: shopping bag */
export const IconBag = (p: P) => (
  <Svg {...p}>
    <path d="M5 8h14l-1 13H6z" />
    <path d="M9 8a3 3 0 0 1 6 0" />
  </Svg>
);

// ---- Rule fields (rule cards on the building page) ----

/** Parking: P in a rounded square */
export const IconParking = (p: P) => (
  <Svg {...p}>
    <rect x="4" y="4" width="16" height="16" rx="3" />
    <path d="M10 16V8h3a2.5 2.5 0 0 1 0 5h-3" />
  </Svg>
);

/** Gate */
export const IconGate = (p: P) => (
  <Svg {...p}>
    <path d="M4 21V5M20 21V5M4 9h16M8 9v12M12 9v12M16 9v12" />
  </Svg>
);

/** Steps: numbered list */
export const IconSteps = (p: P) => (
  <Svg {...p}>
    <path d="M10 6h10M10 12h10M10 18h10M4 6h1M4 12h1M4 18h1" />
  </Svg>
);

/** Parcel: drop-off */
export const IconBox = (p: P) => (
  <Svg {...p}>
    <path d="m12 3 8 4.5v9L12 21l-8-4.5v-9z" />
    <path d="m4 7.5 8 4.5 8-4.5M12 12v9" />
  </Svg>
);

/** Shield: guardhouse */
export const IconShield = (p: P) => (
  <Svg {...p}>
    <path d="M12 3 5 6v6c0 4.5 3 7.5 7 9 4-1.5 7-4.5 7-9V6z" />
  </Svg>
);

/** Padlock: lockers */
export const IconLock = (p: P) => (
  <Svg {...p}>
    <rect x="5" y="11" width="14" height="10" rx="2" />
    <path d="M8 11V8a4 4 0 0 1 8 0v3" />
  </Svg>
);

/** Lift: doors with up/down arrows */
export const IconLift = (p: P) => (
  <Svg {...p}>
    <rect x="4" y="3" width="16" height="18" rx="2" />
    <path d="m9 8 1.5-1.5L12 8M9 15.5l1.5 1.5 1.5-1.5M15 6v12" />
  </Svg>
);

/** Clock: grace period */
export const IconClock = (p: P) => (
  <Svg {...p}>
    <circle cx="12" cy="12" r="9" />
    <path d="M12 7v5l3 2" />
  </Svg>
);
