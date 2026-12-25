import {
  certificates,
  educationTimeline,
  experienceTimeline,
  personalInfo,
  projects,
  skills,
  socialLinks,
} from "../data";
import { base64Encode, OWASP_TOP_10_2025, rot13 } from "./crypto-net";
import type { VfsDir, VfsFile, VfsNode } from "./types";

export const HOME_DIR = "/home/tushar";

// Encoded challenge string (fun Easter egg — decoded only when user solves or submits)
const ENCODED_FLAG_TOKEN = "UEdTe3B1NDFhX3EzcDBxM196NGZnM2V9";
export function verifyCtfFlag(candidate: string): boolean {
  const expected = rot13(atob(ENCODED_FLAG_TOKEN));
  return candidate.trim() === expected;
}

export function getProjectSlug(id: string): string {
  return id.replace(/^project-/, "").toLowerCase();
}

function makeFile(
  name: string,
  content: string,
  opts?: { permissions?: string; downloadHref?: string; binary?: boolean; hidden?: boolean }
): VfsFile {
  return {
    type: "file",
    name,
    permissions: opts?.permissions ?? "-rw-r--r--",
    size: new TextEncoder().encode(content).byteLength,
    content,
    downloadHref: opts?.downloadHref,
    binary: opts?.binary,
    hidden: opts?.hidden ?? name.startsWith("."),
  };
}

function makeDir(name: string, children: Record<string, VfsNode>): VfsDir {
  return {
    type: "dir",
    name,
    permissions: "drwxr-xr-x",
    children,
    hidden: name.startsWith("."),
  };
}

export function createVfs(): VfsDir {
  const skillFiles: Record<string, VfsNode> = {};
  for (const skill of skills) {
    const filename = `${skill.name.toLowerCase().replace(/[^a-z0-9]+/g, "-")}.txt`;
    skillFiles[filename] = makeFile(
      filename,
      `${skill.name}\nProficiency: ${skill.percentage}%\n${skill.tools ? `Tools: ${skill.tools}\n` : ""}`
    );
  }

  const projectFiles: Record<string, VfsNode> = {};
  for (const project of projects) {
    const slug = getProjectSlug(project.id);
    const filename = `${slug}.md`;
    const lines = [
      `# ${project.title}`,
      `Category: ${project.category}`,
      "",
      project.description,
      "",
    ];
    if (project.liveUrl) lines.push(`Live:   ${project.liveUrl}`);
    if (project.githubUrl) lines.push(`GitHub: ${project.githubUrl}`);
    projectFiles[filename] = makeFile(filename, lines.join("\n"));
  }

  const activeCerts = certificates.filter((c) => c.status === "active");
  const plannedCerts = certificates.filter((c) => c.status === "coming-soon");

  const activeCertText = activeCerts
    .map(
      (c) =>
        `[ACTIVE] ${c.title}\nIssuer: ${c.issuer}\nIssued: ${c.issueDate ?? "N/A"} | Validity: ${c.expiryDate ?? "N/A"}${
          c.verifyUrl ? `\nVerify: ${c.verifyUrl}` : ""
        }`
    )
    .join("\n\n");

  const roadmapText = plannedCerts
    .map((c) => `[PLANNED ${c.expectedDate ?? "TBD"}] ${c.title} — ${c.issuer}`)
    .join("\n");

  const aboutLines = [
    `${personalInfo.name} (@${personalInfo.alternateName})`,
    personalInfo.jobTitle,
    "",
    personalInfo.aboutP1,
    "",
    personalInfo.aboutP2,
    "",
    "Education:",
    ...educationTimeline.map(
      (e) => `  • ${e.period}: ${e.title} — ${e.organization}${e.cgpaOrDistinction ? ` (${e.cgpaOrDistinction})` : ""}`
    ),
    "",
    "Experience:",
    ...experienceTimeline.map((e) => `  • ${e.period}: ${e.title} — ${e.organization}`),
  ];

  const contactLines = [
    `Email:    ${personalInfo.email}`,
    `Location: ${personalInfo.location}`,
    `Web:      https://tusharbasak.vercel.app/`,
    ...socialLinks.map((s) => `${s.platform.padEnd(9)} ${s.url}`),
  ];

  const owaspLines = [
    "OWASP Top 10:2025 — Defender Cheat Sheet",
    "========================================",
    ...OWASP_TOP_10_2025.flatMap((item) => [
      "",
      `${item.code} — ${item.title}`,
      `  Risk:    ${item.note}`,
      `  Defense: ${item.defense}`,
    ]),
  ];

  const secretPlain = [
    "Nice recon! Stage 2 of 2:",
    "Run `rot13` on the token below, then run `submit <flag>`:",
    "",
    atob(ENCODED_FLAG_TOKEN),
  ].join("\n");

  const secretContent = [
    "# .secret — Analyst Intake Challenge (Stage 1 of 2)",
    "# Run `base64 decode` on the line below:",
    "",
    base64Encode(secretPlain),
  ].join("\n");

  return makeDir("tushar", {
    ".secret": makeFile(".secret", secretContent, { permissions: "-rw-------", hidden: true }),
    "about.txt": makeFile("about.txt", aboutLines.join("\n")),
    "contact.txt": makeFile("contact.txt", contactLines.join("\n")),
    "resume.pdf": makeFile(
      "resume.pdf",
      `PDF document — ${personalInfo.name} Resume\nPath: ${personalInfo.resumeUrl}\nTip: run \`open resume\` or click the link below.`,
      { downloadHref: personalInfo.resumeUrl, binary: true }
    ),
    skills: makeDir("skills", skillFiles),
    projects: makeDir("projects", projectFiles),
    certifications: makeDir("certifications", {
      "active.txt": makeFile("active.txt", activeCertText),
      "roadmap-2027.txt": makeFile("roadmap-2027.txt", roadmapText),
      "strive.pdf": makeFile(
        "strive.pdf",
        "PDF document — Tata Strive | SAP India Cybersecurity Trainee Certificate\nPath: /assets/Strive.pdf\nTip: run `open cert` or click the link below.",
        { downloadHref: "/assets/Strive.pdf", binary: true }
      ),
    }),
    notes: makeDir("notes", {
      "owasp-top10.txt": makeFile("owasp-top10.txt", owaspLines.join("\n")),
    }),
  });
}

