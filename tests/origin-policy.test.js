import test from 'node:test';
import assert from 'node:assert/strict';

import {
  CANONICAL_BETA_ORIGIN,
  RENDER_INFRASTRUCTURE_ORIGIN,
  createAuthRedirectUrl,
  createTrustedAppUrl,
  getSafeRelativeAppPath,
  getTrustedAppOrigin,
  isCanonicalBetaOrigin,
  isLocalDevelopmentOrigin,
  isRenderInfrastructureOrigin,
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
  assert.equal(isRenderInfrastructureOrigin('https://gfx-studio.onrender.com/?view=gateway'), true);
  assert.equal(isLocalDevelopmentOrigin('http://localhost:8000/?view=gateway'), true);
  assert.equal(isLocalDevelopmentOrigin('http://127.0.0.1:9000/?view=gateway'), true);
  assert.equal(isLocalDevelopmentOrigin(RENDER_INFRASTRUCTURE_ORIGIN), false);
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

test('trusted app origin preserves Render infrastructure when canonical origin is not configured', () => {
  const origin = getTrustedAppOrigin('https://gfx-studio.onrender.com/?view=designer', {
    publicAppBaseUrl: 'not a url'
  });

  assert.equal(origin, RENDER_INFRASTRUCTURE_ORIGIN);
});

test('trusted app origin does not trust unknown hosted origins or silently choose production without explicit config', () => {
  const origin = getTrustedAppOrigin('https://preview.example.dev/?view=designer', {
    publicAppBaseUrl: 'not a url'
  });

  assert.equal(origin, RENDER_INFRASTRUCTURE_ORIGIN);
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

test('trusted app URL falls back safely for malformed current URLs', () => {
  assert.equal(createTrustedAppUrl('not a url', {}), `${RENDER_INFRASTRUCTURE_ORIGIN}/`);
  assert.equal(getSafeRelativeAppPath('not a url', '/'), '/');
});
