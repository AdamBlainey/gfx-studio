import { createGraphicsActions } from './graphics-actions.js';
import { createAnonymousReopenTelemetry } from './anonymous-reopen-telemetry.js';
import {
  getAuthorityDiagnostics,
  initializeAuthorityDiagnostics,
  isLoopbackHostname
} from './authority-diagnostics.js';
import {
  renderAuthConfigurationStateMarkup,
  runAuthBootstrap
} from './auth-bootstrap.js';
import { createAuthRedirectUrl } from './origin-policy.js';
import { createProjectApiClient } from './project-api-client.js';
import {
  buildViewUrl,
  getRoute,
  getRouteFromUrl,
  normalizeAuthenticatedAuthoringRoute,
  removeResetParam,
  shouldHandleInternalNavigationEvent
} from './router.js';
import {
  SESSION_AUTHORITY_MODES,
  createSessionStore,
  getSessionAuthorityMode
} from './session-store.js';
import {
  checkBetaInviteStatus,
  checkDisabledProjectPersistence,
  createBrowserSupabaseClient,
  getAccessToken,
  getAuthConfig,
  getCurrentSession,
  requestBetaInviteAccess,
  requestMagicLink,
  signOut
} from './supabase-client.js';
import { createViewController, renderAuthenticatedAccountMenu } from './view-controller.js';

const root = document.getElementById('appRoot');
const authorityDiagnostics = initializeAuthorityDiagnostics();
const anonymousReopenTelemetry = createAnonymousReopenTelemetry();
let route = null;
let store = null;
let actions = null;
let viewController = null;
let authenticatedAppContext = null;
let appSurfaceStarted = false;

bootApp();

async function bootApp(options = {}) {
  return runAuthBootstrap({
    isPublicOutput: isCurrentRoutePublicOutput(),
    loadConfig: ({ signal }) => getAuthConfig(globalThis.fetch, {
      signal,
      force: options.forceAuthConfig === true
    }),
    onPending: renderAuthConfigurationPending,
    onUnavailable: renderAuthConfigurationUnavailable,
    onPublicOutput: () => startPublicPreviewApp(),
    onAuthRequired: (authConfig) => renderAuthGate(authConfig),
    onPublicAuthoring: () => startPublicPreviewApp()
  });
}

async function startPublicPreviewApp(options = {}) {
  stopPublicPreviewApp();
  authenticatedAppContext = options.authenticatedAppContext || null;
  authorityDiagnostics.record('application_surface_start', {
    authenticated: Boolean(authenticatedAppContext?.user),
    appContextExists: Boolean(authenticatedAppContext),
    onSignOutExists: typeof authenticatedAppContext?.onSignOut === 'function'
  });
  route = getRoute();
  route = enforceAuthenticatedAuthoringRoute(route, { startup: true });
  const authorityMode = getSessionAuthorityMode(
    route.view,
    Boolean(authenticatedAppContext?.projectApi && isPersistedAuthoringRoute(route))
  );
  store = createSessionStore(route.sessionId, {
    authorityMode,
    deferRemoteHydration: true
  });
  let sessionRestoreComplete = true;
  let persistedAuthoringReady = false;
  if (authenticatedAppContext?.projectApi) {
    authenticatedAppContext.isSessionRestorePending = () => !sessionRestoreComplete;
    authenticatedAppContext.isPersistedAuthoringReady = () => persistedAuthoringReady;
    authenticatedAppContext.markPersistedAuthoringReady = () => {
      persistedAuthoringReady = true;
    };
    authenticatedAppContext.clearPersistedAuthoringReady = () => {
      persistedAuthoringReady = false;
    };
  }
  if (route.reset) {
    if (isLoopbackHostname(window.location)) await store.resetSession();
    window.history.replaceState({}, '', removeResetParam());
  }

  if (authorityMode !== SESSION_AUTHORITY_MODES.authenticatedProject) {
    const reconciled = await store.startRemoteSync();
    if (!reconciled) {
      renderSessionStartupUnavailable();
      return false;
    }
  }

  actions = createGraphicsActions(store);
  viewController = createRouteController(route);
  appSurfaceStarted = true;

  document.body.className = `view-${route.view}`;

  store.subscribe((session) => {
    viewController.render(session);
    renderAuthenticatedAppControls();
  });

  viewController.render(store.getState());
  renderAuthenticatedAppControls();
  syncAnonymousReopenTelemetry();
  authorityDiagnostics.record('authoring_interactive', {
    authorityMode,
    authenticated: Boolean(authenticatedAppContext?.user),
    authoringInteractive: route.view !== 'output'
      && (authorityMode === SESSION_AUTHORITY_MODES.publicTemporary
        || route.view === 'gateway'
        || authenticatedAppContext?.isPersistedAuthoringReady?.() === true)
  });

  if (authenticatedAppContext?.projectApi && typeof store.whenHydrated === 'function') {
    store.whenHydrated().finally(() => {
      sessionRestoreComplete = true;
      viewController?.render(store.getState());
      renderAuthenticatedAppControls();
    });
  }

  root.addEventListener('click', handleInternalNavigation);
  window.addEventListener('popstate', handlePopState);
  return true;
}

