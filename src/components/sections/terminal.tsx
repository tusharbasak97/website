"use client";

import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { useTheme } from "next-themes";
import { Flag, Terminal as TerminalIcon, Trash2 } from "lucide-react";
import { useLenis } from "@/components/providers/lenis-provider";
import {
  colorOptions,
  setThemeColor,
  useIsClient,
  useThemeColor,
} from "@/lib/theme-store";
import {
  completeInput,
  executeCommand,
  formatUptime,
  getBootBlocks,
  isSafeHref,
  maskCommandEcho,
  QUICK_RUN_COMMANDS,
} from "@/lib/terminal/commands";
import type {
  ClientTelemetry,
  CommandAction,
  CommandContext,
  TerminalEntry,
} from "@/lib/terminal/types";
import { createVfs, formatDisplayPath, HOME_DIR } from "@/lib/terminal/vfs";
import { MatrixOverlay } from "./terminal/matrix-overlay";
import { TerminalOutput } from "./terminal/terminal-output";

const MAX_ENTRIES = 200;
const MAX_HISTORY = 100;

function detectBrowserOs(): string {
  if (typeof navigator === "undefined") return "Browser Sandbox";
  const ua = navigator.userAgent;
  if (/Android/i.test(ua)) return "Android";
  if (/iPhone|iPad|iPod/i.test(ua)) return "iOS";
  if (/Windows/i.test(ua)) return "Windows";
  if (/Mac OS X|Macintosh/i.test(ua)) return "macOS";
  if (/CrOS/i.test(ua)) return "ChromeOS";
  if (/Linux/i.test(ua)) return "Linux";
  return navigator.platform || "Web OS";
}

