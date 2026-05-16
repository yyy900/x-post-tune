import { readFile } from "node:fs/promises";
import { homedir } from "node:os";
import path from "node:path";

export const runtime = "nodejs";

const DATA_DIR = path.join(homedir(), ".claude", "skills", "x-post-tune", "data");

async function safeRead(file: string): Promise<string> {
  try {
    return await readFile(path.join(DATA_DIR, file), "utf-8");
  } catch {
    return "";
  }
}

export async function GET() {
  const [userModel, viral] = await Promise.all([
    safeRead("user-model.md"),
    safeRead("viral-analysis.md"),
  ]);
  return Response.json({ userModel, viral });
}
