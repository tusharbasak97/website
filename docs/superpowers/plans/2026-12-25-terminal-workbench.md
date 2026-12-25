# Cyber Analyst Workbench Terminal — Implementation Plan

> **For agentic workers:** Implementing natively task-by-task in this session (user delegated open calls with "do whatever you think is right" and asked for stepwise planning). Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Replace the static portfolio terminal stub with a modular, offline, client-side Cyber Analyst Workbench featuring a real VFS, Web Crypto & NetSec utilities, mathematically aligned live `neofetch`, Canvas `matrix` rain, live `theme` integration, rich responsive output, and a hidden mini CTF.

**Architecture:** Pure TypeScript engine modules under `src/lib/terminal/` (types, pure crypto/net helpers, VFS generated directly from `src/lib/data.ts`, and unified command registry + tokenizer + completion) feed focused client UI components under `src/components/sections/terminal/` and `src/components/sections/terminal.tsx`. All relative imports inside `src/lib/terminal/` avoid `@/` aliases so Node/TypeScript unit checks compile cleanly without touching `tsconfig.json` or `package.json`.

**Tech Stack:** Next.js 16.4.6 (Turbopack), React 19.3, TypeScript 5, Tailwind CSS v4, `lucide-react`, `next-themes`, `lenis`, Web Crypto API (`crypto.subtle`), HTML5 Canvas, Node 24 (`node:test` + `node:assert/strict`).

**Spec:** [2026-12-25-terminal-workbench-design.md](../specs/2026-12-25-terminal-workbench-design.md)

## Global Constraints
- Keep every section outside `#terminal` visually untouched.
- Zero new npm dependencies; no edits to `package.json`, `package-lock.json`, or `tsconfig.json`.
- No automatic `git commit` or `git push`.
- No `dangerouslySetInnerHTML`, no `eval`, and strict allowlist for rendered URLs (`https://`, `mailto:`, `/assets/`, `#`).
- Mask submitted command echo for `pwcheck` and `jwt`; exclude them from `history`, `localStorage`, and network requests.
- Cap retained output entries (`200`), command history (`100`), and utility input length (`10_240` bytes/chars).
- Preserve `data-lenis-prevent-wheel`, `Shift+Tab` exit, single outer `8px` scrollbar, WCAG AA contrast in light and dark modes, `prefers-reduced-motion`, and `390px` mobile zero-overflow.
- Use verified **OWASP Top 10:2025** categories (`A01`–`A10`, noting SSRF merged into A01, A03 Software Supply Chain Failures, and A10 Mishandling of Exceptional Conditions).
- Zero fabricated facts in `~/skills/*.txt` (show real `{ name, percentage }` from `src/lib/data.ts` only).

## Review Focus
1. **Insecure HTTP context (`crypto.subtle` undefined)**: `hash sha256 hello` must return a clear error block instead of throwing `TypeError`.
2. **Unicode & malformed encoded inputs**: `base64 encode "héllo 🔐"` round-trips cleanly; `url decode "%E0%A4%A"`, odd-length `hex decode "abc"`, and malformed `jwt "a.b.c"` return clean error blocks.
3. **Edge CIDR & chmod specs**: `/31` (RFC 3021, 2 usable point-to-point addresses), `/32` (1 host route), invalid octets (`999.0.0.1/24`), and `chmod 4755` / `chmod 777` (special bits + world-writable security warning).
4. **Prototype pollution & secret leakage**: `__proto__`, `constructor`, `toString` return `command not found`; `pwcheck myS3cr3t!` and `jwt eyJ...` never appear unmasked in output echo or `history`.
5. **Dotfile spoiler prevention & path escapes**: `ls`, `tree`, and `grep` skip `.secret` unless `-a` is passed or `.secret` is targeted directly; `cd ../../../../..` clamps safely to `/home/tushar` (wait: clamps at `/home/tushar` or allows `/`? Clamp virtual root at `~` `/home/tushar` so users stay inside the workspace cleanly!).

---

### Task 1: Types & Pure Crypto/NetSec Utilities
**Files:**
- Create: `src/lib/terminal/types.ts`
- Create: `src/lib/terminal/crypto-net.ts`
- Scratch test: `<artifacts>/scratch/terminal-tests/crypto-net.test.ts`

