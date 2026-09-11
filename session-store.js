import { applyGraphicsAction } from './graphics-actions.js';
import {
  describeAuthorityProperties,
  getAuthorityDiagnosticHeaders,
  getAuthorityDiagnostics,
  sanitizeRuntimeError
} from './authority-diagnostics.js';
import { createDefaultSession, getGraphicById, repairSessionState, SESSION_VERSION } from './session-model.js';

const STORAGE_PREFIX = 'gfxStudio:graphics-session:';
const TEMPORARY_STORAGE_PREFIX = 'gfxStudio:temporary-session:';
const FLUSH_DELAY_MS = 75;
const POLL_INTERVAL_MS = 1500;

export const SESSION_AUTHORITY_MODES = Object.freeze({
  authenticatedProject: 'authenticated-project',
  publicTemporary: 'public-temporary',
  output: 'output'
});

export function getSessionAuthorityMode(routeView, authenticatedProjectAuthoring = false) {
  if (routeView === 'output') return SESSION_AUTHORITY_MODES.output;
  if (authenticatedProjectAuthoring) return SESSION_AUTHORITY_MODES.authenticatedProject;
  return SESSION_AUTHORITY_MODES.publicTemporary;
}

export function createSessionStore(sessionId, options = {}) {
  const clientId = createClientId();
  const listeners = new Set();
  const deferRemoteHydration = options.deferRemoteHydration === true;
  const diagnostics = options.diagnostics || getAuthorityDiagnostics();
  const authorityMode = normalizeAuthorityMode(options.authorityMode);
  const cacheSelection = selectInitialSessionState(sessionId, authorityMode);

  let state = cacheSelection.state;
  let currentRevision = 0;
  let flushTimer = null;
  let pollTimer = null;
  let eventSource = null;
  let localMutationToken = 0;
  let hasPendingLocalState = false;
  let initialHydrationComplete = false;
  let remoteSyncStarted = false;
  let initialHydrationPromise = Promise.resolve(false);
  let actionDispatchCount = 0;
  let lastMutation = null;
  let startupReconciliationSource = 'unresolved';
  let startupSeedResult = 'not_attempted';
  let authoringInteractive = false;
  let destroyed = false;

  if (diagnostics.enabled) {
    diagnostics.record('authority_mode_selected', {
      authorityMode,
      compatibleCacheExisted: cacheSelection.compatibleCacheExisted,
      incompatibleAccountCacheWithheld: cacheSelection.incompatibleAccountCacheWithheld,
      startupReconciliationSource,
      authoringInteractive
    });
    diagnostics.record('session_store_created', {
      clientRevisionBefore: currentRevision,
      hasPendingLocalState,
      currentSessionMatchesResponse: state?.id === sessionId
    });
  }

  function notify() {
    if (destroyed) return;
    listeners.forEach((listener) => listener(state));
  }

  function cacheState() {
    if (authorityMode !== SESSION_AUTHORITY_MODES.publicTemporary) return;
    localStorage.setItem(getTemporarySessionStorageKey(sessionId), JSON.stringify(state));
  }

  function clearCache() {
    if (authorityMode !== SESSION_AUTHORITY_MODES.publicTemporary) return;
    localStorage.removeItem(getTemporarySessionStorageKey(sessionId));
  }

  function applyRemoteSnapshot(nextState, revision, options = {}) {
    if (destroyed) return false;
    const adoption = getRemoteSnapshotAdoptionResult(state, nextState, currentRevision, revision, {
      ...options,
      hasPendingLocalState,
      authorityMode
    });
    const source = options.source || 'remote_snapshot';
    if (diagnostics.enabled) {
      if (lastMutation && source !== 'action_response' && hasMutationChanged(lastMutation, nextState)) {
        diagnostics.record('authoritative_property_changed_later', {
          source,
          responseRevision: revision,
          propertyNames: Object.keys(lastMutation.action?.properties || {}),
          properties: describeAuthorityProperties(
            getActionLayer(lastMutation.authoritativeState, lastMutation.action),
            lastMutation.action?.properties,
            getActionLayer(nextState, lastMutation.action)
          )
        });
      }
      diagnostics.record('snapshot_adoption', {
        source,
        clientRevisionBefore: currentRevision,
        responseRevision: revision,
        hasPendingLocalState,
        currentProjectMatchesResponse: (state?.meta?.persistedProjectId || '') === (nextState?.meta?.persistedProjectId || ''),
        currentSessionMatchesResponse: nextState?.id === sessionId,
        adopted: adoption.adopted,
        reason: adoption.reason
      });
    }
    if (!adoption.adopted) return false;
    state = repairSessionState(nextState, sessionId);
    currentRevision = Math.max(currentRevision, revision);
    cacheState();
    notify();
    if (diagnostics.enabled) {
      diagnostics.record('snapshot_adopted', {
        source,
        clientRevisionAfter: currentRevision,
        authoritativeContainsIntended: lastMutation
          ? doesAuthoritativeStateContainActionResult(lastMutation.previousState, state, lastMutation.action)
          : true
      });
    }
    return true;
  }

  async function hydrateFromServer() {
    if (destroyed) return false;
    const mutationToken = localMutationToken;
    try {
      const response = await fetch(sessionUrl(sessionId), {
        headers: { Accept: 'application/json', ...getAuthorityDiagnosticHeaders(diagnostics) }
      });
      diagnostics.record('session_get_response', { source: 'get_hydration', httpStatus: response.status });
      if (!response.ok) throw new Error(`Session fetch failed with ${response.status}`);
      const payload = await response.json();
      if (mutationToken !== localMutationToken) return false;
      return applyRemoteSnapshot(payload.state, payload.revision, { source: 'get_hydration' });
    } catch (error) {
      console.error(error);
      diagnostics.record('session_get_error', sanitizeRuntimeError(error));
      return false;
    }
  }

  async function reconcileStartupAuthority() {
    if (destroyed) return false;
    if (authorityMode !== SESSION_AUTHORITY_MODES.publicTemporary) {
      startupReconciliationSource = authorityMode === SESSION_AUTHORITY_MODES.output
        ? 'remote_runtime'
        : 'project_seed';
      const hydrated = await hydrateFromServer();
      authoringInteractive = authorityMode === SESSION_AUTHORITY_MODES.output ? false : hydrated;
      recordStartupReconciliation(hydrated);
      return hydrated;
    }

    const mutationToken = localMutationToken;
    try {
      const response = await fetch(sessionUrl(sessionId), {
        headers: { Accept: 'application/json', ...getAuthorityDiagnosticHeaders(diagnostics) }
      });
      diagnostics.record('session_get_response', { source: 'startup_probe', httpStatus: response.status });
      if (!response.ok) throw new Error(`Session fetch failed with ${response.status}`);
      const payload = await response.json();
      if (mutationToken !== localMutationToken) return false;

      if (
        cacheSelection.compatibleCacheExisted
        && payload.revision === 0
        && !isAccountOwnedSession(payload.state)
      ) {
        startupReconciliationSource = 'temporary_cache_seed';
        startupSeedResult = 'pending';
        localMutationToken += 1;
        hasPendingLocalState = true;
        const seeded = await flushToServer({ retry: false });
        startupSeedResult = seeded ? 'accepted' : 'rejected';
        authoringInteractive = seeded;
        recordStartupReconciliation(seeded);
        return seeded;
      }

      startupReconciliationSource = 'remote_runtime';
      const adopted = applyRemoteSnapshot(payload.state, payload.revision, { source: 'startup_probe' });
      startupSeedResult = 'not_needed';
      authoringInteractive = adopted;
      recordStartupReconciliation(adopted);
      return adopted;
    } catch (error) {
      console.error(error);
      diagnostics.record('startup_reconciliation_error', sanitizeRuntimeError(error));
      startupReconciliationSource = 'failed';
      startupSeedResult = 'failed';
      authoringInteractive = false;
      recordStartupReconciliation(false);
      return false;
    }
  }

  function recordStartupReconciliation(ok) {
    diagnostics.record('startup_reconciliation', {
      authorityMode,
      compatibleCacheExisted: cacheSelection.compatibleCacheExisted,
      incompatibleAccountCacheWithheld: cacheSelection.incompatibleAccountCacheWithheld,
      startupReconciliationSource,
      seedResult: startupSeedResult,
      finalProjectIdentityEqual: ok,
      authoringInteractive
    });
  }

  async function flushToServer(options = {}) {
    flushTimer = null;
    if (destroyed) return false;
    const retry = options.retry !== false;

    try {
      const maximumAttempts = retry ? 2 : 1;
      for (let attempt = 0; attempt < maximumAttempts; attempt += 1) {
        const response = await fetch(statePatchUrl(sessionId), {
          method: 'PATCH',
          headers: {
            'Content-Type': 'application/json',
            Accept: 'application/json',
            ...getAuthorityDiagnosticHeaders(diagnostics)
          },
          body: JSON.stringify({
            clientId,
            revision: currentRevision,
            state
          })
        });

        if (response.status === 409) {
          const payload = await response.json();
          if (hasPendingLocalState) {
            if (!retry) return false;
            currentRevision = Number.isFinite(payload.revision) ? payload.revision : currentRevision;
            continue;
          }
          applyRemoteSnapshot(payload.state, payload.revision, { source: 'state_patch_conflict' });
          return false;
        }

        if (!response.ok) throw new Error(`Session write failed with ${response.status}`);

        const payload = await response.json();
        const adopted = applyRemoteSnapshot(payload.state, payload.revision, { force: true, source: 'state_patch' });
        if (!adopted) {
          if (retry) scheduleFlush();
          return false;
        }
        hasPendingLocalState = false;
        return true;
      }

      if (retry) scheduleFlush();
      return false;
    } catch (error) {
      console.error(error);
      diagnostics.record('session_patch_error', sanitizeRuntimeError(error));
      if (retry) scheduleFlush();
      return false;
    }
  }

  function scheduleFlush() {
    if (destroyed || flushTimer) return;
    flushTimer = window.setTimeout(flushToServer, FLUSH_DELAY_MS);
  }

  function update(updater) {
    if (authorityMode === SESSION_AUTHORITY_MODES.output || destroyed) return false;
    const draft = structuredClone(state);
    updater(draft);
    state = repairSessionState(draft, sessionId);
    state.meta.updatedAt = Date.now();
    localMutationToken += 1;
    hasPendingLocalState = true;
    cacheState();
    notify();
    scheduleFlush();
    return true;
  }

  async function replaceSessionSeed(sessionSeed) {
    if (authorityMode === SESSION_AUTHORITY_MODES.output || destroyed) return false;
    if (
      authorityMode === SESSION_AUTHORITY_MODES.publicTemporary
      && isAccountOwnedSession(sessionSeed)
    ) {
      diagnostics.record('session_seed_result', {
        requestStatus: 'rejected',
        seedAdopted: false,
        reason: 'account_state_in_public_mode'
      });
      return false;
    }
    const previousState = state;
    const previousRevision = currentRevision;
    const previousPendingState = hasPendingLocalState;
    localMutationToken += 1;
    diagnostics.record('session_seed_started', {
      clientRevisionBefore: previousRevision,
      pendingMutation: previousPendingState,
      currentSessionMatchesResponse: sessionSeed?.id === sessionId
    });
    state = repairSessionState({
      ...sessionSeed,
      operatorPreviewGraphic: null,
      programGraphic: null,
      selectedOperatorRundownItemId: null,
      lastLoadedPreviewRundownItemId: null,
      lastTakenProgramRundownItemId: null
    }, sessionId);
    state.meta.updatedAt = Date.now();
    hasPendingLocalState = true;
    cacheState();
    notify();
    const replaced = await flushToServer({ retry: false });
    diagnostics.record('session_seed_result', {
      requestStatus: replaced ? 'accepted' : 'rejected',
      seedRevision: currentRevision,
      seedAdopted: replaced,
      reason: replaced ? 'accepted' : 'state_patch_failed'
    });
    if (replaced) return true;

    state = previousState;
    currentRevision = previousRevision;
    hasPendingLocalState = previousPendingState;
    cacheState();
    notify();
    return false;
  }

  async function dispatchAction(action) {
    if (authorityMode === SESSION_AUTHORITY_MODES.output || destroyed) return false;
    const previousState = state;
    if (diagnostics.enabled) actionDispatchCount += 1;
    lastMutation = diagnostics.enabled && action?.type === 'updateLayerProperties'
      ? { action: structuredClone(action), previousState, authoritativeState: null }
      : null;
    if (diagnostics.enabled) {
      diagnostics.record('action_dispatch', {
        source: 'designer_action',
        graphicExists: Boolean(getGraphicById(previousState, action?.graphicId)),
        layerExists: Boolean(getActionLayer(previousState, action)),
        propertyNames: Object.keys(action?.properties || {}),
        properties: describeAuthorityProperties(getActionLayer(previousState, action), action?.properties),
        clientRevisionBefore: currentRevision,
        hasPendingLocalState,
        actionDispatchCount
      });
    }
    try {
      const response = await fetch(actionsUrl(sessionId), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
          ...getAuthorityDiagnosticHeaders(diagnostics)
        },
        body: JSON.stringify({
          clientId,
          action
        })
      });

      diagnostics.record('action_response', {
        httpStatus: response.status,
        actionDispatchCount,
        safeCode: response.ok ? 'ok' : `http_${response.status}`
      });

      if (!response.ok) {
        if (diagnostics.enabled) {
          try {
            const rejected = await response.clone().json();
            diagnostics.record('server_reducer_result', {
              safeCode: rejected?.code || `http_${response.status}`,
              serverRevisionBefore: rejected?.authorityDiagnostics?.serverRevisionBefore,
              serverRevisionAfter: rejected?.authorityDiagnostics?.serverRevisionAfter,
              reducerContainsIntended: rejected?.authorityDiagnostics?.reducerContainsIntended,
              currentSessionMatchesResponse: rejected?.authorityDiagnostics?.currentSessionMatchesResponse
            });
          } catch {
            diagnostics.record('server_reducer_result', { safeCode: `http_${response.status}` });
          }
        }
        throw new Error(`Action failed with ${response.status}`);
      }

      const payload = await response.json();
      diagnostics.record('server_reducer_result', {
        serverRevisionBefore: payload.authorityDiagnostics?.serverRevisionBefore,
        serverRevisionAfter: payload.authorityDiagnostics?.serverRevisionAfter,
        reducerContainsIntended: payload.authorityDiagnostics?.reducerContainsIntended,
        currentSessionMatchesResponse: payload.authorityDiagnostics?.currentSessionMatchesResponse,
        responseRevision: payload.revision,
        safeCode: payload.code || 'ok'
      });
      const adopted = applyRemoteSnapshot(payload.state, payload.revision, { source: 'action_response' });
      if (!adopted) return false;
      const containsResult = doesAuthoritativeStateContainActionResult(previousState, state, action);
      if (lastMutation) lastMutation.authoritativeState = structuredClone(state);
      diagnostics.record('action_authority_result', {
        clientRevisionAfter: currentRevision,
        authoritativeContainsIntended: containsResult,
        properties: describeAuthorityProperties(
          getActionLayer(previousState, action),
          action?.properties,
          getActionLayer(state, action)
        )
      });
      return containsResult;
    } catch (error) {
      console.error(error);
      diagnostics.record('action_error', {
        ...sanitizeRuntimeError(error),
        actionDispatchCount
      });
      await hydrateFromServer();
      return false;
    }
  }

  async function resetSession() {
    if (authorityMode === SESSION_AUTHORITY_MODES.output || destroyed) return false;
    const mutationToken = localMutationToken + 1;
    localMutationToken = mutationToken;
    hasPendingLocalState = false;
    clearCache();

    try {
      const response = await fetch(resetUrl(sessionId), {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
          ...getAuthorityDiagnosticHeaders(diagnostics)
        },
        body: JSON.stringify({ clientId })
      });

      if (!response.ok) throw new Error(`Session reset failed with ${response.status}`);

      const payload = await response.json();
      if (mutationToken !== localMutationToken) return false;
      applyRemoteSnapshot(payload.state, payload.revision, { force: true, source: 'reset' });
      return true;
    } catch (error) {
      console.error(error);
      diagnostics.record('session_reset_error', sanitizeRuntimeError(error));
      if (mutationToken !== localMutationToken) return false;
      state = createDefaultSession(sessionId);
      currentRevision = 0;
      cacheState();
      notify();
      await hydrateFromServer();
      return false;
    }
  }

  function subscribe(listener) {
    if (destroyed) return () => {};
    listeners.add(listener);
    return () => listeners.delete(listener);
  }

  function startPolling() {
    if (destroyed || pollTimer) return;
    pollTimer = window.setInterval(hydrateFromServer, POLL_INTERVAL_MS);
  }

  function startEventStream() {
    if (destroyed) return;
    if (!('EventSource' in window)) {
      startPolling();
      return;
    }

    eventSource = new EventSource(eventsUrl(sessionId, clientId, diagnostics.enabled));
    eventSource.addEventListener('session', (event) => {
      try {
        const payload = JSON.parse(event.data);
        if (payload.clientId === clientId) return;
        applyRemoteSnapshot(payload.state, payload.revision, { source: 'sse' });
      } catch (error) {
        console.error(error);
        diagnostics.record('sse_error', sanitizeRuntimeError(error));
      }
    });

    eventSource.addEventListener('error', () => startPolling());
  }

  function startRemoteSync() {
    if (destroyed) return Promise.resolve(false);
    if (remoteSyncStarted) return initialHydrationPromise;
    remoteSyncStarted = true;
    initialHydrationPromise = reconcileStartupAuthority().then((reconciled) => {
      initialHydrationComplete = true;
      notify();
      if (reconciled) startEventStream();
      return reconciled;
    });
    return initialHydrationPromise;
  }

  function destroy() {
    destroyed = true;
    if (flushTimer) window.clearTimeout(flushTimer);
    if (pollTimer) window.clearInterval(pollTimer);
    eventSource?.close?.();
    flushTimer = null;
    pollTimer = null;
    eventSource = null;
    listeners.clear();
  }

  if (!deferRemoteHydration) {
    startRemoteSync();
  }

  return {
    getState: () => state,
    getAuthorityMode: () => authorityMode,
    getStartupAuthorityStatus: () => ({
      authorityMode,
      compatibleCacheExisted: cacheSelection.compatibleCacheExisted,
      incompatibleAccountCacheWithheld: cacheSelection.incompatibleAccountCacheWithheld,
      startupReconciliationSource,
      seedResult: startupSeedResult,
      authoringInteractive
    }),
    getRevision: () => currentRevision,
    getAuthorityDiagnostics: () => ({
      revision: currentRevision,
      hasPendingLocalState,
      localMutationToken
    }),
    getLastMutationAuthorityMetadata: () => lastMutation ? {
      propertyNames: Object.keys(lastMutation.action?.properties || {}),
      properties: describeAuthorityProperties(
        getActionLayer(lastMutation.previousState, lastMutation.action),
        lastMutation.action?.properties,
        getActionLayer(state, lastMutation.action)
      ),
      authoritativeContainsIntended: doesAuthoritativeStateContainActionResult(
        lastMutation.previousState,
        state,
        lastMutation.action
      )
    } : null,
    isHydrated: () => initialHydrationComplete,
    whenHydrated: () => initialHydrationPromise,
    isRemoteSyncStarted: () => remoteSyncStarted,
    startRemoteSync,
    hasLocalCache: () => authorityMode === SESSION_AUTHORITY_MODES.publicTemporary
      && localStorage.getItem(getTemporarySessionStorageKey(sessionId)) !== null,
    update,
    replaceSessionSeed,
    dispatchAction,
    resetSession,
    subscribe,
    destroy
  };
}

