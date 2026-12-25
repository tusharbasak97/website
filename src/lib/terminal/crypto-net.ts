export const MAX_UTIL_INPUT = 10_240;

const utf8Encoder = new TextEncoder();
const utf8Decoder = new TextDecoder("utf-8", { fatal: true });

function assertLength(text: string): void {
  if (utf8Encoder.encode(text).byteLength > MAX_UTIL_INPUT) {
    throw new Error(`Input exceeds ${MAX_UTIL_INPUT.toLocaleString()} bytes limit.`);
  }
}

export async function computeHash(
  algo: "sha1" | "sha256" | "sha512",
  text: string
): Promise<{ hex: string; bits: number; bytes: number }> {
  assertLength(text);
  const subtle = globalThis.crypto?.subtle;
  if (!subtle) {
    throw new Error(
      "Web Crypto (crypto.subtle) is unavailable in this context. Serve over HTTPS or localhost."
    );
  }
  const webAlgo =
    algo === "sha1" ? "SHA-1" : algo === "sha256" ? "SHA-256" : "SHA-512";
  const digest = await subtle.digest(webAlgo, utf8Encoder.encode(text));
  const bytes = new Uint8Array(digest);
  let hex = "";
  for (let i = 0; i < bytes.length; i += 1) {
    hex += bytes[i].toString(16).padStart(2, "0");
  }
  return { hex, bits: bytes.length * 8, bytes: bytes.length };
}

export function base64Encode(text: string): string {
  assertLength(text);
  const bytes = utf8Encoder.encode(text);
  let binary = "";
  for (let i = 0; i < bytes.length; i += 1) {
    binary += String.fromCharCode(bytes[i]);
  }
  return btoa(binary);
}

export function base64Decode(input: string): string {
  assertLength(input);
  const cleaned = input.replace(/\s+/g, "");
  if (!cleaned) return "";
  if (!/^[A-Za-z0-9+/=_-]+$/.test(cleaned)) {
    throw new Error("Invalid Base64 characters.");
  }
  const normalized = cleaned.replace(/-/g, "+").replace(/_/g, "/");
  const mod = normalized.length % 4;
  if (mod === 1) {
    throw new Error("Invalid Base64 length.");
  }
  const padded = mod === 0 ? normalized : normalized + "=".repeat(4 - mod);
  let binary: string;
  try {
    binary = atob(padded);
  } catch {
    throw new Error("Malformed Base64 payload.");
  }
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) {
    bytes[i] = binary.charCodeAt(i);
  }
  try {
    return utf8Decoder.decode(bytes);
  } catch {
    throw new Error("Decoded bytes are not valid UTF-8 text.");
  }
}

export function hexEncode(text: string): string {
  assertLength(text);
  const bytes = utf8Encoder.encode(text);
  let out = "";
  for (let i = 0; i < bytes.length; i += 1) {
    out += bytes[i].toString(16).padStart(2, "0");
  }
  return out;
}

export function hexDecode(input: string): string {
  assertLength(input);
  const cleaned = input.replace(/^0x/i, "").replace(/\s+/g, "");
  if (!cleaned) return "";
  if (!/^[0-9a-fA-F]+$/.test(cleaned)) {
    throw new Error("Invalid hexadecimal characters.");
  }
  if (cleaned.length % 2 !== 0) {
    throw new Error("Hex input must contain an even number of digits.");
  }
  const bytes = new Uint8Array(cleaned.length / 2);
  for (let i = 0; i < cleaned.length; i += 2) {
    bytes[i / 2] = parseInt(cleaned.slice(i, i + 2), 16);
  }
  try {
    return utf8Decoder.decode(bytes);
  } catch {
    throw new Error("Decoded bytes are not valid UTF-8 text.");
  }
}

export function rot13(text: string): string {
  assertLength(text);
  return text.replace(/[A-Za-z]/g, (ch) => {
    const base = ch >= "a" ? 97 : 65;
    return String.fromCharCode(((ch.charCodeAt(0) - base + 13) % 26) + base);
  });
}

export function urlEncode(text: string): string {
  assertLength(text);
  return encodeURIComponent(text);
}

export function urlDecode(text: string): string {
  assertLength(text);
  try {
    return decodeURIComponent(text);
  } catch {
    throw new Error("Malformed percent-encoded URI sequence.");
  }
}

export interface JwtReport {
  header: Record<string, unknown>;
  payload: Record<string, unknown>;
  signaturePreview: string;
  warnings: string[];
  timestamps: { label: string; iso: string; note?: string }[];
}

