"use client";

import React, { useEffect, useRef, useState } from "react";
import { FontAwesomeIcon } from "@fortawesome/react-fontawesome";
import {
  faArrowRight,
  faMagnifyingGlass,
  faXmark,
} from "@fortawesome/free-solid-svg-icons";
import { navItems } from "@/lib/data";
import { useLenis } from "@/components/providers/lenis-provider";

const FOCUSABLE_SELECTOR =
  'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

interface CommandPaletteProps {
  isOpen: boolean;
  onClose: () => void;
}

export function CommandPalette({ isOpen, onClose }: CommandPaletteProps) {
  const lenis = useLenis();
  const [search, setSearch] = useState("");
  const [selectedIndex, setSelectedIndex] = useState(0);
  const dialogRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const restoreFocusRef = useRef<HTMLElement | null>(null);
  const navigatedTargetRef = useRef<HTMLElement | null>(null);

  const [prevIsOpen, setPrevIsOpen] = useState(isOpen);
  if (isOpen !== prevIsOpen) {
    setPrevIsOpen(isOpen);
    if (isOpen) {
      setSearch("");
      setSelectedIndex(0);
    }
  }

  const items = navItems
    .filter((link) => link.label.toLowerCase().includes(search.toLowerCase()))
    .map((link) => ({
      id: `command-option-${link.label.toLowerCase().replace(/\s+/g, "-")}`,
      label: link.label,
      action: () => {
        const el = document.querySelector<HTMLElement>(link.href);
        navigatedTargetRef.current = el;
        onClose();
        if (el) {
          if (lenis) {
            lenis.scrollTo(el, { offset: -70, duration: 1.0 });
          } else {
            el.scrollIntoView({ behavior: "smooth" });
          }
        }
      },
    }));

  const activeItemId = items[selectedIndex]?.id;

  useEffect(() => {
    if (!isOpen) return;

    navigatedTargetRef.current = null;
    restoreFocusRef.current =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;

    const inertApplied: HTMLElement[] = [];
    document
      .querySelectorAll<HTMLElement>(
        "header, main, footer, aside, nav[aria-label='Tablet Floating Navigation'], #scroll-to-top"
      )
      .forEach((el) => {
        if (!el.inert) {
          el.inert = true;
          inertApplied.push(el);
        }
      });

    const focusTimer = window.setTimeout(() => {
      inputRef.current?.focus();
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
      const dest = navigatedTargetRef.current;
      if (dest && dest.isConnected) {
        if (!dest.hasAttribute("tabindex")) {
          dest.setAttribute("tabindex", "-1");
        }
        dest.focus({ preventScroll: true });
      } else if (restoreFocusRef.current?.isConnected) {
        restoreFocusRef.current.focus();
      }
    };
  }, [isOpen, onClose]);

  const handleInputKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "ArrowDown") {
      e.preventDefault();
      setSelectedIndex((prev) => Math.min(prev + 1, Math.max(items.length - 1, 0)));
    } else if (e.key === "ArrowUp") {
      e.preventDefault();
      setSelectedIndex((prev) => Math.max(prev - 1, 0));
    } else if (e.key === "Enter" && items[selectedIndex]) {
      e.preventDefault();
      items[selectedIndex].action();
    }
  };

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
        aria-label="Command Palette"
        className="fixed left-1/2 top-16 sm:top-[18%] z-[101] flex max-h-[calc(100dvh-5rem)] w-[calc(100%-2rem)] max-w-lg -translate-x-1/2 flex-col overflow-hidden rounded-2xl border border-border bg-card/95 shadow-2xl backdrop-blur-xl"
      >
        <div className="flex shrink-0 items-center gap-3 border-b border-border px-4 py-3">
          <FontAwesomeIcon icon={faMagnifyingGlass} className="h-4 w-4 text-muted-foreground" />
          <input
            ref={inputRef}
            type="text"
            role="combobox"
            aria-expanded="true"
            aria-autocomplete="list"
            aria-controls="command-palette-listbox"
            aria-activedescendant={activeItemId}
            aria-label="Search sections"
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setSelectedIndex(0);
            }}
            onKeyDown={handleInputKeyDown}
            placeholder="Search sections..."
            className="flex-1 min-w-0 bg-transparent text-sm text-foreground outline-none placeholder:text-muted-foreground/60"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close command palette"
            className="inline-flex shrink-0 items-center gap-1 rounded border border-border bg-muted px-1.5 py-0.5 font-mono text-[10px] text-muted-foreground hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-skin cursor-pointer"
          >
            <span>ESC</span>
            <FontAwesomeIcon icon={faXmark} className="h-2.5 w-2.5" />
          </button>
        </div>

        <div
          id="command-palette-listbox"
          role="listbox"
          aria-label="Sections"
          data-lenis-prevent-wheel
          className="terminal-scroll min-h-0 flex-1 overflow-y-auto p-2"
        >
          {items.length === 0 ? (
            <p className="px-3 py-6 text-center text-sm text-muted-foreground">
              No results found
            </p>
          ) : (
            items.map((item, i) => (
              <button
                key={item.id}
                id={item.id}
                type="button"
                role="option"
                aria-selected={i === selectedIndex}
                onClick={item.action}
                onMouseEnter={() => setSelectedIndex(i)}
                className={`flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-sm transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-skin cursor-pointer ${
                  i === selectedIndex
                    ? "bg-skin/15 text-skin font-medium"
                    : "text-muted-foreground hover:text-foreground"
                }`}
              >
                <span>{item.label}</span>
                {i === selectedIndex ? (
                  <FontAwesomeIcon icon={faArrowRight} className="h-3.5 w-3.5" />
                ) : null}
              </button>
            ))
          )}
        </div>

        <div className="flex shrink-0 items-center justify-between border-t border-border px-4 py-2 text-[11px] text-muted-foreground">
          <div className="flex items-center gap-2">
            <kbd className="rounded border border-border bg-muted px-1.5 py-0.5 font-mono text-[10px]">
              ↑↓
            </kbd>
            <span>Navigate</span>
          </div>
          <div className="flex items-center gap-2">
            <kbd className="rounded border border-border bg-muted px-1.5 py-0.5 font-mono text-[10px]">
              ↵
            </kbd>
            <span>Select</span>
          </div>
        </div>
      </div>
    </>
  );
}

export default CommandPalette;