export function formatDisplayPath(absPath: string): string {
  if (absPath === HOME_DIR) return "~";
  if (absPath.startsWith(`${HOME_DIR}/`)) {
    return `~${absPath.slice(HOME_DIR.length)}`;
  }
  return absPath;
}

export function normalizePath(cwd: string, target: string): string {
  const raw = target.trim();
  if (!raw || raw === "~") return HOME_DIR;

  let base: string;
  if (raw.startsWith("~/")) {
    base = `${HOME_DIR}/${raw.slice(2)}`;
  } else if (raw.startsWith("/")) {
    base = raw.startsWith(HOME_DIR) ? raw : `${HOME_DIR}${raw}`;
  } else {
    base = `${cwd}/${raw}`;
  }

  const homeParts = HOME_DIR.split("/").filter(Boolean);
  const parts = base.split("/").filter(Boolean);
  const stack: string[] = [];

  for (const part of parts) {
    if (part === ".") continue;
    if (part === "..") {
      if (stack.length > homeParts.length) {
        stack.pop();
      }
    } else {
      stack.push(part);
    }
  }

  if (stack.length < homeParts.length) return HOME_DIR;
  return `/${stack.join("/")}`;
}

export function resolveNode(root: VfsDir, absPath: string): VfsNode | null {
  const clean = normalizePath(HOME_DIR, absPath);
  if (clean === HOME_DIR) return root;
  const rel = clean.slice(HOME_DIR.length + 1).split("/").filter(Boolean);
  let cur: VfsNode = root;
  for (const segment of rel) {
    if (cur.type !== "dir") return null;
    if (!Object.prototype.hasOwnProperty.call(cur.children, segment)) return null;
    cur = cur.children[segment];
  }
  return cur;
}

