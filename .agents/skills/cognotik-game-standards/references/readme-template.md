# Player-Facing README & `entry.json` Template

Every game under `games/<game>/` should have a warm, plain-spoken, player-facing `README.md` (60–180 lines) and a matching `entry.json` sidecar. Avoid developer setup instructions, build steps, or file trees in the primary `README.md` (put those in `docs/development.md` if needed).

## `entry.json` Template

```json
{
  "id": "<kebab-case-id>",
  "title": "<Exact Game Title>",
  "category": "game",
  "href": "index.html",
  "readme": "README.md",
  "icon": "<2-char monogram>",
  "launchLabel": "Open <Exact Game Title>",
  "pitch": "<1–2 crisp sentences (60–240 chars) describing what the player does and what makes it distinctive.>"
}
```

## `README.md` Template

```markdown
# <Exact Game Title Matching entry.json>

**<One-line bold hook capturing the twist in plain language.>**

## What is this?

<1–3 short paragraphs explaining what the player sees on screen, what they do from turn to turn or second to second, and what counts as a win or a good run.>

## The idea in brief

<1–2 short paragraphs on the mathematical, mechanical, or design twist behind the game — why it exists and what makes its rules click together.>

## Why it's interesting

- **<First distinct hook.>** <2–3 sentences explaining how it plays out in practice.>
- **<Second distinct hook.>** <2–3 sentences.>
- **<Third distinct hook.>** <2–3 sentences.>
- **<Optional fourth hook.>** <2–3 sentences.>

## Who might enjoy this

- <Player archetype 1 — e.g., fans of a familiar classic looking for a new twist.>
- <Player archetype 2 — e.g., players who enjoy spatial/tactical/arcade challenges.>
- <Player archetype 3 — e.g., quick-session players or folks curious about the underlying idea.>

## Playing a game

<Short paragraph covering controls (mouse/touch/keyboard), configurable modes or difficulty, and a note that settings live in the URL so any setup can be bookmarked or shared. Mention zero installs and browser-native play.>
```
