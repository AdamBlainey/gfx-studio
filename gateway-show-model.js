import {
  exportProjectFromSession,
  importProjectToSessionSeed,
  serializeProject
} from './project-io.js';
import { createTrustedAppUrl } from './origin-policy.js';
import { createDefaultSession, normalizeProjectName } from './session-model.js';

export const GATEWAY_SHOW_LIST_VERSION = 1;

let gatewayShowCounter = 0;

export function createGatewayShowListFromSession(session, options = {}) {
  const show = createGatewayShowFromSession(session, {
    id: options.id || session?.id || createGatewayShowId(),
    name: options.name
  });

  return {
    gatewayVersion: GATEWAY_SHOW_LIST_VERSION,
    shows: [show],
    activeShowId: show.id
  };
}

export function createGatewayShowFromSession(session, options = {}) {
  return createGatewayShowFromProject(exportProjectFromSession(session), {
    id: options.id || session?.id || createGatewayShowId(),
    name: options.name || session?.meta?.projectName || session?.name
  });
}

export function createGatewayShowFromProject(projectInput, options = {}) {
  const imported = importProjectToSessionSeed(projectInput);
  const project = imported.ok ? imported.project : exportProjectFromSession(createDefaultSession(options.id));
  const id = normalizeShowId(options.id || project.id || createGatewayShowId());
  const name = normalizeProjectName(options.name || project.name || 'Untitled Show');
  const now = new Date().toISOString();
  const createdAt = project.createdAt || now;
  const updatedAt = project.updatedAt || now;
  const normalizedProject = {
    ...cloneJson(project),
    id,
    name,
    createdAt,
    updatedAt
  };

  return {
    id,
    name,
    createdAt,
    updatedAt,
    source: 'memory',
    project: normalizedProject
  };
}

export function getGatewayShowsViewModel(gatewayState, options = {}) {
  const sessionId = options.sessionId || 'demo';
  const baseHref = options.baseHref || 'http://localhost:8000/?view=gateway&session=demo';
  const shows = Array.isArray(gatewayState?.shows) ? gatewayState.shows : [];

  return {
    gatewayVersion: GATEWAY_SHOW_LIST_VERSION,
    activeShowId: gatewayState?.activeShowId || shows[0]?.id || null,
    shows: shows.map((show) => {
      const summary = getGatewayShowSummary(show);
      return {
        ...summary,
        isActive: show.id === gatewayState?.activeShowId,
        statusLabel: show.id === gatewayState?.activeShowId ? 'Current' : 'Local',
        storageLabel: 'Temporary',
        persistenceLabel: 'Export to keep',
        links: getShowLinks(sessionId, baseHref, {
          publicAppBaseUrl: options.publicAppBaseUrl
        })
      };
    })
  };
}

export function getPersistedGatewayShowsViewModel(projects = [], options = {}) {
  const sessionId = options.sessionId || 'demo';
  const baseHref = options.baseHref || 'http://localhost:8000/?view=gateway&session=demo';
  const rows = Array.isArray(projects) ? projects : [];

  return {
    gatewayVersion: GATEWAY_SHOW_LIST_VERSION,
    mode: 'persisted',
    activeShowId: options.activeProjectId || null,
    emptyMessage: 'No saved Shows yet. Create your first Show.',
    shows: rows.map((project) => {
      const isImported = project?.source === 'imported';
      const isActive = project?.id === options.activeProjectId;
      return {
        id: String(project?.id || ''),
        name: normalizeProjectName(project?.name || 'Untitled Show'),
        isActive,
        mode: 'persisted',
        kickerLabel: isImported ? 'Imported Show' : 'Saved Show',
        statusLabel: isActive ? 'Current' : '',
        sourceLabel: isImported ? 'Imported' : '',
        storageLabel: 'Saved to account',
        persistenceLabel: '',
        savedGraphicCount: clampCount(project?.graphicCount),
        includedGraphicCount: null,
        sequenceItemCount: clampCount(project?.sequenceCount),
        assetCount: clampCount(project?.assetCount),
        updatedAt: project?.updatedAt || null,
        links: getShowLinks(sessionId, baseHref, {
          publicAppBaseUrl: options.publicAppBaseUrl
        })
      };
    }).filter((show) => show.id)
  };
}

