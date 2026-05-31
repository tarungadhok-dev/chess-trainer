# ♟ Chess Trainer

A self-contained web app that teaches chess through guided lessons, forced-tactic
mini-games against a bot, and full games with an end-of-game performance report.
No build step, no internet, no dependencies — pure HTML/CSS/JavaScript.

## How to run

**Recommended:** serve it locally so the AI coach can reach the network
(uses the Perl that ships with Git):

```
perl serve.pl 8123
```

then open http://127.0.0.1:8123

**Also works:** double-click `index.html` to open it directly. Everything works
offline this way *except* the AI coach — browsers block API calls from `file://`
pages, so use the local server above if you want the AI features.

## AI coach (Google Gemini)

The app integrates the Gemini API to act as a personal chess coach:

- **End-of-game report** — after each full game, Gemini reviews your moves and
  writes a personalized report (headline, summary, strengths, things to improve,
  and what to practice next) using **structured JSON output**.
- **🧠 Ask Coach** — a chat button in every drill and game. It knows the current
  position and lesson, and gives leading hints without spoiling the answer.

Both features degrade gracefully: if there's no key or no network, the app falls
back to the built-in chess engine for hints and a local performance report.

**Configuration** lives in `config.js`:

```js
window.GEMINI_API_KEY = "…your key…";   // pulled from your .env
window.GEMINI_MODEL   = "gemini-2.5-flash";   // or "gemini-3.5-flash"
```

You can also set/replace the key at runtime via the **Ask Coach** dialog (stored
in your browser's localStorage). **Do not publish the app with the key embedded**
— `config.js` and `.env` are git-ignored for that reason.

## How the training works

Each level — **Beginner**, **Intermediate**, **Expert** — is a track of lessons.
Every lesson has three parts:

1. **Learn** — a short, illustrated tutorial on one key idea.
2. **Drill** — a mini-game whose pieces are arranged to *force* you to use the idea
   you just learned, played against a bot. A live objective tracker tells you the goal.
3. **Play** — after the lessons, a **Final Game** vs the level's bot, followed by a
   performance **report** (accuracy %, move-quality breakdown, and coach's notes).

A **💡 Hint** button is available at all times — scripted hints in the drills and a
chess-engine suggestion in the full games. **↺ Reset** restarts any drill.

## The curriculum

| Beginner | Intermediate | Expert |
|---|---|---|
| Control the Center | The Skewer | The Double Check |
| The Knight Fork | The Discovered Check | The Windmill |
| The Pin | The Double Attack | The Decoy (Anastasia's Mate) |
| The Back-Rank Mate | The Smothered Mate | King & Pawn: The Opposition |
| Checkmate with King & Queen | The Deflection Sacrifice | The Pawn Breakthrough |

Progress is saved in your browser (localStorage).

## Files

| File | Purpose |
|---|---|
| `index.html` | Page shell; loads the scripts in order |
| `styles.css` | All styling |
| `engine.js` | Legal chess engine (0x88 board): move generation, SAN, FEN, check/mate/draw |
| `ai.js` | Minimax + alpha-beta bot (3 difficulties) and the hint/analysis functions |
| `curriculum.js` | All lesson content, tutorials, and hand-crafted mini-game positions |
| `app.js` | UI, game flow, goal tracking, hints, and the feedback report |
| `gemini.js` | Browser client for the Gemini API (structured output + chat) |
| `config.js` | Your API key and model choice (git-ignored) |
| `serve.pl` | Optional tiny static file server for local testing |

## Notes on correctness

The engine was validated with `perft(3) = 8902` (a standard move-generation
correctness check) plus tests for castling, en passant, promotion, and checkmate
detection. Every mini-game's intended solution was verified to be legal and forcing,
and each forced-mate drill was confirmed to have a unique mating reply.
