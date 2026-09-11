import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';

import { renderAuthConfigurationStateMarkup } from '../auth-bootstrap.js';
import { createDesignerStarterGraphic } from '../designer-starter-presets.js';
import { getShowExportFileName } from '../gateway-show-model.js';
import {
  exportProjectFromSession,
  importProjectToSessionSeed,
  PROJECT_EXPORT_FILE_EXTENSION,
  PROJECT_EXPORT_FORMAT_VERSION,
  serializeProject
} from '../project-io.js';
import { getViewLinks } from '../router.js';
import {
  CANONICAL_BETA_ORIGIN,
  PLANNED_DEKORUM_ORIGIN
} from '../origin-policy.js';
import { createDefaultSession, DEFAULT_PROJECT_NAME } from '../session-model.js';
import { getSessionStorageKey, getTemporarySessionStorageKey } from '../session-store.js';
import { createAccessRequestNotificationPayload } from '../supabase-config.js';
import { getProjectExportFileName } from '../view-controller.js';
import { mountDesignerView, mountGatewayView, mountOperatorView, mountOutputView } from '../views.js';

test('Home Designer and Operator mount the Dekorum identity without stale visible branding', () => {
  const roots = [createMarkupRoot(), createMarkupRoot(), createMarkupRoot()];
  mountGatewayView(roots[0]);
  mountDesignerView(roots[1], { showDevelopmentDebug: true });
  mountOperatorView(roots[2], { showDevelopmentDebug: true });

  for (const root of roots) {
    assert.match(root.innerHTML, />Dekorum</);
    assert.doesNotMatch(root.innerHTML, /GFX Studio/);
  }
  assert.match(roots[1].innerHTML, />Designer</);
  assert.match(roots[2].innerHTML, />Operator</);
  assert.match(roots[1].innerHTML, />Home<\/a>[\s\S]*>Design<\/a>[\s\S]*>Operate<\/a>[\s\S]*>Output<\/a>/);
});

test('authentication loading sign-in Request Access and denial copy identify Dekorum', () => {
  const appSource = readFileSync(new URL('../app.js', import.meta.url), 'utf8');
  const pendingMarkup = renderAuthConfigurationStateMarkup('pending');
  const unavailableMarkup = renderAuthConfigurationStateMarkup('unavailable');

  assert.match(pendingMarkup, />Dekorum</);
  assert.match(unavailableMarkup, /Dekorum could not confirm its access configuration/);
  assert.match(appSource, /Dekorum Private Preview/);
  assert.match(appSource, /Enter Dekorum/);
  assert.match(appSource, /aria-label="Dekorum workflow"/);
  assert.match(appSource, /the link will open Dekorum/);
  assert.match(appSource, /Dekorum private-preview invite list/);
  assert.match(appSource, /Request access/);
  assert.doesNotMatch(appSource, /GFX Studio/);
});

test('browser title and current application source use Dekorum display identity', () => {
  const indexSource = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  const visibleSourceFiles = [
    '../index.html',
    '../app.js',
    '../auth-bootstrap.js',
    '../views.js',
    '../session-model.js',
    '../designer-starter-presets.js',
    '../supabase-config.js',
    '../server.js'
  ];

  assert.match(indexSource, /<title>Dekorum<\/title>/);
  for (const file of visibleSourceFiles) {
    const source = readFileSync(new URL(file, import.meta.url), 'utf8');
    assert.doesNotMatch(source, /GFX Studio/, file);
  }
});

test('default Show graphics starter copy and fallback download labels use Dekorum', () => {
  const session = createDefaultSession('dekorum-defaults');
  const titleCard = createDesignerStarterGraphic('title-card', { id: 'dekorum-title-card' });

  assert.equal(DEFAULT_PROJECT_NAME, 'Dekorum Demo');
  assert.equal(session.meta.projectName, 'Dekorum Demo');
  assert.equal(session.graphics[0].layers[0].text, 'Dekorum');
  assert.match(JSON.stringify(titleCard), /Tonight on Dekorum/);
  assert.equal(getProjectExportFileName({ meta: { projectName: '' } }), 'dekorum-demo.gfxproject.json');
  assert.equal(getShowExportFileName(''), 'dekorum-demo.gfxproject.json');
  assert.equal(getProjectExportFileName(session), 'dekorum-demo.gfxproject.json');
});

test('app-owned access-request notification copy changes without altering configured transport identity', () => {
  const payload = createAccessRequestNotificationPayload(
    { email: 'requester@example.com' },
    { timestamp: '2026-09-11T12:00:00.000Z', environment: 'test', origin: 'https://gfxstudio.mixup.live' },
    {
      ACCESS_REQUEST_NOTIFY_FROM: 'GFX Studio <notifications@mixup.live>',
      ACCESS_REQUEST_NOTIFY_TO: 'beta@mixup.live'
    }
  );

  assert.equal(payload.subject, 'New Dekorum access request');
  assert.match(payload.text, /^New Dekorum access request/m);
  assert.equal(payload.from, 'GFX Studio <notifications@mixup.live>');
  assert.deepEqual(payload.to, ['beta@mixup.live']);
  assert.match(payload.text, /Request origin: https:\/\/gfxstudio\.mixup\.live/);
});

