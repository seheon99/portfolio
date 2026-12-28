"use client";

import { useEffect } from "react";

/** On the page of a Work or the Machine Room: Escape presses the page's return control, so the visitor goes back where they stood. */
export function EscapeReturn() {
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      // A held key repeats, and an IME composition uses Escape to cancel itself; neither is a request to leave.
      if (event.key !== "Escape" || event.repeat || event.isComposing) return;
      if (event.ctrlKey || event.metaKey || event.altKey || event.shiftKey)
        return;
      document.querySelector<HTMLAnchorElement>("[data-return]")?.click();
    };
    document.addEventListener("keydown", onKeyDown);
    return () => document.removeEventListener("keydown", onKeyDown);
  }, []);

  return null;
}
