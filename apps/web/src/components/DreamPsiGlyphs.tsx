"use client";

export function QuillLeafGlyph({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      className={className}
    >
      <path
        d="M19.5 4.5C13.8 4.9 8.7 8.4 6.5 14.3L5 19.5L10.2 18C15.9 15.9 19.2 10.9 19.5 4.5Z"
        stroke="currentColor"
        strokeWidth="1.4"
        strokeLinejoin="round"
      />
      <path
        d="M5 19.5L14.5 9.8"
        stroke="currentColor"
        strokeWidth="1.3"
        strokeLinecap="round"
      />
      <path
        d="M9.6 14.9C8.2 13.8 7.5 12.2 7.5 10.6"
        stroke="currentColor"
        strokeWidth="1.2"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function WaxSealGlyph({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      className={className}
    >
      <path
        d="M12 3.2L14.1 4.4L16.5 4.1L17.8 6.2L19.9 7.5L19.6 9.9L20.8 12L19.6 14.1L19.9 16.5L17.8 17.8L16.5 19.9L14.1 19.6L12 20.8L9.9 19.6L7.5 19.9L6.2 17.8L4.1 16.5L4.4 14.1L3.2 12L4.4 9.9L4.1 7.5L6.2 6.2L7.5 4.1L9.9 4.4L12 3.2Z"
        stroke="currentColor"
        strokeWidth="1.35"
        strokeLinejoin="round"
      />
      <circle
        cx="12"
        cy="12"
        r="4.2"
        stroke="currentColor"
        strokeWidth="1.25"
      />
      <path
        d="M10.2 13.3C10.5 11.4 11.9 10.2 13.8 10C13.5 11.9 12.2 13.1 10.2 13.3Z"
        stroke="currentColor"
        strokeWidth="1.1"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function CompassBloomGlyph({
  className = "h-4 w-4",
}: {
  className?: string;
}) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      className={className}
    >
      <path
        d="M12 3.5C13.8 7 13.8 9.2 12 12C10.2 9.2 10.2 7 12 3.5Z"
        stroke="currentColor"
        strokeWidth="1.3"
        strokeLinejoin="round"
      />
      <path
        d="M12 20.5C10.2 17 10.2 14.8 12 12C13.8 14.8 13.8 17 12 20.5Z"
        stroke="currentColor"
        strokeWidth="1.3"
        strokeLinejoin="round"
      />
      <path
        d="M3.5 12C7 10.2 9.2 10.2 12 12C9.2 13.8 7 13.8 3.5 12Z"
        stroke="currentColor"
        strokeWidth="1.3"
        strokeLinejoin="round"
      />
      <path
        d="M20.5 12C17 13.8 14.8 13.8 12 12C14.8 10.2 17 10.2 20.5 12Z"
        stroke="currentColor"
        strokeWidth="1.3"
        strokeLinejoin="round"
      />
      <circle cx="12" cy="12" r="1.4" fill="currentColor" />
    </svg>
  );
}

export function MoonCrestGlyph({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      className={`block ${className}`}
    >
      <path
        d="M19.2 13.6A7.4 7.4 0 0 1 10.4 4.8a7.4 7.4 0 1 0 8.8 8.8Z"
        stroke="currentColor"
        strokeWidth="1.45"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function LanternCrestGlyph({
  className = "h-4 w-4",
}: {
  className?: string;
}) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      className={className}
    >
      <path
        d="M12 2.8V5M9.2 5.2H14.8"
        stroke="currentColor"
        strokeWidth="1.35"
        strokeLinecap="round"
      />
      <path
        d="M8 7.5C8 6.2 9.8 5.2 12 5.2C14.2 5.2 16 6.2 16 7.5V15.5C16 17.2 14.2 18.4 12 18.4C9.8 18.4 8 17.2 8 15.5V7.5Z"
        stroke="currentColor"
        strokeWidth="1.35"
      />
      <path
        d="M12.9 9.2C11.4 9.2 10.3 10.3 10.3 11.8C10.3 13.3 11.4 14.4 12.9 14.4C13.4 14.4 13.9 14.2 14.3 14C13.3 13.8 12.6 12.9 12.6 11.8C12.6 10.7 13.3 9.8 14.3 9.6C13.9 9.4 13.4 9.2 12.9 9.2Z"
        stroke="currentColor"
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
      <path
        d="M9.5 20.4H14.5"
        stroke="currentColor"
        strokeWidth="1.35"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function SunArchGlyph({ className = "h-4 w-4" }: { className?: string }) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      className={className}
    >
      <path
        d="M5 17.5H19"
        stroke="currentColor"
        strokeWidth="1.35"
        strokeLinecap="round"
      />
      <path
        d="M7.5 17.5C7.5 14.8 9.5 12.8 12 12.8C14.5 12.8 16.5 14.8 16.5 17.5"
        stroke="currentColor"
        strokeWidth="1.35"
        strokeLinecap="round"
      />
      <path
        d="M12 6V8.6M6.2 9.6L8 11.2M17.8 9.6L16 11.2M4 14.2H6M18 14.2H20"
        stroke="currentColor"
        strokeWidth="1.3"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function BotanicalScrollGlyph({
  className = "h-4 w-4",
}: {
  className?: string;
}) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      className={`dreampsi-scroll-glyph ${className}`}
    >
      <path
        d="M6.5 5.2C6.5 4.1 7.4 3.2 8.5 3.2H17.5C18.6 3.2 19.5 4.1 19.5 5.2V16.8C19.5 18.5 18.1 19.8 16.5 19.8H7.2C5.6 19.8 4.5 18.6 4.5 17V7.8C4.5 6.4 5.4 5.2 6.5 5.2Z"
        stroke="currentColor"
        strokeWidth="1.35"
        strokeLinejoin="round"
      />
      <path
        d="M8.5 7.5H15.5M8.5 11H15.5"
        stroke="currentColor"
        strokeWidth="1.25"
        strokeLinecap="round"
      />
      <path
        d="M10.5 15.8C11.3 13.8 13.2 13 15 13.3C14.4 15.2 12.5 16.1 10.5 15.8Z"
        stroke="currentColor"
        strokeWidth="1.15"
        strokeLinejoin="round"
        className="dreampsi-scroll-leaf"
      />
    </svg>
  );
}

export function SanctuaryShieldGlyph({
  className = "h-4 w-4",
}: {
  className?: string;
}) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      className={className}
    >
      <path
        d="M12 3.5L18.5 6.1V11.8C18.5 15.9 15.8 19.2 12 20.6C8.2 19.2 5.5 15.9 5.5 11.8V6.1L12 3.5Z"
        stroke="currentColor"
        strokeWidth="1.35"
        strokeLinejoin="round"
      />
      <path
        d="M12 8.2V14.8M9 11.5H15"
        stroke="currentColor"
        strokeWidth="1.35"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function JournalSessionsGlyph({
  className = "h-4 w-4",
}: {
  className?: string;
}) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      className={className}
    >
      <rect
        x="5.5"
        y="3.8"
        width="13"
        height="16.4"
        rx="2.4"
        stroke="currentColor"
        strokeWidth="1.35"
      />
      <path
        d="M9 3.8V20.2"
        stroke="currentColor"
        strokeWidth="1.2"
      />
      <path
        d="M12.5 8.5H15.8M12.5 11.8H15.8"
        stroke="currentColor"
        strokeWidth="1.2"
        strokeLinecap="round"
      />
      <path
        d="M14.5 20.2V16.8L16.2 17.8L17.9 16.8V20.2"
        stroke="currentColor"
        strokeWidth="1.15"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function AutoCycleGlyph({
  className = "h-4 w-4",
}: {
  className?: string;
}) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      className={className}
    >
      <circle
        cx="12"
        cy="12"
        r="7.5"
        stroke="currentColor"
        strokeWidth="1.3"
        strokeDasharray="3 2.5"
      />
      <path
        d="M13.2 8.5C11.4 8.5 10 9.9 10 11.7C10 13.5 11.4 14.9 13.2 14.9C13.9 14.9 14.6 14.6 15.1 14.2C13.9 13.9 13.1 12.9 13.1 11.7C13.1 10.5 13.9 9.5 15.1 9.2C14.6 8.8 13.9 8.5 13.2 8.5Z"
        stroke="currentColor"
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
      <circle cx="8" cy="8.2" r="1.1" fill="currentColor" />
    </svg>
  );
}

