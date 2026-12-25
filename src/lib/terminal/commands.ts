import {
  certificates,
  educationTimeline,
  experienceTimeline,
  personalInfo,
  projects,
  skills,
  socialLinks,
} from "../data";
import {
  analyzePassword,
  base64Decode,
  base64Encode,
  calculateCidr,
  computeHash,
  decodeJwt,
  hexDecode,
  hexEncode,
  lookupOwasp,
  parseChmod,
  rot13,
  urlDecode,
  urlEncode,
} from "./crypto-net";
import type {
  CommandCategory,
  CommandContext,
  CommandResult,
  CommandSpec,
  CompletionResult,
  ProjectRow,
  TerminalBlock,
} from "./types";
import {
  buildTreeLines,
  completePath,
  formatDisplayPath,
  getProjectSlug,
  grepVfs,
  listEntries,
  normalizePath,
  resolveNode,
  verifyCtfFlag,
} from "./vfs";

export const NEOFETCH_CREST: readonly string[] = [
  "  ┌──────────────────┐  ",
  " ┌┘  ██████████████  └┐ ",
  " │  ██  ▀▀▀▀▀▀▀▀  ██  │ ",
  " │  ██  █      █  ██  │ ",
  " │  ██  █  CB  █  ██  │ ",
  " │  ██  █      █  ██  │ ",
  " │  ██  ▄▄▄▄▄▄▄▄  ██  │ ",
  " └┐  ████  ▀▀  ████  ┌┘ ",
  "  └┐   ██████████   ┌┘  ",
  "   └┐    ██████    ┌┘   ",
  "    └┐    ████    ┌┘    ",
  "     └─┐   ██   ┌─┘     ",
  "       └───▀▀───┘       ",
];

export const QUICK_RUN_COMMANDS: {
  label: string;
  command: string;
  prefillOnly?: boolean;
}[] = [
  { label: "neofetch", command: "neofetch" },
  { label: "projects", command: "projects" },
  { label: "skills", command: "skills" },
  { label: "pwcheck", command: "pwcheck ", prefillOnly: true },
  { label: "cidr", command: "cidr 192.168.1.10/26" },
  { label: "owasp", command: "owasp" },
  { label: "matrix", command: "matrix" },
  { label: "help", command: "help" },
];

export const COMMAND_SPECS: Record<string, CommandSpec> = {
  help: {
    name: "help",
    category: "Profile & Navigation",
    usage: "help [command]",
    summary: "Show grouped commands or usage details for one command",
    example: "help cidr",
  },
  whoami: {
    name: "whoami",
    category: "Profile & Navigation",
    usage: "whoami",
    summary: "Display Tushar Basak identity card",
  },
  about: {
    name: "about",
    category: "Profile & Navigation",
    usage: "about",
    summary: "Profile summary, education, and defense background",
  },
  skills: {
    name: "skills",
    category: "Profile & Navigation",
    usage: "skills",
    summary: "Technical proficiencies with proportional bars",
  },
  projects: {
    name: "projects",
    category: "Profile & Navigation",
    usage: "projects [number|slug]",
    summary: "List shipped projects or inspect one project",
    example: "projects passg",
  },
  certifications: {
    name: "certifications",
    aliases: ["certs"],
    category: "Profile & Navigation",
    usage: "certifications",
    summary: "Active credential & 2027 certification roadmap",
  },
  experience: {
    name: "experience",
    aliases: ["exp"],
    category: "Profile & Navigation",
    usage: "experience",
    summary: "Career history timeline",
  },
  education: {
    name: "education",
    aliases: ["edu"],
    category: "Profile & Navigation",
    usage: "education",
    summary: "Academic background timeline",
  },
  contact: {
    name: "contact",
    category: "Profile & Navigation",
    usage: "contact",
    summary: "Direct email, social links, and availability",
  },
  resume: {
    name: "resume",
    category: "Profile & Navigation",
    usage: "resume",
    summary: "Open or download resume PDF",
  },
  open: {
    name: "open",
    category: "Profile & Navigation",
    usage: "open <section|project|resume|cert|https-url>",
    summary: "Jump to a section or open an allowlisted link",
    example: "open passg",
  },
  theme: {
    name: "theme",
    category: "Profile & Navigation",
    usage: "theme <dark|light|orange|magenta|violet|status>",
    summary: "Switch site color mode or skin live",
    subcommands: ["dark", "light", "orange", "magenta", "violet", "status"],
    example: "theme violet",
  },

  ls: {
    name: "ls",
    category: "Filesystem & Shell",
    usage: "ls [-a|-l|-la] [path]",
    summary: "List workspace files (-a shows dotfiles)",
    completesPath: "any",
    example: "ls -la",
  },
  cd: {
    name: "cd",
    category: "Filesystem & Shell",
    usage: "cd [path]",
    summary: "Change working directory inside workspace",
    completesPath: "dir",
    example: "cd projects",
  },
  pwd: {
    name: "pwd",
    category: "Filesystem & Shell",
    usage: "pwd",
    summary: "Print current working directory",
  },
  cat: {
    name: "cat",
    category: "Filesystem & Shell",
    usage: "cat <file>",
    summary: "Print contents of a workspace file",
    completesPath: "any",
    example: "cat about.txt",
  },
  tree: {
    name: "tree",
    category: "Filesystem & Shell",
    usage: "tree [-a] [path]",
    summary: "Display workspace directory hierarchy",
    completesPath: "any",
  },
  grep: {
    name: "grep",
    category: "Filesystem & Shell",
    usage: "grep [-i] [-a] <pattern> [path]",
    summary: "Search text files (-a includes dotfiles)",
    completesPath: "any",
    example: "grep -i sap certifications",
  },
  echo: {
    name: "echo",
    category: "Filesystem & Shell",
    usage: "echo <text>",
    summary: "Print text to terminal output",
  },
  date: {
    name: "date",
    category: "Filesystem & Shell",
    usage: "date",
    summary: "Print current local and UTC timestamp",
  },
  uname: {
    name: "uname",
    category: "Filesystem & Shell",
    usage: "uname [-a]",
    summary: "Print simulated workstation kernel signature",
  },
  id: {
    name: "id",
    category: "Filesystem & Shell",
    usage: "id",
    summary: "Print session user identity",
  },
  history: {
    name: "history",
    category: "Filesystem & Shell",
    usage: "history [-c]",
    summary: "Show real session command history (-c clears)",
  },
  clear: {
    name: "clear",
    category: "Filesystem & Shell",
    usage: "clear",
    summary: "Clear terminal viewport (Ctrl+L)",
  },
  banner: {
    name: "banner",
    category: "Filesystem & Shell",
    usage: "banner",
    summary: "Re-print the welcome banner",
  },

  hash: {
    name: "hash",
    category: "Cybersecurity & NetSec",
    usage: "hash <sha1|sha256|sha512> <text>",
    summary: "Compute digest offline using Web Crypto",
    subcommands: ["sha1", "sha256", "sha512"],
    example: "hash sha256 hello",
  },
  base64: {
    name: "base64",
    category: "Cybersecurity & NetSec",
    usage: "base64 <encode|decode> <text>",
    summary: "UTF-8 safe Base64 encode or decode",
    subcommands: ["encode", "decode"],
    example: "base64 encode CyberBasak",
  },
  hex: {
    name: "hex",
    category: "Cybersecurity & NetSec",
    usage: "hex <encode|decode> <text>",
    summary: "Convert text to/from hexadecimal",
    subcommands: ["encode", "decode"],
    example: "hex encode hi",
  },
  rot13: {
    name: "rot13",
    category: "Cybersecurity & NetSec",
    usage: "rot13 <text>",
    summary: "Apply Caesar ROT13 letter substitution",
    example: "rot13 Uryyb",
  },
  url: {
    name: "url",
    category: "Cybersecurity & NetSec",
    usage: "url <encode|decode> <text>",
    summary: "Percent-encode or decode URI strings",
    subcommands: ["encode", "decode"],
  },
  jwt: {
    name: "jwt",
    category: "Cybersecurity & NetSec",
    usage: "jwt <token>",
    summary: "Decode JWT locally & audit alg/exp claims (masked)",
    sensitiveArgs: true,
  },
  pwcheck: {
    name: "pwcheck",
    category: "Cybersecurity & NetSec",
    usage: "pwcheck <password>",
    summary: "Offline password entropy & crack-time audit (masked)",
    sensitiveArgs: true,
  },
  cidr: {
    name: "cidr",
    category: "Cybersecurity & NetSec",
    usage: "cidr <ip/prefix>",
    summary: "IPv4 subnet calculator (supports /31 & /32)",
    example: "cidr 192.168.1.10/26",
  },
  chmod: {
    name: "chmod",
    category: "Cybersecurity & NetSec",
    usage: "chmod <octal>",
    summary: "Decode 3- or 4-digit octal permissions",
    example: "chmod 4755",
  },
  owasp: {
    name: "owasp",
    category: "Cybersecurity & NetSec",
    usage: "owasp [code|keyword]",
    summary: "OWASP Top 10:2025 defender reference",
    example: "owasp A03",
  },
  nmap: {
    name: "nmap",
    category: "Cybersecurity & NetSec",
    usage: "nmap <lab-target>",
    summary: "Simulated lab recon on portfolio targets",
    example: "nmap 10.0.0.100",
  },
  ping: {
    name: "ping",
    category: "Cybersecurity & NetSec",
    usage: "ping [host]",
    summary: "Simulated ICMP echo check",
  },
  ifconfig: {
    name: "ifconfig",
    category: "Cybersecurity & NetSec",
    usage: "ifconfig",
    summary: "Simulated lab network interfaces",
  },
  ip: {
    name: "ip",
    category: "Cybersecurity & NetSec",
    usage: "ip [addr]",
    summary: "Simulated lab IP address summary",
    subcommands: ["addr"],
  },
  ssh: {
    name: "ssh",
    category: "Cybersecurity & NetSec",
    usage: "ssh",
    summary: "Show authorized portfolio session notice",
  },

  neofetch: {
    name: "neofetch",
    aliases: ["fastfetch"],
    category: "Visual & Interactive",
    usage: "neofetch",
    summary: "Aligned CyberBasak crest + live session telemetry",
  },
  matrix: {
    name: "matrix",
    category: "Visual & Interactive",
    usage: "matrix",
    summary: "Launch Canvas Matrix rain (Esc / q / Ctrl+C exits)",
  },
  ctf: {
    name: "ctf",
    category: "Visual & Interactive",
    usage: "ctf",
    summary: "Mini analyst intake challenge hint & status",
  },
  submit: {
    name: "submit",
    category: "Visual & Interactive",
    usage: "submit <flag>",
    summary: "Submit decoded CTF flag",
  },
};

