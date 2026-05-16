# x-post-tune

Tune X (Twitter) posts against the actual algorithm, not against vibes.

A Claude Code skill + a tiny local web UI that scores and rewrites your tweets using six real signals reverse-engineered from the May 2026 [`xai-org/x-algorithm`](https://github.com/xai-org/x-algorithm) release.

- Local-first. Your drafts never leave your machine.
- File-native. The skill stores what it learns about you in plain markdown, edit it however you want.
- Cross-call learning. Every run reads `user-model.md` first and appends new observations after — over time it stops asking what it already knows.
- Two modes. Evaluate a draft, or reverse-engineer a tweet that performed.

## What it does

You paste a tweet. The local Next.js server invokes your `claude` CLI with the `x-post-tune` skill. Claude:

1. Reads `~/.claude/skills/x-post-tune/data/user-model.md` to recall your style
2. Scores the tweet across six dimensions (each one anchored to a real prediction head or classifier in X's source code)
3. Produces a conservative (A) and aggressive (B) rewrite
4. Appends new observations about your writing back to `user-model.md`

When you tell it a tweet went viral, it switches modes and reverse-engineers which signal head actually drove the spike, what's reproducible, and what's one-shot luck. Logged to `viral-analysis.md`.

## Six dimensions

Each is anchored to actual code in the May 2026 release.

| # | Dimension | Anchor |
|---|-----------|--------|
| 1 | Follow conversion | `phoenix/runners.py:233` + `home-mixer/scorers/ranking_scorer.rs:165` |
| 2 | Profile click | `phoenix/runners.py:233` + `home-mixer/scorers/ranking_scorer.rs:151` |
| 3 | Read-through (continuous dwell) | `home-mixer/scorers/ranking_scorer.rs:163-164` |
| 4 | Negative feedback (5 heads) | `home-mixer/scorers/ranking_scorer.rs:166-170` |
| 5 | Slop risk | `grox/classifiers/content/banger_initial_screen.py:30-39` |
| 6 | Verticality | `home-mixer/candidate_hydrators/mutual_follow_jaccard_hydrator.rs:16` |

## Install

Requirements:
- [`claude` CLI](https://docs.claude.com/en/docs/claude-code/quickstart) (Claude Code 2.x) in PATH
- Node 20+

```bash
git clone https://github.com/yyy900/x-post-tune
cd x-post-tune

# install the skill
mkdir -p ~/.claude/skills/x-post-tune/data
cp skill/SKILL.md ~/.claude/skills/x-post-tune/

# run the local UI
npm install
npm run dev
# open http://localhost:4011
```

## Usage

### Evaluate a draft

Open `http://localhost:4011/tune`, paste your tweet, click `evaluate`. You'll get scores on six dimensions, the core problem, and two rewrite versions.

### Analyze a tweet that performed

Switch the toggle to `viral analysis`, paste the original tweet plus whatever numbers you have (likes, reposts, impressions, new followers). The skill reverse-engineers which signal head actually drove the spike.

### Use the skill directly in Claude Code

You don't need the web UI. The skill is auto-triggered in any Claude Code session when you talk about a tweet:

```
> review my tweet: "in the AI era, everyone should learn..."
> 帮我看下这条推：xxxx
> my tweet got 5k likes, here's what i posted: ...
```

## Data files

Two files in `~/.claude/skills/x-post-tune/data/`:

- `user-model.md` — append-only log of writing style, recurring pitfalls, rewrite preferences, account info. Used as context for every future evaluation.
- `viral-analysis.md` — append-only log of viral tweet post-mortems. Each entry has the original, the numbers, the real driver, non-content factors, reproducibility verdict, and next-time action items.

Plain markdown. Edit them by hand. Diff them. Delete them. They live on your machine.

## Why this exists

Everyone gives advice about X based on intuition or stale 2023 algorithm posts. The May 2026 `xai-org/x-algorithm` release is 27,000 lines of actual production code. This tool is a thin layer over what the code says, so the advice is grounded.

In particular: the May release made `follow_author` an explicit ranked head with its own weight. Translation: the algorithm now directly optimizes for "does this post make readers want to follow you". Every other metric is downstream. The six dimensions in this tool reflect that reality.

## License

MIT.