export function listEntries(dir: VfsDir, showHidden: boolean): VfsNode[] {
  return Object.values(dir.children)
    .filter((node) => showHidden || !node.hidden)
    .sort((a, b) => {
      if (a.type !== b.type) return a.type === "dir" ? -1 : 1;
      return a.name.localeCompare(b.name);
    });
}

export function buildTreeLines(
  node: VfsNode,
  name: string,
  showHidden: boolean,
  prefix: string = ""
): string[] {
  if (node.type === "file") return [`${name}`];
  const entries = listEntries(node, showHidden);
  const lines = [`${name}/`];
  entries.forEach((child, idx) => {
    const isLast = idx === entries.length - 1;
    const branch = isLast ? "└── " : "├── ";
    const nextPrefix = prefix + (isLast ? "    " : "│   ");
    if (child.type === "dir") {
      lines.push(`${prefix}${branch}${child.name}/`);
      const sub = listEntries(child, showHidden);
      sub.forEach((subChild, sIdx) => {
        const subLast = sIdx === sub.length - 1;
        const subBranch = subLast ? "└── " : "├── ";
        if (subChild.type === "dir") {
          lines.push(
            ...buildTreeLines(subChild, subChild.name, showHidden, nextPrefix + (subLast ? "    " : "│   ")).map(
              (l, li) => (li === 0 ? `${nextPrefix}${subBranch}${l}` : l)
            )
          );
        } else {
          lines.push(`${nextPrefix}${subBranch}${subChild.name}`);
        }
      });
    } else {
      lines.push(`${prefix}${branch}${child.name}`);
    }
  });
  return lines;
}

export interface GrepMatch {
  path: string;
  line: number;
  text: string;
}

export function grepVfs(
  root: VfsDir,
  startPath: string,
  pattern: string,
  opts: { ignoreCase: boolean; showHidden: boolean }
): GrepMatch[] {
  const target = resolveNode(root, startPath);
  if (!target || !pattern) return [];
  const needle = opts.ignoreCase ? pattern.toLowerCase() : pattern;
  const matches: GrepMatch[] = [];

  const searchFile = (file: VfsFile, absPath: string) => {
    if (file.binary) return;
    const lines = file.content.split("\n");
    for (let i = 0; i < lines.length; i += 1) {
      const hay = opts.ignoreCase ? lines[i].toLowerCase() : lines[i];
      if (hay.includes(needle)) {
        matches.push({ path: formatDisplayPath(absPath), line: i + 1, text: lines[i] });
      }
    }
  };

  const walk = (node: VfsNode, absPath: string, direct: boolean) => {
    if (node.type === "file") {
      if (direct || opts.showHidden || !node.hidden) {
        searchFile(node, absPath);
      }
      return;
    }
    for (const child of listEntries(node, opts.showHidden)) {
      walk(child, `${absPath}/${child.name}`, false);
    }
  };

  walk(target, normalizePath(HOME_DIR, startPath), true);
  return matches;
}

export function completePath(
  root: VfsDir,
  cwd: string,
  partial: string,
  dirsOnly: boolean = false
): string[] {
  const lastSlash = partial.lastIndexOf("/");
  const dirPart = lastSlash >= 0 ? partial.slice(0, lastSlash + 1) : "";
  const prefix = lastSlash >= 0 ? partial.slice(lastSlash + 1) : partial;
  const absDir = dirPart ? normalizePath(cwd, dirPart) : cwd;
  const dirNode = resolveNode(root, absDir);
  if (!dirNode || dirNode.type !== "dir") return [];

  const showHidden = prefix.startsWith(".");
  return listEntries(dirNode, showHidden)
    .filter((entry) => (!dirsOnly || entry.type === "dir") && entry.name.startsWith(prefix))
    .map((entry) => `${dirPart}${entry.name}${entry.type === "dir" ? "/" : ""}`);
}