export function decodeJwt(token: string, nowMs: number = Date.now()): JwtReport {
  assertLength(token);
  const parts = token.trim().split(".");
  if (parts.length !== 3 || !parts[0] || !parts[1]) {
    throw new Error("Expected JWT format: header.payload.signature");
  }
  let header: unknown;
  let payload: unknown;
  try {
    header = JSON.parse(base64Decode(parts[0]));
  } catch {
    throw new Error("JWT header is not valid Base64URL-encoded JSON.");
  }
  try {
    payload = JSON.parse(base64Decode(parts[1]));
  } catch {
    throw new Error("JWT payload is not valid Base64URL-encoded JSON.");
  }
  if (
    typeof header !== "object" ||
    header === null ||
    Array.isArray(header) ||
    typeof payload !== "object" ||
    payload === null ||
    Array.isArray(payload)
  ) {
    throw new Error("JWT header and payload must be JSON objects.");
  }

  const hdr = header as Record<string, unknown>;
  const pld = payload as Record<string, unknown>;
  const warnings: string[] = [];

  const alg = typeof hdr.alg === "string" ? hdr.alg : undefined;
  if (!alg || alg.toLowerCase() === "none") {
    warnings.push("Critical: alg is missing or 'none' (unsigned token accepted risk).");
  } else if (alg.toUpperCase() === "HS256") {
    warnings.push("Note: HS256 uses a symmetric secret; ensure high-entropy key rotation.");
  }
  if (!parts[2]) {
    warnings.push("Warning: signature segment is empty.");
  }

  const timestamps: { label: string; iso: string; note?: string }[] = [];
  const checkClaim = (key: "iat" | "nbf" | "exp", label: string) => {
    const val = pld[key];
    if (typeof val !== "number" || !Number.isFinite(val)) return;
    const ms = val * 1000;
    const date = new Date(ms);
    if (Number.isNaN(date.getTime())) return;
    let note: string | undefined;
    if (key === "exp") {
      note = ms <= nowMs ? "EXPIRED" : "valid (time-wise)";
      if (ms <= nowMs) warnings.push("Token expiration claim (exp) is in the past.");
    } else if (key === "nbf" && ms > nowMs) {
      note = "NOT YET VALID";
      warnings.push("Token nbf claim is in the future.");
    }
    timestamps.push({ label, iso: date.toISOString(), note });
  };
  checkClaim("iat", "Issued At (iat)");
  checkClaim("nbf", "Not Before (nbf)");
  checkClaim("exp", "Expires At (exp)");

  const sig = parts[2] || "(empty)";
  const signaturePreview =
    sig.length > 24 ? `${sig.slice(0, 12)}...${sig.slice(-8)} (${sig.length} chars)` : sig;

  return { header: hdr, payload: pld, signaturePreview, warnings, timestamps };
}

export interface PasswordReport {
  length: number;
  poolSize: number;
  rawEntropyBits: number;
  effectiveEntropyBits: number;
  score: number;
  label: "Critical" | "Weak" | "Fair" | "Strong" | "Fortress";
  findings: string[];
  crackTimeOnline: string;
  crackTimeOfflineGpu: string;
  tips: string[];
}

const COMMON_FRAGMENTS = [
  "password",
  "passw0rd",
  "qwerty",
  "admin",
  "letmein",
  "welcome",
  "monkey",
  "dragon",
  "123456",
  "12345",
  "abc123",
  "iloveyou",
  "master",
  "football",
];

function formatDurationFromLog10Seconds(log10Sec: number): string {
  if (!Number.isFinite(log10Sec) || log10Sec < 0) return "instant (< 1s)";
  const sec = log10Sec < 12 ? Math.pow(10, log10Sec) : Infinity;
  if (sec < 1) return "instant (< 1s)";
  if (sec < 60) return `${sec.toFixed(sec < 10 ? 1 : 0)} seconds`;
  if (sec < 3600) return `${(sec / 60).toFixed(1)} minutes`;
  if (sec < 86400) return `${(sec / 3600).toFixed(1)} hours`;
  if (sec < 86400 * 365) return `${(sec / 86400).toFixed(1)} days`;
  const log10Years = log10Sec - Math.log10(86400 * 365.25);
  if (log10Years < 6) {
    return `${Math.round(Math.pow(10, log10Years)).toLocaleString()} years`;
  }
  if (log10Years < 9) {
    return `${(Math.pow(10, log10Years - 6)).toFixed(1)} million years`;
  }
  return `> 1 billion years (~10^${Math.floor(log10Years)} yrs)`;
}

