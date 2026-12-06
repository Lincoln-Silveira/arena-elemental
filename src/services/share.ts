export type ShareOutcome = "compartilhado" | "copiado" | "cancelado" | "mostrado";

export async function shareText(text: string): Promise<ShareOutcome> {
  if (typeof navigator !== "undefined" && typeof navigator.share === "function") {
    try {
      await navigator.share({ title: "Arena Elemental", text });
      return "compartilhado";
    } catch (error) {
      if (error instanceof DOMException && error.name === "AbortError") return "cancelado";
    }
  }
  try {
    if (typeof navigator !== "undefined" && navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
      await navigator.clipboard.writeText(text);
      return "copiado";
    }
  } catch {
    /* cai no texto visível */
  }
  return "mostrado";
}
