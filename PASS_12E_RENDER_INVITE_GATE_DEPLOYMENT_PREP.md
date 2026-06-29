# Pass 12E - Render Invite Gate Deployment Prep

## Summary

This pass prepares the documentation checklist for enabling invite-gated Supabase auth on the Render staging app.

Local invite-gated Supabase smoke passed. The next deployment step is to configure Render with auth-required env vars, verify the invite gate on the hosted app, and keep Project persistence disabled.

This is deployment prep only. It does not implement auth changes, persistence, storage, landing-page copy, or Render configuration.

## Required Render Environment Variables

Set these in the Render service environment when enabling invite-gated staging:

- `AUTH_REQUIRED=true`
- `BETA_INVITE_REQUIRED=true`
- `SUPABASE_URL`
- `SUPABASE_PUBLISHABLE_KEY`
- `SUPABASE_SECRET_KEY`

`SUPABASE_SECRET_KEY` must be the server-only Service Role key. It must never be exposed to browser code, `/api/auth/config`, screenshots, docs, logs, or final reports.

Do not commit a real `.env` file. Do not paste real key values into GitHub, Render comments, docs, tests, screenshots, or issue text.

## Supabase Invite Table Access

`beta_invites` must remain server-checked only.

Required narrow service-role access for invite checks and Request Access inserts:

```sql
grant usage on schema public to service_role;
grant select, insert on table public.beta_invites to service_role;
```

Do not grant `beta_invites` read access to `anon` or `authenticated`.

## Product Boundaries

- Public preview remains session-local and export-to-keep.
- `.gfxproject.json` export remains the durable keep-work path.
- Project persistence must remain disabled.
- Auth and invite gating control app entry; they do not imply saved account Projects.
- Landing CTA copy should change separately to `Request Invite` or other invite-only language before wider tester traffic is sent to the gated Render app.

## Render Smoke Checklist

After configuring Render env vars and deploying the invite-gated branch:

- [ ] `/api/health` returns ok.
- [ ] `/api/auth/config` returns `authConfigured: true`.
- [ ] `/api/auth/config` returns `authRequired: true`.
- [ ] `/api/auth/config` returns `betaInviteRequired: true`.
- [ ] `/api/auth/config` does not include `SUPABASE_SECRET_KEY`.
- [ ] Unauthenticated app route shows invite/auth shell.
- [ ] Invited tester can request a magic link.
- [ ] Callback returns to Render URL.
- [ ] Invited tester reaches Home/Gateway.
- [ ] Non-invited tester is blocked if available.
- [ ] `/api/beta-invites/check` without bearer token returns `401`.
- [ ] `/api/projects` remains disabled.
- [ ] Designer shows sign-out controls.
- [ ] Operator shows sign-out controls.
- [ ] Output remains chrome-free.
- [ ] Home -> Output works.
- [ ] Designer -> Output works.
- [ ] Operator -> Output works.
- [ ] Program graphic appears in Output.
- [ ] `.gfxproject.json` export still works.

## Notes

Supabase `/otp` may rate-limit repeated magic-link attempts during smoke. Treat that as a tester/setup caveat, not an app failure.

Do not start Project persistence work from this pass. A separate persistence pass must validate ownership, RLS, disabled-route boundaries, and export-to-keep language before account-owned Project storage is enabled.
