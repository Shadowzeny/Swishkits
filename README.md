# Swishkits

Browser-based shedding card game with up to three AI opponents. Match suit or rank, stack draw cards, and use wilds or Jokers to empty your hand first. Built with plain HTML, CSS, and JavaScript—no build step required.

## How to Play
- Goal: be the first player to have zero cards.
- On your turn, play one card that matches the discard pile's suit or rank, or play any wild/Joker.
- If you cannot play, click **Draw Card** once; if you still cannot play, **Pass Turn**.
- Draw penalties from Queens/Kings can be stacked by playing the same rank; otherwise you must draw the full pending amount.

### Special Cards
- `10` — Reverse direction.
- `J` — Skip the next player.
- `Q` — Next player draws 2 (stackable).
- `K` — Wild + draw 4; choose the suit (stackable).
- `A` — Wild; choose the suit.
- `Joker` — Becomes any rank and suit you pick; applies that card's effect.

## Controls
- **New Game** — Start over and choose 1–3 AI opponents.
- **Draw Card / Pass Turn** — Manage your turn; pass is disabled while draws are pending.
- **Suit chooser** — Appears after playing `A` or `K`.
- **Joker chooser** — Pick both rank and suit, then confirm.
- **How to Play** — Opens the in-game rules modal.

## Run Locally
No dependencies—just open `index.html` in a modern browser. For a local server (helps with some browser security settings):
- Python: `python -m http.server 8000` then visit `http://localhost:8000/`
- Node (serve): `npx serve .`

## Project Structure
- `index.html` — Markup and modal layout.
- `styles.css` — Layout, card styling, and UI polish.
- `script.js` — Game logic, AI turns, and DOM updates.

## Notes
- AI prioritizes stacking draw cards, playing specials when opponents are low on cards, and choosing wild suits it holds most.
- Jokers let you mimic any card, including special effects, for swingy comebacks.
