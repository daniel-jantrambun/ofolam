# 0002. Sign in without cookies

- Status: Accepted
- Date: before October 2026 (recorded 2026-12-27)

## Context

On iOS, an installed PWA opens the Strava sign-in in an in-app browser that does not share its storage with
the PWA. A session cookie set there never reaches the app.

## Decision

The PWA generates a random `state` and keeps it. The OAuth callback attaches the session token to that
`state` in D1, and the PWA claims it with `POST /api/auth/claim`, on load and when it returns to the
foreground. The session is then sent as a bearer token.

## Consequences

- Sign-in works in the installed app on iOS.
- A claim works once, and the callback must arrive within 10 minutes of the start.
- The session token lives in localStorage, so a script injected in the page could read it.
- Any change to this flow must be tested on a real iPhone, with the app installed.