const ALIAS_MAP: Record<string, string> = {};
for (const spec of Object.values(COMMAND_SPECS)) {
  ALIAS_MAP[spec.name] = spec.name;
  for (const alias of spec.aliases ?? []) {
    ALIAS_MAP[alias] = spec.name;
  }
}

const ALL_COMMAND_NAMES = Object.keys(ALIAS_MAP).sort();

const CATEGORY_ORDER: CommandCategory[] = [
  "Profile & Navigation",
  "Filesystem & Shell",
  "Cybersecurity & NetSec",
  "Visual & Interactive",
];

const PROJECT_ROWS: ProjectRow[] = projects.map((p, idx) => ({
  index: idx + 1,
  id: p.id,
  slug: getProjectSlug(p.id),
  title: p.title,
  category: p.category,
  description: p.description,
  liveUrl: p.liveUrl,
  githubUrl: p.githubUrl,
}));

const SECTION_TARGETS: Record<string, string> = {
  home: "#home",
  about: "#about",
  certificates: "#certificates",
  certs: "#certificates",
  projects: "#portfolio",
  portfolio: "#portfolio",
  terminal: "#terminal",
  contact: "#contact",
};

export function isSafeHref(url: string): boolean {
  if (url.startsWith("#") || url.startsWith("/assets/")) return true;
  if (url.startsWith("mailto:")) return true;
  try {
    const parsed = new URL(url);
    return parsed.protocol === "https:";
  } catch {
    return false;
  }
}

export function tokenize(input: string): string[] {
  const tokens: string[] = [];
  let current = "";
  let quote: '"' | "'" | null = null;
  let escaping = false;

  for (let i = 0; i < input.length; i += 1) {
    const ch = input[i];
    if (escaping) {
      current += ch;
      escaping = false;
      continue;
    }
    if (ch === "\\" && quote !== "'") {
      escaping = true;
      continue;
    }
    if (quote) {
      if (ch === quote) {
        quote = null;
      } else {
        current += ch;
      }
      continue;
    }
    if (ch === '"' || ch === "'") {
      quote = ch;
      continue;
    }
    if (/\s/.test(ch)) {
      if (current.length > 0) {
        tokens.push(current);
        current = "";
      }
      continue;
    }
    current += ch;
  }
  if (current.length > 0) tokens.push(current);
  return tokens;
}

