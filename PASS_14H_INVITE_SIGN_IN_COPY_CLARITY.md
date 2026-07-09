# Pass 14H - Invite Sign-In Copy Clarity

## Summary

Pass 14H clarifies the private-preview auth gate copy after hosted Request Access notification smoke.

The behavior remains unchanged:

- Magic Link sign-in still authenticates identity through Supabase.
- Invite authorization still happens after sign-in.
- Non-invited signed-in users are still blocked with `Invite required.`
- Request Access backend behavior and Resend notifications are unchanged.
- Project persistence and Output are unchanged.

## Copy Changes

Sign-in helper:

```text
Already invited? Enter your invited email to receive a magic link.
```

Magic-link success:

```text
Magic link sent. If this email is invited, the link will open GFX Studio. If not, request access below.
```

Request Access helper remains:

```text
Not invited yet? Request access and Adam will review it manually.
```

Invite-required blocked state:

```text
This email is signed in but is not on the GFX Studio private-preview invite list. Sign out and request access, or use an invited email.
```

The blocked state no longer mentions Project persistence because persistence status is unrelated to invite authorization.

## Security Boundary

This pass does not pre-check whether an email is invited before sending a magic link. That would need a separate non-enumerating design. The current copy stays generic and does not reveal invite status before sign-in.

## Smoke Steps

1. Open hosted auth gate while signed out.
2. Confirm the sign-in helper starts with `Already invited?`.
3. Submit the Magic Link form.
4. Confirm the success message says `If this email is invited`.
5. Confirm the Request Access form remains below sign-in.
6. Sign in with a non-invited email if available.
7. Confirm the blocked state explains signed-in-but-not-invited and still shows `Invite required.`
8. Confirm Output remains chrome-free and does not show auth gate copy.

## Non-Goals

- No auth security behavior changes.
- No Supabase auth changes.
- No Request Access backend changes.
- No Resend notification changes.
- No Project persistence changes.
- No Output changes.
- No Pass 15 work.
