"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";

type Mode = "evaluate" | "viral";

export default function TunePage() {
  const [mode, setMode] = useState<Mode>("evaluate");
  const [tweet, setTweet] = useState("");
  const [context, setContext] = useState("");
  const [followers, setFollowers] = useState("");
  const [vertical, setVertical] = useState("");

  const [likes, setLikes] = useState("");
  const [reposts, setReposts] = useState("");
  const [replies, setReplies] = useState("");
  const [impressions, setImpressions] = useState("");
  const [newFollowers, setNewFollowers] = useState("");

  const [output, setOutput] = useState("");
  const [running, setRunning] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [userModel, setUserModel] = useState("");
  const [viralLog, setViralLog] = useState("");
  const [showData, setShowData] = useState(false);

  const abortRef = useRef<AbortController | null>(null);

  async function refreshData() {
    const r = await fetch("/api/data", { cache: "no-store" });
    if (r.ok) {
      const d = await r.json();
      setUserModel(d.userModel || "");
      setViralLog(d.viral || "");
    }
  }

  useEffect(() => {
    refreshData();
  }, []);

  async function run() {
    if (!tweet.trim()) return;
    setOutput("");
    setError(null);
    setRunning(true);
    abortRef.current?.abort();
    const ctrl = new AbortController();
    abortRef.current = ctrl;

    try {
      const res = await fetch("/api/tune", {
        method: "POST",
        headers: { "content-type": "application/json" },
        signal: ctrl.signal,
        body: JSON.stringify({
          tweet,
          mode,
          context: context || undefined,
          followers: followers || undefined,
          vertical: vertical || undefined,
          metrics:
            mode === "viral"
              ? { likes, reposts, replies, impressions, newFollowers }
              : undefined,
        }),
      });

      if (!res.ok || !res.body) {
        const txt = await res.text();
        setError(`server error: ${res.status} ${txt}`);
        setRunning(false);
        return;
      }

      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      while (true) {
        const { done, value } = await reader.read();
        if (done) break;
        setOutput((s) => s + decoder.decode(value, { stream: true }));
      }
    } catch (e: unknown) {
      const err = e as { name?: string; message?: string };
      if (err?.name !== "AbortError") {
        setError(err?.message || String(e));
      }
    } finally {
      setRunning(false);
      refreshData();
    }
  }

  function stop() {
    abortRef.current?.abort();
    setRunning(false);
  }

  return (
    <main className="mx-auto max-w-5xl px-6 py-10">
      <header className="mb-8 flex items-center justify-between">
        <Link href="/" className="text-sm text-muted hover:text-paper">
          ← x-post-tune
        </Link>
        <button
          onClick={() => setShowData((s) => !s)}
          className="text-xs text-muted hover:text-accent"
        >
          {showData ? "hide" : "show"} data files
        </button>
      </header>

      <div className="mb-6 flex gap-2 text-xs">
        <button
          onClick={() => setMode("evaluate")}
          className={`px-3 py-2 border ${
            mode === "evaluate"
              ? "border-accent text-accent"
              : "border-neutral-800 text-muted"
          }`}
        >
          evaluate &amp; rewrite
        </button>
        <button
          onClick={() => setMode("viral")}
          className={`px-3 py-2 border ${
            mode === "viral"
              ? "border-accent text-accent"
              : "border-neutral-800 text-muted"
          }`}
        >
          viral analysis
        </button>
      </div>

      <section className="mb-6">
        <label className="block text-xs text-muted mb-2">
          tweet {mode === "viral" && "(the one that performed)"}
        </label>
        <textarea
          value={tweet}
          onChange={(e) => setTweet(e.target.value)}
          rows={6}
          placeholder={
            mode === "evaluate"
              ? "paste your tweet draft..."
              : "paste the tweet that went viral..."
          }
          className="w-full bg-neutral-950 border border-neutral-800 p-3 text-sm focus:border-accent focus:outline-none"
        />
      </section>

      <details className="mb-6">
        <summary className="text-xs text-muted cursor-pointer hover:text-paper">
          optional context
        </summary>
        <div className="mt-3 grid grid-cols-1 md:grid-cols-2 gap-3 text-xs">
          <input
            value={followers}
            onChange={(e) => setFollowers(e.target.value)}
            placeholder="follower count (e.g. 800, 12k)"
            className="bg-neutral-950 border border-neutral-800 p-2 focus:border-accent focus:outline-none"
          />
          <input
            value={vertical}
            onChange={(e) => setVertical(e.target.value)}
            placeholder="vertical (e.g. AI infra, indie hacker)"
            className="bg-neutral-950 border border-neutral-800 p-2 focus:border-accent focus:outline-none"
          />
          <textarea
            value={context}
            onChange={(e) => setContext(e.target.value)}
            rows={3}
            placeholder="anything else (reply context, intent, audience)"
            className="md:col-span-2 bg-neutral-950 border border-neutral-800 p-2 focus:border-accent focus:outline-none"
          />
        </div>
      </details>

      {mode === "viral" && (
        <section className="mb-6">
          <div className="text-xs text-muted mb-2">numbers (any you have)</div>
          <div className="grid grid-cols-2 md:grid-cols-5 gap-2 text-xs">
            <input
              value={likes}
              onChange={(e) => setLikes(e.target.value)}
              placeholder="likes"
              className="bg-neutral-950 border border-neutral-800 p-2 focus:border-accent focus:outline-none"
            />
            <input
              value={reposts}
              onChange={(e) => setReposts(e.target.value)}
              placeholder="reposts"
              className="bg-neutral-950 border border-neutral-800 p-2 focus:border-accent focus:outline-none"
            />
            <input
              value={replies}
              onChange={(e) => setReplies(e.target.value)}
              placeholder="replies"
              className="bg-neutral-950 border border-neutral-800 p-2 focus:border-accent focus:outline-none"
            />
            <input
              value={impressions}
              onChange={(e) => setImpressions(e.target.value)}
              placeholder="impressions"
              className="bg-neutral-950 border border-neutral-800 p-2 focus:border-accent focus:outline-none"
            />
            <input
              value={newFollowers}
              onChange={(e) => setNewFollowers(e.target.value)}
              placeholder="new followers"
              className="bg-neutral-950 border border-neutral-800 p-2 focus:border-accent focus:outline-none"
            />
          </div>
        </section>
      )}

      <section className="mb-8 flex gap-3">
        <button
          onClick={run}
          disabled={running || !tweet.trim()}
          className="border border-accent text-accent px-6 py-2 text-sm hover:bg-accent hover:text-ink disabled:opacity-30 disabled:cursor-not-allowed transition"
        >
          {running ? "running..." : mode === "viral" ? "analyze" : "evaluate"}
        </button>
        {running && (
          <button
            onClick={stop}
            className="border border-neutral-700 text-muted px-6 py-2 text-sm hover:text-paper hover:border-paper transition"
          >
            stop
          </button>
        )}
      </section>

      {error && (
        <pre className="mb-6 border border-red-900 bg-red-950/20 p-4 text-xs text-red-300 whitespace-pre-wrap">
          {error}
        </pre>
      )}

      {(output || running) && (
        <section className="mb-12">
          <div className="text-xs text-muted mb-2">output</div>
          <pre className="border border-neutral-800 bg-neutral-950 p-4 text-sm text-neutral-100 whitespace-pre-wrap leading-relaxed min-h-[200px]">
            {output || (running ? "waiting for claude..." : "")}
            {running && <span className="animate-pulse">▌</span>}
          </pre>
        </section>
      )}

      {showData && (
        <section className="border-t border-neutral-800 pt-8 space-y-6">
          <div>
            <div className="text-xs text-muted mb-2">
              ~/.claude/skills/x-post-tune/data/user-model.md
            </div>
            <pre className="border border-neutral-800 bg-neutral-950 p-4 text-xs text-neutral-300 whitespace-pre-wrap max-h-96 overflow-auto">
              {userModel || "(empty)"}
            </pre>
          </div>
          <div>
            <div className="text-xs text-muted mb-2">
              ~/.claude/skills/x-post-tune/data/viral-analysis.md
            </div>
            <pre className="border border-neutral-800 bg-neutral-950 p-4 text-xs text-neutral-300 whitespace-pre-wrap max-h-96 overflow-auto">
              {viralLog || "(empty)"}
            </pre>
          </div>
        </section>
      )}
    </main>
  );
}