export function maskCommandEcho(rawInput: string): { display: string; sensitive: boolean } {
  const trimmed = rawInput.trim();
  const tokens = tokenize(trimmed);
  if (tokens.length === 0) return { display: trimmed, sensitive: false };
  const cmdKey = tokens[0].toLowerCase();
  const canonical = Object.prototype.hasOwnProperty.call(ALIAS_MAP, cmdKey)
    ? ALIAS_MAP[cmdKey]
    : null;
  if (canonical && COMMAND_SPECS[canonical].sensitiveArgs && tokens.length > 1) {
    return { display: `${tokens[0]} ••••••••`, sensitive: true };
  }
  return { display: trimmed, sensitive: false };
}

export function formatUptime(seconds: number): string {
  const safe = Math.max(0, Math.floor(seconds));
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;
  if (hrs > 0) {
    return `${String(hrs).padStart(2, "0")}:${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  }
  return `${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
}

export function getBootBlocks(): TerminalBlock[] {
  return [
    {
      type: "heading",
      title: "CyberBasak Security Shell v3.0",
      subtitle: "Offline client-side workbench · VFS · Web Crypto · NetSec · Mini CTF",
    },
    {
      type: "text",
      content: "Start with `neofetch`, `help`, `projects`, or `ls -la`. Quick-run chips above execute instantly.",
      tone: "muted",
    },
  ];
}

function errorBlock(message: string): CommandResult {
  return { blocks: [{ type: "text", content: message, tone: "error" }] };
}

function buildHelpBlocks(targetCmd?: string): TerminalBlock[] {
  if (targetCmd) {
    const key = targetCmd.toLowerCase();
    const canonical = Object.prototype.hasOwnProperty.call(ALIAS_MAP, key)
      ? ALIAS_MAP[key]
      : null;
    if (!canonical) {
      return [{ type: "text", content: `help: no entry for "${targetCmd}".`, tone: "error" }];
    }
    const spec = COMMAND_SPECS[canonical];
    const rows = [
      { label: "Usage", value: spec.usage, tone: "accent" as const },
      { label: "Summary", value: spec.summary },
      { label: "Group", value: spec.category, tone: "muted" as const },
    ];
    if (spec.aliases?.length) rows.push({ label: "Aliases", value: spec.aliases.join(", ") });
    if (spec.example) rows.push({ label: "Example", value: spec.example, tone: "accent" as const });
    return [{ type: "kv", title: `Command: ${spec.name}`, rows }];
  }

  return [
    {
      type: "help",
      title: `Available Commands (${Object.keys(COMMAND_SPECS).length})`,
      groups: CATEGORY_ORDER.map((category) => ({
        category,
        commands: Object.values(COMMAND_SPECS)
          .filter((spec) => spec.category === category)
          .map((spec) => ({ name: spec.name, usage: spec.usage, summary: spec.summary })),
      })),
    },
    {
      type: "text",
      content: "Tip: Run `help <command>` for examples (e.g. `help cidr`), or press Tab to autocomplete commands and paths.",
      tone: "muted",
    },
  ];
}

function formatBytes(size: number): string {
  return String(size).padStart(6, " ");
}

function findProject(query: string): ProjectRow | undefined {
  const q = query.trim().toLowerCase();
  const num = Number(q);
  if (Number.isInteger(num) && num >= 1 && num <= PROJECT_ROWS.length) {
    return PROJECT_ROWS[num - 1];
  }
  return PROJECT_ROWS.find(
    (p) =>
      p.slug === q ||
      p.id.toLowerCase() === q ||
      p.title.toLowerCase().includes(q)
  );
}

function extractRestAfterCommand(rawTrimmed: string, argCountToSkip: number = 1): string {
  let i = 0;
  let skipped = 0;
  while (i < rawTrimmed.length && skipped < argCountToSkip) {
    while (i < rawTrimmed.length && /\s/.test(rawTrimmed[i])) i += 1;
    if (i >= rawTrimmed.length) break;
    const quote = rawTrimmed[i] === '"' || rawTrimmed[i] === "'" ? rawTrimmed[i] : null;
    if (quote) {
      i += 1;
      while (i < rawTrimmed.length && rawTrimmed[i] !== quote) {
        if (rawTrimmed[i] === "\\" && quote === '"') i += 1;
        i += 1;
      }
      i += 1;
    } else {
      while (i < rawTrimmed.length && !/\s/.test(rawTrimmed[i])) i += 1;
    }
    skipped += 1;
  }
  while (i < rawTrimmed.length && /\s/.test(rawTrimmed[i])) i += 1;
  return rawTrimmed.slice(i);
}

function stripOuterQuotes(value: string): string {
  if (
    value.length >= 2 &&
    ((value.startsWith('"') && value.endsWith('"')) ||
      (value.startsWith("'") && value.endsWith("'")))
  ) {
    return value.slice(1, -1);
  }
  return value;
}

export async function executeCommand(
  rawInput: string,
  ctx: CommandContext
): Promise<CommandResult> {
  let trimmed = rawInput.trim();
  if (!trimmed) return { blocks: [] };

  if (trimmed === "!!") {
    if (ctx.history.length === 0) {
      return errorBlock("bash: !!: event not found (session history is empty).");
    }
    trimmed = ctx.history[0];
  }

  const tokens = tokenize(trimmed);
  if (tokens.length === 0) return { blocks: [] };
  const rawCmd = tokens[0].toLowerCase();
  const args = tokens.slice(1);

  if (!Object.prototype.hasOwnProperty.call(ALIAS_MAP, rawCmd)) {
    return errorBlock(
      `bash: ${rawCmd}: command not found — type "help" for available commands.`
    );
  }

  const cmd = ALIAS_MAP[rawCmd];

  try {
    switch (cmd) {
      case "help":
        return { blocks: buildHelpBlocks(args[0]) };

      case "banner":
        return { blocks: getBootBlocks() };

      case "clear":
        return { blocks: [], actions: [{ type: "clear" }] };

      case "whoami":
        return {
          blocks: [
            {
              type: "kv",
              title: `${personalInfo.name} (@${personalInfo.alternateName})`,
              rows: [
                { label: "Role", value: personalInfo.jobTitle, tone: "accent" },
                { label: "Degree", value: `${personalInfo.degree} — 8.92 CGPA` },
                { label: "Location", value: personalInfo.location },
                { label: "Status", value: "Available for opportunities", tone: "success" },
                {
                  label: "Email",
                  value: personalInfo.email,
                  href: `mailto:${personalInfo.email}`,
                  copyValue: personalInfo.email,
                },
              ],
            },
          ],
        };

      case "about":
        return {
          blocks: [
            {
              type: "heading",
              title: `${personalInfo.name} — Cybersecurity & Web Dev`,
              subtitle: personalInfo.jobTitle,
            },
            { type: "text", content: personalInfo.aboutP1 },
            { type: "text", content: personalInfo.aboutP2, tone: "muted" },
            {
              type: "links",
              items: [
                { label: "Resume (PDF)", href: personalInfo.resumeUrl, external: true },
                { label: "Strive Certificate", href: "/assets/Strive.pdf", external: true },
                { label: "Jump to Contact", href: "#contact" },
              ],
            },
          ],
        };

      case "skills":
        return {
          blocks: [
            {
              type: "skills",
              title: "Technical Proficiencies",
              items: skills.map((s) => ({
                name: s.name,
                percentage: s.percentage,
                tools: s.tools,
              })),
            },
          ],
        };

      case "projects": {
        if (args.length > 0) {
          const found = findProject(args.join(" "));
          if (!found) {
            return errorBlock(`projects: no match for "${args.join(" ")}". Try 1–${PROJECT_ROWS.length} or a slug like "passg".`);
          }
          const links = [];
          if (found.liveUrl && isSafeHref(found.liveUrl)) {
            links.push({ label: "Live Demo", href: found.liveUrl, external: true });
          }
          if (found.githubUrl && isSafeHref(found.githubUrl)) {
            links.push({ label: "Source Code", href: found.githubUrl, external: true });
          }
          return {
            blocks: [
              {
                type: "heading",
                title: `[${String(found.index).padStart(2, "0")}] ${found.title}`,
                subtitle: found.category,
              },
              { type: "text", content: found.description ?? "" },
              ...(links.length ? [{ type: "links" as const, items: links }] : []),
            ],
          };
        }
        return {
          blocks: [
            {
              type: "projects",
              title: `Featured Projects (${PROJECT_ROWS.length})`,
              items: PROJECT_ROWS,
            },
            {
              type: "text",
              content: "Tip: Run `projects <number|slug>` (e.g. `projects passg`) or `cat ~/projects/passg.md`.",
              tone: "muted",
            },
          ],
        };
      }

      case "certifications":
        return {
          blocks: [
            {
              type: "certs",
              title: "Credentials & 2027 Roadmap",
              items: certificates.map((c) => ({
                title: c.title,
                issuer: c.issuer,
                status: c.status,
                dateLabel:
                  c.status === "active"
                    ? `${c.issueDate ?? "Active"} · ${c.expiryDate ?? ""}`
                    : `Expected ${c.expectedDate ?? "TBD"}`,
                verifyUrl: c.verifyUrl,
              })),
            },
          ],
        };

      case "experience":
        return {
          blocks: [
            {
              type: "timeline",
              title: "Experience",
              items: experienceTimeline.map((e) => ({
                period: e.period,
                title: e.title,
                organization: e.organization,
                description: e.description,
              })),
            },
          ],
        };

      case "education":
        return {
          blocks: [
            {
              type: "timeline",
              title: "Education",
              items: educationTimeline.map((e) => ({
                period: e.period,
                title: e.title,
                organization: e.organization,
                description: e.description,
                badge: e.cgpaOrDistinction,
              })),
            },
          ],
        };

      case "contact":
        return {
          blocks: [
            {
              type: "kv",
              title: "Contact Information",
              rows: [
                {
                  label: "Email",
                  value: personalInfo.email,
                  href: `mailto:${personalInfo.email}`,
                  copyValue: personalInfo.email,
                },
                ...socialLinks.map((s) => ({
                  label: s.platform,
                  value: s.url.replace(/^https?:\/\/(www\.)?/, "").replace(/\/$/, ""),
                  href: s.url,
                  external: true,
                })),
                { label: "Location", value: personalInfo.location },
                { label: "Status", value: "Open to opportunities", tone: "success" as const },
              ],
            },
          ],
        };

      case "resume":
        return {
          blocks: [
            {
              type: "kv",
              title: "Resume / CV",
              rows: [
                {
                  label: "Local PDF",
                  value: personalInfo.resumeUrl,
                  href: personalInfo.resumeUrl,
                  external: true,
                  copyValue: `https://tusharbasak.vercel.app${personalInfo.resumeUrl}`,
                },
              ],
            },
            {
              type: "links",
              items: [
                { label: "Open Resume PDF", href: personalInfo.resumeUrl, external: true },
                { label: "Open Certificate PDF", href: "/assets/Strive.pdf", external: true },
              ],
            },
          ],
        };

      case "open": {
        if (args.length === 0) {
          return errorBlock("usage: open <home|about|certs|projects|terminal|contact|resume|cert|project-slug>");
        }
        const target = args[0].toLowerCase();
        if (Object.prototype.hasOwnProperty.call(SECTION_TARGETS, target)) {
          const selector = SECTION_TARGETS[target];
          return {
            blocks: [{ type: "text", content: `Scrolling to ${selector} ...`, tone: "success" }],
            actions: [{ type: "scroll", selector }],
          };
        }
        if (target === "resume") {
          return {
            blocks: [
              { type: "text", content: `Opening ${personalInfo.resumeUrl} ...`, tone: "success" },
              { type: "links", items: [{ label: "Open Resume PDF", href: personalInfo.resumeUrl, external: true }] },
            ],
            actions: [{ type: "openUrl", url: personalInfo.resumeUrl }],
          };
        }
        if (target === "cert" || target === "strive") {
          return {
            blocks: [
              { type: "text", content: "Opening /assets/Strive.pdf ...", tone: "success" },
              { type: "links", items: [{ label: "Open Strive Certificate", href: "/assets/Strive.pdf", external: true }] },
            ],
            actions: [{ type: "openUrl", url: "/assets/Strive.pdf" }],
          };
        }
        const proj = findProject(target);
        if (proj?.liveUrl && isSafeHref(proj.liveUrl)) {
          return {
            blocks: [
              { type: "text", content: `Opening ${proj.title} (${proj.liveUrl}) ...`, tone: "success" },
              { type: "links", items: [{ label: `Open ${proj.title}`, href: proj.liveUrl, external: true }] },
            ],
            actions: [{ type: "openUrl", url: proj.liveUrl }],
          };
        }
        if (isSafeHref(args[0]) && args[0].startsWith("https://")) {
          return {
            blocks: [
              { type: "text", content: `Opening ${args[0]} ...`, tone: "success" },
              { type: "links", items: [{ label: args[0], href: args[0], external: true }] },
            ],
            actions: [{ type: "openUrl", url: args[0] }],
          };
        }
        return errorBlock(`open: unknown or disallowed target "${args[0]}" (only sections, assets, projects, or https:// URLs).`);
      }

      case "theme": {
        const arg = (args[0] ?? "status").toLowerCase();
        if (arg === "status") {
          return {
            blocks: [
              {
                type: "kv",
                title: "Active Appearance",
                rows: [
                  { label: "Mode", value: ctx.telemetry.themeMode },
                  { label: "Skin", value: `${ctx.telemetry.skinName} (${ctx.telemetry.skinId})`, tone: "accent" },
                ],
              },
              { type: "text", content: "Usage: theme <dark|light|orange|magenta|violet>", tone: "muted" },
            ],
          };
        }
        if (arg === "dark" || arg === "light") {
          return {
            blocks: [{ type: "text", content: `Switched color mode to ${arg}.`, tone: "success" }],
            actions: [{ type: "setThemeMode", mode: arg }],
          };
        }
        const skinMap: Record<string, { id: "color-1" | "color-2" | "color-3"; name: string }> = {
          orange: { id: "color-1", name: "Cyber Orange" },
          "color-1": { id: "color-1", name: "Cyber Orange" },
          magenta: { id: "color-2", name: "Neon Magenta" },
          "color-2": { id: "color-2", name: "Neon Magenta" },
          violet: { id: "color-3", name: "Electric Violet" },
          "color-3": { id: "color-3", name: "Electric Violet" },
        };
        if (Object.prototype.hasOwnProperty.call(skinMap, arg)) {
          const next = skinMap[arg];
          return {
            blocks: [{ type: "text", content: `Switched accent skin to ${next.name}.`, tone: "success" }],
            actions: [{ type: "setSkinColor", color: next.id }],
          };
        }
        return errorBlock(`theme: unknown option "${arg}". Use dark, light, orange, magenta, violet, or status.`);
      }

      case "ls": {
        let showHidden = false;
        let longFmt = false;
        let targetArg = "";
        for (const a of args) {
          if (a.startsWith("-") && a.length > 1) {
            if (a.includes("a")) showHidden = true;
            if (a.includes("l")) longFmt = true;
          } else {
            targetArg = a;
          }
        }
        const abs = targetArg ? normalizePath(ctx.cwd, targetArg) : ctx.cwd;
        const node = resolveNode(ctx.vfsRoot, abs);
        if (!node) return errorBlock(`ls: cannot access '${targetArg}': No such file or directory`);
        if (node.type === "file") {
          const line = longFmt ? `${node.permissions}  ${formatBytes(node.size)}  ${node.name}` : node.name;
          return { blocks: [{ type: "pre", content: line }] };
        }
        const entries = listEntries(node, showHidden);
        if (entries.length === 0) return { blocks: [{ type: "text", content: "(empty directory)", tone: "muted" }] };
        if (longFmt) {
          const lines = [
            `total ${entries.length}`,
            ...entries.map((entry) => {
              const suffix = entry.type === "dir" ? "/" : "";
              const size = entry.type === "file" ? entry.size : Object.keys(entry.children).length * 4096;
              return `${entry.permissions}  ${formatBytes(size)}  ${entry.name}${suffix}`;
            }),
          ];
          return { blocks: [{ type: "pre", content: lines.join("\n") }] };
        }
        return {
          blocks: [
            {
              type: "chips",
              items: entries.map((e) => `${e.name}${e.type === "dir" ? "/" : ""}`),
            },
          ],
        };
      }

      case "cd": {
        const targetArg = args[0] ?? "~";
        const abs = normalizePath(ctx.cwd, targetArg);
        const node = resolveNode(ctx.vfsRoot, abs);
        if (!node) return errorBlock(`cd: ${targetArg}: No such file or directory`);
        if (node.type !== "dir") return errorBlock(`cd: ${targetArg}: Not a directory`);
        return { blocks: [], newCwd: abs };
      }

      case "pwd":
        return { blocks: [{ type: "text", content: ctx.cwd, tone: "accent" }] };

      case "cat": {
        if (args.length === 0) return errorBlock("usage: cat <file>");
        const abs = normalizePath(ctx.cwd, args[0]);
        const node = resolveNode(ctx.vfsRoot, abs);
        if (!node) return errorBlock(`cat: ${args[0]}: No such file or directory`);
        if (node.type === "dir") return errorBlock(`cat: ${args[0]}: Is a directory`);
        const blocks: TerminalBlock[] = [
          { type: "pre", content: node.content, copyValue: node.content },
        ];
        if (node.downloadHref && isSafeHref(node.downloadHref)) {
          blocks.push({
            type: "links",
            items: [{ label: `Open / Download ${node.name}`, href: node.downloadHref, external: true }],
          });
        }
        return { blocks };
      }

      case "tree": {
        let showHidden = false;
        let targetArg = "";
        for (const a of args) {
          if (a === "-a") showHidden = true;
          else targetArg = a;
        }
        const abs = targetArg ? normalizePath(ctx.cwd, targetArg) : ctx.cwd;
        const node = resolveNode(ctx.vfsRoot, abs);
        if (!node) return errorBlock(`tree: '${targetArg}' does not exist`);
        const lines = buildTreeLines(node, formatDisplayPath(abs), showHidden);
        return { blocks: [{ type: "pre", content: lines.join("\n") }] };
      }

      case "grep": {
        let ignoreCase = false;
        let showHidden = false;
        const rest: string[] = [];
        for (const a of args) {
          if (a.startsWith("-") && a.length > 1 && rest.length === 0) {
            if (a.includes("i")) ignoreCase = true;
            if (a.includes("a")) showHidden = true;
          } else {
            rest.push(a);
          }
        }
        if (rest.length === 0) return errorBlock("usage: grep [-i] [-a] <pattern> [path]");
        const pattern = rest[0];
        const targetAbs = rest[1] ? normalizePath(ctx.cwd, rest[1]) : ctx.cwd;
        if (!resolveNode(ctx.vfsRoot, targetAbs)) {
          return errorBlock(`grep: ${rest[1]}: No such file or directory`);
        }
        const matches = grepVfs(ctx.vfsRoot, targetAbs, pattern, { ignoreCase, showHidden });
        if (matches.length === 0) {
          return { blocks: [{ type: "text", content: `No matches for "${pattern}".`, tone: "muted" }] };
        }
        const content = matches
          .slice(0, 60)
          .map((m) => `${m.path}:${m.line}: ${m.text}`)
          .join("\n");
        const extra =
          matches.length > 60 ? `\n… (${matches.length - 60} more matches truncated)` : "";
        return { blocks: [{ type: "pre", content: content + extra }] };
      }

      case "echo":
        return { blocks: [{ type: "text", content: stripOuterQuotes(extractRestAfterCommand(trimmed, 1)) }] };

      case "date": {
        const now = ctx.now ?? new Date();
        return {
          blocks: [
            {
              type: "kv",
              rows: [
                { label: "Local", value: now.toString() },
                { label: "UTC", value: now.toISOString(), copyValue: now.toISOString() },
              ],
            },
          ],
        };
      }

      case "uname":
        return {
          blocks: [
            {
              type: "text",
              content: args.includes("-a")
                ? "Linux cyberbasak-lab 6.12.0-portfolio-x86_64 #1 SMP PREEMPT_DYNAMIC x86_64 (simulated browser session)"
                : "Linux",
            },
          ],
        };

      case "id":
        return {
          blocks: [
            {
              type: "text",
              content: "uid=1000(tushar) gid=1000(cybersec) groups=1000(cybersec),27(sudo-readonly),1001(portfolio-guest)",
            },
          ],
        };

      case "history": {
        if (args.includes("-c")) {
          return {
            blocks: [{ type: "text", content: "Session history cleared.", tone: "success" }],
            actions: [{ type: "clearHistory" }],
          };
        }
        if (ctx.history.length === 0) {
          return {
            blocks: [
              {
                type: "text",
                content: "No commands recorded yet in this session (pwcheck/jwt inputs are never stored).",
                tone: "muted",
              },
            ],
          };
        }
        const ordered = [...ctx.history].reverse();
        const content = ordered
          .map((item, i) => `${String(i + 1).padStart(3, " ")}  ${item}`)
          .join("\n");
        return { blocks: [{ type: "pre", content }] };
      }

      case "hash": {
        const algo = (args[0] ?? "").toLowerCase();
        if (algo !== "sha1" && algo !== "sha256" && algo !== "sha512") {
          return errorBlock("usage: hash <sha1|sha256|sha512> <text>");
        }
        const payload = stripOuterQuotes(extractRestAfterCommand(trimmed, 2));
        if (!payload) return errorBlock(`usage: hash ${algo} <text>`);
        const res = await computeHash(algo, payload);
        return {
          blocks: [
            {
              type: "kv",
              title: `${algo.toUpperCase()} Digest (Web Crypto · Offline)`,
              rows: [
                { label: "Algorithm", value: `${algo.toUpperCase()} (${res.bits}-bit / ${res.bytes} bytes)` },
                { label: "Digest", value: res.hex, tone: "accent", copyValue: res.hex },
              ],
            },
          ],
        };
      }

      case "base64": {
        const mode = (args[0] ?? "").toLowerCase();
        if (mode !== "encode" && mode !== "decode") {
          return errorBlock("usage: base64 <encode|decode> <text>");
        }
        const payload = stripOuterQuotes(extractRestAfterCommand(trimmed, 2));
        if (!payload) return errorBlock(`usage: base64 ${mode} <text>`);
        const out = mode === "encode" ? base64Encode(payload) : base64Decode(payload);
        return {
          blocks: [
            { type: "pre", content: out, tone: "accent", copyValue: out },
          ],
        };
      }

      case "hex": {
        const mode = (args[0] ?? "").toLowerCase();
        if (mode !== "encode" && mode !== "decode") {
          return errorBlock("usage: hex <encode|decode> <text>");
        }
        const payload = stripOuterQuotes(extractRestAfterCommand(trimmed, 2));
        if (!payload) return errorBlock(`usage: hex ${mode} <text>`);
        const out = mode === "encode" ? hexEncode(payload) : hexDecode(payload);
        return {
          blocks: [{ type: "pre", content: out, tone: "accent", copyValue: out }],
        };
      }

      case "rot13": {
        const payload = stripOuterQuotes(extractRestAfterCommand(trimmed, 1));
        if (!payload) return errorBlock("usage: rot13 <text>");
        const out = rot13(payload);
        return {
          blocks: [{ type: "pre", content: out, tone: "accent", copyValue: out }],
        };
      }

      case "url": {
        const mode = (args[0] ?? "").toLowerCase();
        if (mode !== "encode" && mode !== "decode") {
          return errorBlock("usage: url <encode|decode> <text>");
        }
        const payload = stripOuterQuotes(extractRestAfterCommand(trimmed, 2));
        if (!payload) return errorBlock(`usage: url ${mode} <text>`);
        const out = mode === "encode" ? urlEncode(payload) : urlDecode(payload);
        return {
          blocks: [{ type: "pre", content: out, tone: "accent", copyValue: out }],
        };
      }

      case "jwt": {
        const token = args[0];
        if (!token) {
          return errorBlock("usage: jwt <header.payload.signature> (decoded locally; never paste real secrets)");
        }
        const report = decodeJwt(token, (ctx.now ?? new Date()).getTime());
        const blocks: TerminalBlock[] = [
          {
            type: "callout",
            tone: "info",
            title: "Offline Local Decode",
            content: "Decoded purely in browser memory — input was masked and excluded from session history. Signature is NOT verified.",
          },
          { type: "pre", content: `Header:\n${JSON.stringify(report.header, null, 2)}`, copyValue: JSON.stringify(report.header, null, 2) },
          { type: "pre", content: `Payload:\n${JSON.stringify(report.payload, null, 2)}`, copyValue: JSON.stringify(report.payload, null, 2) },
          {
            type: "kv",
            rows: [
              { label: "Signature", value: report.signaturePreview, tone: "muted" },
              ...report.timestamps.map((t) => ({
                label: t.label,
                value: t.note ? `${t.iso} [${t.note}]` : t.iso,
                tone: t.note === "EXPIRED" || t.note === "NOT YET VALID" ? ("warn" as const) : ("default" as const),
              })),
            ],
          },
        ];
        if (report.warnings.length > 0) {
          blocks.push({
            type: "callout",
            tone: report.warnings.some((w) => w.startsWith("Critical")) ? "error" : "warn",
            title: "Security Audit Notes",
            content: report.warnings.join("\n"),
          });
        }
        return { blocks, sensitive: true };
      }

      case "pwcheck": {
        const payload = stripOuterQuotes(extractRestAfterCommand(trimmed, 1));
        if (!payload) {
          return errorBlock("usage: pwcheck <password> (offline check; echo masked & excluded from history)");
        }
        const r = analyzePassword(payload);
        const tone =
          r.label === "Fortress" || r.label === "Strong"
            ? "success"
            : r.label === "Fair"
              ? "warn"
              : "error";
        const blocks: TerminalBlock[] = [
          {
            type: "skills",
            title: `Password Strength: ${r.label} (${r.effectiveEntropyBits} bits effective)`,
            items: [{ name: r.label, percentage: r.score }],
          },
          {
            type: "kv",
            rows: [
              { label: "Length / Pool", value: `${r.length} chars · ${r.poolSize}-symbol charset` },
              { label: "Raw Entropy", value: `${r.rawEntropyBits} bits` },
              { label: "Online (100/s)", value: r.crackTimeOnline, tone },
              { label: "Offline GPU (10B/s)", value: r.crackTimeOfflineGpu, tone },
            ],
          },
          {
            type: "callout",
            tone: r.findings.length > 0 ? "warn" : "success",
            title: r.findings.length > 0 ? "Findings & Recommendations" : "Good Hygiene",
            content: [...r.findings, ...r.tips].join("\n"),
          },
          {
            type: "links",
            items: [
              {
                label: "Generate a strong password with PassG",
                href: "https://pass-g-kohl.vercel.app",
                external: true,
              },
            ],
          },
        ];
        return { blocks, sensitive: true };
      }

      case "cidr": {
        if (!args[0]) return errorBlock("usage: cidr <ip/prefix>  (e.g. cidr 192.168.1.10/26)");
        const r = calculateCidr(args[0]);
        const summary = `${r.cidr} | mask ${r.netmask} | range ${r.firstUsable}-${r.lastUsable} (${r.usableHosts.toLocaleString()} usable)`;
        const rows = [
          { label: "Network CIDR", value: r.cidr, tone: "accent" as const, copyValue: r.cidr },
          { label: "Classification", value: r.classification },
          { label: "Subnet Mask", value: r.netmask },
          { label: "Wildcard Mask", value: r.wildcard },
          { label: "Broadcast", value: r.broadcast },
          { label: "Usable Range", value: `${r.firstUsable} – ${r.lastUsable}`, copyValue: `${r.firstUsable} - ${r.lastUsable}` },
          { label: "Total / Usable", value: `${r.totalAddresses.toLocaleString()} / ${r.usableHosts.toLocaleString()}` },
        ];
        const blocks: TerminalBlock[] = [{ type: "kv", title: `Subnet: ${r.input}`, rows, copyValue: summary }];
        if (r.note) blocks.push({ type: "callout", tone: "info", content: r.note });
        return { blocks };
      }

      case "chmod": {
        if (!args[0]) return errorBlock("usage: chmod <octal>  (e.g. chmod 755 or chmod 4755)");
        const r = parseChmod(args[0]);
        const blocks: TerminalBlock[] = [
          {
            type: "kv",
            title: `chmod ${r.octal}`,
            rows: [
              { label: "Symbolic", value: r.symbolic, tone: "accent", copyValue: r.symbolic },
              { label: "Owner", value: r.owner },
              { label: "Group", value: r.group },
              { label: "Other", value: r.other },
              ...(r.specialBits.length
                ? [{ label: "Special Bits", value: r.specialBits.join(", "), tone: "warn" as const }]
                : []),
            ],
          },
        ];
        if (r.warning) {
          blocks.push({ type: "callout", tone: "warn", title: "Security Note", content: r.warning });
        }
        return { blocks };
      }

      case "owasp": {
        const query = args.join(" ");
        const matches = lookupOwasp(query);
        if (matches.length === 0) {
          return errorBlock(`owasp: no OWASP Top 10:2025 match for "${query}".`);
        }
        return {
          blocks: [
            {
              type: "heading",
              title: "OWASP Top 10:2025",
              subtitle: query ? `Filtered by "${query}" (${matches.length})` : "Official 2025 edition defender quick reference",
            },
            {
              type: "pre",
              content: matches
                .map((m) => `${m.code} — ${m.title}\n  Risk:    ${m.note}\n  Defense: ${m.defense}`)
                .join("\n\n"),
            },
          ],
        };
      }

      case "nmap": {
        const target = (args[0] ?? "tusharbasak.vercel.app").toLowerCase();
        const allowedTargets: Record<string, string> = {
          "tusharbasak.vercel.app": `Host: tusharbasak.vercel.app (simulated portfolio snapshot)\nPORT     STATE    SERVICE   POSTURE\n80/tcp   closed   http      Redirects to HTTPS\n443/tcp  open     https     TLS 1.3 · CSP & security headers\n22/tcp   filtered ssh       Not exposed publicly`,
          "10.0.0.100": `Host: 10.0.0.100 (simulated local VLAN lab)\nPORT     STATE    SERVICE   NOTE\n22/tcp   open     ssh       Key-only auth (lab bastion)\n443/tcp  open     https     Local dashboard\n3389/tcp closed   rdp       Blocked by firewall policy`,
          "10.13.37.1": `Host: 10.13.37.1 (simulated WireGuard wg0 peer)\nPORT      STATE    SERVICE     NOTE\n51820/udp open     wireguard   Tunnel interface (no public listen)`,
          localhost: `Host: 127.0.0.1 (simulated loopback)\nAll non-essential ports filtered in browser sandbox.`,
          "127.0.0.1": `Host: 127.0.0.1 (simulated loopback)\nAll non-essential ports filtered in browser sandbox.`,
        };
        if (!Object.prototype.hasOwnProperty.call(allowedTargets, target)) {
          return {
            blocks: [
              {
                type: "callout",
                tone: "warn",
                title: "Authorization Boundary",
                content: `Refused to simulate scan against "${args[0]}". Authorized lab targets only: tusharbasak.vercel.app, 10.0.0.100, 10.13.37.1, 127.0.0.1.`,
              },
            ],
          };
        }
        return {
          blocks: [
            {
              type: "callout",
              tone: "info",
              title: "SIMULATED LAB OUTPUT",
              content: "Browser terminals cannot send raw TCP/SYN packets. Output below is a static educational snapshot.",
            },
            { type: "pre", content: allowedTargets[target] },
          ],
        };
      }

      case "ping": {
        const host = args[0] ?? "tusharbasak.vercel.app";
        return {
          blocks: [
            {
              type: "callout",
              tone: "info",
              title: "SIMULATED ICMP",
              content: "Raw ICMP is unavailable inside browsers; displaying simulated local-lab latency.",
            },
            {
              type: "pre",
              content: `PING ${host} (10.0.0.100) 56(84) bytes of data.\n64 bytes from 10.0.0.100: icmp_seq=1 ttl=64 time=0.042 ms\n64 bytes from 10.0.0.100: icmp_seq=2 ttl=64 time=0.038 ms\n--- ${host} ping statistics ---\n2 packets transmitted, 2 received, 0% packet loss`,
            },
          ],
        };
      }

      case "ifconfig":
        return {
          blocks: [
            {
              type: "pre",
              content: `[SIMULATED LAB INTERFACES]\neth0: flags=4163<UP,BROADCAST,RUNNING,MULTICAST>  mtu 1500\n      inet 10.0.0.100  netmask 255.255.255.0  broadcast 10.0.0.255\n\nwg0:  flags=209<UP,POINTOPOINT,RUNNING,NOARP>  mtu 1420\n      inet 10.13.37.1  netmask 255.255.255.0`,
            },
          ],
        };

      case "ip":
        return {
          blocks: [
            {
              type: "pre",
              content: `[SIMULATED LAB ADDRESSES]\n1: lo: <LOOPBACK,UP,LOWER_UP> mtu 65536\n    inet 127.0.0.1/8 scope host lo\n2: eth0: <BROADCAST,MULTICAST,UP,LOWER_UP> mtu 1500\n    inet 10.0.0.100/24 brd 10.0.0.255 scope global eth0\n3: wg0: <POINTOPOINT,NOARP,UP,LOWER_UP> mtu 1420\n    inet 10.13.37.1/24 scope global wg0`,
            },
          ],
        };

      case "ssh":
        return {
          blocks: [
            {
              type: "callout",
              tone: "success",
              title: "Authorized Portfolio Terminal Session",
              content: "Authenticated locally as tushar@cybersec (read-only sandbox). No outbound SSH connections are made.",
            },
          ],
        };

      case "neofetch": {
        const activeCert = certificates.find((c) => c.status === "active");
        return {
          blocks: [
            {
              type: "neofetch",
              data: {
                crest: NEOFETCH_CREST,
                header: "tushar@cybersec",
                rows: [
                  { label: "Role", value: personalInfo.jobTitle },
                  { label: "OS", value: ctx.telemetry.os },
                  { label: "Host", value: ctx.telemetry.host },
                  { label: "Theme", value: `${ctx.telemetry.themeMode} · ${ctx.telemetry.skinName}`, tone: "accent" },
                  { label: "Viewport", value: ctx.telemetry.viewport },
                  { label: "Timezone", value: ctx.telemetry.timezone },
                  { label: "Uptime", value: formatUptime(ctx.telemetry.uptimeSeconds) },
                  { label: "Projects", value: `${projects.length} featured` },
                  { label: "Skills", value: `${skills.length} tracked` },
                  { label: "Cert", value: activeCert ? activeCert.issuer : "None" },
                ],
                swatches: [
                  { label: "skin", className: "bg-skin" },
                  { label: "emerald", className: "bg-emerald-500" },
                  { label: "amber", className: "bg-amber-500" },
                  { label: "rose", className: "bg-rose-500" },
                  { label: "sky", className: "bg-sky-500" },
                  { label: "violet", className: "bg-violet-500" },
                  { label: "fg", className: "bg-foreground" },
                  { label: "muted", className: "bg-muted-foreground" },
                ],
              },
            },
          ],
        };
      }

      case "matrix":
        return {
          blocks: [
            {
              type: "text",
              content: "Launching Matrix stream — press Esc, q, or Ctrl+C (or click Exit) to return.",
              tone: "muted",
            },
          ],
          actions: [{ type: "matrix" }],
        };

      case "ctf":
        return {
          blocks: [
            {
              type: "callout",
              tone: ctx.ctfSolved ? "success" : "info",
              title: ctx.ctfSolved ? "Mini CTF — SOLVED ✓" : "Mini CTF — Analyst Intake (0/1)",
              content: ctx.ctfSolved
                ? "Flag verified for this session. Nice chaining of built-in decoders!"
                : "Hidden files sometimes tell the story. Start with `ls -la` in `~`, read what you find, decode it using this terminal's own tools, and run `submit <flag>`.",
            },
          ],
        };

      case "submit": {
        if (!args[0]) return errorBlock("usage: submit <CTF{...}>");
        if (verifyCtfFlag(args[0])) {
          return {
            blocks: [
              {
                type: "callout",
                tone: "success",
                title: "FLAG ACCEPTED — CTF COMPLETE ✓",
                content: "You chained recon (`ls -la`), Base64 decoding, and ROT13 cleanly inside the browser shell. Challenge marked solved for this session.",
              },
            ],
            actions: [{ type: "ctfSolved" }],
          };
        }
        return errorBlock("submit: incorrect flag. Check both decode stages and try again.");
      }

      default:
        return errorBlock(`bash: ${rawCmd}: command not implemented.`);
    }
  } catch (err) {
    const message = err instanceof Error ? err.message : "Command execution failed.";
    return errorBlock(`${cmd}: ${message}`);
  }
}

function longestCommonPrefix(strings: string[]): string {
  if (strings.length === 0) return "";
  let prefix = strings[0];
  for (let i = 1; i < strings.length; i += 1) {
    while (!strings[i].startsWith(prefix)) {
      prefix = prefix.slice(0, -1);
      if (!prefix) return "";
    }
  }
  return prefix;
}

export function completeInput(rawInput: string, ctx: CommandContext): CompletionResult {
  const trailingSpace = /\s$/.test(rawInput);
  const parts = rawInput.trimStart().split(/\s+/);

  // Empty or completing the command name
  if (rawInput.trim() === "" || (parts.length === 1 && !trailingSpace)) {
    const prefix = (parts[0] ?? "").toLowerCase();
    if (!prefix) return { value: rawInput, matches: [], applied: false };
    const matches = ALL_COMMAND_NAMES.filter((c) => c.startsWith(prefix));
    if (matches.length === 1) {
      return { value: matches[0], matches, applied: matches[0] !== rawInput };
    }
    if (matches.length > 1) {
      const common = longestCommonPrefix(matches);
      return {
        value: common.length > prefix.length ? common : rawInput,
        matches,
        applied: common.length > prefix.length,
      };
    }
    return { value: rawInput, matches: [], applied: false };
  }

  const cmdKey = parts[0].toLowerCase();
  if (!Object.prototype.hasOwnProperty.call(ALIAS_MAP, cmdKey)) {
    return { value: rawInput, matches: [], applied: false };
  }
  const spec = COMMAND_SPECS[ALIAS_MAP[cmdKey]];
  const tokenIndex = trailingSpace ? parts.length : parts.length - 1;
  const currentToken = trailingSpace ? "" : parts[parts.length - 1];
  const basePrefix = trailingSpace
    ? rawInput
    : rawInput.slice(0, rawInput.length - currentToken.length);

  if (tokenIndex === 1 && spec.subcommands) {
    const matches = spec.subcommands.filter((s) => s.startsWith(currentToken.toLowerCase()));
    if (matches.length === 1) {
      return { value: `${basePrefix}${matches[0]}`, matches, applied: true };
    }
    if (matches.length > 1) {
      const common = longestCommonPrefix(matches);
      return {
        value: common.length > currentToken.length ? `${basePrefix}${common}` : rawInput,
        matches,
        applied: common.length > currentToken.length,
      };
    }
    return { value: rawInput, matches: [], applied: false };
  }

  if (spec.completesPath) {
    const matches = completePath(
      ctx.vfsRoot,
      ctx.cwd,
      currentToken,
      spec.completesPath === "dir"
    );
    if (matches.length === 1) {
      return { value: `${basePrefix}${matches[0]}`, matches, applied: true };
    }
    if (matches.length > 1) {
      const common = longestCommonPrefix(matches);
      return {
        value: common.length > currentToken.length ? `${basePrefix}${common}` : rawInput,
        matches,
        applied: common.length > currentToken.length,
      };
    }
  }

  return { value: rawInput, matches: [], applied: false };
}