**Interfaces:**
- Produces in `types.ts`: `TerminalBlock`, `TerminalEntry`, `VfsFile`, `VfsDir`, `VfsNode`, `ClientTelemetry`, `CommandCategory`, `CommandAction`, `CommandContext`, `CommandResult`, `CommandSpec`, `CompletionResult`, `SkillBarItem`, `KvRow`, `LinkItem`, `ProjectRow`, `CertRow`, `TimelineRow`, `NeofetchData`.
- Produces in `crypto-net.ts`:
  - `MAX_UTIL_INPUT = 10_240`
  - `computeHash(algo: "sha1" | "sha256" | "sha512", text: string): Promise<{ hex: string; bits: number; bytes: number }>`
  - `base64Encode(text: string): string` / `base64Decode(text: string): string`
  - `hexEncode(text: string): string` / `hexDecode(text: string): string`
  - `rot13(text: string): string`
  - `urlEncode(text: string): string` / `urlDecode(text: string): string`
  - `decodeJwt(token: string): JwtReport` (flags `alg: "none"`, formats `iat`/`nbf`/`exp` UTC, expired boolean)
  - `analyzePassword(pw: string): PasswordReport` (length, poolSize, entropyBits, penalties, label, crackTimeOnline, crackTimeOffline, tips)
  - `calculateCidr(input: string): CidrReport` (`/0`–`/32`, `/31` RFC 3021, `/32` host route, classification)
  - `parseChmod(spec: string): ChmodReport` (3- or 4-digit octal, symbolic, permissions breakdown, specialBits, warning)
  - `OWASP_TOP_10_2025`, `lookupOwasp(query?: string): OwaspItem[]`

- [ ] **Step 1**: Write `src/lib/terminal/types.ts` and `src/lib/terminal/crypto-net.ts`.
- [ ] **Step 2**: Write comprehensive unit test covering happy paths + all Review Focus #1–#3 edge cases in scratch test dir, compile via `npx tsc` to scratch `out/`, and run `node --test`.
- [ ] **Step 3**: Confirm every test passes.

### Task 2: In-Memory Virtual Filesystem
**Files:**
- Create: `src/lib/terminal/vfs.ts`
- Scratch test: `<artifacts>/scratch/terminal-tests/vfs.test.ts`

**Interfaces:**
- Consumes: `personalInfo`, `skills`, `projects`, `certificates`, `educationTimeline`, `experienceTimeline`, `socialLinks` from `../data`; `OWASP_TOP_10_2025` from `./crypto-net`; `base64Encode`, `rot13` from `./crypto-net`.
- Produces:
  - `HOME_DIR = "/home/tushar"`
  - `CTF_FLAG` computed dynamically for verification (encoded clue inside `~/.secret`: Base64 wrapping a ROT13 clue pointing to `CTF{ch41n_d3c0d3_m4st3r}`!).
  - `formatDisplayPath(absPath: string): string` (`"/home/tushar"` → `"~"`)
  - `createVfs(): VfsDir`
  - `normalizePath(cwd: string, target: string): string` (clamps safely to `HOME_DIR` root)
  - `resolveNode(root: VfsDir, absPath: string): VfsNode | null`
  - `listEntries(dir: VfsDir, showHidden: boolean): VfsNode[]`
  - `buildTreeLines(node: VfsNode, name: string, showHidden: boolean): string[]`
  - `grepVfs(root: VfsDir, startPath: string, pattern: string, opts: { ignoreCase: boolean; showHidden: boolean }): GrepMatch[]`
  - `completePath(root: VfsDir, cwd: string, partial: string, dirsOnly?: boolean): string[]`

- [ ] **Step 1**: Write `src/lib/terminal/vfs.ts` strictly deriving all profile/project/cert/skill data from `../data` (no invented skill descriptions).
- [ ] **Step 2**: Write VFS tests verifying dotfile hiding (`ls`, `tree`, `grep`), direct dotfile access (`.secret`), Base64→ROT13 decode chain yields the valid flag, path clamping, and path completion.
- [ ] **Step 3**: Compile & run tests; confirm pass.

### Task 3: Command Registry, Tokenizer & Aligned `neofetch`
**Files:**
- Create: `src/lib/terminal/commands.ts`
- Scratch test: `<artifacts>/scratch/terminal-tests/commands.test.ts`

**Interfaces:**
- Consumes: `./types`, `./crypto-net`, `./vfs`, `../data`.
- Produces:
  - `QUICK_RUN_COMMANDS` (array of chip definitions: label, command, prefillOnly?)
  - `NEOFETCH_CREST: readonly string[]` (mathematically uniform 24-char rows, custom geometric shield + `CB` monogram!)
  - `tokenize(input: string): string[]` (quote-aware)
  - `maskCommandEcho(input: string): { display: string; sensitive: boolean }`
  - `executeCommand(rawInput: string, ctx: CommandContext): Promise<CommandResult>`
  - `completeInput(rawInput: string, ctx: CommandContext): CompletionResult`
  - `COMMAND_SPECS: Record<string, CommandSpec>`

