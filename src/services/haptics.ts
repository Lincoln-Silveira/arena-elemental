/** Vibração curta no celular. No computador, onde não existe, não faz nada. */
export function vibrate(pattern: number | number[]): void {
  try {
    if (typeof navigator !== "undefined" && typeof navigator.vibrate === "function") {
      navigator.vibrate(pattern);
    }
  } catch {
    /* alguns navegadores recusam a vibração */
  }
}
