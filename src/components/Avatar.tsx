import type { CharacterId } from "@/lib/ai/characters";

/** Avatarele personajelor: desene proprii, fără elemente de marcă. */
export function Avatar({ id, size = 40 }: { id: CharacterId; size?: number }) {
  const common = { width: size, height: size, viewBox: "0 0 40 40", "aria-hidden": true } as const;
  switch (id) {
    case "telefonul":
      return (
        <svg {...common}>
          <rect x="1" y="1" width="38" height="38" rx="12" fill="#ff6a4d" />
          <rect x="12" y="6" width="16" height="28" rx="4" fill="#1a0d09" />
          <circle cx="17" cy="17" r="2" fill="#fff" />
          <circle cx="23" cy="17" r="2" fill="#fff" />
          <path d="M16.5 23.5c2 1.6 5 1.6 7 0" stroke="#fff" strokeWidth="1.6" strokeLinecap="round" fill="none" />
          <rect x="18" y="8" width="4" height="1.4" rx=".7" fill="#ff6a4d" />
        </svg>
      );
    case "bifa":
      return (
        <svg {...common}>
          <rect x="1" y="1" width="38" height="38" rx="12" fill="#b8a6ff" />
          <path d="M9 21l5 5 9-11" stroke="#17161f" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" fill="none" />
          <path d="M18 26l9-11" stroke="#17161f" strokeWidth="3" strokeLinecap="round" fill="none" />
          <circle cx="29" cy="25" r="1.6" fill="#17161f" />
        </svg>
      );
    case "lastseen":
      return (
        <svg {...common}>
          <rect x="1" y="1" width="38" height="38" rx="12" fill="#7fe3b3" />
          <circle cx="20" cy="20" r="11" stroke="#17161f" strokeWidth="2.4" fill="none" />
          <path d="M20 13v7l4.5 3" stroke="#17161f" strokeWidth="2.4" strokeLinecap="round" fill="none" />
        </svg>
      );
    case "memento":
      return (
        <svg {...common}>
          <rect x="1" y="1" width="38" height="38" rx="12" fill="#ffcf6b" />
          <circle cx="20" cy="22" r="10" stroke="#17161f" strokeWidth="2.4" fill="none" />
          <path d="M20 16v6h4" stroke="#17161f" strokeWidth="2.4" strokeLinecap="round" fill="none" />
          <path d="M9 11l4-3M31 11l-4-3" stroke="#17161f" strokeWidth="2.4" strokeLinecap="round" />
        </svg>
      );
    case "99plus":
      return (
        <svg {...common}>
          <rect x="1" y="1" width="38" height="38" rx="12" fill="#ff6b7a" />
          <text x="20" y="25" textAnchor="middle" fontSize="13" fontWeight="800" fill="#17161f">99+</text>
        </svg>
      );
  }
}