function hasSequence(lower: string): boolean {
  for (let i = 0; i <= lower.length - 4; i += 1) {
    const a = lower.charCodeAt(i);
    const b = lower.charCodeAt(i + 1);
    const c = lower.charCodeAt(i + 2);
    const d = lower.charCodeAt(i + 3);
    if (b - a === 1 && c - b === 1 && d - c === 1) return true;
    if (a - b === 1 && b - c === 1 && c - d === 1) return true;
  }
  return false;
}

export function analyzePassword(pw: string): PasswordReport {
  assertLength(pw);
  if (!pw) {
    throw new Error("Provide a password string to analyze (processed locally only).");
  }
  let poolSize = 0;
  const hasLower = /[a-z]/.test(pw);
  const hasUpper = /[A-Z]/.test(pw);
  const hasDigit = /\d/.test(pw);
  const hasSymbol = /[^a-zA-Z0-9\s]/.test(pw);
  const hasSpace = /\s/.test(pw);
  const hasUnicode = /[^\x00-\x7f]/.test(pw);

  if (hasLower) poolSize += 26;
  if (hasUpper) poolSize += 26;
  if (hasDigit) poolSize += 10;
  if (hasSymbol) poolSize += 32;
  if (hasSpace) poolSize += 1;
  if (hasUnicode) poolSize += 64;
  if (poolSize === 0) poolSize = 26;

  const rawEntropyBits = pw.length * Math.log2(poolSize);
  let penalty = 0;
  const findings: string[] = [];
  const tips: string[] = [];
  const lower = pw.toLowerCase();

  if (pw.length < 12) {
    findings.push(`Short length (${pw.length} chars; aim for 14+ or a 4+ word passphrase).`);
    tips.push("Increase length first—every extra random char multiplies the search space.");
  }
  if (/(.)\1{2,}/.test(pw)) {
    penalty += 14;
    findings.push("Repeated character run detected (3+ identical chars in a row).");
  }
  if (hasSequence(lower)) {
    penalty += 14;
    findings.push("Keyboard/alphabetical/numeric sequence detected (e.g., 1234 or abcd).");
  }
  const matchedCommon = COMMON_FRAGMENTS.find((frag) => lower.includes(frag));
  if (matchedCommon) {
    penalty += 28;
    findings.push(`Contains common dictionary/leaked pattern ("${matchedCommon}").`);
    tips.push("Avoid common words, brand names, or keyboard walks.");
  }
  if (/(19\d{2}|20\d{2})/.test(pw)) {
    penalty += 8;
    findings.push("Contains a 4-digit year pattern (19xx/20xx).");
  }

  const uniqueRatio = new Set(pw).size / pw.length;
  if (pw.length >= 6 && uniqueRatio < 0.5) {
    penalty += 10;
    findings.push("Low character variety relative to total length.");
  }

  const effectiveEntropyBits = Math.max(0, rawEntropyBits - penalty);
  const log10GuessesHalf = Math.max(0, effectiveEntropyBits * Math.log10(2) - Math.log10(2));
  const crackTimeOnline = formatDurationFromLog10Seconds(log10GuessesHalf - 2); // 100/s
  const crackTimeOfflineGpu = formatDurationFromLog10Seconds(log10GuessesHalf - 10); // 10B/s

  let label: PasswordReport["label"] = "Critical";
  let score = 20;
  if (effectiveEntropyBits >= 90) {
    label = "Fortress";
    score = 100;
  } else if (effectiveEntropyBits >= 70) {
    label = "Strong";
    score = 82;
  } else if (effectiveEntropyBits >= 50) {
    label = "Fair";
    score = 58;
  } else if (effectiveEntropyBits >= 35) {
    label = "Weak";
    score = 35;
  }

  if (!hasUpper || !hasLower || !hasDigit || !hasSymbol) {
    tips.push("Mix character classes or use a random 5-word Diceware/EFF passphrase.");
  }
  if (tips.length === 0) {
    tips.push("Strong local estimate—store in a password manager and enable MFA.");
  }

  return {
    length: pw.length,
    poolSize,
    rawEntropyBits: Number(rawEntropyBits.toFixed(1)),
    effectiveEntropyBits: Number(effectiveEntropyBits.toFixed(1)),
    score,
    label,
    findings,
    crackTimeOnline,
    crackTimeOfflineGpu,
    tips,
  };
}

function intToIp(num: number): string {
  return [
    (num >>> 24) & 255,
    (num >>> 16) & 255,
    (num >>> 8) & 255,
    num & 255,
  ].join(".");
}