function renderSessionStartupUnavailable() {
  document.body.className = 'view-auth';
  root.innerHTML = `
    <main class="auth-shell" data-session-startup-unavailable>
      <section class="auth-card">
        <div class="brand">Dekorum</div>
        <div class="surface-label">Session unavailable</div>
        <h1>Studio could not start</h1>
        <p class="auth-note">The local session authority could not be reconciled. Reload to try again.</p>
      </section>
    </main>
  `;
}

function stopPublicPreviewApp() {
  anonymousReopenTelemetry.hide();
  if (appSurfaceStarted) {
    viewController?.destroy?.();
    root.removeEventListener('click', handleInternalNavigation);
    window.removeEventListener('popstate', handlePopState);
  }
  store?.destroy?.();
  route = null;
  store = null;
  actions = null;
  viewController = null;
  appSurfaceStarted = false;
}

function renderAuthConfigurationPending() {
  stopPublicPreviewApp();
  document.body.className = 'view-auth';
  root.innerHTML = renderAuthConfigurationStateMarkup('pending');
}

function renderAuthConfigurationUnavailable() {
  stopPublicPreviewApp();
  document.body.className = 'view-auth';
  root.innerHTML = renderAuthConfigurationStateMarkup('unavailable');
  root.querySelector('[data-auth-config-retry]')?.addEventListener('click', async (event) => {
    event.currentTarget.disabled = true;
    await bootApp({ forceAuthConfig: true });
  }, { once: true });
}

async function renderAuthGate(authConfig) {
  document.body.className = 'view-auth';
  const configured = authConfig.authConfigured === true;
  let authClient = null;
  let sessionState = { ok: false, session: null, user: null };

  if (configured) {
    try {
      authClient = await createBrowserSupabaseClient(authConfig);
      sessionState = authClient
        ? await getCurrentSession(authClient)
        : sessionState;
    } catch {
      authClient = null;
      sessionState = { ok: false, session: null, user: null };
    }
  }

  if (sessionState.session) {
    await renderAuthenticatedGate(authClient, sessionState, authConfig);
    return;
  }

  renderSignInGate(authConfig, authClient);
}