- [ ] **Step 1**: Implement `src/lib/terminal/commands.ts` covering all 4 groups (`Profile & Navigation`, `Filesystem & Shell`, `Cybersecurity & NetSec Tools`, `Visual & Interactive`) with `Object.prototype.hasOwnProperty.call` command lookup, `!!` expansion, `history [-c]`, safe URL validation, live `theme`, simulated lab `nmap`/`ping`/`ifconfig`/`ip`/`ssh`, aligned `neofetch`/`fastfetch`, `matrix` action trigger, and `ctf`/`submit` flag verification.
- [ ] **Step 2**: Write tests exercising every command in `COMMAND_SPECS`, `__proto__`/`constructor`/`toString` safety, `pwcheck`/`jwt` masking + history exclusion, `grep` dotfile skipping, `ctf` full solve flow, `NEOFETCH_CREST` uniform row width assertion, and Tab completion (single command, multi match, subcommand, VFS path).
- [ ] **Step 3**: Compile & run all unit tests; confirm 100% pass.

### Task 4: Output Renderer & Scoped Canvas Matrix Overlay
**Files:**
- Create: `src/components/sections/terminal/terminal-output.tsx`
- Create: `src/components/sections/terminal/matrix-overlay.tsx`

- [ ] **Step 1**: Implement `terminal-output.tsx` rendering every `TerminalBlock` cleanly without fixed-width ASCII boxes, using semantic OKLCH theme tokens with WCAG AA contrast in both light and dark modes, exact `width: ${percentage}%` skill bars, allowlisted links (`https://`, `mailto:`, `/assets/`, `#`), inline `Copy` button with `Copied` state, and responsive stacked/side-by-side `neofetch` grid with 8 color swatches.
- [ ] **Step 2**: Implement `matrix-overlay.tsx` rendering DPI-aware Canvas rain using live computed `--skin-color`, `prefers-reduced-motion` static fallback, cleanup on unmount, and accessible Exit button (`q`, `Esc`, `Ctrl+C`, click).

### Task 5: Redesigned Interactive Terminal Shell
**Files:**
- Modify: `src/components/sections/terminal.tsx`
- Modify: `src/lib/data.ts` (remove unused legacy `terminalCommands` map after confirming zero other imports)

- [ ] **Step 1**: Confirm zero other imports of `terminalCommands` in `src/`.
- [ ] **Step 2**: Rewrite `src/components/sections/terminal.tsx`:
  - Updated crisp section subtitle.
  - Window chrome with live `tushar@cybersec:<displayCwd>` + Copy last/session & Clear icon buttons.
  - Horizontally scrollable quick-run command strip (`neofetch`, `projects`, `skills`, `pwcheck`, `cidr`, `owasp`, `matrix`, `help`).
  - `role="log" aria-live="polite"` scroll viewport with `data-lenis-prevent-wheel`.
  - Scoped `MatrixOverlay` toggle.
  - Interactive prompt with inline `cwd`, real history (`↑`/`↓`), `Tab` completion (inline fill or candidate list), `Shift+Tab` exit preserved, `Ctrl+C` cancel line / exit matrix, `Ctrl+L` clear.
  - Slim bottom status bar (keyboard hints, active skin name, session uptime `mm:ss`, `CTF 0/1` / `CTF ✓` badge).
  - Bounded entries (`200`) and history (`100`).
- [ ] **Step 3**: Remove obsolete `terminalCommands` export from `src/lib/data.ts`.

### Task 6: Verification & Preview Restart
- [ ] **Step 1**: Run unit tests + `npx tsc --noEmit && npm run lint && npm run build`.
- [ ] **Step 2**: Restart `http://127.0.0.1:3099` daemon with fresh production build.
- [ ] **Step 3**: Verify live in browser subagent across `1440×900` dark & light modes, skin switching (`theme magenta`, `theme violet`, `theme orange`), `390×844` mobile, core commands (`neofetch`, `help`, `ls -la`, `cd projects`, `cat passg.md`, `history`, `hash sha256 hello`, `base64 encode hello`, `jwt`, `pwcheck`, `cidr 192.168.1.10/26`, `chmod 755`, `owasp A01`, `nmap 10.0.0.100`, `ctf` + `submit`, `matrix` start/exit), `Shift+Tab` exit, `Ctrl+C`, `Ctrl+L`, `Ctrl+K` / `?`, wheel scroll isolation, single `8px` page scrollbar, and zero console errors.
