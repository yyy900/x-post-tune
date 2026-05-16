import Link from "next/link";

export default function Landing() {
  return (
    <main className="mx-auto max-w-3xl px-6 py-16">
      <header className="mb-16">
        <div className="text-xs text-muted mb-4">x-post-tune · v0.1</div>
        <h1 className="text-3xl md:text-4xl mb-4 leading-tight">
          Tune X posts against the algorithm,
          <br />
          not against vibes.
        </h1>
        <p className="text-muted leading-relaxed">
          A Claude Code skill + local web tool that scores and rewrites your tweets
          using six real signals reverse-engineered from the May 2026{" "}
          <a href="https://github.com/xai-org/x-algorithm" target="_blank" rel="noreferrer">
            xai-org/x-algorithm
          </a>{" "}
          release.
        </p>
      </header>

      <section className="mb-12">
        <Link
          href="/tune"
          className="inline-block border border-accent text-accent px-6 py-3 hover:bg-accent hover:text-ink transition"
        >
          → Open the tuner
        </Link>
        <span className="ml-4 text-xs text-muted">runs locally · no API key</span>
      </section>

      <section className="mb-16 border-t border-neutral-800 pt-12">
        <h2 className="text-lg mb-6">What it actually does</h2>
        <ol className="space-y-4 text-sm text-neutral-300 leading-relaxed">
          <li>
            <span className="text-accent">01.</span> You paste a tweet draft (or a tweet
            that went viral).
          </li>
          <li>
            <span className="text-accent">02.</span> The local server invokes your{" "}
            <code className="text-paper">claude</code> CLI with the{" "}
            <code className="text-paper">x-post-tune</code> skill.
          </li>
          <li>
            <span className="text-accent">03.</span> Claude scores the tweet across six
            algorithm-grounded dimensions and proposes two rewrites.
          </li>
          <li>
            <span className="text-accent">04.</span> The skill writes back to{" "}
            <code className="text-paper">~/.claude/skills/x-post-tune/data/user-model.md</code>{" "}
            so future runs know your style.
          </li>
        </ol>
      </section>

      <section className="mb-16 border-t border-neutral-800 pt-12">
        <h2 className="text-lg mb-6">Six dimensions</h2>
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-sm">
          {DIMENSIONS.map((d) => (
            <div key={d.name} className="border border-neutral-800 p-4">
              <div className="text-accent text-xs mb-1">{d.name}</div>
              <div className="text-neutral-300 mb-2">{d.title}</div>
              <div className="text-xs text-muted">{d.anchor}</div>
            </div>
          ))}
        </div>
      </section>

      <section className="mb-16 border-t border-neutral-800 pt-12">
        <h2 className="text-lg mb-6">Two modes</h2>
        <div className="space-y-6 text-sm text-neutral-300 leading-relaxed">
          <div>
            <div className="text-accent mb-2">Evaluate &amp; rewrite</div>
            Default mode. Paste a draft, get scored on six dimensions, plus a conservative
            (A) and aggressive (B) rewrite.
          </div>
          <div>
            <div className="text-accent mb-2">Viral analysis</div>
            Paste a tweet that performed, plus the numbers. The skill reverse-engineers
            which signal head actually drove the spike, what's reproducible, and what's
            one-shot luck. Logged to <code className="text-paper">viral-analysis.md</code>.
          </div>
        </div>
      </section>

      <section className="mb-16 border-t border-neutral-800 pt-12">
        <h2 className="text-lg mb-6">Cross-call learning</h2>
        <p className="text-sm text-neutral-300 leading-relaxed mb-4">
          Every call reads <code className="text-paper">user-model.md</code> first and
          appends new observations after. Over time the skill learns your vertical, your
          recurring pitfalls, and which rewrite direction you accept — and stops asking
          questions it already knows the answer to.
        </p>
        <p className="text-sm text-muted">
          Plain markdown files. Edit them by hand. Diff them. Delete them. They live on
          your machine.
        </p>
      </section>

      <section className="mb-16 border-t border-neutral-800 pt-12">
        <h2 className="text-lg mb-6">Install</h2>
        <pre className="text-xs bg-neutral-950 border border-neutral-800 p-4 overflow-x-auto">
{`# 1. clone
git clone https://github.com/yyy900/x-post-tune ~/x-post-tune
cd ~/x-post-tune

# 2. install the skill
mkdir -p ~/.claude/skills/x-post-tune/data
cp skill/SKILL.md ~/.claude/skills/x-post-tune/

# 3. run the local UI
npm install
npm run dev
# open http://localhost:4011`}
        </pre>
        <p className="text-xs text-muted mt-3">
          Requires <code className="text-paper">claude</code> CLI in PATH (Claude Code 2.x).
        </p>
      </section>

      <footer className="text-xs text-muted border-t border-neutral-800 pt-8">
        MIT licensed · contributions welcome ·{" "}
        <a
          href="https://github.com/yyy900/x-post-tune"
          target="_blank"
          rel="noreferrer"
        >
          GitHub
        </a>
      </footer>
    </main>
  );
}

const DIMENSIONS = [
  {
    name: "01",
    title: "Follow conversion",
    anchor: "phoenix follow_author head — the single most-weighted ranking signal",
  },
  {
    name: "02",
    title: "Profile click",
    anchor: "profile_click head — funnel step before follow",
  },
  {
    name: "03",
    title: "Read-through",
    anchor: "continuous dwell head — measures % of post consumed, not just opened",
  },
  {
    name: "04",
    title: "Negative feedback",
    anchor: "5 heads: not_interested, block, mute, report, not_dwelled",
  },
  {
    name: "05",
    title: "Slop risk",
    anchor: "Grok BangerInitialScreen — slop score follows the account",
  },
  {
    name: "06",
    title: "Verticality",
    anchor: "mutual-follow Jaccard — overlap between author's and reader's follow sets",
  },
];
