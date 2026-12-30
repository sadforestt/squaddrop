# SquadDrop

Unofficial app for finding Fortnite teammates. Expo SDK 58, TypeScript, Expo Router. UI in German, mock data only.

## Start

```bash
npm install
npx expo start
```

Scan the QR code with Expo Go (Android) or the camera app (iPhone). Phone and computer must share a Wi-Fi network.
If they can't reach each other: `npx expo start --tunnel`. After odd cache errors: `npx expo start --clear`.

Checks: `npm run typecheck` and `npm run lint`.

## Structure

- `src/app` routes: tabs (`index`, `anfragen`, `chat`, `profil`) and `chat/[id]`
- `src/components` swipe deck, filter sheet, modal, shared UI
- `src/domain` types and filter logic
- `src/data` repository interface, mock implementation, mock data
- `src/state` reducer and React context

## Adding Supabase

Implement `SquadRepository` (`src/data/repository.ts`) and export it from `src/data/index.ts`.
Incoming requests, acceptances and messages from other people also need a Realtime subscription that dispatches into the reducer.
Keep `epic_name` out of the public player table and return it only for matched pairs (row level security).
