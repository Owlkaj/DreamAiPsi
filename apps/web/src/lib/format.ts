export function formatIndonesianDate(isoOrDate: string | null | undefined): string {
  if (!isoOrDate) return "";
  try {
    const date = new Date(isoOrDate.length === 10 ? `${isoOrDate}T00:00:00` : isoOrDate);
    if (Number.isNaN(date.getTime())) return isoOrDate;
    return new Intl.DateTimeFormat("id-ID", {
      day: "numeric",
      month: "short",
      year: "numeric",
    }).format(date);
  } catch {
    return isoOrDate;
  }
}

export function formatShortDay(isoOrDate: string): string {
  try {
    const date = new Date(isoOrDate.length === 10 ? `${isoOrDate}T00:00:00` : isoOrDate);
    if (Number.isNaN(date.getTime())) return isoOrDate;
    return new Intl.DateTimeFormat("id-ID", {
      weekday: "short",
      day: "numeric",
    }).format(date);
  } catch {
    return isoOrDate;
  }
}

export function formatTimeOnly(iso: string | null | undefined): string {
  if (!iso) return "";
  try {
    const date = new Date(iso);
    if (Number.isNaN(date.getTime())) return "";
    return new Intl.DateTimeFormat("id-ID", {
      hour: "2-digit",
      minute: "2-digit",
    }).format(date);
  } catch {
    return "";
  }
}

export function downloadTextFile(content: string, filename: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}

export function urlBase64ToUint8Array(base64String: string): ArrayBuffer {
  const padding = "=".repeat((4 - (base64String.length % 4)) % 4);
  const base64 = (base64String + padding).replace(/-/g, "+").replace(/_/g, "/");
  const rawData = window.atob(base64);
  const outputArray = new Uint8Array(rawData.length);
  for (let i = 0; i < rawData.length; ++i) {
    outputArray[i] = rawData.charCodeAt(i);
  }
  return outputArray.buffer;
}

export function arrayBufferToBase64Url(buffer: ArrayBuffer | null): string {
  if (!buffer) return "";
  const bytes = new Uint8Array(buffer);
  let binary = "";
  for (let i = 0; i < bytes.byteLength; i++) {
    binary += String.fromCharCode(bytes[i]);
  }
  return window
    .btoa(binary)
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/, "");
}

/**
 * Cleans raw Markdown symbols (**, *, _, #, leading "- " bullets), em-dashes (—),
 * and common Unicode emojis/pictographs so AI replies read like calm human prose
 * while preserving any URLs and numeric ranges (1–3) intact.
 */
export function formatDisplayProse(raw: string | null | undefined): string {
  if (!raw) return "";

  const urls: string[] = [];
  let text = raw.replace(/https?:\/\/[^\s)>\]]+/g, (match) => {
    const idx = urls.length;
    urls.push(match);
    return `__DREAMPSI_URL_${idx}__`;
  });

  // Strip common emojis/pictographs, variation selectors, and ZWJ joiners
  text = text.replace(
    /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{FE0E}\u{FE0F}\u{200D}]/gu,
    ""
  );

  // Strip Markdown bold/italic/code wrappers
  text = text
    .replace(/\*\*\*([^*\n]+?)\*\*\*/g, "$1")
    .replace(/\*\*([^*\n]+?)\*\*/g, "$1")
    .replace(/\*([^*\n]+?)\*/g, "$1")
    .replace(/__([^_\n]+?)__/g, "$1")
    .replace(/(^|[\s(])_([^_\n]+?)_(?=$|[\s).,!?;:])/g, "$1$2")
    .replace(/`([^`\n]+?)`/g, "$1");

  // Clean stray unclosed asterisks
  text = text.replace(/\*{1,3}/g, "");

  // Clean Markdown headings and bullet markers at line starts
  text = text
    .replace(/^\s{0,3}#{1,6}\s+/gm, "")
    .replace(/^\s*[-*•]\s+/gm, "");

  // Replace em-dashes (—) and spaced double hyphens (--) with calm commas
  text = text
    .replace(/\s*\u2014\s*/g, ", ")
    .replace(/\s+--\s+/g, ", ");

  // Normalize awkward punctuation artifacts after dash/emoji removal
  text = text
    .replace(/([.!?,;:])\s*,+/g, "$1")
    .replace(/,\s*,+/g, ", ")
    .replace(/(^|\n)[,\s]+/g, "$1")
    .replace(/[ \t]{2,}/g, " ")
    .replace(/\n{3,}/g, "\n\n")
    .trim();

  // Restore preserved URLs
  text = text.replace(/__DREAMPSI_URL_(\d+)__/g, (_, idx) => urls[Number(idx)] ?? "");

  return text;
}
