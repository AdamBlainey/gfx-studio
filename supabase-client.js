const SUPABASE_BROWSER_SRC = '/node_modules/@supabase/supabase-js/dist/umd/supabase.js';

let authConfigPromise = null;
let supabaseScriptPromise = null;

export async function getAuthConfig(fetchImpl = globalThis.fetch, options = {}) {
  if (!authConfigPromise || options.force === true) {
    const request = fetchImpl('/api/auth/config', {
      headers: { Accept: 'application/json' },
      signal: options.signal
    }).then(async (response) => {
      if (!response.ok) throw new Error(`Auth config failed with ${response.status}`);
      return response.json();
    });
    authConfigPromise = request;
    request.catch(() => {
      if (authConfigPromise === request) authConfigPromise = null;
    });
  }

  return authConfigPromise;
}

export async function createBrowserSupabaseClient(config, options = {}) {
  if (!config?.authConfigured) return null;

  normalizeSupabaseAuthCallbackLocation(options.location || globalThis.location, options.history || globalThis.history);

  const createClient = options.createClient || await getBrowserCreateClient(options);
  if (!createClient) return null;

  return createClient(config.publicSupabaseUrl, config.publicSupabaseKey, {
    auth: {
      autoRefreshToken: true,
      persistSession: true,
      detectSessionInUrl: true
    }
  });
}

export async function requestMagicLink(client, email, redirectTo) {
  const normalizedEmail = normalizeAuthEmail(email);
  if (!normalizedEmail) {
    return {
      ok: false,
      code: 'email_required',
      message: 'Enter an email address.'
    };
  }

  const { error } = await client.auth.signInWithOtp({
    email: normalizedEmail,
    options: {
      emailRedirectTo: redirectTo
    }
  });

  if (error) {
    return {
      ok: false,
      code: 'magic_link_failed',
      message: 'Could not send magic link.'
    };
  }

  return {
    ok: true,
    email: normalizedEmail
  };
}

export async function requestBetaInviteAccess(payload = {}, fetchImpl = globalThis.fetch) {
  const email = normalizeAuthEmail(payload.email);
  if (!email) {
    return {
      ok: false,
      code: 'email_required',
      message: 'Enter an email address.'
    };
  }

  const response = await fetchImpl('/api/beta-invites/request', {
    method: 'POST',
    headers: {
      Accept: 'application/json',
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      email,
      name: typeof payload.name === 'string' ? payload.name : '',
      context: typeof payload.context === 'string' ? payload.context : ''
    })
  });
  const result = await response.json();

  if (!response.ok) {
    return {
      ok: false,
      code: result?.code || 'request_failed',
      message: result?.message || 'Could not send request.'
    };
  }

  return {
    ok: true,
    message: result?.message || 'Request received. If approved, you’ll be able to sign in with this email.'
  };
}

export async function getCurrentSession(client) {
  const { data, error } = await client.auth.getSession();
  if (error) {
    return {
      ok: false,
      session: null,
      user: null
    };
  }

  const session = data?.session || null;
  return {
    ok: true,
    session,
    user: session?.user || null
  };
}

export function getAccessToken(session) {
  return typeof session?.access_token === 'string' ? session.access_token : '';
}

export async function signOut(client) {
  const { error } = await client.auth.signOut();
  return {
    ok: !error
  };
}

export async function checkDisabledProjectPersistence(accessToken, fetchImpl = globalThis.fetch) {
  if (!accessToken) {
    return {
      ok: false,
      code: 'auth_required',
      authenticated: false
    };
  }

  const response = await fetchImpl('/api/projects', {
    headers: {
      Accept: 'application/json',
      Authorization: `Bearer ${accessToken}`
    }
  });
  const payload = await response.json();

  return {
    ok: response.ok,
    httpStatus: response.status,
    ...payload
  };
}

export async function checkBetaInviteStatus(accessToken, fetchImpl = globalThis.fetch) {
  if (!accessToken) {
    return {
      ok: false,
      allowed: false,
      code: 'auth_required'
    };
  }

  const response = await fetchImpl('/api/beta-invites/check', {
    headers: {
      Accept: 'application/json',
      Authorization: `Bearer ${accessToken}`
    }
  });
  const payload = await response.json();

  return {
    ok: response.ok,
    httpStatus: response.status,
    ...payload
  };
}

export function normalizeAuthEmail(email) {
  return typeof email === 'string' ? email.trim().toLowerCase() : '';
}

export function normalizeSupabaseAuthHash(hash = '') {
  const value = String(hash || '');
  if (value.startsWith('##access_token=')) {
    return `#${value.slice(2)}`;
  }
  return value;
}

export function normalizeSupabaseAuthCallbackLocation(locationLike, historyLike) {
  if (!locationLike) {
    return {
      changed: false,
      hash: ''
    };
  }

  const currentHash = typeof locationLike.hash === 'string' ? locationLike.hash : '';
  const normalizedHash = normalizeSupabaseAuthHash(currentHash);
  if (normalizedHash === currentHash) {
    return {
      changed: false,
      hash: currentHash
    };
  }

  const pathname = typeof locationLike.pathname === 'string' ? locationLike.pathname : '';
  const search = typeof locationLike.search === 'string' ? locationLike.search : '';
  const nextUrl = `${pathname}${search}${normalizedHash}`;

  if (historyLike?.replaceState) {
    historyLike.replaceState(null, '', nextUrl);
  } else {
    locationLike.hash = normalizedHash;
  }

  return {
    changed: true,
    hash: normalizedHash
  };
}

async function getBrowserCreateClient(options = {}) {
  if (globalThis.supabase?.createClient) return globalThis.supabase.createClient;
  await loadSupabaseBrowserScript(options.loadScript || loadScript);
  return globalThis.supabase?.createClient || null;
}

function loadSupabaseBrowserScript(loadScriptImpl) {
  if (!supabaseScriptPromise) {
    supabaseScriptPromise = loadScriptImpl(SUPABASE_BROWSER_SRC);
  }

  return supabaseScriptPromise;
}

function loadScript(src) {
  return new Promise((resolve, reject) => {
    const existing = document.querySelector(`script[src="${src}"]`);
    if (existing) {
      existing.addEventListener('load', resolve, { once: true });
      existing.addEventListener('error', reject, { once: true });
      return;
    }

    const script = document.createElement('script');
    script.src = src;
    script.async = true;
    script.onload = resolve;
    script.onerror = reject;
    document.head.appendChild(script);
  });
}
