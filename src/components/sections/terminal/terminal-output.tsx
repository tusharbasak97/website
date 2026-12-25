"use client";

import React, { useState } from "react";
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Copy,
  ExternalLink,
  Info,
  ShieldAlert,
} from "lucide-react";
import { isSafeHref } from "@/lib/terminal/commands";
import type { TerminalBlock, Tone } from "@/lib/terminal/types";

const TONE_CLASS: Record<Tone, string> = {
  default: "text-foreground",
  muted: "text-muted-foreground",
  accent: "text-skin",
  success: "text-emerald-700 dark:text-emerald-400",
  warn: "text-amber-700 dark:text-amber-400",
  error: "text-rose-700 dark:text-rose-400",
};

function CopyButton({ value, label }: { value: string; label?: string }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard?.writeText(value);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    } catch {
      // Clipboard API may be blocked in restricted contexts
    }
  };

  return (
    <button
      type="button"
      onClick={(e) => {
        e.stopPropagation();
        void handleCopy();
      }}
      aria-label={copied ? "Copied to clipboard" : `Copy ${label ?? "output"}`}
      className="inline-flex shrink-0 items-center gap-1 rounded border border-border bg-muted/70 px-1.5 py-0.5 text-[10px] font-medium text-muted-foreground transition-colors hover:border-skin/50 hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-skin cursor-pointer"
    >
      {copied ? (
        <>
          <Check className="h-3 w-3 text-emerald-600 dark:text-emerald-400" />
          <span>Copied</span>
        </>
      ) : (
        <>
          <Copy className="h-3 w-3" />
          <span>Copy</span>
        </>
      )}
    </button>
  );
}

function SafeLink({
  href,
  external,
  children,
  className,
}: {
  href: string;
  external?: boolean;
  children: React.ReactNode;
  className?: string;
}) {
  if (!isSafeHref(href)) return <span className={className}>{children}</span>;
  const isExternal = external || href.startsWith("https://");
  return (
    <a
      href={href}
      target={isExternal ? "_blank" : undefined}
      rel={isExternal ? "noopener noreferrer" : undefined}
      onClick={(e) => e.stopPropagation()}
      className={className}
    >
      {children}
    </a>
  );
}

interface TerminalOutputProps {
  blocks: TerminalBlock[];
  onQuickCommand?: (cmd: string, prefillOnly?: boolean) => void;
}