export function shouldApplyRemoteSnapshot(currentState, nextState, options = {}) {
  if (options.force) return true;

  const currentProjectId = currentState?.meta?.persistedProjectId || '';
  if (!currentProjectId) return true;

  const nextProjectId = nextState?.meta?.persistedProjectId || '';
  return nextProjectId === currentProjectId;
}

export function isValidRemoteSnapshot(nextState, revision) {
  return Boolean(
    nextState
    && typeof nextState === 'object'
    && !Array.isArray(nextState)
    && Array.isArray(nextState.graphics)
    && Number.isFinite(revision)
    && revision >= 0
  );
}

export function getRemoteSnapshotAdoptionResult(currentState, nextState, currentRevision, revision, options = {}) {
  if (!isValidRemoteSnapshot(nextState, revision)) {
    return { adopted: false, reason: 'invalid_snapshot' };
  }
  if (currentState?.id && nextState.id !== currentState.id) {
    return { adopted: false, reason: 'session_mismatch' };
  }
  if (options.hasPendingLocalState && !options.force) {
    return { adopted: false, reason: 'pending_local_state' };
  }
  if (revision < currentRevision) {
    return { adopted: false, reason: 'stale_revision' };
  }
  if (
    options.authorityMode === SESSION_AUTHORITY_MODES.publicTemporary
    && isAccountOwnedSession(nextState)
  ) {
    return { adopted: false, reason: 'account_state_in_public_mode' };
  }
  if (!shouldApplyRemoteSnapshot(currentState, nextState, options)) {
    return { adopted: false, reason: 'project_mismatch' };
  }
  return { adopted: true, reason: 'accepted' };
}