function classifyIpv4(num: number): string {
  const a = (num >>> 24) & 255;
  const b = (num >>> 16) & 255;
  if (a === 10) return "Private (RFC 1918)";
  if (a === 172 && b >= 16 && b <= 31) return "Private (RFC 1918)";
  if (a === 192 && b === 168) return "Private (RFC 1918)";
  if (a === 127) return "Loopback (RFC 1122)";
  if (a === 169 && b === 254) return "Link-Local (RFC 3927)";
  if (a === 100 && b >= 64 && b <= 127) return "Carrier-Grade NAT (RFC 6598)";
  if (a >= 224 && a <= 239) return "Multicast (RFC 5771)";
  if (a === 0) return "Unspecified / Current Network";
  if (a >= 240) return "Reserved (Class E)";
  return "Public / Global Unicast";
}

export interface CidrReport {
  input: string;
  cidr: string;
  prefix: number;
  network: string;
  broadcast: string;
  netmask: string;
  wildcard: string;
  firstUsable: string;
  lastUsable: string;
  totalAddresses: number;
  usableHosts: number;
  classification: string;
  note?: string;
}

export function calculateCidr(input: string): CidrReport {
  const match = input.trim().match(/^(\d{1,3})\.(\d{1,3})\.(\d{1,3})\.(\d{1,3})\/(\d{1,2})$/);
  if (!match) {
    throw new Error("Expected IPv4 CIDR notation, e.g. 192.168.1.10/26");
  }
  const octets = match.slice(1, 5).map(Number);
  const prefix = Number(match[5]);
  if (octets.some((o) => o < 0 || o > 255) || prefix < 0 || prefix > 32) {
    throw new Error("IPv4 octets must be 0–255 and prefix length must be 0–32.");
  }

  const ipInt =
    (((octets[0] << 24) | (octets[1] << 16) | (octets[2] << 8) | octets[3]) >>> 0);
  const maskInt = prefix === 0 ? 0 : (0xffffffff << (32 - prefix)) >>> 0;
  const wildcardInt = (~maskInt) >>> 0;
  const networkInt = (ipInt & maskInt) >>> 0;
  const broadcastInt = (networkInt | wildcardInt) >>> 0;
  const totalAddresses = Math.pow(2, 32 - prefix);

  let usableHosts: number;
  let firstUsableInt: number;
  let lastUsableInt: number;
  let note: string | undefined;

  if (prefix === 32) {
    usableHosts = 1;
    firstUsableInt = networkInt;
    lastUsableInt = networkInt;
    note = "Host route (/32): single addressable endpoint.";
  } else if (prefix === 31) {
    usableHosts = 2;
    firstUsableInt = networkInt;
    lastUsableInt = broadcastInt;
    note = "RFC 3021 point-to-point link (/31): both addresses are usable.";
  } else {
    usableHosts = totalAddresses - 2;
    firstUsableInt = (networkInt + 1) >>> 0;
    lastUsableInt = (broadcastInt - 1) >>> 0;
  }

  return {
    input: input.trim(),
    cidr: `${intToIp(networkInt)}/${prefix}`,
    prefix,
    network: intToIp(networkInt),
    broadcast: intToIp(broadcastInt),
    netmask: intToIp(maskInt),
    wildcard: intToIp(wildcardInt),
    firstUsable: intToIp(firstUsableInt),
    lastUsable: intToIp(lastUsableInt),
    totalAddresses,
    usableHosts,
    classification: classifyIpv4(networkInt),
    note,
  };
}

export interface ChmodReport {
  octal: string;
  symbolic: string;
  specialBits: string[];
  owner: string;
  group: string;
  other: string;
  warning?: string;
}

function digitToRwx(digit: number): string {
  return `${digit & 4 ? "r" : "-"}${digit & 2 ? "w" : "-"}${digit & 1 ? "x" : "-"}`;
}

function describeDigit(digit: number): string {
  const parts: string[] = [];
  if (digit & 4) parts.push("read");
  if (digit & 2) parts.push("write");
  if (digit & 1) parts.push("execute");
  return parts.length ? parts.join(", ") : "none";
}

