import test from 'node:test';
import assert from 'node:assert/strict';

import {
  CANONICAL_BETA_ORIGIN,
  PLANNED_DEKORUM_ORIGIN,
  RENDER_INFRASTRUCTURE_ORIGIN,
  createAuthRedirectUrl,
  createTrustedAppUrl,
  getConfiguredPublicAppOrigin,
  getExactOrigin,
  getSafeRelativeAppPath,
  getSupportedApplicationOrigin,
  getTrustedAppOrigin,
  isCanonicalBetaOrigin,
  isLocalDevelopmentOrigin,
  isPlannedDekorumOrigin,
  isRenderInfrastructureOrigin,
  isSupportedApplicationOrigin,
  normalizeOrigin
} from '../origin-policy.js';

test('origin policy normalizes only HTTP origins', () => {
  assert.equal(normalizeOrigin('https://gfxstudio.mixup.live/some/path'), CANONICAL_BETA_ORIGIN);
  assert.equal(normalizeOrigin('http://localhost:5173/?view=designer'), 'http://localhost:5173');
  assert.equal(normalizeOrigin('javascript:alert(1)'), '');
  assert.equal(normalizeOrigin('not a url'), '');
});

test('origin policy classifies canonical Render and local origins', () => {
  assert.equal(isCanonicalBetaOrigin('https://gfxstudio.mixup.live/?view=gateway'), true);
  assert.equal(isPlannedDekorumOrigin('https://dekorum.mixup.live/?view=gateway'), true);
  assert.equal(isRenderInfrastructureOrigin('https://gfx-studio.onrender.com/?view=gateway'), true);
  assert.equal(isLocalDevelopmentOrigin('http://localhost:8000/?view=gateway'), true);
  assert.equal(isLocalDevelopmentOrigin('http://127.0.0.1:9000/?view=gateway'), true);
  assert.equal(isLocalDevelopmentOrigin(RENDER_INFRASTRUCTURE_ORIGIN), false);
});

test('supported application origins require exact approved hosts and HTTPS for production', () => {
  for (const origin of [
    CANONICAL_BETA_ORIGIN,
    PLANNED_DEKORUM_ORIGIN,
    RENDER_INFRASTRUCTURE_ORIGIN,
    'http://localhost:8000',
    'http://127.0.0.1:9000',
    'http://[::1]:8000'
  ]) {
    assert.equal(isSupportedApplicationOrigin(origin), true, origin);
    assert.equal(getSupportedApplicationOrigin(origin), origin, origin);
  }

  for (const origin of [
    'https://dekorum.mixup.live.example.com',
    'https://gfxstudio.mixup.live.example.com',
    'https://dekorum-mixup.live',
    'https://gfxstudio-mixup.live',
    'http://dekorum.mixup.live',
    'http://gfxstudio.mixup.live',
    'https://evil.example'
  ]) {
    assert.equal(isSupportedApplicationOrigin(origin), false, origin);
    assert.equal(getSupportedApplicationOrigin(origin), '', origin);
  }
});

test('configured public base rejects non-origin URL components and malformed values', () => {
  for (const value of [
    `${PLANNED_DEKORUM_ORIGIN}/path`,
    `${PLANNED_DEKORUM_ORIGIN}/?query=1`,
    `${PLANNED_DEKORUM_ORIGIN}/#fragment`,
    'https://user:password@dekorum.mixup.live',
    'not a url'
  ]) {
    assert.equal(getExactOrigin(value), '', value);
    assert.equal(getConfiguredPublicAppOrigin({ publicAppBaseUrl: value }), '', value);
  }
  assert.equal(getConfiguredPublicAppOrigin({ publicAppBaseUrl: CANONICAL_BETA_ORIGIN }), CANONICAL_BETA_ORIGIN);
  assert.equal(getConfiguredPublicAppOrigin({ publicAppBaseUrl: PLANNED_DEKORUM_ORIGIN }), PLANNED_DEKORUM_ORIGIN);
});