export function doesAuthoritativeStateContainActionResult(previousState, nextState, action) {
  if (!action || typeof action !== 'object' || !nextState) return false;
  if (action.type !== 'updateLayerProperties') return true;

  const expected = repairSessionState(structuredClone(previousState), previousState?.id);
  if (!applyGraphicsAction(expected, action)) return false;
  const expectedLayer = getGraphicById(expected, action.graphicId)?.layers
    ?.find((layer) => layer.id === action.layerId);
  const authoritativeLayer = getGraphicById(nextState, action.graphicId)?.layers
    ?.find((layer) => layer.id === action.layerId);
  if (!expectedLayer || !authoritativeLayer) return false;

  return Object.keys(action.properties || {}).every((property) => (
    Object.is(authoritativeLayer[property], expectedLayer[property])
  ));
}

export function getSessionVersion() {
  return SESSION_VERSION;
}

export function getSessionStorageKey(sessionId) {
  return `${STORAGE_PREFIX}${sessionId}`;
}

export function getTemporarySessionStorageKey(sessionId) {
  return `${TEMPORARY_STORAGE_PREFIX}${sessionId}`;
}

export function isAccountOwnedSession(session) {
  return Boolean(
    session?.meta?.persistedProjectMode === 'account'
    || session?.meta?.persistedProjectId
  );
}

