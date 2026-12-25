# Cyber Analyst Workbench Terminal — Design Specification

Date: 2026-12-25
Project: `/mnt/data/github/website`
Status: Finalized (builder check complete; user delegated open calls)

---

## 1. Intent & Why

The current `#terminal` section (ported as a static key-value dictionary) undermines the credibility of a cybersecurity portfolio:
- `neofetch` shows an Ubuntu swirl logo labeled `OS: Linux / Kali`, drops leading `+` and separator spaces across multiple lines, includes filler (`Editor: VS Code`), and breaks on narrow viewports (74 chars wide).
- The section subtitle dumps low-level keyboard mechanics (`Shift+Tab exits`, `Ctrl+K`, `?`) instead of explaining what visitors can do.
- `help` omits `ip addr`.
- `ls` advertises directories and files (`projects/`, `certifications/`, `skills/`, `resume.pdf`, `contact.txt`) that fail with `command not found` except literal `cat about.txt`.
- `history` prints 5 hardcoded commands instead of the visitor's real session history.
- `whoami`, `skills`, `projects`, `certifications`, `contact`, and `ssh` rely on fixed-width ASCII boxes (42–46 chars) that wrap poorly on mobile, mismatch skill percentages visually (`96%` renders `17/18 = 94%`), and offer no clickable links.
- `matrix` is 5 lines of static text, and there are zero real cybersecurity or networking utilities.

The goal is to replace the static text stub with a **genuinely useful, offline, client-side Cyber Analyst Workbench** inside `#terminal`—preserving the rest of the website's original design untouched—so recruiters see fast, clickable access to credentials and projects while security engineers see authentic client-side crypto/network tooling and visual polish.

## 2. Goals, Non-Goals & Anti-Goals