function renderSignInGate(authConfig, authClient) {
  const configured = authConfig.authConfigured === true && authClient;
  const statusText = configured
    ? 'Already invited? Enter your invited email to receive a magic link.'
    : 'Authentication is required but Supabase is not configured for this environment.';

  root.innerHTML = `
    <main class="auth-shell" data-auth-shell>
      <div class="auth-layout">
        <section class="auth-hero" aria-labelledby="authHeroTitle">
          <div class="brand">Dekorum</div>
          <div class="surface-label">Private Preview</div>
          <h1 id="authHeroTitle">Live graphics for modern streams.</h1>
          <p>Design broadcast graphics, operate them live, and send a clean browser-source output to OBS, Wirecast, vMix, or your encoder.</p>
          <div class="auth-workflow" aria-label="Dekorum workflow">
            <div>
              <strong>Designer</strong>
              <span>create graphics and layouts.</span>
            </div>
            <div>
              <strong>Operator</strong>
              <span>load, preview, take, and clear live graphics.</span>
            </div>
            <div>
              <strong>Output</strong>
              <span>render the Program feed as a clean browser source.</span>
            </div>
          </div>
          <p class="auth-preview-note">This preview is invite-only while the workflow is being tested.</p>
        </section>
        <section class="auth-card">
          <div class="surface-label">Dekorum Private Preview</div>
          <h2>Enter Dekorum</h2>
          <p>${escapeHtml(statusText)}</p>
          <form class="auth-form" data-auth-form>
            <label>
              <span>Email</span>
              <input type="email" autocomplete="email" placeholder="name@example.com" data-auth-email ${configured ? '' : 'disabled'} />
            </label>
            <button class="tool-btn primary" type="submit" data-auth-submit ${configured ? '' : 'disabled'}>Send magic link</button>
          </form>
          <p class="auth-status" data-auth-status role="status" aria-live="polite"></p>
          <div class="auth-request" data-auth-request>
            <p>Not invited yet? Request access and Adam will review it manually.</p>
            <button class="link-btn" type="button" data-auth-request-toggle ${configured ? '' : 'disabled'}>Request access</button>
            <form class="auth-form auth-request-form" data-auth-request-form hidden>
              <label>
                <span>Email</span>
                <input type="email" autocomplete="email" placeholder="name@example.com" data-auth-request-email ${configured ? '' : 'disabled'} />
              </label>
              <label>
                <span>Name <small>optional</small></span>
                <input type="text" autocomplete="name" maxlength="80" data-auth-request-name ${configured ? '' : 'disabled'} />
              </label>
              <label>
                <span>Company, show, or use case <small>optional</small></span>
                <input type="text" maxlength="240" data-auth-request-context ${configured ? '' : 'disabled'} />
              </label>
              <button class="tool-btn secondary" type="submit" data-auth-request-submit ${configured ? '' : 'disabled'}>Send request</button>
              <p class="auth-status" data-auth-request-status role="status" aria-live="polite"></p>
            </form>
          </div>
          <p class="auth-note">Project saving is not enabled yet. Export a <code>.gfxproject.json</code> file to keep work from this preview.</p>
        </section>
      </div>
    </main>
  `;

  if (!configured) return;

  const form = root.querySelector('[data-auth-form]');
  const emailInput = root.querySelector('[data-auth-email]');
  const submitButton = root.querySelector('[data-auth-submit]');
  const status = root.querySelector('[data-auth-status]');
  const requestToggle = root.querySelector('[data-auth-request-toggle]');
  const requestForm = root.querySelector('[data-auth-request-form]');
  const requestEmailInput = root.querySelector('[data-auth-request-email]');
  const requestNameInput = root.querySelector('[data-auth-request-name]');
  const requestContextInput = root.querySelector('[data-auth-request-context]');
  const requestSubmit = root.querySelector('[data-auth-request-submit]');
  const requestStatus = root.querySelector('[data-auth-request-status]');

  form?.addEventListener('submit', async (event) => {
    event.preventDefault();
    status.textContent = '';
    submitButton.disabled = true;
    submitButton.textContent = 'Sending...';

    const result = await requestMagicLink(
      authClient,
      emailInput.value,
      createAuthRedirectUrl(window.location.href, authConfig)
    );
    if (result.ok) {
      status.textContent = 'Magic link sent. If this email is invited, the link will open Dekorum. If not, request access below.';
    } else {
      status.textContent = result.message || 'Could not send magic link.';
    }

    submitButton.disabled = false;
    submitButton.textContent = 'Send magic link';
  });

  requestToggle?.addEventListener('click', () => {
    requestForm.hidden = !requestForm.hidden;
    if (!requestForm.hidden) {
      requestEmailInput.value = emailInput.value || '';
      requestEmailInput.focus();
    }
  });

  requestForm?.addEventListener('submit', async (event) => {
    event.preventDefault();
    requestStatus.textContent = '';
    requestSubmit.disabled = true;
    requestSubmit.textContent = 'Sending...';

    const result = await requestBetaInviteAccess({
      email: requestEmailInput.value,
      name: requestNameInput.value,
      context: requestContextInput.value
    });

    requestStatus.textContent = result.message || 'Request received. If approved, you’ll be able to sign in with this email.';
    requestSubmit.disabled = false;
    requestSubmit.textContent = 'Send request';
  });
}