export function selectInitialSessionState(sessionId, authorityMode = SESSION_AUTHORITY_MODES.publicTemporary) {
  const mode = normalizeAuthorityMode(authorityMode);
  const fallback = createDefaultSession(sessionId);
  if (mode !== SESSION_AUTHORITY_MODES.publicTemporary) {
    return {
      state: fallback,
      compatibleCacheExisted: false,
      incompatibleAccountCacheWithheld: false
    };
  }
  const temporaryCandidate = readCompatibleCachedSession(
    localStorage.getItem(getTemporarySessionStorageKey(sessionId)),
    sessionId
  );
  const legacyCandidate = readCompatibleCachedSession(
    localStorage.getItem(getSessionStorageKey(sessionId)),
    sessionId
  );
  const incompatibleAccountCacheWithheld = Boolean(
    temporaryCandidate?.accountOwned || legacyCandidate?.accountOwned
  );

  const compatible = [temporaryCandidate, legacyCandidate]
    .find((candidate) => candidate?.compatible && !candidate.accountOwned);
  return {
    state: compatible?.state || fallback,
    compatibleCacheExisted: Boolean(compatible),
    incompatibleAccountCacheWithheld
  };
}

function readCompatibleCachedSession(raw, sessionId) {
  if (!raw) return null;
  try {
    const parsed = JSON.parse(raw);
    if (!parsed || typeof parsed !== 'object' || parsed.id !== sessionId) {
      return { compatible: false, accountOwned: isAccountOwnedSession(parsed) };
    }
    return {
      compatible: true,
      accountOwned: isAccountOwnedSession(parsed),
      state: repairSessionState(parsed, sessionId)
    };
  } catch {
    return { compatible: false, accountOwned: false };
  }
}

