# 0003. Put Strava behind a provider interface

- Status: Accepted
- Date: 2026-10-03 (recorded 2026-12-27)

## Context

Strava is the only source of activities today. Others, such as Garmin, may follow.

## Decision

Sign-in and activities go through the `Provider` interface (`worker/providers/types.ts`). A provider only
knows its own API; tokens, sessions and cache are shared. Athletes are identified by `(provider, id)`.

## Consequences

- Adding a provider means one implementation and one entry in `worker/providers/index.ts`.
- Every table and cache key about an athlete includes the provider.
- Provider data is converted to the common `Activity` type before leaving the provider.
