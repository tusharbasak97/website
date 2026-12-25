"use client";

import React, { useEffect, useRef } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import { faXmark } from "@fortawesome/free-solid-svg-icons";
import { keyboardShortcuts } from "@/lib/data";

const FOCUSABLE_SELECTOR =
  'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

interface KeyboardShortcutsProps {
  isOpen: boolean;
  onClose: () => void;
}

export function KeyboardShortcuts({ isOpen, onClose }: KeyboardShortcutsProps) {
  const dialogRef = useRef<HTMLDivElement>(null);
  const closeBtnRef = useRef<HTMLButtonElement>(null);
  const restoreFocusRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    if (!isOpen) return;

    restoreFocusRef.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;

    const inertApplied: HTMLElement[] = [];
    document
      .querySelectorAll<HTMLElement>("header, main, footer, aside, nav[aria-label='Tablet Floating Navigation'], #scroll-to-top")
      .forEach((el) => {
        if (!el.inert) {
          el.inert = true;
          inertApplied.push(el);
        }
      });

    const focusTimer = window.setTimeout(() => {
      closeBtnRef.current?.focus();
    }, 0);

    const handleTrap = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onClose();
        return;
      }
      if (e.key !== "Tab" || !dialogRef.current) return;

      const focusables = Array.from(
        dialogRef.current.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)
      ).filter((el) => el.offsetParent !== null);

      if (focusables.length === 0) return;
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      const active = document.activeElement as HTMLElement | null;

      if (e.shiftKey) {
        if (!active || active === first || !dialogRef.current.contains(active)) {
          e.preventDefault();
          last.focus();
        }
      } else if (!active || active === last || !dialogRef.current.contains(active)) {
        e.preventDefault();
        first.focus();
      }
    };

    window.addEventListener("keydown", handleTrap);

    return () => {
      window.clearTimeout(focusTimer);
      window.removeEventListener("keydown", handleTrap);
      inertApplied.forEach((el) => {
        el.inert = false;
      });
      if (restoreFocusRef.current?.isConnected) {
        restoreFocusRef.current.focus();
      }
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  return (
    <>
      <div
        aria-hidden="true"
        className="fixed inset-0 z-[100] bg-black/60 backdrop-blur-sm"
        onClick={onClose}
      />

      <div
        ref={dialogRef}
        role="dialog"
        aria-modal="true"
        aria-label="Keyboard Shortcuts"
        className="fixed left-1/2 top-16 sm:top-[15%] z-[101] flex max-h-[calc(100dvh-5rem)] w-[calc(100%-2rem)] max-w-md -translate-x-1/2 flex-col overflow-hidden rounded-2xl border border-border bg-card/95 shadow-2xl backdrop-blur-xl"
      >
        <div className="flex shrink-0 items-center justify-between border-b border-border px-5 py-3">
          <h3 className="text-sm font-semibold text-foreground">Keyboard Shortcuts</h3>
          <button
            ref={closeBtnRef}
            type="button"
            onClick={onClose}
            aria-label="Close keyboard shortcuts"
            className="inline-flex items-center gap-1 rounded border border-border bg-muted px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-skin cursor-pointer"
          >
            <span>ESC</span>
            <FontAwesomeIcon icon={faXmark} className="h-2.5 w-2.5" />
          </button>
        </div>

        <div data-lenis-prevent-wheel className="terminal-scroll min-h-0 flex-1 overflow-y-auto p-3">
          <div className="mb-2 px-2 text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
            Navigation
          </div>
          {keyboardShortcuts.map((shortcut) => (
            <div
              key={shortcut.label}
              className="flex items-center justify-between rounded-lg px-3 py-2 text-sm text-muted-foreground hover:bg-muted/60 hover:text-foreground transition-colors"
            >
              <span>{shortcut.label}</span>
              <div className="flex items-center gap-1">
                {shortcut.keys.map((k, i) => (
                  <React.Fragment key={k}>
                    <kbd className="rounded border border-border bg-muted px-2 py-0.5 font-mono text-[10px] text-skin">
                      {k}
                    </kbd>
                    {i < shortcut.keys.length - 1 ? (
                      <span className="mx-0.5 text-muted-foreground/50">+</span>
                    ) : null}
                  </React.Fragment>
                ))}
              </div>
            </div>
          ))}

          <div className="mt-3 mb-2 px-2 text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
            Other
          </div>
          <div className="flex items-center justify-between rounded-lg px-3 py-2 text-sm text-muted-foreground hover:bg-muted/60 hover:text-foreground transition-colors">
            <span>Command Palette</span>
            <div className="flex items-center gap-1">
              <kbd className="rounded border border-border bg-muted px-2 py-0.5 font-mono text-[10px] text-skin">
                Ctrl
              </kbd>
              <span className="mx-0.5 text-muted-foreground/50">+</span>
              <kbd className="rounded border border-border bg-muted px-2 py-0.5 font-mono text-[10px] text-skin">
                K
              </kbd>
            </div>
          </div>
        </div>

        <div className="shrink-0 border-t border-border px-5 py-2.5 text-center">
          <span className="font-mono text-[11px] text-muted-foreground">
            Press <kbd className="text-skin">?</kbd> to toggle this panel
          </span>
        </div>
      </div>
    </>
  );
}

export default KeyboardShortcuts;
