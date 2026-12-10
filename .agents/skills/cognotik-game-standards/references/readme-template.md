# Player-Facing Game Name, Pitch & README Template

Every game under `games/<game>/` should have a plain, inviting arcade title, a jargon-free `entry.json` pitch, and a warm, player-facing `README.md` (60–180 lines) that assumes **zero prior math, CS, or niche game knowledge** and invites players to GitHub to share feedback or make their ideas real.

Move developer setup, build steps, or technical specs to `docs/development.md` rather than putting them in the primary `README.md`.

## Naming & Plain-Language Checklist

- **Arcade-first name:** Short (1–3 words), friendly, no academic/algorithmic qualifiers (e.g., `"Wordsearch"` instead of `"Predictive Markov Wordsearch"`). Keep `entry.json` `title`, `README.md` `# <Title>`, and `index.html` `<title>` identical.
- **No assumed prior knowledge:** Lead with what the player sees and does. Even when nodding to a classic game (Minesweeper, Checkers, Tetris, Hex, Boggle), state the goal in one plain sentence so a newcomer immediately gets it.
- **Zero jargon in `title` and `pitch`:** Replace terms like `Markov`, `OKLab`, `Tartlet`, `ThemeCAD`, `Web Worker`, `minimax`, `DSP`, `classifier`, `client-side`, `no build step`, `no dependencies`, `cellular automaton`, `tessellation`, `autostereogram`, `procedural`, `voxel`, `lattice`, or `base 16` with plain everyday descriptions.
- **Invite players to GitHub:** Close every README with a warm invitation linking to the game's GitHub repository (`https://github.com/...`) so players can share feedback, pitch twists, or fork and build their own ideas.

## `entry.json` Template

```json
{
  "id": "<kebab-case-id>",
  "title": "<Plain, Inviting Game Title>",
  "category": "game",
  "href": "index.html",
  "readme": "README.md",
  "icon": "<2-char monogram>",
  "launchLabel": "Open <Plain, Inviting Game Title>",
  "pitch": "<1–2 plain-English sentences (60–240 chars) with zero jargon, describing what the player actually does and what makes it fun.>"
}
```

## `README.md` Template

```markdown
# <Exact Game Title Matching entry.json>

**<One-line bold hook capturing what makes the game fun in plain language.>**

## What is this?

<1–3 short, jargon-free paragraphs explaining what the player sees on screen, what they do from turn to turn or second to second, and what counts as a win or a good run. Assume the reader has never played a similar game before.>

## The idea in brief

<1–2 short paragraphs on the twist behind the game — why it exists and what makes its rules click together, explained with everyday language and analogies rather than math or tech jargon.>

## Why it's interesting

- **<First distinct hook.>** <2–3 sentences explaining how it plays out in practice.>
- **<Second distinct hook.>** <2–3 sentences.>
- **<Third distinct hook.>** <2–3 sentences.>
- **<Optional fourth hook.>** <2–3 sentences.>

## Who might enjoy this

- <Player archetype 1 — written without assuming niche game or math background.>
- <Player archetype 2 — e.g., players who enjoy quick puzzles, spatial challenges, or arcade runs.>
- <Player archetype 3 — e.g., curious folks who like tinkering with rules and custom setups.>

## Playing a game

<Short paragraph covering controls (mouse/touch/keyboard), configurable modes or difficulty, and a note that settings live in the URL so any setup can be bookmarked or shared. Mention zero installs and browser-native play.>

## Have an idea? Make it real on GitHub

This game is open source on [GitHub](https://github.com/<owner>/<repo>). Whether you spotted a bug, have an idea for a new rule or mode, or want to fork the project and turn your own twist into a playable game, you're warmly invited to jump in — opening an issue with a rough idea is just as welcome as a pull request.
```