export function getPersistedGatewayShowsLoadingViewModel() {
  return {
    gatewayVersion: GATEWAY_SHOW_LIST_VERSION,
    mode: 'persisted',
    isLoading: true,
    activeShowId: null,
    emptyMessage: 'Loading saved Shows...',
    shows: Array.from({ length: 3 }, (_, index) => ({
      id: `loading-saved-show-${index + 1}`,
      name: 'Loading saved Shows...',
      isActive: false,
      isLoadingPlaceholder: true,
      mode: 'persisted',
      kickerLabel: 'Saved Show',
      statusLabel: '',
      sourceLabel: '',
      storageLabel: 'Saved to account',
      persistenceLabel: '',
      savedGraphicCount: '...',
      includedGraphicCount: null,
      sequenceItemCount: '...',
      assetCount: '...',
      updatedAt: null,
      links: {}
    }))
  };
}

export function getGatewayShowSummary(show) {
  const project = show?.project || {};
  const savedGraphics = Array.isArray(project.savedGraphics) ? project.savedGraphics : [];
  const sequenceItems = Array.isArray(project.operatorSequences?.[0]?.items)
    ? project.operatorSequences[0].items
    : [];
  const assets = project.assets && typeof project.assets === 'object' && !Array.isArray(project.assets)
    ? project.assets
    : {};

  return {
    id: show?.id || 'show',
    name: normalizeProjectName(show?.name || project.name || 'Untitled Show'),
    savedGraphicCount: savedGraphics.length,
    includedGraphicCount: savedGraphics.filter((graphic) => graphic?.includeInShow === true).length,
    sequenceItemCount: sequenceItems.length,
    assetCount: Object.keys(assets).length
  };
}

export function getGatewayShowFileName(name) {
  return getShowExportFileName(name);
}

export function getNextPersistedUntitledShowName(projects = []) {
  const names = new Set((Array.isArray(projects) ? projects : [])
    .map((project) => normalizeProjectName(project?.name || project?.project?.name || '', ''))
    .filter(Boolean));
  let index = 1;
  while (names.has(`Untitled Show ${index}`)) index += 1;
  return `Untitled Show ${index}`;
}

export function syncGatewayActiveShowFromSession(gatewayState, session) {
  if (!gatewayState?.activeShowId || !Array.isArray(gatewayState.shows)) {
    return createGatewayShowListFromSession(session);
  }

  const activeIndex = gatewayState.shows.findIndex((show) => show.id === gatewayState.activeShowId);
  if (activeIndex < 0) return gatewayState;

  const activeShow = gatewayState.shows[activeIndex];
  const syncedShow = createGatewayShowFromSession(session, {
    id: activeShow.id,
    name: session?.meta?.projectName || activeShow.name
  });
  const shows = gatewayState.shows.slice();
  shows[activeIndex] = syncedShow;
  return {
    ...gatewayState,
    shows,
    activeShowId: syncedShow.id
  };
}

export function addGatewayNewShow(gatewayState, options = {}) {
  const shows = Array.isArray(gatewayState?.shows) ? gatewayState.shows : [];
  const id = createGatewayShowId('show');
  const name = options.name || getUniqueShowName(shows, 'Untitled Show');
  const seed = createDefaultSession(id);
  seed.id = id;
  seed.meta.projectName = name;
  seed.operatorPreviewGraphic = null;
  seed.programGraphic = null;

  const show = createGatewayShowFromSession(seed, { id, name });
  return {
    gatewayVersion: GATEWAY_SHOW_LIST_VERSION,
    shows: [...shows, show],
    activeShowId: show.id
  };
}

export function duplicateGatewayShow(gatewayState, showId) {
  const shows = Array.isArray(gatewayState?.shows) ? gatewayState.shows : [];
  const sourceShow = shows.find((show) => show.id === showId);
  if (!sourceShow) return gatewayState;

  const id = createGatewayShowId('show-copy');
  const name = getUniqueShowName(shows, `${sourceShow.name || sourceShow.project?.name || 'Untitled Show'} Copy`);
  const duplicatedProject = {
    ...cloneJson(sourceShow.project),
    id,
    name,
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString()
  };
  const show = createGatewayShowFromProject(duplicatedProject, { id, name });

  return {
    gatewayVersion: GATEWAY_SHOW_LIST_VERSION,
    shows: [...shows, show],
    activeShowId: show.id
  };
}