async function renderAuthenticatedGate(authClient, sessionState, authConfig = {}) {
  const email = sessionState.user?.email || 'trusted preview tester';
  const currentRoute = getRoute();

  if (authConfig.betaInviteRequired) {
    renderInviteCheckingGate(authClient, email, currentRoute);
    const inviteResult = await checkAuthenticatedInvite(sessionState.session);
    if (!inviteResult.allowed) {
      renderInviteBlockedGate(authClient, email);
      return;
    }
  }

  if (shouldRenderAuthenticatedSurface(currentRoute)) {
    startPublicPreviewApp({
      authenticatedAppContext: {
        client: authClient,
        user: sessionState.user,
        publicAppBaseUrl: authConfig.publicAppBaseUrl,
        projectApi: createProjectApiClient(authClient),
        onSignOut: signOutAuthenticatedApp
      }
    });
    return;
  }

  root.innerHTML = `
    <main class="auth-shell" data-auth-shell data-authenticated-shell>
      <section class="auth-card">
        <div class="brand">Dekorum</div>
        <div class="surface-label">Private Preview</div>
        <h1>Signed in</h1>
        <p data-auth-user>Signed in as ${escapeHtml(email)}.</p>
        <p class="auth-note">Continue to Home to see saved Shows when account persistence is enabled. Exported <code>.gfxproject.json</code> files remain the portable keep-work path.</p>
        <div class="auth-actions">
          <button class="tool-btn primary" type="button" data-auth-continue>Continue to Studio</button>
          <button class="tool-btn secondary" type="button" data-auth-sign-out>Sign out</button>
        </div>
        <p class="auth-status" data-auth-status role="status" aria-live="polite"></p>
      </section>
    </main>
  `;

  const status = root.querySelector('[data-auth-status]');
  smokeAuthenticatedProjectRoute(sessionState.session, status);

  root.querySelector('[data-auth-continue]')?.addEventListener('click', () => {
    const gatewayUrl = buildAuthenticatedGatewayUrl();
    window.history.replaceState({}, '', gatewayUrl);
    startPublicPreviewApp({
      authenticatedAppContext: {
        client: authClient,
        user: sessionState.user,
        publicAppBaseUrl: authConfig.publicAppBaseUrl,
        projectApi: createProjectApiClient(authClient),
        onSignOut: signOutAuthenticatedApp
      }
    });
  });

  root.querySelector('[data-auth-sign-out]')?.addEventListener('click', async () => {
    await signOut(authClient);
    await bootApp({ forceAuthConfig: true });
  });
}

function renderInviteCheckingGate(authClient, email, nextRoute = getRoute()) {
  if (isExplicitOutputTarget(nextRoute)) {
    document.body.className = 'view-output';
    root.innerHTML = '';
    return;
  }

  root.innerHTML = `
    <main class="auth-shell" data-auth-shell data-auth-invite-checking>
      <section class="auth-card">
        <div class="brand">Dekorum</div>
        <div class="surface-label">Private Preview</div>
        <h1>Checking access</h1>
        <p data-auth-user>Signed in as ${escapeHtml(email)}.</p>
        <p class="auth-status" role="status" aria-live="polite">Checking invite access...</p>
        <div class="auth-actions">
          <button class="tool-btn secondary" type="button" data-auth-sign-out>Sign out</button>
        </div>
      </section>
    </main>
  `;
  root.querySelector('[data-auth-sign-out]')?.addEventListener('click', async () => {
    await signOut(authClient);
    await bootApp({ forceAuthConfig: true });
  });
}

