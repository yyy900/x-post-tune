import { spawn } from "node:child_process";

export type ClaudeRunOptions = {
  prompt: string;
  model?: string;
  timeoutMs?: number;
};

export type ClaudeRunResult = {
  ok: boolean;
  stdout: string;
  stderr: string;
  code: number | null;
  ms: number;
};

export async function runClaude(opts: ClaudeRunOptions): Promise<ClaudeRunResult> {
  const start = Date.now();
  const args = ["-p", opts.prompt, "--dangerously-skip-permissions"];
  if (opts.model) args.push("--model", opts.model);

  return await new Promise<ClaudeRunResult>((resolve) => {
    const child = spawn("claude", args, {
      env: process.env,
      stdio: ["ignore", "pipe", "pipe"],
    });

    let stdout = "";
    let stderr = "";
    let killed = false;

    const timeout = setTimeout(() => {
      killed = true;
      child.kill("SIGTERM");
    }, opts.timeoutMs ?? 5 * 60 * 1000);

    child.stdout.on("data", (chunk) => {
      stdout += chunk.toString();
    });
    child.stderr.on("data", (chunk) => {
      stderr += chunk.toString();
    });
    child.on("close", (code) => {
      clearTimeout(timeout);
      resolve({
        ok: !killed && code === 0,
        stdout,
        stderr: killed ? stderr + "\n[killed: timeout]" : stderr,
        code,
        ms: Date.now() - start,
      });
    });
    child.on("error", (err) => {
      clearTimeout(timeout);
      resolve({
        ok: false,
        stdout,
        stderr: stderr + "\n[spawn error] " + err.message,
        code: null,
        ms: Date.now() - start,
      });
    });
  });
}

export function streamClaude(opts: ClaudeRunOptions): ReadableStream<Uint8Array> {
  const args = ["-p", opts.prompt, "--dangerously-skip-permissions"];
  if (opts.model) args.push("--model", opts.model);

  const child = spawn("claude", args, {
    env: process.env,
    stdio: ["ignore", "pipe", "pipe"],
  });

  const encoder = new TextEncoder();
  const timeoutMs = opts.timeoutMs ?? 5 * 60 * 1000;

  return new ReadableStream<Uint8Array>({
    start(controller) {
      const timeout = setTimeout(() => child.kill("SIGTERM"), timeoutMs);

      child.stdout.on("data", (chunk) => {
        controller.enqueue(chunk);
      });
      child.stderr.on("data", (chunk) => {
        controller.enqueue(encoder.encode(`\n[stderr] ${chunk.toString()}`));
      });
      child.on("close", () => {
        clearTimeout(timeout);
        controller.close();
      });
      child.on("error", (err) => {
        clearTimeout(timeout);
        controller.enqueue(encoder.encode(`\n[error] ${err.message}\n`));
        controller.close();
      });
    },
    cancel() {
      child.kill("SIGTERM");
    },
  });
}
