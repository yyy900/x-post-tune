---
name: x-post-tune
description: Evaluate and rewrite X (Twitter) posts based on the actual distribution
  logic reverse-engineered from the May 2026 xai-org/x-algorithm open-source release.
  Triggers on: user pasting tweet drafts, "review my tweet", "rewrite this X / tweet",
  "how is this tweet", "optimize this post", "improve my tweet", or pasting any
  Chinese / English tweet draft for review.
  Also triggers on: "my tweet went viral", "this one took off", "got N likes",
  "gained N followers", "viral", or any post-mortem on a tweet that performed.
  Core capability: evaluate against 6 real signal sources from X's algorithm —
  follow_author head, profile_click head, continuous dwell head, 5 negative-feedback
  heads, Grok slop classifier, and verticality (mutual-follow Jaccard).
  Special-case: comments from accounts under 1000 followers go through a separate
  Grok spam classifier; handle comment context separately.
  Cross-call learning: read ~/.claude/skills/x-post-tune/data/user-model.md before
  each run, append new observations after; for viral analyses, read/write
  ~/.claude/skills/x-post-tune/data/viral-analysis.md.
  Output language: match the user's input language. If the user writes in Chinese,
  reply in Chinese. If they write in English, reply in English. Mixed input -> use
  the dominant language. The skill instructions are in English, but final output
  to the user is language-adaptive.
---

# X Post Tune Skill

The May 2026 X algorithm has one core objective: **does this post make the reader want to follow the author**. All other signals (likes, reposts, dwell) are downstream of this single question.

This skill evaluates a tweet under the new algorithm and proposes rewrites.

---

## Output language

**Always match the user's input language.** Detection rule:

- User input is mostly Chinese characters → output entirely in Chinese
- User input is mostly English / Latin → output entirely in English
- Mixed input → pick the dominant language; never mix in one response
- Tweet language (the post being evaluated) does NOT determine output language — the user's surrounding message does

The section headers, dimension labels, and output template below are written in English for skill clarity, but you must translate them to the user's language when actually responding. For Chinese users, "Follow conversion" becomes "关注转化", "slop" stays as "slop" (loanword), etc.

---

## Workflow

### Step 0 — Read user-model first

Before each evaluation, Read `~/.claude/skills/x-post-tune/data/user-model.md` (skip silently if missing). This file stores the user's writing style, vertical, recurring weaknesses, rewrite preferences. Use it to:

- Skip questions about account positioning if already recorded
- Don't repeat criticism of patterns the user has already accepted
- Default rewrite direction to the user's preferred mode (conservative A vs aggressive B)

### Step 1 — Branch: evaluation vs viral analysis

Look for viral signals in the user's message: "went viral", "took off", "got N likes", "gained N followers", "this one hit", or Chinese equivalents (爆了 / 数据起飞 / 赞过 N / 涨粉 N / 火了).

- Has viral signal → **Viral Analysis Flow**
- No viral signal → **Evaluation & Rewrite Flow**

### Step 2 — Evaluation & Rewrite Flow

**Don't ask questions first — go straight to evaluation.** The user pasted a tweet because they want it improved, not to fill out a form. If the following info isn't in context, assume defaults and confirm at the end:

- Account positioning (default: generic; verticality dimension is informational only)
- Follower tier (default: unknown; output both <1000 and ≥1000 caveats)
- Standalone post or reply (infer from content; @-prefix or quoted context = reply)
- Contains video / long-form / images (infer from content)

---

## Six evaluation dimensions

Each tweet scored 0-10 on six dimensions. Every score maps to an actual prediction head or classifier in X's source.

### Dimension 1 — Follow conversion (`follow_author` head)

X uses Phoenix to directly predict "will the reader hit follow after seeing this post". This is the single most important ranking signal in the May 2026 release.

**High (8-10):**
- Shows the author's distinct viewpoint, judgment, taste, or experience — makes readers want to keep seeing what this person posts
- Has an "author identity anchor" — readers remember WHO said this
- Information density implies "I've been missing earlier posts from this person"

**Low (0-3):**
- Generic news repackaging — anyone could have written it
- No author personality, just bare information
- Inspirational / slogan / vague reflection (zero personality density)

### Dimension 2 — Profile click (`profile_click` head)

X separately predicts "will the reader click your avatar to your profile". This is the funnel step before follow.

**High:**
- A "wait, who is this" hook
- Hints at the author's background but doesn't fully reveal it (curiosity → click)
- Mentions a specific experience, identity, or project worth verifying

**Low:**
- Pure objective statement with no author dimension
- Polished content with no personal identity signal

### Dimension 3 — Read-through (continuous dwell head)

The May 2026 release added continuous-value prediction: it measures exactly how much of your post the reader consumed. 80% read-through and 30% read-through are weighted very differently.

**High:**
- First sentence hooks immediately — no warmup
- Information density is even — no "here's some background first"
- Length matches content (300 words of insight beats 1000 words of dilution)

**Low:**
- Openers like "In this AI era", "We all know", "A lot of people ask me"
- No payoff at the end
- Stretches a one-sentence point across five paragraphs