test('Output retains a brand-free Program-only render root under the Dekorum document title', () => {
  const root = createMarkupRoot();
  mountOutputView(root);

  assert.match(root.innerHTML, /data-output-root/);
  assert.match(root.innerHTML, /data-surface-section="output-program"/);
  assert.doesNotMatch(root.innerHTML, /Dekorum|GFX Studio|app-topbar|navigation|Account|Diagnostics/);
});

test('legacy Project content imports unchanged while stable compatibility identifiers remain intact', () => {
  const legacySession = createDefaultSession('legacy-gfx-identity');
  legacySession.meta.projectName = 'GFX Studio Demo';
  legacySession.graphics[0].layers[0].text = 'GFX Studio';
  const exported = exportProjectFromSession(legacySession);
  const imported = importProjectToSessionSeed(serializeProject(exported));
  const links = getViewLinks(
    'legacy-gfx-identity',
    'https://gfx-studio.onrender.com/?view=gateway',
    { publicAppBaseUrl: 'https://gfxstudio.mixup.live' }
  );

  assert.equal(imported.ok, true);
  assert.equal(imported.project.name, 'GFX Studio Demo');
  assert.equal(imported.sessionSeed.graphics[0].layers[0].text, 'GFX Studio');
  assert.equal(PROJECT_EXPORT_FORMAT_VERSION, 1);
  assert.equal(PROJECT_EXPORT_FILE_EXTENSION, '.gfxproject.json');
  assert.equal(getSessionStorageKey('legacy'), 'gfxStudio:graphics-session:legacy');
  assert.equal(getTemporarySessionStorageKey('legacy'), 'gfxStudio:temporary-session:legacy');
  assert.equal(new URL(links.gateway).origin, 'https://gfxstudio.mixup.live');
  assert.equal(new URL(links.output).origin, 'https://gfxstudio.mixup.live');

  const packageJson = JSON.parse(readFileSync(new URL('../package.json', import.meta.url), 'utf8'));
  const serverSource = readFileSync(new URL('../server.js', import.meta.url), 'utf8');
  const configSource = readFileSync(new URL('../supabase-config.js', import.meta.url), 'utf8');
  assert.equal(packageJson.name, 'gfx-studio');
  assert.match(serverSource, /\/api\/sessions/);
  assert.match(serverSource, /\/api\/projects/);
  assert.match(serverSource, /\/api\/admin\/invite-funnel/);
  assert.match(configSource, /beta_invites/);
  assert.match(configSource, /SUPABASE_URL/);
  assert.match(configSource, /ACCESS_REQUEST_NOTIFY_FROM/);
});

test('current and planned hosts generate stable surface URLs without rewriting session or Project identity', () => {
  const sessionId = 'existing-source-01';
  const projectId = 'account-project-01';

  for (const publicAppBaseUrl of [CANONICAL_BETA_ORIGIN, PLANNED_DEKORUM_ORIGIN]) {
    const links = getViewLinks(
      sessionId,
      `${CANONICAL_BETA_ORIGIN}/?view=gateway&session=${sessionId}&reset=1`,
      { publicAppBaseUrl }
    );

    for (const [view, href] of Object.entries(links)) {
      const url = new URL(href);
      assert.equal(url.origin, publicAppBaseUrl, `${publicAppBaseUrl} ${view}`);
      assert.equal(url.searchParams.get('view'), view);
      assert.equal(url.searchParams.get('session'), sessionId);
      assert.equal(url.searchParams.has('reset'), false);
    }
  }

  const session = createDefaultSession(sessionId);
  session.meta.persistedProjectId = projectId;
  const exported = exportProjectFromSession(session);
  assert.equal(session.id, sessionId);
  assert.equal(session.meta.persistedProjectId, projectId);
  assert.equal(exported.schemaVersion, PROJECT_EXPORT_FORMAT_VERSION);
  assert.equal(PROJECT_EXPORT_FORMAT_VERSION, 1);
  assert.equal(PROJECT_EXPORT_FILE_EXTENSION, '.gfxproject.json');
  assert.equal(getSessionStorageKey(sessionId), `gfxStudio:graphics-session:${sessionId}`);
  assert.equal(getTemporarySessionStorageKey(sessionId), `gfxStudio:temporary-session:${sessionId}`);
});

function createMarkupRoot() {
  return {
    innerHTML: '',
    querySelector() {
      return null;
    }
  };
}