export function renameGatewayShow(gatewayState, showId, name) {
  const shows = Array.isArray(gatewayState?.shows) ? gatewayState.shows : [];
  const safeName = normalizeProjectName(name);
  if (!safeName) return gatewayState;

  return {
    gatewayVersion: GATEWAY_SHOW_LIST_VERSION,
    shows: shows.map((show) => {
      if (show.id !== showId) return show;
      const updatedAt = new Date().toISOString();
      return {
        ...show,
        name: safeName,
        updatedAt,
        project: {
          ...cloneJson(show.project),
          name: safeName,
          updatedAt
        }
      };
    }),
    activeShowId: gatewayState?.activeShowId || shows[0]?.id || null
  };
}

export function deleteGatewayShow(gatewayState, showId) {
  const shows = Array.isArray(gatewayState?.shows) ? gatewayState.shows : [];
  if (shows.length <= 1) {
    return {
      ...gatewayState,
      deletionBlocked: true,
      message: 'Keep at least one local Show in the gateway.'
    };
  }

  const filteredShows = shows.filter((show) => show.id !== showId);
  return {
    gatewayVersion: GATEWAY_SHOW_LIST_VERSION,
    shows: filteredShows,
    activeShowId: gatewayState?.activeShowId === showId
      ? filteredShows[0]?.id || null
      : gatewayState?.activeShowId || filteredShows[0]?.id || null
  };
}

export function addImportedGatewayShow(gatewayState, fileText) {
  const imported = importProjectToSessionSeed(fileText);
  if (!imported.ok) {
    return {
      ok: false,
      gatewayState,
      error: imported.error || 'Import failed.'
    };
  }

  const shows = Array.isArray(gatewayState?.shows) ? gatewayState.shows : [];
  const id = createGatewayShowId('imported-show');
  const name = getUniqueShowName(shows, imported.project.name || 'Imported Show');
  const show = createGatewayShowFromProject(imported.project, { id, name });

  return {
    ok: true,
    gatewayState: {
      gatewayVersion: GATEWAY_SHOW_LIST_VERSION,
      shows: [...shows, show],
      activeShowId: show.id
    },
    show,
    error: null
  };
}

export function getGatewayShowSessionSeed(gatewayState, showId) {
  const show = gatewayState?.shows?.find((item) => item.id === showId) || null;
  if (!show) return null;
  const imported = importProjectToSessionSeed(show.project);
  return imported.ok ? imported.sessionSeed : null;
}

export function createGatewayShowExportPayload(show) {
  if (!show) return null;
  const imported = importProjectToSessionSeed(show.project);
  if (!imported.ok) return null;

  return {
    project: imported.project,
    json: serializeProject(imported.project),
    fileName: getShowExportFileName(show.name || imported.project.name)
  };
}

export function getShowExportFileName(name) {
  const safeName = String(normalizeProjectName(name) || 'GFX Studio Project')
    .trim()
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80)
    || 'gfx-studio-project';
  return `${safeName}.gfxproject.json`;
}

function getShowLinks(sessionId, baseHref, options = {}) {
  return {
    gateway: buildShowViewUrl('gateway', sessionId, baseHref, options),
    designer: buildShowViewUrl('designer', sessionId, baseHref, options),
    operator: buildShowViewUrl('operator', sessionId, baseHref, options),
    output: buildShowViewUrl('output', sessionId, baseHref, options)
  };
}

function buildShowViewUrl(view, sessionId, baseHref, options = {}) {
  const url = new URL(createTrustedAppUrl(baseHref, options));
  url.searchParams.set('view', view);
  url.searchParams.set('session', sessionId || 'demo');
  url.searchParams.delete('reset');
  return url.toString();
}

function getUniqueShowName(shows, baseName) {
  const names = new Set(shows.map((show) => normalizeProjectName(show.name || show.project?.name)));
  const safeBase = normalizeProjectName(baseName || 'Untitled Show');
  if (!names.has(safeBase)) return safeBase;
  for (let index = 2; index < 1000; index += 1) {
    const candidate = `${safeBase} ${index}`;
    if (!names.has(candidate)) return candidate;
  }
  return `${safeBase} ${Date.now()}`;
}

function createGatewayShowId(prefix = 'show') {
  gatewayShowCounter += 1;
  return `${normalizeShowId(prefix)}-${Date.now()}-${gatewayShowCounter}`;
}

function normalizeShowId(value) {
  return String(value || 'show')
    .trim()
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, '-')
    .replace(/^-+|-+$/g, '')
    || 'show';
}

function clampCount(value) {
  const count = Number(value);
  return Number.isFinite(count) && count > 0 ? Math.floor(count) : 0;
}

function cloneJson(value) {
  return JSON.parse(JSON.stringify(value));
}