function renderInviteBlockedGate(authClient, email) {
  root.innerHTML = `
    <main class="auth-shell" data-auth-shell data-auth-invite-blocked>
      <section class="auth-card">
        <div class="brand">Dekorum</div>
        <div class="surface-label">Private Preview</div>
        <h1>Invite required</h1>
        <p data-auth-user>Signed in as ${escapeHtml(email)}.</p>
        <p class="auth-note">This email is signed in but is not on the Dekorum private-preview invite list. Sign out and request access, or use an invited email.</p>
        <div class="auth-actions">
          <button class="tool-btn secondary" type="button" data-auth-sign-out>Sign out</button>
        </div>
        <p class="auth-status" role="status" aria-live="polite">Invite required.</p>
      </section>
    </main>
  `;
  root.querySelector('[data-auth-sign-out]')?.addEventListener('click', async () => {
    await signOut(authClient);
    await bootApp({ forceAuthConfig: true });
  });
}

function shouldRenderAuthenticatedSurface(nextRoute) {
  return hasExplicitViewRequest() && ['gateway', 'designer', 'operator', 'output'].includes(nextRoute?.view);
}

function isPersistedAuthoringRoute(nextRoute) {
  return ['gateway', 'designer', 'operator'].includes(nextRoute?.view);
}

function isExplicitOutputTarget(nextRoute) {
  return hasExplicitViewRequest() && nextRoute?.view === 'output';
}

function isCurrentRoutePublicOutput() {
  // OBS Browser Source does not share the authenticated app session/cookies.
  // Output is render-only, so it can bypass the private-preview app gate.
  return getRoute().view === 'output';
}

function hasExplicitViewRequest(baseHref = window.location.href) {
  return new URL(baseHref).searchParams.has('view');
}

async function checkAuthenticatedInvite(session) {
  const accessToken = getAccessToken(session);
  if (!accessToken) return { allowed: false };

  try {
    return await checkBetaInviteStatus(accessToken);
  } catch {
    return { allowed: false };
  }
}

async function smokeAuthenticatedProjectRoute(session, status) {
  const accessToken = getAccessToken(session);
  if (!accessToken || !status) return;

  try {
    const result = await checkDisabledProjectPersistence(accessToken);
    if (result.ok && Array.isArray(result.projects)) {
      status.textContent = 'Signed in. Home can load saved Shows for this account.';
      return;
    }
    if (result.authenticated && result.status === 'not_implemented') {
      status.textContent = 'Server auth boundary passed. Project persistence is still disabled.';
      return;
    }
    status.textContent = 'Signed in. Project persistence is still disabled.';
  } catch {
    status.textContent = 'Signed in. Project persistence is still disabled.';
  }
}

function renderAuthenticatedAppControls() {
  authorityDiagnostics.record('authenticated_application_render', {
    authenticated: Boolean(authenticatedAppContext?.user),
    appContextExists: Boolean(authenticatedAppContext),
    onSignOutExists: typeof authenticatedAppContext?.onSignOut === 'function'
  });
  if (!authenticatedAppContext || !['designer', 'operator'].includes(route?.view)) return;
  const projectAccountMenu = root.querySelector('[data-project-account-menu]');
  if (projectAccountMenu) {
    renderAuthenticatedAccountMenu({
      projectAccountMenu,
      projectAccountMenuButton: root.querySelector('[data-project-account-menu-trigger]'),
      projectAccountMenuPanel: root.querySelector('[data-project-account-menu-panel]')
    }, authenticatedAppContext);
    return;
  }

  const topbarActions = root.querySelector('.topbar-actions');
  if (!topbarActions || topbarActions.querySelector('[data-auth-app-controls]')) return;

  const email = authenticatedAppContext.user?.email || 'Signed in';
  const controls = document.createElement('div');
  controls.className = 'topbar-auth-controls';
  controls.dataset.authAppControls = '';
  controls.innerHTML = `
    <span class="topbar-auth-user" data-auth-app-user>${escapeHtml(email)}</span>
    <button class="tool-btn secondary" type="button" data-auth-app-sign-out>Sign out</button>
  `;

  controls.querySelector('[data-auth-app-sign-out]')?.addEventListener('click', async () => {
    await signOutAuthenticatedApp();
  });

  topbarActions.appendChild(controls);
}

