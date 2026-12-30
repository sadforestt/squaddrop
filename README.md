# SquadDrop

Unofficial app for finding Fortnite teammates. Expo SDK 58, TypeScript, Expo Router. UI in German. Runs on Supabase, or on demo data when no keys are set.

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
- `src/data` repository interface with a Supabase and a demo implementation
- `src/state` reducer and React context
- `supabase/migrations` database schema, access rules, functions

## Supabase setup

1. Create a project at https://supabase.com/dashboard.
2. Authentication, Sign In / Providers: turn on "Allow anonymous sign-ins".
3. SQL Editor: run every file in `supabase/migrations` once, in order of their names.
   (Or with the CLI: `npx supabase login`, `npx supabase link`, `npx supabase db push`.)
4. `cp .env.example .env.local`, then fill in the project URL and the **publishable** key. Never the secret key.
5. Restart with `npx expo start --clear`.

To try it alone, use two clients: your phone and a browser (`w` in the Expo terminal).

### How it works

- Every install signs in anonymously. Removing the app loses the account.
- The app only calls SQL functions, never tables. Row level security lets a user read their own requests, matches and messages, which Realtime needs.
- Epic names live in `player_epic_names`, which clients can't read. They are returned only with a match.
- An accepted meetup reserves the time for both players. The database rejects overlapping ones, and their other chats are paused while it runs. Matches see when the other person is busy, never with whom.
- Realtime events trigger a fresh `get_snapshot()`.
- Reports land in the `reports` table. Look at them in the dashboard. Blocked chats keep their messages (`matches.closed_at`).

Local backend for development (needs Docker): `npx supabase start`.
