export type Tone = "default" | "muted" | "accent" | "success" | "warn" | "error";

export interface KvRow {
  label: string;
  value: string;
  href?: string;
  external?: boolean;
  tone?: Tone;
  copyValue?: string;
}

export interface LinkItem {
  label: string;
  href: string;
  external?: boolean;
  hint?: string;
}

export interface SkillBarItem {
  name: string;
  percentage: number;
  tools?: string;
}

export interface ProjectRow {
  index: number;
  id: string;
  slug: string;
  title: string;
  category: string;
  description?: string;
  liveUrl?: string;
  githubUrl?: string;
}

export interface CertRow {
  title: string;
  issuer: string;
  status: "active" | "expired" | "coming-soon";
  dateLabel: string;
  verifyUrl?: string;
}

export interface TimelineRow {
  period: string;
  title: string;
  organization: string;
  description: string;
  badge?: string;
}

export interface NeofetchData {
  crest: readonly string[];
  header: string;
  rows: KvRow[];
  swatches: { label: string; className: string }[];
}

export type TerminalBlock =
  | { type: "text"; content: string; tone?: Tone; copyValue?: string }
  | { type: "pre"; content: string; tone?: Tone; copyValue?: string }
  | { type: "heading"; title: string; subtitle?: string }
  | { type: "kv"; title?: string; rows: KvRow[]; copyValue?: string }
  | { type: "callout"; title?: string; content: string; tone: "info" | "warn" | "error" | "success" }
  | { type: "skills"; title: string; items: SkillBarItem[] }
  | { type: "projects"; title: string; items: ProjectRow[] }
  | { type: "certs"; title: string; items: CertRow[] }
  | { type: "timeline"; title: string; items: TimelineRow[] }
  | { type: "links"; title?: string; items: LinkItem[] }
  | { type: "chips"; title?: string; items: string[] }
  | { type: "neofetch"; data: NeofetchData }
  | {
      type: "help";
      title: string;
      groups: {
        category: string;
        commands: { name: string; usage: string; summary: string }[];
      }[];
    };

export interface TerminalEntry {
  id: string;
  kind: "boot" | "command";
  promptCwd?: string;
  inputDisplay?: string;
  sensitive?: boolean;
  blocks: TerminalBlock[];
}

export interface VfsFile {
  type: "file";
  name: string;
  permissions: string;
  size: number;
  content: string;
  downloadHref?: string;
  binary?: boolean;
  hidden?: boolean;
}

export interface VfsDir {
  type: "dir";
  name: string;
  permissions: string;
  children: Record<string, VfsNode>;
  hidden?: boolean;
}

export type VfsNode = VfsFile | VfsDir;

export interface ClientTelemetry {
  os: string;
  host: string;
  themeMode: string;
  skinId: "color-1" | "color-2" | "color-3";
  skinName: string;
  viewport: string;
  timezone: string;
  uptimeSeconds: number;
}

export type CommandCategory =
  | "Profile & Navigation"
  | "Filesystem & Shell"
  | "Cybersecurity & NetSec"
  | "Visual & Interactive";

export type CommandAction =
  | { type: "clear" }
  | { type: "matrix" }
  | { type: "scroll"; selector: string }
  | { type: "openUrl"; url: string }
  | { type: "setThemeMode"; mode: "dark" | "light" }
  | { type: "setSkinColor"; color: "color-1" | "color-2" | "color-3" }
  | { type: "clearHistory" }
  | { type: "ctfSolved" };

export interface CommandContext {
  cwd: string;
  history: string[];
  vfsRoot: VfsDir;
  ctfSolved: boolean;
  telemetry: ClientTelemetry;
  now?: Date;
}

export interface CommandResult {
  blocks: TerminalBlock[];
  newCwd?: string;
  actions?: CommandAction[];
  sensitive?: boolean;
}

export interface CommandSpec {
  name: string;
  aliases?: string[];
  category: CommandCategory;
  usage: string;
  summary: string;
  example?: string;
  subcommands?: string[];
  completesPath?: "any" | "dir";
  sensitiveArgs?: boolean;
}

export interface CompletionResult {
  value: string;
  matches: string[];
  applied: boolean;
}
