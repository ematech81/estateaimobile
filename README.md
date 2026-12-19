# EstateAI — Mobile

Expo (React Native) app for EstateAI. Same REST API as `../web` and `../admin`.

## Run it

```bash
cd mobile
npm install
cp .env.example .env      # Windows: copy .env.example .env — then set EXPO_PUBLIC_API_URL
npm start                 # then press "a" (Android) / "i" (iOS) / scan the QR code
```

**`EXPO_PUBLIC_API_URL` matters.** A phone can't reach `localhost` on your
computer, so point it at your machine's LAN IP (`http://192.168.1.20:4000/api`)
or `http://10.0.2.2:4000/api` for the Android emulator. The API must be
running (`cd ../api && npm run dev`).

## Commands

```bash
npm start          # dev server
npm run typecheck  # tsc --noEmit
npx expo-doctor    # dependency/config health check
```

## Structure

```
src/app/            routes (expo-router — every file here is a screen)
  index.tsx         entry gate: decides (tabs) vs (auth) after the keystore read
  (auth)/           login, register, verify-email
  (tabs)/           search, dashboard, new (centre action), performance, account
  property/[id]     property detail + contact reveal
  listing/new       AI-assisted / manual listing creation
  agent/            profile, settings, upgrade, analytics (pushed screens)
src/components/     shared UI (PropertyCard, Button, Field, Banner, Card,
                    MetricCard/Skeleton, Toast, AuthField, charts/)
src/context/        AuthContext (session, 401 handling)
src/lib/            api client, token storage, visitor id, formatting,
                    form constants, plans, profile completion
src/types/          canonical property types (mirrors api/src/models/Property.ts)
src/theme.ts        brand colours from web/tailwind.config.ts
```

## What's built

- Sign in / register / verify email (ports of the web screens, hero artwork
  included).
- Public search, ported from `web/src/app/page.tsx`: hero AI-search box,
  Location / Price Range / Property Type filter sheets, results heading and
  count, and the always-on "Become an Agent / List Property" CTA.
- Dashboard tab (`(tabs)/dashboard`) — port of `/agent/dashboard`: active
  listings + 30-day views metrics, profile-completion card, listing cards
  with the same status language, withdraw/republish.
- Stats tab (`(tabs)/performance`) — combines `/agent/performance` and
  `/agent/analytics`: 7/30/90-day range, four visitor metrics, tap-to-read
  views bar chart, per-listing breakdown, the "how these are counted" notes,
  listing-status breakdown and the monthly listings line chart.
- Account tab — identity, plan/verification badges, profile completion, and
  links to Profile, Verify email, Analytics, Upgrade and Settings.
- Profile, Settings (email preference switch, change password, typed
  confirmation delete-account) and Upgrade (KoraPay checkout opened in the
  system browser, then a delayed profile refresh).
- AI-assisted listing creation — paste a description, the API structures it,
  the agent reviews and publishes. Manual entry is the fallback.

## Mobile-specific UX

- Bottom tab bar with a raised centre "new listing" action — one-thumb reach
  for the most common task.
- Toast feedback for saves/withdrawals instead of blocking alerts (native
  `Alert` is reserved for destructive confirmation).
- Pulsing skeletons while data loads, keeping page structure in place.
- Charts are touch-driven (tap a bar or point to read its value) with the
  same "view as table" fallback as web.
- Pull-to-refresh on search, dashboard and stats.
- Safe-area aware layouts throughout; token in the OS keystore; automatic
  sign-out on a 401.


## Deliberately not built yet

- **International listings** — the Search and New Listing tabs show a
  "Coming soon" state. No data source, and no non-Nigerian agent onboarding.
- **Photo upload on mobile** — `expo-image-picker` is installed but the
  uploader isn't wired to Cloudinary yet; listings created on mobile publish
  with no photos until it is. Use the web dashboard meanwhile.
- **Email verification in-app** — the post-registration code screen is built
  (`(auth)/verify-email`), but delivery depends on the API's Brevo keys being
  configured; a "Skip for now" link and a dashboard banner cover the gap.
- **Password reset on mobile** — the "Forgot password?" link on login explains
  that it's web-only for now; there's no reset screen in this app.
- **Map / coordinates** — the API schema supports `location.coordinates`, the
  web form and this app don't collect them yet.

## Conventions worth knowing

- The JWT is stored with `expo-secure-store` (OS keystore), never
  AsyncStorage. See `src/lib/tokenStorage.ts`.
- A 401 on an authenticated request signs the user out via
  `setUnauthorizedHandler`; a network failure never does.
- Expo SDK 58. Read https://docs.expo.dev/versions/v58.0.0/ before using an
  Expo API — see `AGENTS.md`.
