"use client";

import React, { useEffect, useRef } from "react";
import { X } from "lucide-react";

const GLYPHS = "01アイウエオカキクケコサシスセソタチツテトCB#$%&*@+=<>";

interface MatrixOverlayProps {
  onExit: () => void;
}

export function MatrixOverlay({ onExit }: MatrixOverlayProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const exitBtnRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    exitBtnRef.current?.focus();

    const handleKey = (e: KeyboardEvent) => {
      if (
        e.key === "Escape" ||
        e.key === "q" ||
        e.key === "Q" ||
        (e.ctrlKey && e.key.toLowerCase() === "c")
      ) {
        e.preventDefault();
        e.stopPropagation();
        onExit();
      }
    };
    window.addEventListener("keydown", handleKey, true);
    return () => window.removeEventListener("keydown", handleKey, true);
  }, [onExit]);

  useEffect(() => {
    const container = containerRef.current;
    const canvas = canvasRef.current;
    if (!container || !canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const fontSize = 14;
    let width = 0;
    let height = 0;
    let drops: number[] = [];
    let rafId = 0;
    let lastDraw = 0;

    const getAccent = () => {
      const skin = getComputedStyle(document.documentElement)
        .getPropertyValue("--skin-color")
        .trim();
      return skin || "#22c55e";
    };

    const resize = () => {
      const rect = container.getBoundingClientRect();
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      width = Math.max(1, Math.floor(rect.width));
      height = Math.max(1, Math.floor(rect.height));
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const cols = Math.max(1, Math.floor(width / fontSize));
      drops = Array.from({ length: cols }, () => Math.floor(Math.random() * (height / fontSize)));

      ctx.fillStyle = "rgba(9, 9, 14, 0.96)";
      ctx.fillRect(0, 0, width, height);

      if (reducedMotion) {
        ctx.font = `${fontSize}px monospace`;
        const accent = getAccent();
        for (let c = 0; c < cols; c += 2) {
          for (let r = 0; r < Math.floor(height / fontSize); r += 2) {
            ctx.fillStyle = r % 6 === 0 ? accent : "rgba(160, 175, 195, 0.25)";
            const ch = GLYPHS[(c * 7 + r * 3) % GLYPHS.length];
            ctx.fillText(ch, c * fontSize, (r + 1) * fontSize);
          }
        }
      }
    };

    resize();
    const ro = new ResizeObserver(resize);
    ro.observe(container);

    const draw = (ts: number) => {
      if (ts - lastDraw >= 45) {
        lastDraw = ts;
        const accent = getAccent();
        ctx.fillStyle = "rgba(9, 9, 14, 0.12)";
        ctx.fillRect(0, 0, width, height);
        ctx.font = `${fontSize}px monospace`;

        for (let i = 0; i < drops.length; i += 1) {
          const glyph = GLYPHS[Math.floor(Math.random() * GLYPHS.length)];
          ctx.fillStyle = "#22c55e";
          ctx.fillStyle = Math.random() > 0.88 ? "#ffffff" : accent;
          ctx.fillText(glyph, i * fontSize, drops[i] * fontSize);
          if (drops[i] * fontSize > height && Math.random() > 0.96) {
            drops[i] = 0;
          }
          drops[i] += 1;
        }
      }
      rafId = window.requestAnimationFrame(draw);
    };

    if (!reducedMotion) {
      rafId = window.requestAnimationFrame(draw);
    }

    return () => {
      window.cancelAnimationFrame(rafId);
      ro.disconnect();
    };
  }, []);

  return (
    <div
      ref={containerRef}
      role="region"
      aria-label="Matrix visual stream"
      className="absolute inset-0 z-20 overflow-hidden bg-[#09090e]"
    >
      <canvas ref={canvasRef} className="block h-full w-full" />
      <div className="absolute right-3 top-3 flex items-center gap-2">
        <span className="rounded bg-black/70 px-2 py-1 font-mono text-[11px] text-zinc-300 border border-white/15">
          Esc / q / Ctrl+C to exit
        </span>
        <button
          ref={exitBtnRef}
          type="button"
          onClick={onExit}
          aria-label="Exit Matrix overlay"
          className="inline-flex items-center gap-1 rounded bg-black/80 px-2.5 py-1 font-mono text-[11px] font-medium text-white border border-white/25 transition-colors hover:border-skin hover:text-skin focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-skin cursor-pointer"
        >
          <X className="h-3.5 w-3.5" />
          <span>Exit</span>
        </button>
      </div>
    </div>
  );
}
