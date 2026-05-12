import fs from "node:fs/promises";
import path from "node:path";

let cache: { at: number; data: Record<string, string> } | null = null;

function parseEnvFile(contents: string) {
  const out: Record<string, string> = {};
  for (const line of contents.split("\n")) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;
    const eq = trimmed.indexOf("=");
    if (eq === -1) continue;
    const key = trimmed.slice(0, eq).trim();
    let value = trimmed.slice(eq + 1).trim();
    if (!key) continue;
    if ((value.startsWith("\"") && value.endsWith("\"")) || (value.startsWith("'") && value.endsWith("'"))) {
      value = value.slice(1, -1);
    }
    out[key] = value;
  }
  return out;
}

export async function getDevLocalEnv() {
  if (process.env.NODE_ENV === "production") return {};
  const now = Date.now();
  if (cache && now - cache.at < 2000) return cache.data;

  try {
    const envPath = path.join(process.cwd(), ".env.local");
    const contents = await fs.readFile(envPath, "utf8");
    const data = parseEnvFile(contents);
    cache = { at: now, data };
    return data;
  } catch {
    cache = { at: now, data: {} };
    return {};
  }
}

export async function getEnvValue(key: string) {
  if (process.env[key]) return process.env[key];
  const local = await getDevLocalEnv();
  return local[key];
}

