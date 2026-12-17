# Fursat (`فرصت`) — 24/7 Group Availability & Hangout Planner

**Fursat** finds the hour when everyone in a group is free — 24/7, any day of the week, with zero sign-up required.

1. Create a 24/7 plan (title, start date, 1–7 days, any hours from 12 am to 12 am).
2. Share one live link (`#/p/<planId>`) in your WhatsApp group.
3. Everyone opens the link on mobile or laptop, taps or drags their free hours, and saves.
4. Updates sync in real time via Firebase Firestore so every friend sees the best shared window and ready-to-send WhatsApp message immediately.

## Features
- **Website-first, mobile-instant**: Responsive multi-column layout on laptops and desktops, touch-optimized drag-to-paint grid on phones.
- **24/7 Anytime Scheduling**: Supports any day of the week (today onward) and any hour range from `12 am` to `12 am` (including full 24-hour grids and late-night chai runs).
- **2 Curated Themes with Urdu Taglines**:
  - **Chai (`چائے`)**: Warm dhabha tones with Fraunces & DM Sans + Nastaliq Urdu taglines.
  - **Truck Art (`ٹرک آرٹ`)**: Vibrant marigold, magenta, and peacock teal with crisp ink borders + Nastaliq Urdu poetry vibes.
- **Real-Time Multi-User Database (Free Tier)**: Uses per-participant subcollection documents (`/plans/{planId}/participants/{participantId}`) so multiple friends updating at the exact same second never overwrite each other.
- **Security Hardened**: Strict `firestore.rules` (Eight Pillars), no plan enumeration (`allow list: if false`), private write-only device ownership keys, and strict input validation/sanitization.

## Project Structure
```
fursat/
  index.html
  firebase-blueprint.json
  firestore.rules
  eslint.config.js
  security_spec.md
  public/
    favicon.svg
  src/
    App.tsx
    router.ts
    themes.ts
    types.ts
    index.css
    lib/
      codec.ts          # validation, sanitization, legacy URL codec
      dates.ts          # 24/7 date & hour formatting
      demo.ts           # 5-person Quiz Prep & 24/7 Chai demo fixtures
      firebase.ts       # Firebase SDK & structured error handling
      merge.ts          # participant merge & dedupe
      message.ts        # WhatsApp invite & result builders
      planStore.ts      # Firestore real-time sync & atomic batch writes
      slots.ts          # bitmask encoder/decoder
      storage.ts        # theme, name, recent plans, device keys
      windows.ts        # maximal shared-window ranking algorithm
      *.test.ts         # unit, concurrency & pen-test suites
    components/
      AvailabilityGrid.tsx
      Avatar.tsx
      ErrorBoundary.tsx
      Header.tsx
      HeroWindow.tsx
      MessageBubble.tsx
      OptionRow.tsx
      ThemeToolbar.tsx
      Toast.tsx
    pages/
      HomePage.tsx
      PlanPage.tsx
```

## Run Locally
```bash
npm install
npm run dev
```

## Test, Lint & Build
```bash
npm test          # Vitest unit, concurrency & security pen tests
npm run typecheck # TypeScript strict check
npm run lint:rules# ESLint validation for firestore.rules
npm run build     # Production Vite bundle
```

## Notes & Limits
- **Local wall-clock times**: All times are local; built for friend groups in the same city.
- **Default theme**: Controlled by `DEFAULT_THEME` in `src/lib/storage.ts` (`'chai'` or `'truck'`), switchable live on the website or via `?theme=chai|truck`.
