# 0004. Never store the provider's athlete id

- Status: Accepted
- Date: 2026-10-14 (recorded 2026-12-27)

## Context

Athletes were stored under their Strava id, with their first name. Anyone reading the database could tell
who they were. Hashing the id is not enough: Strava ids are small sequential integers, easy to brute-force.

## Decision

Athletes are keyed by an HMAC-SHA256 of `provider:id` under a secret, `ATHLETE_ID_KEY` (`athleteKey` in
`worker/crypto.ts`). The first name is no longer stored.

## Consequences

- D1 and KV keys cannot be linked to a Strava profile without the secret.
- `ATHLETE_ID_KEY` can never change: every athlete would be lost.
- SQLite cannot compute the HMAC, so migration 0006 emptied the tables. Athletes had to sign in again and
  lost their saved templates.
