import { NextRequest } from "next/server";
import { streamClaude } from "@/lib/claude";

export const runtime = "nodejs";
export const maxDuration = 300;

type TuneBody = {
  tweet: string;
  mode?: "evaluate" | "viral";
  context?: string;
  followers?: string;
  vertical?: string;
  metrics?: {
    likes?: string;
    reposts?: string;
    replies?: string;
    impressions?: string;
    newFollowers?: string;
  };
};

export async function POST(req: NextRequest) {
  const body = (await req.json()) as TuneBody;

  if (!body.tweet || !body.tweet.trim()) {
    return new Response(JSON.stringify({ error: "tweet is required" }), {
      status: 400,
      headers: { "content-type": "application/json" },
    });
  }

  const prompt = buildPrompt(body);
  const stream = streamClaude({ prompt });

  return new Response(stream, {
    headers: {
      "content-type": "text/plain; charset=utf-8",
      "cache-control": "no-store",
      "x-accel-buffering": "no",
    },
  });
}

function buildPrompt(body: TuneBody): string {
  const mode = body.mode ?? "evaluate";
  const lines: string[] = [];

  lines.push("Use the x-post-tune skill on the following tweet.");
  lines.push("");

  if (mode === "viral") {
    lines.push("Mode: VIRAL ANALYSIS. The user is reporting that this tweet performed.");
  } else {
    lines.push("Mode: EVALUATE & REWRITE.");
  }
  lines.push("");

  lines.push("Tweet:");
  lines.push("---");
  lines.push(body.tweet.trim());
  lines.push("---");
  lines.push("");

  if (body.context) {
    lines.push("Additional context from user:");
    lines.push(body.context.trim());
    lines.push("");
  }

  if (body.followers) {
    lines.push(`Author follower count: ${body.followers}`);
  }
  if (body.vertical) {
    lines.push(`Author vertical / positioning: ${body.vertical}`);
  }

  if (mode === "viral" && body.metrics) {
    const m = body.metrics;
    const numbers = [
      m.likes && `likes ${m.likes}`,
      m.reposts && `reposts ${m.reposts}`,
      m.replies && `replies ${m.replies}`,
      m.impressions && `impressions ${m.impressions}`,
      m.newFollowers && `new followers ${m.newFollowers}`,
    ]
      .filter(Boolean)
      .join(", ");
    if (numbers) {
      lines.push(`Performance: ${numbers}`);
    }
  }

  lines.push("");
  lines.push("Instructions:");
  lines.push(
    "- Match the user's input language for all output (Chinese in -> Chinese out, English in -> English out)."
  );
  lines.push(
    "- Read ~/.claude/skills/x-post-tune/data/user-model.md before responding (silently skip if missing)."
  );
  lines.push(
    "- After producing the evaluation, append any relevant new observations to user-model.md."
  );
  if (mode === "viral") {
    lines.push(
      "- Append the viral analysis to ~/.claude/skills/x-post-tune/data/viral-analysis.md as a new entry."
    );
  }
  lines.push("- Do not include any preamble. Output only the structured response.");

  return lines.join("\n");
}
