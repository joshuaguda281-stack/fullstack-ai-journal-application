import { execFile, spawn } from "node:child_process";
import { existsSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { promisify } from "node:util";

const execFileAsync = promisify(execFile);

export type CppAnalysis = {
  engine: string;
  wordCount: number;
  characterCount: number;
  sentenceCount: number;
  readingMinutes: number;
  sentiment: string;
  sentimentScore: number;
  positiveSignals: number;
  reflectiveSignals: number;
  keywords: string[];
};

async function findEngine() {
  const exe = process.platform === "win32" ? ".exe" : "";
  const bundled = path.join(process.cwd(), "cpp", `lifeos_engine${exe}`);
  if (existsSync(bundled)) return bundled;

  if (exe) {
    const bundledNoExt = path.join(process.cwd(), "cpp", "lifeos_engine");
    if (existsSync(bundledNoExt)) return bundledNoExt;
  }

  const temporary = path.join(os.tmpdir(), `memora_lifeos_engine${exe}`);
  if (existsSync(temporary)) return temporary;

  const source = path.join(process.cwd(), "cpp", "lifeos_engine.cpp");
  if (!existsSync(source)) return null;

  try {
    await execFileAsync("g++", ["-std=c++17", "-O2", source, "-o", temporary], {
      timeout: 15000,
    });
    return temporary;
  } catch {
    return null;
  }
}

function fallback(text: string): CppAnalysis {
  const words = text.toLowerCase().match(/[\p{L}\p{N}'-]+/gu) ?? [];
  const positive = ["happy", "joy", "grateful", "calm", "love", "peaceful", "proud", "hope", "good", "great", "inspired"];
  const tender = ["sad", "angry", "anxious", "stress", "tired", "afraid", "worried", "lonely", "overwhelmed", "exhausted"];
  const positiveSignals = words.filter((word) => positive.includes(word)).length;
  const reflectiveSignals = words.filter((word) => tender.includes(word)).length;
  const score = positiveSignals + reflectiveSignals === 0
    ? 0
    : (positiveSignals - reflectiveSignals) / (positiveSignals + reflectiveSignals);
  return {
    engine: "JavaScript fallback",
    wordCount: words.length,
    characterCount: text.length,
    sentenceCount: Math.max(1, (text.match(/[.!?]/g) ?? []).length),
    readingMinutes: Math.max(1, Math.ceil(words.length / 220)),
    sentiment: score > 0.2 ? "positive" : score < -0.2 ? "tender" : "reflective",
    sentimentScore: Math.round(score * 100) / 100,
    positiveSignals,
    reflectiveSignals,
    keywords: [...new Set(words.filter((word) => word.length > 4))].slice(0, 6),
  };
}

export async function analyzeWithCpp(text: string): Promise<CppAnalysis> {
  const engine = await findEngine();
  if (!engine) return fallback(text);

  return new Promise((resolve) => {
    const child = spawn(engine, [], { stdio: ["pipe", "pipe", "pipe"] });
    let output = "";
    const timeout = setTimeout(() => {
      child.kill();
      resolve(fallback(text));
    }, 5000);

    child.stdout.on("data", (chunk) => { output += chunk; });
    child.on("error", () => {
      clearTimeout(timeout);
      resolve(fallback(text));
    });
    child.on("close", () => {
      clearTimeout(timeout);
      try {
        resolve(JSON.parse(output) as CppAnalysis);
      } catch {
        resolve(fallback(text));
      }
    });
    child.stdin.end(text);
  });
}