function normalizeAuthorityMode(value) {
  return Object.values(SESSION_AUTHORITY_MODES).includes(value)
    ? value
    : SESSION_AUTHORITY_MODES.publicTemporary;
}

function sessionUrl(sessionId) {
  return `/api/sessions/${encodeURIComponent(sessionId)}`;
}

function eventsUrl(sessionId, clientId, includeDiagnostics = false) {
  const url = new URL(sessionUrl(sessionId) + '/events', window.location.href);
  url.searchParams.set('clientId', clientId);
  if (includeDiagnostics) url.searchParams.set('diagnostics', 'authority');
  return url.toString();
}

function actionsUrl(sessionId) {
  return `${sessionUrl(sessionId)}/actions`;
}

function resetUrl(sessionId) {
  return `${sessionUrl(sessionId)}/reset`;
}

function statePatchUrl(sessionId) {
  return `${sessionUrl(sessionId)}/state`;
}

function createClientId() {
  if (window.crypto?.randomUUID) return window.crypto.randomUUID();
  return `client-${Math.random().toString(36).slice(2, 10)}`;
}

function getActionLayer(session, action) {
  return getGraphicById(session, action?.graphicId)?.layers
    ?.find((layer) => layer.id === action?.layerId);
}

function hasMutationChanged(mutation, nextState) {
  if (!mutation?.authoritativeState) return false;
  const authoritativeLayer = getActionLayer(mutation.authoritativeState, mutation.action);
  const nextLayer = getActionLayer(nextState, mutation.action);
  if (!authoritativeLayer || !nextLayer) return authoritativeLayer !== nextLayer;
  return Object.keys(mutation.action?.properties || {}).some((property) => (
    !Object.is(authoritativeLayer[property], nextLayer[property])
  ));
}