export function TerminalSection() {
  const isClient = useIsClient();
  const lenis = useLenis();
  const { resolvedTheme, setTheme } = useTheme();
  const skinColor = useThemeColor();
  const vfsRoot = useMemo(() => createVfs(), []);

  const [entries, setEntries] = useState<TerminalEntry[]>(() => [
    { id: "boot-0", kind: "boot", blocks: getBootBlocks() },
  ]);
  const [cwd, setCwd] = useState<string>(HOME_DIR);
  const [input, setInput] = useState("");
  const [history, setHistory] = useState<string[]>([]);
  const [historyIndex, setHistoryIndex] = useState(-1);
  const [completionMatches, setCompletionMatches] = useState<string[]>([]);
  const [matrixOpen, setMatrixOpen] = useState(false);
  const [ctfSolved, setCtfSolved] = useState(false);
  const [uptimeSeconds, setUptimeSeconds] = useState(0);
  const [isBusy, setIsBusy] = useState(false);

  const entryCounterRef = useRef(1);
  const scrollContainerRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLInputElement>(null);
  const initialRenderRef = useRef(true);
  const sessionStartRef = useRef<number | null>(null);

  const skinMeta = useMemo(
    () => colorOptions.find((c) => c.id === skinColor) ?? colorOptions[0],
    [skinColor]
  );

  useEffect(() => {
    if (!isClient) return;
    if (sessionStartRef.current === null) {
      sessionStartRef.current = Date.now();
    }
    const timer = window.setInterval(() => {
      if (sessionStartRef.current !== null) {
        setUptimeSeconds(Math.floor((Date.now() - sessionStartRef.current) / 1000));
      }
    }, 1000);
    return () => window.clearInterval(timer);
  }, [isClient]);

  useEffect(() => {
    if (initialRenderRef.current) {
      initialRenderRef.current = false;
      return;
    }
    const container = scrollContainerRef.current;
    if (container) {
      container.scrollTo({ top: container.scrollHeight, behavior: "smooth" });
    }
  }, [entries, completionMatches]);

  const buildTelemetry = useCallback((): ClientTelemetry => {
    const start = sessionStartRef.current ?? Date.now();
    return {
      os: detectBrowserOs(),
      host:
        typeof window !== "undefined" ? window.location.host : "tusharbasak.vercel.app",
      themeMode: resolvedTheme === "light" ? "light" : "dark",
      skinId: skinColor,
      skinName: skinMeta.name,
      viewport:
        typeof window !== "undefined"
          ? `${window.innerWidth}×${window.innerHeight}`
          : "—",
      timezone:
        typeof Intl !== "undefined"
          ? Intl.DateTimeFormat().resolvedOptions().timeZone
          : "UTC",
      uptimeSeconds: Math.floor((Date.now() - start) / 1000),
    };
  }, [resolvedTheme, skinColor, skinMeta.name]);

  const handleActions = useCallback(
    (actions: CommandAction[] | undefined) => {
      if (!actions) return;
      for (const action of actions) {
        switch (action.type) {
          case "clear":
            setEntries([]);
            setCompletionMatches([]);
            break;
          case "clearHistory":
            setHistory([]);
            setHistoryIndex(-1);
            break;
          case "matrix":
            setMatrixOpen(true);
            break;
          case "ctfSolved":
            setCtfSolved(true);
            break;
          case "setThemeMode":
            setTheme(action.mode);
            break;
          case "setSkinColor":
            setThemeColor(action.color);
            break;
          case "scroll": {
            const el = document.querySelector<HTMLElement>(action.selector);
            if (el) {
              if (lenis) {
                lenis.scrollTo(el, { offset: -70, duration: 1.0 });
              } else {
                el.scrollIntoView({ behavior: "smooth" });
              }
            }
            break;
          }
          case "openUrl":
            if (isSafeHref(action.url)) {
              window.open(action.url, "_blank", "noopener,noreferrer");
            }
            break;
        }
      }
    },
    [lenis, setTheme]
  );

  const runCommand = useCallback(
    async (raw: string) => {
      const trimmed = raw.trim();
      setCompletionMatches([]);
      setHistoryIndex(-1);
      setInput("");

      if (!trimmed) {
        return;
      }

      if (isBusy) return;
      setIsBusy(true);

      const promptCwd = formatDisplayPath(cwd);
      const masked = maskCommandEcho(trimmed);
      const ctx: CommandContext = {
        cwd,
        history,
        vfsRoot,
        ctfSolved,
        telemetry: buildTelemetry(),
      };

      try {
        const result = await executeCommand(trimmed, ctx);
        const shouldHideFromHistory = Boolean(masked.sensitive || result.sensitive);

        if (!shouldHideFromHistory && trimmed !== "!!") {
          setHistory((prev) => [trimmed, ...prev].slice(0, MAX_HISTORY));
        }

        if (result.newCwd) {
          setCwd(result.newCwd);
        }

        const isClearOnly =
          result.actions?.some((a) => a.type === "clear") &&
          result.blocks.length === 0;

        if (!isClearOnly) {
          const entryId = `entry-${entryCounterRef.current++}`;
          setEntries((prev) => {
            const next: TerminalEntry[] = [
              ...prev,
              {
                id: entryId,
                kind: "command",
                promptCwd,
                inputDisplay: masked.display,
                sensitive: shouldHideFromHistory,
                blocks: result.blocks,
              },
            ];
            return next.slice(-MAX_ENTRIES);
          });
        }

        handleActions(result.actions);
      } finally {
        setIsBusy(false);
      }
    },
    [buildTelemetry, ctfSolved, cwd, handleActions, history, isBusy, vfsRoot]
  );

  const handleQuickCommand = useCallback(
    (command: string, prefillOnly?: boolean) => {
      if (matrixOpen) setMatrixOpen(false);
      if (prefillOnly) {
        setInput(command);
        setCompletionMatches([]);
        inputRef.current?.focus();
        return;
      }
      void runCommand(command);
      inputRef.current?.focus();
    },
    [matrixOpen, runCommand]
  );

  const handleClear = useCallback(() => {
    setEntries([]);
    setCompletionMatches([]);
    inputRef.current?.focus();
  }, []);

  const handleExitMatrix = useCallback(() => {
    setMatrixOpen(false);
    window.setTimeout(() => inputRef.current?.focus(), 0);
  }, []);

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.ctrlKey && e.key.toLowerCase() === "l") {
      e.preventDefault();
      handleClear();
      return;
    }

    if (e.ctrlKey && e.key.toLowerCase() === "c") {
      e.preventDefault();
      const canceled = input;
      setInput("");
      setHistoryIndex(-1);
      setCompletionMatches([]);
      if (canceled) {
        const entryId = `entry-${entryCounterRef.current++}`;
        const masked = maskCommandEcho(canceled);
        setEntries((prev) =>
          [
            ...prev,
            {
              id: entryId,
              kind: "command",
              promptCwd: formatDisplayPath(cwd),
              inputDisplay: `${masked.display}^C`,
              sensitive: masked.sensitive,
              blocks: [],
            } as TerminalEntry,
          ].slice(-MAX_ENTRIES)
        );
      }
      return;
    }

    if (e.key === "Enter") {
      e.preventDefault();
      void runCommand(input);
      return;
    }

    if (e.key === "ArrowUp") {
      e.preventDefault();
      if (historyIndex < history.length - 1) {
        const nextIndex = historyIndex + 1;
        setHistoryIndex(nextIndex);
        setInput(history[nextIndex]);
        setCompletionMatches([]);
      }
      return;
    }

    if (e.key === "ArrowDown") {
      e.preventDefault();
      if (historyIndex > 0) {
        const nextIndex = historyIndex - 1;
        setHistoryIndex(nextIndex);
        setInput(history[nextIndex]);
      } else {
        setHistoryIndex(-1);
        setInput("");
      }
      setCompletionMatches([]);
      return;
    }

    if (e.key === "Tab" && !e.shiftKey) {
      if (!input.trim()) return;
      const ctx: CommandContext = {
        cwd,
        history,
        vfsRoot,
        ctfSolved,
        telemetry: buildTelemetry(),
      };
      const result = completeInput(input, ctx);
      if (result.applied) {
        e.preventDefault();
        setInput(result.value);
        setCompletionMatches(result.matches.length > 1 ? result.matches : []);
      } else if (result.matches.length > 1) {
        e.preventDefault();
        setCompletionMatches(result.matches);
      }
    }
  };

  const displayCwd = formatDisplayPath(cwd);

  return (
    <section
      id="terminal"
      role="region"
      aria-label="Interactive Terminal"
      className="w-full py-20 px-4 sm:px-8 md:px-12 lg:px-16 xl:px-20"
    >
      <div className="w-full max-w-[1800px] 2xl:max-w-[1920px] mx-auto">
        <div className="mb-10 text-left">
          <h2 className="text-3xl sm:text-4xl md:text-5xl font-extrabold tracking-tight text-foreground flex items-center gap-4">
            <span>Terminal</span>
            <span className="h-1 flex-1 max-w-[100px] bg-skin rounded-full" />
          </h2>
          <p className="mt-2 text-muted-foreground text-base sm:text-lg max-w-2xl">
            Interactive security shell &amp; portfolio workspace. Browse projects and credentials with real shell navigation, run client-side crypto and network utilities offline, or uncover a hidden CTF challenge.
          </p>
        </div>

        <div className="mx-auto max-w-4xl overflow-hidden rounded-2xl border border-border bg-card shadow-lg dark:shadow-[0_0_30px_oklch(0_0_0/0.45)]">
          {/* Title bar */}
          <div className="flex items-center justify-between gap-2 border-b border-border bg-muted/60 px-4 py-2.5">
            <div className="flex items-center gap-1.5 shrink-0" aria-hidden="true">
              <span className="h-3 w-3 rounded-full bg-red-500/90" />
              <span className="h-3 w-3 rounded-full bg-amber-500/90" />
              <span className="h-3 w-3 rounded-full bg-emerald-500/90" />
            </div>
            <span className="flex items-center gap-1.5 truncate font-mono text-xs text-muted-foreground">
              <TerminalIcon className="h-3.5 w-3.5 text-skin shrink-0" />
              <span className="truncate">tushar@cybersec:{displayCwd}</span>
            </span>
            <button
              type="button"
              onClick={handleClear}
              aria-label="Clear terminal output"
              title="Clear (Ctrl+L)"
              className="inline-flex h-7 w-7 shrink-0 items-center justify-center rounded-md border border-transparent text-muted-foreground transition-colors hover:border-border hover:bg-background/60 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-skin cursor-pointer"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          </div>

          {/* Quick-run command bar */}
          <div
            data-lenis-prevent-wheel
            className="flex items-center gap-1.5 overflow-x-auto border-b border-border/70 bg-muted/30 px-3 py-2 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
            aria-label="Quick commands"
          >
            {QUICK_RUN_COMMANDS.map((chip) => (
              <button
                key={chip.label}
                type="button"
                onClick={() => handleQuickCommand(chip.command, chip.prefillOnly)}
                className="shrink-0 rounded-full border border-border bg-background/70 px-2.5 py-1 font-mono text-[11px] font-medium text-muted-foreground transition-colors hover:border-skin/60 hover:text-skin focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-skin cursor-pointer"
              >
                $ {chip.label}
              </button>
            ))}
          </div>

          {/* Terminal viewport */}
          <div className="relative h-[440px] sm:h-[500px] bg-background dark:bg-bg-900">
            {matrixOpen ? <MatrixOverlay onExit={handleExitMatrix} /> : null}

            <div
              ref={scrollContainerRef}
              data-lenis-prevent-wheel
              className="terminal-scroll h-full overflow-y-auto p-4 sm:p-5 font-mono text-[13px] cursor-text"
              onClick={() => inputRef.current?.focus()}
            >
              <div
                role="log"
                aria-live="polite"
                aria-relevant="additions"
                className="space-y-4"
              >
                {entries.map((entry) => (
                  <div key={entry.id} className="space-y-2">
                    {entry.kind === "command" ? (
                      <div className="flex items-baseline gap-1.5 flex-wrap">
                        <span className="font-semibold text-emerald-700 dark:text-emerald-400">
                          tushar@cybersec
                        </span>
                        <span className="text-muted-foreground">:</span>
                        <span className="font-semibold text-skin">
                          {entry.promptCwd ?? "~"}
                        </span>
                        <span className="text-muted-foreground">$</span>
                        <span
                          className={`break-all ${
                            entry.sensitive
                              ? "italic text-muted-foreground"
                              : "text-foreground"
                          }`}
                        >
                          {entry.inputDisplay}
                        </span>
                      </div>
                    ) : null}
                    {entry.blocks.length > 0 ? (
                      <TerminalOutput
                        blocks={entry.blocks}
                        onQuickCommand={handleQuickCommand}
                      />
                    ) : null}
                  </div>
                ))}
              </div>

              {/* Active prompt */}
              <div className="mt-4 flex items-center gap-1.5">
                <span className="font-semibold text-emerald-700 dark:text-emerald-400 shrink-0">
                  tushar@cybersec
                </span>
                <span className="text-muted-foreground shrink-0">:</span>
                <span className="font-semibold text-skin shrink-0 max-w-[30vw] sm:max-w-none truncate">
                  {displayCwd}
                </span>
                <span className="text-muted-foreground shrink-0">$</span>
                <input
                  ref={inputRef}
                  type="text"
                  value={input}
                  onChange={(e) => {
                    setInput(e.target.value);
                    if (completionMatches.length > 0) setCompletionMatches([]);
                  }}
                  onKeyDown={handleKeyDown}
                  className="flex-1 min-w-0 bg-transparent text-foreground outline-none caret-skin"
                  spellCheck={false}
                  autoCapitalize="off"
                  autoCorrect="off"
                  autoComplete="off"
                  aria-label="Terminal input"
                />
              </div>

              {completionMatches.length > 1 ? (
                <div
                  aria-label="Tab completion candidates"
                  className="mt-2 flex flex-wrap gap-x-3 gap-y-1 pl-2 text-xs text-muted-foreground"
                >
                  {completionMatches.map((m) => (
                    <span key={m} className="text-skin/90">
                      {m}
                    </span>
                  ))}
                </div>
              ) : null}
            </div>
          </div>

          {/* Slim bottom status bar */}
          <div className="flex flex-wrap items-center justify-between gap-2 border-t border-border bg-muted/40 px-3 sm:px-4 py-2 font-mono text-[11px] text-muted-foreground">
            <span className="hidden md:inline">
              Tab complete · ↑↓ history · Ctrl+C cancel · Ctrl+L clear · Shift+Tab exit
            </span>
            <span className="md:hidden">Tab · ↑↓ · Ctrl+C/L</span>
            <div className="flex items-center gap-3">
              <span className="inline-flex items-center gap-1.5">
                <span className="h-2 w-2 rounded-full bg-skin" aria-hidden="true" />
                <span>{isClient ? skinMeta.name : "Cyber Orange"}</span>
              </span>
              <span className="tabular-nums">
                up {isClient ? formatUptime(uptimeSeconds) : "00:00"}
              </span>
              <button
                type="button"
                onClick={() => handleQuickCommand("ctf")}
                aria-label={ctfSolved ? "CTF challenge solved" : "Open CTF challenge hint"}
                className={`inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-[10px] font-semibold transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-skin cursor-pointer ${
                  ctfSolved
                    ? "border-emerald-500/50 bg-emerald-500/15 text-emerald-700 dark:text-emerald-400"
                    : "border-border bg-background/70 text-muted-foreground hover:border-skin/60 hover:text-skin"
                }`}
              >
                <Flag className="h-2.5 w-2.5" />
                <span>{ctfSolved ? "CTF ✓" : "CTF 0/1"}</span>
              </button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export default TerminalSection;