### Goals
1. **Zero broken or misleading commands**: Every command advertised in `help` or listed by `ls` works accurately, with one shared command registry driving `help`, Tab completion, and execution.
2. **Real in-memory virtual filesystem (VFS)**: Built dynamically from `src/lib/data.ts` (single source of truth), supporting `ls [-a|-l|-la]`, `cd`, `pwd`, `cat`, `tree`, `grep [-i]`, and path Tab completion.
3. **Real offline cybersecurity & NetSec utilities**: Browser-local Web Crypto hashing, UTF-8-safe encoding/decoding, JWT inspection, password entropy audit, IPv4 CIDR subnet calculator, `chmod` permission analyzer, and OWASP Top 10 defender cheat-sheet.
4. **High-craft visual & interactive wow factor**:
   - Rebuilt, mathematically aligned `neofetch` / `fastfetch` with custom CyberBasak crest + live client/session telemetry + active skin color swatches.
   - Real Canvas `matrix` rain overlay scoped inside the terminal viewport with clean exit (`q`, `Esc`, `Ctrl+C`, or touch Exit button) and `prefers-reduced-motion` support.
   - Live `theme` command wired to `next-themes` and `src/lib/theme-store.ts`.
   - Clearly labeled simulated local-lab `nmap` and `ping` commands.
   - Hidden **mini CTF** (`ls -la` → `.secret` → decode using built-in tools → `submit <flag>`). *(Included: gives recruiters/hackers a hands-on reason to use the terminal's own tools without cluttering normal navigation.)*
5. **Responsive, accessible, light/dark-mode polished UI**: Structured React output blocks instead of brittle ASCII boxes, copy buttons on utility outputs, clickable quick-run command chips, slim bottom status bar for keyboard hints, WCAG AA contrast in both light and dark modes, and mobile-clean layout down to `390px`.

### Non-Goals
- No backend execution, server shell, or external network scanning.
- No redesign of any section outside `#terminal` (navbar, hero, about, certificates, projects, contact, footer, style switcher stay as-is).
- No new npm dependencies (reuse React 19, Next.js 16, Tailwind v4, `lucide-react`, `next-themes`, `theme-store.ts`, `useLenis()`, Web Crypto, and HTML5 Canvas).
- No audio effects or autoplay media.
- No persistent backend leaderboard or database.

### Anti-Goals
- **No silent secret leakage**: Inputs passed to `pwcheck` and `jwt` must be masked in the rendered command echo and never pushed to `history`, `localStorage`, or network requests.
- **No fake "live hacking" claims**: Simulated `nmap`, `ping`, `ifconfig`, `ip addr`, and `ssh` outputs must explicitly state they are simulated/local lab snapshots.
- **No `dangerouslySetInnerHTML`, `eval`, or unvalidated link protocols**: Only render React nodes and allowlisted link schemes (`https://`, `mailto:`, `/assets/...`, `#section`).
- **No scroll hijacking or keyboard traps**: Preserve `data-lenis-prevent-wheel` on the terminal scroll region and preserve `Shift+Tab` focus exit from the terminal input (except while an explicit full-terminal overlay like `matrix` is active, where `Esc`/`q`/`Ctrl+C` exits first).
- **No duplicate or stale portfolio facts**: Never hardcode project counts, cert dates, URLs, or skill percentages inside terminal strings—derive everything from `src/lib/data.ts`.

## 3. Constraints

- **Stack**: Next.js 16.4.6 (Turbopack, App Router), React 19.3, TypeScript 5, Tailwind CSS v4, `next-themes`, `lenis`, `lucide-react`.
- **Fonts & Theme Tokens**: Existing `JetBrains Mono` (`font-mono`), `Plus Jakarta Sans`, OKLCH tokens (`--skin-color`, `--skin-color-end`, `--background`, `--foreground`, `--card`, `--muted`, `--muted-foreground`, `--border`), and 3 skin colors (`color-1` Cyber Orange, `color-2` Neon Magenta, `color-3` Electric Violet) in light and dark modes.
- **Browser Constraints**:
  - `crypto.subtle` is only exposed in secure contexts (`https://`, `http://localhost`, `http://127.0.0.1`); `hash` must handle unavailable `crypto.subtle` gracefully with a clear message.
  - All dynamic client-only values (viewport, timezone, platform, uptime, theme) must only be read after mount / inside command handlers to avoid SSR hydration mismatches.
  - Cap retained output blocks (e.g., 200 entries), command history (100 entries), and utility input length (10 KB) to bound memory and prevent UI freezes.
- **Existing Site Behavior**:
  - Single outer `8px` page scrollbar must remain intact (`overflow-x: clip` preserved; no duplicate root scrollbars).
  - Global `Ctrl+K` Command Palette and `?` Keyboard Shortcuts must remain unaffected (typing `?` inside the focused terminal input already gets ignored by `OverlayControls`—must continue to be ignored!).

## 4. Approaches Considered

| Approach | Summary | Trade-offs | Decision |
|---|---|---|---|
| **A — Cyber Analyst Workbench** | Single-pane terminal upgraded with real in-memory VFS, typed React output blocks, offline Web Crypto/NetSec tools, aligned live `neofetch`, Canvas `matrix` rain, live `theme` control, quick-run chips, and optional hidden CTF. | Strong balance of real utility, engineering depth, mobile ergonomics, and visual harmony with the rest of the portfolio. | **Selected by user** |
| **B — Split-Pane Cyber Deck** | Same engine inside a wider 2-column workstation with docked inspector rail (telemetry, CTF tracker, card previews, presets); tabbed on mobile. | Bigger immediate desktop visual density, but breaks visual rhythm with surrounding clean sections. | Rejected |
| **C — SOC Incident-Response Simulator** | Narrative blue-team triage lab (`siem`, `alerts`, `isolate`, `report`) as the centerpiece. | High novelty for infosec peers, but heavier to maintain and buries recruiter navigation and practical utilities behind roleplay. | Rejected |

## 5. Architecture & Detailed Design

### 5.1 File Layout (Modular, Single Responsibility)
- `src/lib/terminal/types.ts` — Output block AST types (`TerminalBlock`), `TerminalEntry`, `VfsNode`, `CommandContext`, `CommandSpec`, `CommandResult`.
- `src/lib/terminal/vfs.ts` — Virtual filesystem builder driven by `src/lib/data.ts`, plus path normalization, lookup, listing, tree traversal, grep matching, and path Tab completion.
- `src/lib/terminal/crypto-net.ts` — Pure client-side security & network helpers (`computeHash`, `base64Codec`, `hexCodec`, `rot13`, `urlCodec`, `decodeJwt`, `analyzePassword`, `calculateCidr`, `parseChmod`, `lookupOwasp`). Zero DOM dependencies so every helper can be unit-tested cleanly.
- `src/lib/terminal/commands.ts` — Single command registry + tokenizer/quote parser + execution dispatcher (using `Object.prototype.hasOwnProperty.call`) + Tab completion helper + command metadata (`name`, `category`, `usage`, `summary`, `sensitiveArgs?`).
- `src/components/sections/terminal/terminal-output.tsx` — Renders typed `TerminalBlock` nodes responsively (key-value rows, exact proportional skill bars, link actions, status badges, copy-to-clipboard button for computed outputs, callouts, aligned `neofetch` grid).
- `src/components/sections/terminal/matrix-overlay.tsx` — Scoped HTML5 Canvas Matrix rain inside the terminal body, driven by computed `--skin-color`, `devicePixelRatio`-scaled, `prefers-reduced-motion` aware, cleanly exited via `Esc`, `q`, `Ctrl+C`, or visible Exit button.
- `src/components/sections/terminal.tsx` — Section shell (fixed description copy, window title bar showing `tushar@cybersec:<cwd>`, horizontally scrollable quick-run command bar, output viewport with `data-lenis-prevent-wheel`, interactive prompt with cwd + inline ghost/Tab hints, sensitive-arg masking, slim bottom status bar).
- `src/lib/data.ts` — Keep portfolio data as-is; remove the legacy flat `terminalCommands` map once nothing imports it (verify zero remaining callers before removing).

### 5.2 Section Copy & Visual Chrome
- **Heading**: `Terminal` (unchanged typography and skin accent bar matching sibling sections).
- **Subtitle**:
  > Interactive security shell & portfolio workspace. Browse projects and credentials with real shell navigation, run client-side crypto and network utilities offline, or uncover a hidden CTF challenge.
  *(If the user opts out of the hidden CTF, drop the final clause.)*
- **Title bar**: macOS-style red/amber/green dots + live prompt path `tushar@cybersec:<displayCwd>` + compact `Copy session` / `Clear` icon buttons with `aria-label`s (44px-friendly hit areas or accessible sizing, `cursor-pointer`).
- **Quick-run command strip**: Compact scrollable row of buttons (`neofetch`, `projects`, `skills`, `pwcheck`, `cidr`, `owasp`, `matrix`, `help`)—clicking executes immediately (or pre-fills argument prompt for tools requiring args like `cidr 10.0.0.10/24` / `pwcheck `). Zero horizontal overflow on the page at `390px`.
- **Bottom status bar**: Slim muted footer inside the window showing:
  - Keyboard hints: `Tab complete · ↑↓ history · Ctrl+C cancel · Ctrl+L clear · Shift+Tab exit` (condensed on mobile).
  - Live indicators: active skin name, session uptime (`mm:ss`), and CTF status pill (`CTF 0/1` or `CTF ✓` when solved).

### 5.3 Virtual Filesystem (rooted at `/home/tushar`, displayed as `~`)
Built programmatically from `src/lib/data.ts`:
- `~/about.txt` — bio, degree, IT support & consultant timeline summary.
- `~/contact.txt` — email, WhatsApp/LinkedIn/GitHub/TryHackMe/Medium, portfolio URL.
- `~/resume.pdf` — binary-placeholder metadata node (size/type hint + real clickable download/open link to `/assets/resume.pdf`).
- `~/skills/{python,bash,shell,cloud}.txt` — real `{ name, percentage }` data from `src/lib/data.ts` (no invented descriptions).
- `~/projects/<slug>.md` — all 9 projects from `projects[]` with category, description, liveUrl, githubUrl.
- `~/certifications/active.txt` — Tata Strive | SAP India (Sep 07, 2024, Lifetime) + link to `/assets/Strive.pdf`.
- `~/certifications/roadmap-2027.txt` — CompTIA Security+, CISSP, GSEC, eJPT, OSCP (expected 2027).
- `~/certifications/strive.pdf` — metadata + clickable link to `/assets/Strive.pdf`.
- `~/notes/owasp-top10.txt` — concise OWASP Top 10 defender checklist.
- `~/.secret` *(hidden; shown only with `ls -a` / `ls -la`)* — Base64-encoded hint leading to a second short ROT13 step, yielding `CTF{...}` for `submit <flag>`.

### 5.4 Command Registry (4 Groups, Unified Help & Autocomplete)
1. **Profile & Navigation**
   - `help [cmd]` — grouped table by category; `help <cmd>` shows usage & example.
   - `whoami` — responsive card-less identity rows from `personalInfo` (no fixed ASCII box).
   - `about` — profile summary + education/experience highlights.
   - `skills` — live proportional bars (exact CSS `width: ${percentage}%` matching `skills[]`) using theme gradient.
   - `projects [number|slug]` — compact responsive list of all 9 projects with clickable Live & GitHub links; passing an index or slug prints full detail.
   - `certifications` (alias `certs`) — active badge + `/assets/Strive.pdf` link + 2027 planned list.
   - `experience` / `education` — structured timeline rows from `experienceTimeline` / `educationTimeline`.
   - `contact` — clickable email/social links + copy-email button.
   - `resume` — clickable download/open links for `/assets/resume.pdf`.
   - `open <section|project|resume|cert>` — scrolls smoothly to `#section` (via Lenis when available) or opens safe asset/external URL in a new tab with `noopener,noreferrer`.
   - `theme <dark|light|orange|magenta|violet|status>` — updates `next-themes` / `setThemeColor()` live.
2. **Filesystem & Shell**
   - `ls [-a|-l|-la] [path]`, `cd [path]`, `pwd`, `cat <file>`, `tree [path]`, `grep [-i] [-a] <pattern> [path]` (skips dotfiles by default unless `-a` is passed or the dotfile is targeted directly so `.secret` is not spoiled), `echo <text>`, `date`, `uname [-a]`, `id`, `history [-c]`, `!!`, `clear`, `banner`.
3. **Cybersecurity & NetSec Utilities (100% Client-Side)**
   - `hash <sha1|sha256|sha512> <text>` — Web Crypto digest + copy button + byte length note.
   - `base64 <encode|decode> <text>` — UTF-8 safe (`TextEncoder`/`TextDecoder`).
   - `hex <encode|decode> <text>` — space-tolerant decoding, lowercase hex output.
   - `rot13 <text>` — classic Caesar-13 transform.
   - `url <encode|decode> <text>` — `encodeURIComponent` / `decodeURIComponent` with clean malformed-URI error handling.
   - `jwt <token>` — header/payload JSON pretty-print, `alg: none` warning, `iat`/`nbf`/`exp` UTC dates & expiry status, explicit "Decoded locally — never paste production secrets" notice; submitted command echo masked and excluded from history (normal inline typing preserved).
   - `pwcheck <password>` — length, pool size, entropy bits, pattern penalties (repeated chars, sequences, common words/dates), estimated crack time (online 100/s vs offline GPU 10B/s), PassG link; submitted command echo masked and excluded from history (normal inline typing preserved).
   - `cidr <ip/prefix>` — strict IPv4 CIDR validation (`0..32`), RFC 3021 `/31` & host `/32` accurate math, netmask, wildcard, network, broadcast, usable host range, total/usable count, address class (RFC 1918 / loopback / link-local / public).
   - `chmod <octal>` — 3- or 4-digit octal parser (e.g., `755`, `0640`, `4755`) showing `rwx` breakdown per user/group/other, special bits (setuid/setgid/sticky), and security alert for overly permissive modes (`777`, world-writable).
   - `owasp [code|keyword]` — concise defender cheat-sheet for OWASP Top 10 (verify current edition wording at implementation time—either 2021 A01–A10 labeled clearly or verified 2025 edition).
   - `nmap <target>` — clearly labeled **SIMULATED LAB** scan for portfolio lab targets (`tusharbasak.vercel.app`, `10.0.0.100`, `10.13.37.1`) showing defensive posture/hardening notes; rejects arbitrary external scanning intent with a brief authorization notice.
   - `ping [host]`, `ifconfig`, `ip [addr]`, `ssh` — clearly labeled simulated lab/local outputs with crisp alignment.
4. **Visual & Interactive**
   - `neofetch` (alias `fastfetch`) — compact 24-character-wide, mathematically aligned geometric shield/crest ASCII emblem with crisp `CB` monogram (every ASCII row padded to exact identical column count; zero Ubuntu art!) paired beside live telemetry:
     - `User` (`tushar@cybersec`), `Role`, `OS` (parsed user-agent platform or browser OS hint), `Host` (`window.location.host` or `tusharbasak.vercel.app`), `Theme` (mode + skin name), `Viewport`, `Timezone`, `Uptime` (session `mm:ss`), `Skills` (count), `Projects` (9), `Cert` (`Tata Strive | SAP India`), plus 8 visual color swatch blocks (`bg-skin`, `emerald`, `amber`, `red`, `sky`, `violet`, `foreground`, `muted`).
     - Stacks cleanly (crest above specs) below `sm` (`640px`) so mobile `390px` never wraps ASCII art awkwardly.
   - `matrix` — launches Canvas Matrix rain overlay inside `.terminal-scroll` viewport; uses active `--skin-color` with dimmed trails; stops on `q`, `Esc`, `Ctrl+C`, or clicking the Exit button; renders a stylized static reduced-motion banner when `prefers-reduced-motion: reduce`.
   - `ctf` / `submit <flag>` — explains how to start (`Try inspecting hidden files in ~...`) without spoiling the answer; `submit` checks against an encoded check (clearly a fun portfolio Easter egg, not real security auth) and unlocks a celebratory `CTF Complete` badge for the session.

### 5.5 UX, Keyboard & Accessibility Details
- **Initial boot state**: Clean, tight welcome header + short 2-line quick-start showing `neofetch`, `help`, and `projects` (compact enough that the prompt sits immediately visible above the fold inside `#terminal`).
- **Tab completion**:
  - Single match: completes inline.
  - Multiple matches: prints matching candidates row cleanly below current output (bash-like!) so users discover options without guessing.
  - Completes commands on token 1, subcommands on token 2 (`base64`, `hash`, `hex`, `url`, `theme`), and VFS paths on `cd`/`ls`/`cat`/`tree`/`grep`/`open`.
  - Preserves `Shift+Tab` exit when `e.shiftKey` is true, and never calls `e.preventDefault()` on empty/unmatched `Tab`.
- **Shortcuts inside input**: `Enter` run, `↑`/`↓` real history navigation (skipping sensitive commands), `Ctrl+C` clear current input line (or exit `matrix`), `Ctrl+L` clear terminal viewport, `Tab` complete.
- **Screen readers & contrast**:
  - Output container uses `role="log"` with `aria-live="polite"` (and `aria-relevant="additions"`) so screen readers hear command results without noisy full re-reads.
  - Text contrast >=4.5:1 in both dark and light modes (darker `-700` shades in light mode, `-400` in dark mode).
  - Copy buttons, quick-run chips, Clear, Exit Matrix buttons all have explicit `aria-label`s, visible `:focus-visible` rings using `ring-skin`, and `cursor-pointer`.
- **Smooth scroll hygiene**:
  - Only auto-scroll on new command entries (skipping initial render).
  - Keep `data-lenis-prevent-wheel` on the terminal scroll viewport.

### 5.6 Verification Plan
1. Unit checks for `vfs.ts`, `crypto-net.ts`, and `commands.ts` covering every single command, flag, quoted argument, edge case (`/31`, `/32`, invalid CIDR, Unicode Base64, expired JWT, `alg: none` JWT, `pwcheck` masking, `chmod 0755`/`4755`/`777`, `__proto__` safety, CTF flow, `ls -la`, `cd ..`, `grep`).
2. `npx tsc --noEmit && npm run lint && npm run build`.
3. Live browser check on `http://127.0.0.1:3099`:
   - `1440×900` dark mode & light mode + switching skin colors via `theme magenta` / `theme violet` / `theme orange`.
   - `390×844` mobile (zero horizontal page overflow, stacked `neofetch`, scrollable quick-run chips).
   - Real interaction checks: `neofetch`, `help`, `ls -la`, `cd projects`, `cat passg.md`, `history`, `hash sha256 hello`, `base64 encode hello`, `jwt`, `pwcheck`, `cidr 192.168.1.10/26`, `chmod 755`, `owasp A01`, `nmap 10.0.0.100`, `matrix` start & `Esc` exit, `Shift+Tab` exit, `Ctrl+C`, `Ctrl+L`, `Ctrl+K` / `?` unaffected, single `8px` page scrollbar, wheel scroll isolation, zero console errors.

## 6. Left to the Builder (Minor Calls)
- Exact ASCII geometry of the 24-char CyberBasak crest in `neofetch` (constraint: exact uniform row width, balanced symmetry, crisp readability in `JetBrains Mono`).
- Exact wording of the `.secret` Base64 + ROT13 CTF clue and flag string (fun, non-offensive, no real secrets).
- Exact OWASP edition label after verifying the latest stable OWASP Top 10 edition during planning/implementation.
- Visual tuning of chip padding, copy-button icon (`Copy`/`Check` from `lucide-react`), and subtle hairline borders inside output blocks.
