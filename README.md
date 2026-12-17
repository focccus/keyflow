# Keyflow

An offline-ready Colemak touch-typing Progressive Web App (PWA) combining adaptive key-by-key character unlocking with a three-row Zen typing stream, translucent finger guidance, and per-key speed and accuracy tracking.

## What It Does

- **Adaptive 95-key progression**: Starts with `Space` and `n`, unlocking the next key once every active key hits your consecutive streak goal at target speed. Mistakes reset streaks so weak keys get drilled immediately.
- **Three-row Zen typing view**: Shows your previous line above (colored by fast, slow, or missed keystrokes), the active line in the middle, and the upcoming line below.
- **Practice modes**: Switch between `Drills` (adaptive weak-key chunks), `Words` (real English words built from unlocked keys), and `Speed Test` (open vocabulary).
- **Speed targets and timers**: Set a Target WPM gate (`Free` or `5-120 WPM`) and practice endlessly in `Zen` or timed `30s`, `60s`, and `120s` rounds.
- **Colemak keyboard and hand guidance**: Toggleable on-screen keyboard supporting Colemak Standard and Colemak Mod-DH, with animated translucent hands guiding each reach.
- **Key Mastery analytics**: Keyboard heatmap, sortable key table, smooth Speed (WPM) and Error Rate (%) charts per key or group, running Best WPM chart, and X-axis switching between Total Keys and Time Playing.
- **Built-in walkthrough**: Guided overlay across Trainer, Key Mastery, and Settings with `Skip`, `Back`, and `Next` controls (bypass on load with `?autostart=1`).

## Build and Run

Requires Node.js 22+ and npm 10+.

```bash
npm ci
npm run dev      # Start dev server at http://localhost:3000
npm test         # Run unit tests
npm run lint     # Typecheck with tsc --noEmit
npm run build    # Build production PWA into dist/
npm run preview  # Preview production build
```

## GitHub Actions CI/CD

- **`.github/workflows/ci.yml`**: Installs dependencies, runs `npm run lint`, `npm test`, and `npm run build` on Node 22 and 24 for pushes and pull requests to `main` or `master`, and uploads `dist/`.
- **`.github/workflows/deploy-pages.yml`**: Runs lint, tests, and build on `main` (or manual dispatch) and publishes `dist/` to GitHub Pages. Enable **Settings > Pages > Source: GitHub Actions** in your repository.

## Project Structure

- `src/engine/keyzen.ts`: Adaptive progression, speed gating, line generation, WPM/error stats, and smooth SVG curve builders.
- `src/engine/keyboardLayout.ts`: Colemak Standard and Mod-DH keymaps and finger assignments.
- `src/engine/words.ts`: Offline word list filtered by unlocked characters.
- `src/engine/tutorialSteps.ts`: Interactive tutorial step definitions and auto-start check.
- `src/engine/*.test.ts`: Unit tests executed via `tsx --test`.
- `src/components/`: UI views (`TypingStage`, `KeyboardView`, `AnimatedHands`, `KeyMasteryView`, `KeyTrendChart`, `BestWpmChart`, `SubcategoryTrendChart`, `SettingsView`, `TutorialOverlay`).
- `.github/workflows/`: CI and GitHub Pages deployment workflows.

## Developing Further

- **Add a keyboard layout**: Add the layout variant in `src/engine/keyzen.ts` and `src/components/SettingsView.tsx`, define its key positions and home fingers in `src/engine/keyboardLayout.ts`, and add unit tests in `src/engine/keyzen.test.ts`.
- **Change unlock order or words**: Edit `KEYZEN_CHARS` in `src/engine/keyzen.ts` or expand `WORD_LIST` in `src/engine/words.ts`.
- **Add new analytics**: Compute new series from `progress.keyStats` or `progress.globalHistory` in `src/engine/keyzen.ts`, test them in `src/engine/keyzen.test.ts`, and render them in `src/components/KeyMasteryView.tsx`.
- **Add persistence/sync**: State currently saves in `localStorage` (`keyflow_progress_v1` and `keyflow_settings_v1` in `src/App.tsx`). Replace the load/save helpers with an API or cloud store to sync across devices.

## License

MIT