export function ConstellationGlyph({
  className = "h-4 w-4",
}: {
  className?: string;
}) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      className={className}
    >
      <path
        d="M5.5 15.5L10 9.5L14.8 13.2L18.8 7"
        stroke="currentColor"
        strokeWidth="1.3"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="dreampsi-constellation-line"
      />
      <circle
        cx="5.5"
        cy="15.5"
        r="1.6"
        fill="currentColor"
        className="dreampsi-constellation-star"
        style={{ transitionDelay: "0ms" }}
      />
      <circle
        cx="10"
        cy="9.5"
        r="1.6"
        fill="currentColor"
        className="dreampsi-constellation-star"
        style={{ transitionDelay: "45ms" }}
      />
      <circle
        cx="14.8"
        cy="13.2"
        r="1.6"
        fill="currentColor"
        className="dreampsi-constellation-star"
        style={{ transitionDelay: "90ms" }}
      />
      <circle
        cx="18.8"
        cy="7"
        r="1.6"
        fill="currentColor"
        className="dreampsi-constellation-star"
        style={{ transitionDelay: "135ms" }}
      />
    </svg>
  );
}

export function SettingsAstrolabeGlyph({
  className = "h-4 w-4",
}: {
  className?: string;
}) {
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 24 24"
      fill="none"
      className={`dreampsi-astrolabe-glyph ${className}`}
    >
      <circle
        cx="12"
        cy="12"
        r="7.5"
        stroke="currentColor"
        strokeWidth="1.3"
      />
      <circle
        cx="12"
        cy="12"
        r="2.6"
        stroke="currentColor"
        strokeWidth="1.25"
      />
      <path
        d="M12 2.8V4.5M12 19.5V21.2M2.8 12H4.5M19.5 12H21.2M5.5 5.5L6.8 6.8M17.2 17.2L18.5 18.5M18.5 5.5L17.2 6.8M6.8 17.2L5.5 18.5"
        stroke="currentColor"
        strokeWidth="1.25"
        strokeLinecap="round"
      />
    </svg>
  );
}
