import { getAccessToken, getCurrentSession } from './supabase-client.js';

export function createProjectApiClient(authClient, options = {}) {
  const fetchImpl = options.fetchImpl || globalThis.fetch;

  async function requestProjectApi(path, options = {}) {
    const sessionState = await getCurrentSession(authClient);
    const accessToken = getAccessToken(sessionState.session);
    if (!accessToken) {
      return {
        ok: false,
        httpStatus: 401,
        code: 'auth_required',
        message: 'Sign in to access saved Shows.'
      };
    }

    try {
      const response = await fetchImpl(path, {
        method: options.method || 'GET',
        headers: {
          Accept: 'application/json',
          Authorization: `Bearer ${accessToken}`,
          ...(options.body === undefined ? {} : { 'Content-Type': 'application/json' })
        },
        body: options.body === undefined ? undefined : JSON.stringify(options.body)
      });
      const payload = await response.json();
      return {
        ok: response.ok && payload?.ok !== false,
        httpStatus: response.status,
        ...payload
      };
    } catch {
      return {
        ok: false,
        httpStatus: 0,
        code: 'project_api_unavailable',
        message: 'Saved Shows are unavailable right now.'
      };
    }
  }

  return {
    listProjects() {
      return requestProjectApi('/api/projects');
    },
    createProject(payload = {}) {
      return requestProjectApi('/api/projects', {
        method: 'POST',
        body: payload
      });
    },
    openProject(projectId) {
      return requestProjectApi(`/api/projects/${encodeURIComponent(projectId)}`);
    },
    saveProject(projectId, payload = {}) {
      return requestProjectApi(`/api/projects/${encodeURIComponent(projectId)}`, {
        method: 'PUT',
        body: payload
      });
    },
    patchProject(projectId, payload = {}) {
      return requestProjectApi(`/api/projects/${encodeURIComponent(projectId)}`, {
        method: 'PATCH',
        body: payload
      });
    },
    importProject(payload = {}) {
      return requestProjectApi('/api/projects/import', {
        method: 'POST',
        body: payload
      });
    },
    exportProject(projectId) {
      return requestProjectApi(`/api/projects/${encodeURIComponent(projectId)}/export`);
    }
  };
}

export function isProjectPersistenceFallback(result) {
  return result?.code === 'persistence_disabled'
    || result?.code === 'persistence_unconfigured'
    || result?.httpStatus === 503;
}

export function getProjectApiStatusMessage(result) {
  if (!result) return 'Saved Shows are unavailable right now.';
  if (result.code === 'auth_required' || result.httpStatus === 401) {
    return 'Sign in again to access saved Shows.';
  }
  if (result.code === 'project_too_large' || result.httpStatus === 413) {
    return 'That Show is too large to save to your account.';
  }
  if (result.code === 'unsupported_asset') {
    return 'That Show contains an unsupported image asset.';
  }
  if (isProjectPersistenceFallback(result)) {
    return 'Saved Shows are not enabled here. Temporary local mode is active.';
  }
  return result.message || 'Saved Shows are unavailable right now.';
}
