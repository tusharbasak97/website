"use client";

import React, { useCallback, useEffect, useRef, useState } from "react";
import { keyboardShortcuts } from "@/lib/data";
import { useLenis } from "@/components/providers/lenis-provider";
import { CommandPalette } from "@/components/interactive/command-palette";
import { KeyboardShortcuts } from "@/components/interactive/keyboard-shortcuts";

type ActiveDialog = "palette" | "shortcuts" | null;

/**
 * Coordinates CommandPalette (Ctrl/Cmd+K) and KeyboardShortcuts (?, g+<key>)
 * so only one modal dialog can be open at a time.
 */
export function OverlayControls() {
  const lenis = useLenis();
  const [activeDialog, setActiveDialog] = useState<ActiveDialog>(null);
  const pendingKeyRef = useRef<string | null>(null);
  const timeoutRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const closeDialog = useCallback(() => {
    setActiveDialog(null);
  }, []);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      // Ctrl+K / Cmd+K toggles Command Palette (closing shortcuts if open)
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setActiveDialog((prev) => (prev === "palette" ? null : "palette"));
        return;
      }

      const target = e.target as HTMLElement | null;
      const tag = target?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || target?.isContentEditable) {
        return;
      }
      if (e.metaKey || e.ctrlKey || e.altKey) return;

      const key = e.key.toLowerCase();

      if (key === "?" || (e.shiftKey && key === "/")) {
        e.preventDefault();
        setActiveDialog((prev) => (prev === "shortcuts" ? null : "shortcuts"));
        return;
      }

      if (pendingKeyRef.current === "g") {
        pendingKeyRef.current = null;
        if (timeoutRef.current) clearTimeout(timeoutRef.current);

        const shortcut = keyboardShortcuts.find(
          (s) => s.keys.length === 2 && s.keys[0] === "g" && s.keys[1] === key
        );

        if (shortcut) {
          e.preventDefault();
          if (shortcut.action === "shortcuts") {
            setActiveDialog((prev) => (prev === "shortcuts" ? null : "shortcuts"));
          } else {
            setActiveDialog(null);
            const el = document.querySelector(shortcut.action);
            if (el) {
              if (lenis) {
                lenis.scrollTo(el as HTMLElement, { offset: -70, duration: 1.0 });
              } else {
                el.scrollIntoView({ behavior: "smooth" });
              }
            }
          }
        }
        return;
      }

      if (key === "g") {
        pendingKeyRef.current = "g";
        timeoutRef.current = setTimeout(() => {
          pendingKeyRef.current = null;
        }, 1000);
      }
    };

    window.addEventListener("keydown", handleKeyDown);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      if (timeoutRef.current) clearTimeout(timeoutRef.current);
    };
  }, [lenis]);

  return (
    <>
      <CommandPalette isOpen={activeDialog === "palette"} onClose={closeDialog} />
      <KeyboardShortcuts isOpen={activeDialog === "shortcuts"} onClose={closeDialog} />
    </>
  );
}

export default OverlayControls;