async function signOutAuthenticatedApp() {
  if (authenticatedAppContext?.client) {
    await signOut(authenticatedAppContext.client);
  }
  authenticatedAppContext = null;
  stopPublicPreviewApp();
  await bootApp({ forceAuthConfig: true });
}

function buildAuthenticatedGatewayUrl() {
  const currentRoute = getRoute();
  return buildViewUrl('gateway', currentRoute.sessionId || 'auth-smoke');
}

async function handleInternalNavigation(event) {
  if (!shouldHandleInternalNavigationEvent(event)) return;

  const link = event.target.closest('a[href]');
  if (!link || link.target === '_blank') return;

  const url = new URL(link.href, window.location.href);
  if (url.origin !== window.location.origin) return;
  if (!url.searchParams.has('view')) return;
  if ((url.searchParams.get('session') || route.sessionId) !== route.sessionId) return;

  event.preventDefault();
  const nextRoute = getRouteFromUrl(url.toString());
  if (nextRoute.view === 'gateway') {
    getAuthorityDiagnostics().record('home_navigation', { source: 'internal_navigation' });
  }
  if (!await preparePersistedAuthoringNavigation(nextRoute)) return;
  window.history.pushState({}, '', url.toString());
  await renderRoute(nextRoute);
}

async function handlePopState() {
  const nextRoute = getRoute();
  if (nextRoute.sessionId !== route.sessionId) {
    window.location.reload();
    return;
  }
  await renderRoute(nextRoute);
}

function createRouteController(nextRoute) {
  return createViewController({
    root,
    route: nextRoute,
    store,
    actions,
    appContext: authenticatedAppContext,
    navigate(view) {
      const href = buildViewUrl(view, nextRoute.sessionId);
      window.history.pushState({}, '', href);
      renderRoute(getRouteFromUrl(href));
    }
  });
}

async function renderRoute(nextRoute) {
  nextRoute = enforceAuthenticatedAuthoringRoute(nextRoute);
  if (!await preparePersistedAuthoringNavigation(nextRoute)) return false;
  viewController.destroy?.();
  route = nextRoute;
  document.body.className = `view-${route.view}`;
  viewController = createRouteController(route);
  viewController.render(store.getState());
  renderAuthenticatedAppControls();
  syncAnonymousReopenTelemetry();
  return true;
}

function syncAnonymousReopenTelemetry() {
  void anonymousReopenTelemetry.sync({
    authenticated: Boolean(authenticatedAppContext?.user && authenticatedAppContext?.projectApi),
    appAvailable: appSurfaceStarted,
    surface: route?.view
  });
}

function enforceAuthenticatedAuthoringRoute(nextRoute, options = {}) {
  if (!authenticatedAppContext?.projectApi) return nextRoute;
  const session = options.startup === true ? null : store?.getState?.();
  const projectAuthorityState = options.startup === true
    ? 'unresolved'
    : authenticatedAppContext.isPersistedAuthoringReady?.() === true
      ? 'ready'
      : 'projectless';
  const decision = normalizeAuthenticatedAuthoringRoute(nextRoute, {
    projectAuthorityState,
    persistedProjectId: session?.meta?.persistedProjectId,
    baseHref: window.location.href,
    publicAppBaseUrl: authenticatedAppContext.publicAppBaseUrl,
    historyLike: window.history
  });
  return decision.route;
}

async function preparePersistedAuthoringNavigation(nextRoute) {
  if (!authenticatedAppContext?.projectApi || !store?.replaceSessionSeed || route?.view !== 'gateway' || nextRoute?.view !== 'operator') {
    return true;
  }
  if (!authenticatedAppContext.isPersistedAuthoringReady?.()) {
    return true;
  }

  const session = store.getState();
  if (!session?.meta?.persistedProjectId || (!session.operatorPreviewGraphic && !session.programGraphic && !session.selectedOperatorRundownItemId && !session.lastLoadedPreviewRundownItemId && !session.lastTakenProgramRundownItemId)) {
    return true;
  }

  const replaced = await store.replaceSessionSeed(session);
  if (!replaced) return false;
  await store.startRemoteSync?.();
  return true;
}

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