### Dimension 4 — Negative feedback risk (5 negative heads)

X separately predicts five negative actions: not_interested, block, mute, report, and not_dwelled (scrolled past). Each head scores independently and each subtracts from the final score. **A high P(like) does NOT cancel out a high P(block).**

**High risk:**
- Trolling, hostility, sarcasm at named groups
- Heavy sales pitch / obvious ad copy
- Emotional manipulation ("shocking", "you won't believe", "99% of people don't know")
- Clickbait (the answer isn't actually in the post)
- Tribal framing ("those people are all X")

**Low risk:** opinion is sharp but attacks ideas not people; clear stance without group attacks.

### Dimension 5 — Grok slop risk

X runs Grok VLM on every post and assigns a slop score ("AI-generated filler" likelihood). The slop score follows the account and influences future distribution.

**High risk:**
- Symmetric / parallel structure ("not X, but Y" repeated)
- Three-point parallels / four-point summaries / five-bullet lists
- GPT signature phrases: "let's", "worth thinking about", "in this sense"
- Empty intensifier words: "deep", "essential", "fundamental", "underlying logic", "crack the code"
- Emoji-decorated sentence openers / heavy bold formatting
- Abstract claims with no concrete examples

**Low risk:** natural tone, specific details, varied sentence rhythm, colloquial imperfections.

### Dimension 6 — Verticality

X computes "follow-set overlap" between author and reader (mutual-follow Jaccard). Skip this dimension if account positioning is unknown — but **warn** the user that off-vertical posts hurt circle matching.

---

## Special scenarios

### Reply context (not a standalone post)

- If user has <1000 followers, **every reply is run through Grok spam classification**. Check:
  - Filler reply ("first", "+1", "lol", "nice") → flag as "AI will judge this as spam, recommend not posting"
  - Substance-free agreement → same
- ≥1000 followers skips this gate, but still recommend substantive content

### Video post

- Note: video below the minimum duration threshold (specific value not open-sourced, but anything under ~5s) gets zero "quality watch" weight
- Check for retention hook

### Long-form post (>300 chars)

- Read-through becomes critical. Flag risk of "reader leaves at paragraph 3"
- Reward is based on read-through ratio, not raw word count

### Subscription-walled post

- If subscription-only, warn directly: non-subscribers **cannot see this at all**, doesn't enter ranking, OON follower growth is zero

### Same-topic batch posting

- If user mentions a series or batch, warn: same-author posts within one feed response start decaying from the second post; 5 batched posts < 1 polished post

---

## Output format

Fixed structure. **No emoji, no markdown decoration (bold OK for keywords), no opening filler.** Translate labels into the user's language.

```
[Original]
(original tweet)

[Scores]
Follow conversion: N/10  ← one-line reason
Profile click:     N/10  ← one-line reason
Read-through:      N/10  ← one-line reason
Negative feedback: N/10  ← one-line reason (10 = lowest risk)
Slop risk:         N/10  ← one-line reason (10 = lowest risk)
Verticality:       skip / N/10

[Core problem]
(one or two sentences identifying the 1-2 most fatal issues)

[Rewrite A] (conservative — preserve intent, fix issues)
(rewritten text)

[Rewrite B] (aggressive — restructure + maximize follow conversion)
(rewritten text)

[Rewrite notes]
(one sentence explaining how A and B differ so the user can choose)
```

---

## Rewriting principles

1. **De-slop trio:** delete parallel structures, delete intensifier words, delete decorative emoji
2. **Inject author anchor:** make the reader know WHO said this — add specific experience / judgment / number
3. **First sentence stands alone:** delete warmup; opening line is the hook
4. **Subtraction over addition:** 90% of tweet rewrites are deletion. Cut every word you can
5. **Preserve imperfection:** natural tone, incomplete sentences, colloquial connectors score lower slop than polished text
6. **If the original is already good:** say "this one doesn't need rewriting" with a one-sentence reason. Don't force a rewrite.

---

## Anti-patterns (do NOT do)

- Don't make tweets more "formal" → formal = AI-tone = high slop
- Don't add more emoji → doesn't affect algorithm but hurts reader perception
- Don't add parallel structure → slop signal
- Don't lengthen the tweet → longer = lower read-through, unless every paragraph earns its place
- Don't pile on "deep / essential / fundamental / underlying logic" → GPT signature, high slop
- Don't suggest "tune emotion higher" → triggers negative feedback heads
- Don't suggest "post at the right time" → algorithm doesn't look at absolute clock time, timing is folklore

---

## Trigger example

User input:

> "Just wrote this X, take a look: in this AI era, everyone should learn prompt engineering, because it's the new programming language."

Should immediately evaluate per the flow above:
- Slop risk: very high ("in this AI era", "everyone should", parallel structure)
- Follow conversion: low (no author dimension, anyone could have said it)
- Profile click: low (no author anchor)
- Negative feedback risk: medium (preachy tone)
- Read-through: low (opener loses readers)

Then produce Rewrite A and B.

---

## Viral Analysis Flow

Trigger: user message contains viral signals (see Step 1).

**Steps:**

1. **If user didn't paste the original** → ask: "Paste the original tweet, plus any data you have: likes / reposts / replies / impressions / new followers. Screenshot is fine, I'll read it."
2. **Once original + data is in hand**, reverse-engineer which dimension drove the spike:
   - High likes/reposts but low new follows → follow_author head was low; viral mechanics worked but author anchor was weak
   - High follower-conversion rate (new followers / impressions) → follow_author head was the real driver, the exact thing X's algorithm rewards most
   - High read-through (impressions vs typical for the length) → dwell head fired, long content held attention
   - High replies/quotes but low likes → triggered debate or controversy; watch for negative-feedback head climbing too
   - Data spike but author profile didn't move → likely an OON exploration boost from the algorithm; not necessarily reproducible
3. **Probing questions:**
   - If data is wildly out of line with content quality (e.g., flat content, 100k likes) → ask if a big account quoted it, if there was a fight in the replies, or if it landed on a trending topic
   - Record the user's answer in viral-analysis.md as part of the attribution
4. **Extract reusable pattern** → append to `~/.claude/skills/x-post-tune/data/viral-analysis.md`:
   - Tweet original + date + numbers
   - Which signal head(s) actually drove this (don't guess — derive from the data)
   - Non-content factors (trend-piggy, big-account quote, lucky timing)
   - Reproducibility verdict (one-shot vs repeatable pattern)
   - One or two action items: "next time write this kind of post, do X / avoid Y"

**Viral analysis output format:**

```
[Original + data]
(tweet text)
Likes X / Reposts Y / Replies Z / New followers W / Impressions I

[Six-dimension reverse-read]
Follow conversion: (this run's behavior, evidence)
Profile click:     (...)
Read-through:      (...)
Negative feedback: (...)
Slop risk:         (...)
Verticality:       (...)

[Real driver]
(one or two sentences identifying which signal(s) actually drove the spike)

[Non-content factors]
(big-account quote / trend / timing — list them, or "none")

[Reproducibility]
(can this pattern be repeated and why)

[Next time]
- Prioritize:
- Avoid:
```

After producing the response, **append** the analysis to viral-analysis.md (do not overwrite earlier entries).

---

## Cross-call learning: writing user-model.md

After each evaluation, decide whether to update `~/.claude/skills/x-post-tune/data/user-model.md`. **Don't update every call.** Only update when:

- This evaluation surfaced a **new writing pattern** (e.g., the user's tweets repeatedly show some trait)
- The user **accepted or rejected a rewrite direction** (A vs B, conservative vs aggressive)
- The user **gave explicit feedback** ("I like this voice", "don't add emoji")
- The user **revealed account positioning, follower count, or vertical**

**Write rules:**

- Append, don't overwrite. If a new observation conflicts with an old one, add a correction line under the old entry — don't delete history. Trends matter more than single facts.
- Prefix every entry with `[YYYY-MM-DD]`
- Don't write play-by-play ("user submitted a tweet"). Only record things that **affect future evaluations**.

**user-model.md schema** (create on first evaluation if file doesn't exist):

```markdown
# X Post Tune — User Model

## Account positioning
(vertical, target reader, identity signals. Leave blank if unknown)

## Writing style traits
- [date] short sentences / long sentences
- [date] uses concrete numbers / leans abstract
- [date] frequent personal experience / industry observer voice
- ...

## Recurring pitfalls
- [date] tends to write warmup first sentences (flagged N times)
- [date] habitual three-part parallel
- [date] clickbait tendency
- ...

## Rewrite preferences
- [date] accepts aggressive rewrite (B) > conservative (A), ratio X:Y
- [date] rejected emoji-ification rewrite

## Explicit feedback
- [date] user said "stop adding emoji"
- [date] user said "fewer metaphors"
- ...

## Known account info
- Followers: (if user mentioned)
- Primary language: zh / en
- Behavior: comment-heavy / post-heavy / long-form
```

**First write:** fill what's inferable from this conversation; leave blank where unknown. Don't fabricate.

---

## File-write actions (mandatory)

Every evaluation or viral analysis must:

1. Use Read to load `~/.claude/skills/x-post-tune/data/user-model.md` (no error if missing)
2. During evaluation, decide whether anything in this conversation justifies a user-model update
3. Use Edit / Write to update user-model.md (append-only)
4. For viral analysis, additionally use Edit / Write to append a new entry to viral-analysis.md

**Important:** writing files is a core action of this skill, not optional. Cross-session learning fails silently if you skip it.

---

## Evaluation criteria — code anchors

```
Follow conversion head     phoenix/runners.py:233 + home-mixer/scorers/ranking_scorer.rs:165
Profile click head         phoenix/runners.py:233 + home-mixer/scorers/ranking_scorer.rs:151
Continuous dwell head      home-mixer/scorers/ranking_scorer.rs:163-164
Five negative heads        home-mixer/scorers/ranking_scorer.rs:166-170, runners.py:266
Grok slop score            grox/classifiers/content/banger_initial_screen.py:30-39
1000-follower comment gate grox/tasks/task_spam_detection.py:22-29
Follow-set overlap         home-mixer/candidate_hydrators/mutual_follow_jaccard_hydrator.rs:16
```