export function TerminalOutput({ blocks, onQuickCommand }: TerminalOutputProps) {
  return (
    <div className="space-y-3">
      {blocks.map((block, idx) => {
        switch (block.type) {
          case "heading":
            return (
              <div key={idx} className="border-l-2 border-skin pl-3">
                <div className="text-sm font-semibold text-foreground">
                  {block.title}
                </div>
                {block.subtitle ? (
                  <div className="mt-0.5 text-xs text-muted-foreground">
                    {block.subtitle}
                  </div>
                ) : null}
              </div>
            );

          case "text":
            return (
              <div key={idx} className="flex items-start justify-between gap-2">
                <p
                  className={`whitespace-pre-wrap break-words text-[13px] leading-relaxed ${
                    TONE_CLASS[block.tone ?? "default"]
                  }`}
                >
                  {block.content}
                </p>
                {block.copyValue ? <CopyButton value={block.copyValue} /> : null}
              </div>
            );

          case "pre":
            return (
              <div
                key={idx}
                className="relative rounded-lg border border-border/70 bg-muted/35 dark:bg-black/30 p-3"
              >
                {block.copyValue ? (
                  <div className="absolute right-2 top-2">
                    <CopyButton value={block.copyValue} />
                  </div>
                ) : null}
                <pre
                  className={`overflow-x-auto whitespace-pre-wrap break-words font-mono text-[12.5px] leading-relaxed ${
                    block.copyValue ? "pr-16" : ""
                  } ${TONE_CLASS[block.tone ?? "default"]}`}
                >
                  {block.content}
                </pre>
              </div>
            );

          case "callout": {
            const palette = {
              info: {
                box: "border-sky-500/40 bg-sky-500/10 text-sky-900 dark:text-sky-200",
                icon: <Info className="h-3.5 w-3.5 shrink-0 text-sky-700 dark:text-sky-400" />,
              },
              warn: {
                box: "border-amber-500/45 bg-amber-500/10 text-amber-950 dark:text-amber-200",
                icon: <AlertTriangle className="h-3.5 w-3.5 shrink-0 text-amber-700 dark:text-amber-400" />,
              },
              error: {
                box: "border-rose-500/45 bg-rose-500/10 text-rose-950 dark:text-rose-200",
                icon: <ShieldAlert className="h-3.5 w-3.5 shrink-0 text-rose-700 dark:text-rose-400" />,
              },
              success: {
                box: "border-emerald-500/45 bg-emerald-500/10 text-emerald-950 dark:text-emerald-200",
                icon: <CheckCircle2 className="h-3.5 w-3.5 shrink-0 text-emerald-700 dark:text-emerald-400" />,
              },
            }[block.tone];
            return (
              <div
                key={idx}
                className={`flex items-start gap-2.5 rounded-lg border px-3 py-2 text-[12.5px] leading-relaxed ${palette.box}`}
              >
                <span className="mt-0.5">{palette.icon}</span>
                <div className="min-w-0 flex-1">
                  {block.title ? (
                    <div className="font-semibold text-[11px] uppercase tracking-wider mb-0.5">
                      {block.title}
                    </div>
                  ) : null}
                  <div className="whitespace-pre-wrap break-words">{block.content}</div>
                </div>
              </div>
            );
          }

          case "kv":
            return (
              <div
                key={idx}
                className="rounded-lg border border-border/70 bg-muted/25 dark:bg-black/20 p-3"
              >
                {block.title || block.copyValue ? (
                  <div className="mb-2 flex items-center justify-between gap-2 border-b border-border/60 pb-1.5">
                    <span className="text-[11px] font-semibold uppercase tracking-wider text-skin">
                      {block.title ?? "Details"}
                    </span>
                    {block.copyValue ? (
                      <CopyButton value={block.copyValue} label={block.title} />
                    ) : null}
                  </div>
                ) : null}
                <dl className="grid gap-y-1.5 text-[12.5px]">
                  {block.rows.map((row, rIdx) => (
                    <div
                      key={rIdx}
                      className="grid grid-cols-1 gap-x-3 sm:grid-cols-[135px_1fr] items-baseline"
                    >
                      <dt className="font-medium text-muted-foreground">{row.label}</dt>
                      <dd className="flex items-center justify-between gap-2 min-w-0">
                        {row.href && isSafeHref(row.href) ? (
                          <SafeLink
                            href={row.href}
                            external={row.external}
                            className={`break-all underline decoration-skin/50 underline-offset-2 hover:text-skin ${
                              TONE_CLASS[row.tone ?? "default"]
                            }`}
                          >
                            {row.value}
                          </SafeLink>
                        ) : (
                          <span
                            className={`break-all ${TONE_CLASS[row.tone ?? "default"]}`}
                          >
                            {row.value}
                          </span>
                        )}
                        {row.copyValue ? (
                          <CopyButton value={row.copyValue} label={row.label} />
                        ) : null}
                      </dd>
                    </div>
                  ))}
                </dl>
              </div>
            );

          case "skills":
            return (
              <div
                key={idx}
                className="rounded-lg border border-border/70 bg-muted/25 dark:bg-black/20 p-3 space-y-2.5"
              >
                <div className="text-[11px] font-semibold uppercase tracking-wider text-skin">
                  {block.title}
                </div>
                <div className="space-y-2">
                  {block.items.map((item) => {
                    const pct = Math.max(0, Math.min(100, item.percentage));
                    return (
                      <div key={item.name} className="space-y-1">
                        <div className="flex items-baseline justify-between gap-2 text-[12.5px]">
                          <div className="min-w-0">
                            <span className="font-medium text-foreground">{item.name}</span>
                            {item.tools ? (
                              <span className="ml-2 text-[11px] text-muted-foreground">
                                {item.tools}
                              </span>
                            ) : null}
                          </div>
                          <span className="text-muted-foreground tabular-nums shrink-0">{pct}%</span>
                        </div>
                        <div className="h-2 w-full overflow-hidden rounded-full bg-muted">
                          <div
                            className="skill-progress-bar h-full rounded-full transition-all duration-300"
                            style={{ width: `${pct}%` }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            );

          case "projects":
            return (
              <div
                key={idx}
                className="rounded-lg border border-border/70 bg-muted/25 dark:bg-black/20 p-3 space-y-2"
              >
                <div className="text-[11px] font-semibold uppercase tracking-wider text-skin border-b border-border/60 pb-1.5">
                  {block.title}
                </div>
                <ul className="divide-y divide-border/50">
                  {block.items.map((proj) => (
                    <li
                      key={proj.id}
                      className="flex flex-wrap items-center justify-between gap-2 py-2 text-[12.5px]"
                    >
                      <div className="min-w-0 flex items-baseline gap-2">
                        <span className="text-skin font-semibold shrink-0 tabular-nums">
                          [{String(proj.index).padStart(2, "0")}]
                        </span>
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            onQuickCommand?.(`projects ${proj.slug}`);
                          }}
                          className="text-left font-medium text-foreground hover:text-skin focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-skin rounded cursor-pointer truncate"
                        >
                          {proj.title}
                        </button>
                        <span className="hidden sm:inline text-[11px] text-muted-foreground">
                          · {proj.category}
                        </span>
                      </div>
                      <div className="flex items-center gap-2 shrink-0 text-[11px]">
                        {proj.liveUrl && isSafeHref(proj.liveUrl) ? (
                          <SafeLink
                            href={proj.liveUrl}
                            external
                            className="inline-flex items-center gap-1 rounded border border-border bg-background/70 px-2 py-0.5 text-foreground hover:border-skin hover:text-skin"
                          >
                            <span>Live</span>
                            <ExternalLink className="h-2.5 w-2.5" />
                          </SafeLink>
                        ) : null}
                        {proj.githubUrl && isSafeHref(proj.githubUrl) ? (
                          <SafeLink
                            href={proj.githubUrl}
                            external
                            className="inline-flex items-center gap-1 rounded border border-border bg-background/70 px-2 py-0.5 text-muted-foreground hover:border-skin hover:text-foreground"
                          >
                            <span>Code</span>
                            <ExternalLink className="h-2.5 w-2.5" />
                          </SafeLink>
                        ) : null}
                      </div>
                    </li>
                  ))}
                </ul>
              </div>
            );

          case "certs":
            return (
              <div
                key={idx}
                className="rounded-lg border border-border/70 bg-muted/25 dark:bg-black/20 p-3 space-y-2"
              >
                <div className="text-[11px] font-semibold uppercase tracking-wider text-skin border-b border-border/60 pb-1.5">
                  {block.title}
                </div>
                <ul className="divide-y divide-border/50">
                  {block.items.map((cert, cIdx) => (
                    <li
                      key={cIdx}
                      className="flex flex-wrap items-center justify-between gap-2 py-2 text-[12.5px]"
                    >
                      <div className="min-w-0">
                        <div className="flex items-center gap-2 flex-wrap">
                          <span
                            className={`rounded px-1.5 py-0.5 text-[10px] font-semibold uppercase tracking-wider ${
                              cert.status === "active"
                                ? "bg-emerald-500/15 text-emerald-700 dark:text-emerald-400"
                                : "bg-muted text-muted-foreground"
                            }`}
                          >
                            {cert.status === "active" ? "Active" : "Planned"}
                          </span>
                          <span className="font-medium text-foreground">{cert.title}</span>
                        </div>
                        <div className="mt-0.5 text-[11px] text-muted-foreground">
                          {cert.issuer} · {cert.dateLabel}
                        </div>
                      </div>
                      {cert.verifyUrl && isSafeHref(cert.verifyUrl) ? (
                        <SafeLink
                          href={cert.verifyUrl}
                          external
                          className="inline-flex items-center gap-1 rounded border border-border bg-background/70 px-2 py-0.5 text-[11px] text-skin hover:border-skin"
                        >
                          <span>Verify PDF</span>
                          <ExternalLink className="h-2.5 w-2.5" />
                        </SafeLink>
                      ) : null}
                    </li>
                  ))}
                </ul>
              </div>
            );

          case "timeline":
            return (
              <div
                key={idx}
                className="rounded-lg border border-border/70 bg-muted/25 dark:bg-black/20 p-3 space-y-3"
              >
                <div className="text-[11px] font-semibold uppercase tracking-wider text-skin border-b border-border/60 pb-1.5">
                  {block.title}
                </div>
                <div className="space-y-3">
                  {block.items.map((item, tIdx) => (
                    <div key={tIdx} className="border-l-2 border-skin/60 pl-3">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="text-[11px] font-semibold text-skin">{item.period}</span>
                        {item.badge ? (
                          <span className="rounded bg-skin/15 px-1.5 py-0.5 text-[10px] font-semibold text-skin">
                            {item.badge}
                          </span>
                        ) : null}
                      </div>
                      <div className="mt-0.5 text-[13px] font-semibold text-foreground">
                        {item.title}
                      </div>
                      <div className="text-[11.5px] text-muted-foreground">
                        {item.organization}
                      </div>
                      <p className="mt-1 text-[12px] leading-relaxed text-muted-foreground">
                        {item.description}
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            );

          case "links":
            return (
              <div key={idx} className="flex flex-wrap gap-2">
                {block.items.filter((l) => isSafeHref(l.href)).map((link) => (
                  <SafeLink
                    key={link.href + link.label}
                    href={link.href}
                    external={link.external}
                    className="inline-flex items-center gap-1.5 rounded-md border border-border bg-muted/50 px-2.5 py-1 text-[12px] font-medium text-foreground transition-colors hover:border-skin hover:text-skin focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-skin"
                  >
                    <span>{link.label}</span>
                    {link.external || link.href.startsWith("https://") ? (
                      <ExternalLink className="h-3 w-3 text-muted-foreground" />
                    ) : null}
                  </SafeLink>
                ))}
              </div>
            );

          case "chips":
            return (
              <div key={idx} className="flex flex-wrap gap-1.5">
                {block.items.map((item) => {
                  const isDir = item.endsWith("/");
                  return (
                    <button
                      key={item}
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onQuickCommand?.(isDir ? `cd ${item}` : `cat ${item}`);
                      }}
                      className={`rounded border px-2 py-0.5 text-[12.5px] transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-skin cursor-pointer ${
                        isDir
                          ? "border-skin/40 bg-skin/10 font-medium text-skin hover:bg-skin/20"
                          : "border-border bg-muted/40 text-foreground hover:border-skin/50"
                      }`}
                    >
                      {item}
                    </button>
                  );
                })}
              </div>
            );

          case "neofetch": {
            const { crest, header, rows, swatches } = block.data;
            return (
              <div
                key={idx}
                className="flex flex-col sm:flex-row sm:items-start gap-4 sm:gap-6 rounded-lg border border-border/70 bg-muted/25 dark:bg-black/25 p-4"
              >
                <pre
                  aria-label="CyberBasak shield crest"
                  className="shrink-0 font-mono text-[11px] sm:text-[12px] leading-[1.2] text-skin select-none"
                >
                  {crest.join("\n")}
                </pre>
                <div className="min-w-0 flex-1 space-y-1.5 text-[12.5px]">
                  <div className="font-semibold text-foreground">{header}</div>
                  <div className="h-px w-full max-w-[260px] bg-skin/50" />
                  <dl className="space-y-1">
                    {rows.map((r) => (
                      <div key={r.label} className="flex flex-wrap gap-x-2">
                        <dt className="font-semibold text-skin min-w-[72px]">{r.label}:</dt>
                        <dd className={`break-words ${TONE_CLASS[r.tone ?? "default"]}`}>
                          {r.value}
                        </dd>
                      </div>
                    ))}
                  </dl>
                  <div className="flex items-center gap-1.5 pt-2" aria-label="Color palette">
                    {swatches.map((s) => (
                      <span
                        key={s.label}
                        title={s.label}
                        className={`h-3 w-5 rounded-sm ${s.className}`}
                      />
                    ))}
                  </div>
                </div>
              </div>
            );
          }

          case "help":
            return (
              <div key={idx} className="space-y-3">
                <div className="text-[11px] font-semibold uppercase tracking-wider text-skin">
                  {block.title}
                </div>
                <div className="grid gap-3">
                  {block.groups.map((group) => (
                    <div
                      key={group.category}
                      className="rounded-lg border border-border/70 bg-muted/25 dark:bg-black/20 p-3"
                    >
                      <div className="mb-2 text-[11px] font-semibold text-foreground border-b border-border/50 pb-1">
                        {group.category}
                      </div>
                      <ul className="space-y-1.5 text-[12px]">
                        {group.commands.map((c) => (
                          <li
                            key={c.name}
                            className="grid grid-cols-1 sm:grid-cols-[190px_1fr] gap-x-3 gap-y-0.5 items-baseline"
                          >
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                const needsArgs = c.usage.includes("<");
                                onQuickCommand?.(
                                  needsArgs ? `${c.name} ` : c.name,
                                  needsArgs
                                );
                              }}
                              className="text-left font-semibold text-skin hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-skin rounded cursor-pointer break-all"
                            >
                              {c.usage}
                            </button>
                            <span className="text-muted-foreground">{c.summary}</span>
                          </li>
                        ))}
                      </ul>
                    </div>
                  ))}
                </div>
              </div>
            );

          default:
            return null;
        }
      })}
    </div>
  );
}