export function parseChmod(spec: string): ChmodReport {
  const cleaned = spec.trim();
  if (!/^[0-7]{3,4}$/.test(cleaned)) {
    throw new Error("Expected 3- or 4-digit octal mode, e.g. 755, 0640, or 4755.");
  }
  const padded = cleaned.length === 3 ? `0${cleaned}` : cleaned;
  const [s, u, g, o] = padded.split("").map(Number);

  const specialBits: string[] = [];
  let uSym = digitToRwx(u);
  let gSym = digitToRwx(g);
  let oSym = digitToRwx(o);

  if (s & 4) {
    specialBits.push("setuid (4000)");
    uSym = uSym.slice(0, 2) + (u & 1 ? "s" : "S");
  }
  if (s & 2) {
    specialBits.push("setgid (2000)");
    gSym = gSym.slice(0, 2) + (g & 1 ? "s" : "S");
  }
  if (s & 1) {
    specialBits.push("sticky (1000)");
    oSym = oSym.slice(0, 2) + (o & 1 ? "t" : "T");
  }

  let warning: string | undefined;
  if (u === 7 && g === 7 && o === 7) {
    warning = "Unsafe: 777 grants read, write, and execute to everyone.";
  } else if (o & 2 && !(s & 1)) {
    warning = "Warning: world-writable mode allows any local user to modify this path.";
  } else if ((s & 4) && (o & 2)) {
    warning = "Critical: combining setuid with world-writable permissions enables privilege escalation.";
  }

  return {
    octal: cleaned,
    symbolic: `${uSym}${gSym}${oSym}`,
    specialBits,
    owner: describeDigit(u),
    group: describeDigit(g),
    other: describeDigit(o),
    warning,
  };
}

export interface OwaspItem {
  code: string;
  title: string;
  note: string;
  defense: string;
}

export const OWASP_TOP_10_2025: OwaspItem[] = [
  {
    code: "A01:2025",
    title: "Broken Access Control",
    note: "Includes SSRF (rolled in from 2021). Enforcing least-privilege & tenant boundaries.",
    defense: "Deny by default; verify ownership server-side; restrict outbound egress & validate URLs.",
  },
  {
    code: "A02:2025",
    title: "Security Misconfiguration",
    note: "Default creds, overly broad CORS/headers, exposed cloud buckets or debug endpoints.",
    defense: "Harden baselines via IaC, CSP/HSTS headers, disable unused features, automate drift checks.",
  },
  {
    code: "A03:2025",
    title: "Software Supply Chain Failures",
    note: "Expanded from Vulnerable & Outdated Components to cover dependencies, CI/CD, and build tampering.",
    defense: "Pin lockfiles, generate SBOMs, run SCA & signing (SLSA/provenance), enforce minimal CI permissions.",
  },
  {
    code: "A04:2025",
    title: "Cryptographic Failures",
    note: "Weak algorithms, plaintext storage, missing TLS, or poor key management.",
    defense: "Use TLS 1.3, AES-256-GCM / ChaCha20-Poly1305, Argon2id/scrypt for passwords, rotate keys.",
  },
  {
    code: "A05:2025",
    title: "Injection",
    note: "SQLi, command injection, XSS, LDAP/template injection from untrusted data.",
    defense: "Parameterized queries, strict input allowlists, context-aware output encoding, safe APIs.",
  },
  {
    code: "A06:2025",
    title: "Insecure Design",
    note: "Architectural gaps like missing rate limits, trust-boundary flaws, or unsafe business flows.",
    defense: "Threat model early, add abuse-case tests, enforce rate limiting & defense-in-depth.",
  },
  {
    code: "A07:2025",
    title: "Authentication Failures",
    note: "Credential stuffing, weak MFA, session fixation, or insecure token lifecycle.",
    defense: "Phishing-resistant MFA/WebAuthn, secure HttpOnly cookies, short TTLs, brute-force throttling.",
  },
  {
    code: "A08:2025",
    title: "Software or Data Integrity Failures",
    note: "Unsigned updates, insecure deserialization, or untrusted runtime artifacts.",
    defense: "Verify digital signatures & SRI hashes, avoid unsafe deserialization, protect deploy pipelines.",
  },
  {
    code: "A09:2025",
    title: "Security Logging and Alerting Failures",
    note: "Blind spots delaying detection, missing audit trails, or noisy unmonitored alerts.",
    defense: "Log auth/access/admin events centrally without secrets; alert on anomalies; test incident playbooks.",
  },
  {
    code: "A10:2025",
    title: "Mishandling of Exceptional Conditions",
    note: "Improper error handling, logic fallthroughs, stack leaks, or failing open.",
    defense: "Fail closed by default; return generic client errors; validate edge cases & enforce timeouts.",
  },
];

export function lookupOwasp(query?: string): OwaspItem[] {
  if (!query || !query.trim()) return OWASP_TOP_10_2025;
  const q = query.trim().toLowerCase();
  return OWASP_TOP_10_2025.filter(
    (item) =>
      item.code.toLowerCase().includes(q) ||
      item.title.toLowerCase().includes(q) ||
      item.note.toLowerCase().includes(q) ||
      item.defense.toLowerCase().includes(q)
  );
}