test('trusted app origin keeps local development on the active local origin', () => {
  const origin = getTrustedAppOrigin('http://localhost:9000/?view=designer', {
    publicAppBaseUrl: CANONICAL_BETA_ORIGIN
  });

  assert.equal(origin, 'http://localhost:9000');
});

test('trusted app origin uses configured canonical origin for hosted infrastructure', () => {
  const origin = getTrustedAppOrigin('https://gfx-studio.onrender.com/?view=designer', {
    publicAppBaseUrl: CANONICAL_BETA_ORIGIN
  });

  assert.equal(origin, CANONICAL_BETA_ORIGIN);
});

test('trusted app origin uses the planned origin only when explicitly configured', () => {
  const origin = getTrustedAppOrigin('https://gfx-studio.onrender.com/?view=designer', {
    publicAppBaseUrl: PLANNED_DEKORUM_ORIGIN
  });

  assert.equal(origin, PLANNED_DEKORUM_ORIGIN);
});

test('trusted app origin rejects explicitly invalid configuration without fallback', () => {
  const origin = getTrustedAppOrigin('https://gfx-studio.onrender.com/?view=designer', {
    publicAppBaseUrl: 'not a url'
  });

  assert.equal(origin, '');
});

test('trusted app origin preserves supported incoming hosts when no base is configured', () => {
  assert.equal(getTrustedAppOrigin(`${CANONICAL_BETA_ORIGIN}/?view=designer`, {}), CANONICAL_BETA_ORIGIN);
  assert.equal(getTrustedAppOrigin(`${PLANNED_DEKORUM_ORIGIN}/?view=designer`, {}), PLANNED_DEKORUM_ORIGIN);
  assert.equal(getTrustedAppOrigin(`${RENDER_INFRASTRUCTURE_ORIGIN}/?view=designer`, {}), RENDER_INFRASTRUCTURE_ORIGIN);
});

test('trusted app origin denies unknown hosted origins without a configured base', () => {
  const origin = getTrustedAppOrigin('https://preview.example.dev/?view=designer', {
    // No authoritative base was supplied.
  });

  assert.equal(origin, '');
});

test('auth redirect keeps relative app path and strips token fragments', () => {
  const redirect = createAuthRedirectUrl(
    'https://gfx-studio.onrender.com/?view=designer&session=preview#access_token=fake-token&refresh_token=fake-refresh',
    { publicAppBaseUrl: CANONICAL_BETA_ORIGIN }
  );

  assert.equal(redirect, 'https://gfxstudio.mixup.live/?view=designer&session=preview');
  assert.equal(redirect.includes('fake-token'), false);
  assert.equal(redirect.includes('refresh_token'), false);
});

test('auth redirect ignores untrusted external return parameters', () => {
  const redirect = createAuthRedirectUrl(
    'https://gfx-studio.onrender.com/?view=gateway&returnTo=https%3A%2F%2Fevil.example%2Fsteal',
    { publicAppBaseUrl: CANONICAL_BETA_ORIGIN }
  );

  assert.equal(new URL(redirect).origin, CANONICAL_BETA_ORIGIN);
  assert.equal(new URL(redirect).searchParams.has('returnTo'), false);
  assert.equal(redirect.startsWith('https://evil.example'), false);
});

test('auth redirect uses the planned configured base without transferring fragments', () => {
  const redirect = createAuthRedirectUrl(
    `${CANONICAL_BETA_ORIGIN}/?view=operator&session=existing#access_token=private`,
    { publicAppBaseUrl: PLANNED_DEKORUM_ORIGIN }
  );

  assert.equal(redirect, `${PLANNED_DEKORUM_ORIGIN}/?view=operator&session=existing`);
  assert.equal(redirect.includes('access_token'), false);
});

test('trusted app URL fails closed for malformed current URLs', () => {
  assert.equal(createTrustedAppUrl('not a url', {}), '');
  assert.equal(getSafeRelativeAppPath('not a url', '/'), '/');
});
