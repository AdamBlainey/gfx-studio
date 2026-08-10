import { renderGraphic, renderGraphicById } from './graphics-renderer.js';
import { createDesignerStarterGraphic, getDesignerStarterPresets } from './designer-starter-presets.js';
import {
  PROJECT_EXPORT_FILE_EXTENSION,
  exportProjectFromSession,
  importProjectToSessionSeed,
  serializeProject
} from './project-io.js';
import {
  addGatewayNewShow,
  addImportedGatewayShow,
  createGatewayShowExportPayload,
  createGatewayShowListFromSession,
  deleteGatewayShow,
  duplicateGatewayShow,
  getGatewayShowFileName,
  getGatewayShowSessionSeed,
  getGatewayShowsViewModel,
  getNextPersistedUntitledShowName,
  getPersistedGatewayShowsLoadingViewModel,
  getPersistedGatewayShowsViewModel,
  renameGatewayShow,
  syncGatewayActiveShowFromSession
} from './gateway-show-model.js';
import {
  getProjectApiStatusMessage,
  isProjectPersistenceFallback
} from './project-api-client.js';
import { createDefaultAccentStripLayer, createDefaultBadgeLayer, createDefaultImageLayer, createDefaultPillLayer, createDefaultRectangleLayer, createDefaultSession, createDefaultStarLayer, createDefaultTextLayer, getBrandElementDefaults, getBrandTextDefaults, getGraphicById, normalizeProjectName } from './session-model.js';
import { getViewLinks } from './router.js';
import { mountDesignerView, mountGatewayView, mountOperatorView, mountOutputView } from './views.js';

const FONT_FAMILY_OPTIONS = [
  ['Inter, system-ui, sans-serif', 'Inter / System'],
  ['Arial, Helvetica, sans-serif', 'Arial'],
  ['Georgia, serif', 'Georgia'],
  ['Times New Roman, Times, serif', 'Times New Roman'],
  ['Courier New, monospace', 'Courier New'],
  ['Verdana, Geneva, sans-serif', 'Verdana'],
  ['Impact, Haettenschweiler, Arial Narrow Bold, sans-serif', 'Impact']
];

const FONT_STYLE_OPTIONS = [
  ['normal', 'Normal'],
  ['italic', 'Italic']
];

const FONT_WEIGHT_OPTIONS = [
  ['400', 'Regular'],
  ['500', 'Medium'],
  ['600', 'Semi Bold'],
  ['700', 'Bold'],
  ['800', 'Extra Bold'],
  ['900', 'Black']
];

const FONT_SIZE_OPTIONS = [
  ['34', '34'],
  ['42', '42'],
  ['56', '56'],
  ['64', '64'],
  ['72', '72'],
  ['84', '84'],
  ['96', '96']
];

const BRAND_ELEMENT_OPTIONS = [
  ['text', 'Text', 'Text color', 'color', 'creative-tool-mark creative-tool-mark--text'],
  ['rectangle', 'Rectangle', 'Rectangle fill', 'fill', 'creative-tool-mark creative-tool-mark--rectangle'],
  ['accentStrip', 'Accent Strip', 'Accent strip fill', 'fill', 'creative-tool-mark creative-tool-mark--strip'],
  ['pill', 'Pill', 'Pill fill', 'fill', 'creative-tool-mark creative-tool-mark--pill'],
  ['badge', 'Badge', 'Badge fill', 'fill', 'creative-tool-mark creative-tool-mark--badge'],
  ['star', 'Star', 'Star fill', 'fill', 'creative-tool-mark creative-tool-mark--star']
];

const IMAGE_OBJECT_FIT_OPTIONS = [
  ['contain', 'Contain'],
  ['cover', 'Cover'],
  ['fill', 'Fill']
];

const STAR_POINT_OPTIONS = [
  ['3', '3'],
  ['4', '4'],
  ['5', '5'],
  ['6', '6']
];

const SHAPE_SKEW_X_OPTIONS = [
  ['-30', '-30'],
  ['-20', '-20'],
  ['-10', '-10'],
  ['0', '0'],
  ['10', '10'],
  ['20', '20'],
  ['30', '30']
];

const TOOLBAR_COLOR_SWATCHES = [
  ['#ffffff', 'White'],
  ['#000000', 'Black'],
  ['#334155', 'Slate'],
  ['#14b8a6', 'Teal'],
  ['#2563eb', 'Blue'],
  ['#f59e0b', 'Gold'],
  ['#ef4444', 'Red']
];

const MAX_IMAGE_FILE_SIZE = 5 * 1024 * 1024;
const SUPPORTED_IMAGE_TYPES = new Set(['image/jpeg', 'image/png', 'image/webp']);
const SUPPORTED_IMAGE_EXTENSION_TYPES = {
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp'
};

let gatewayShowListState = null;

export function createViewController({ root, route, store, actions, navigate, appContext }) {
  if (route.view === 'gateway') {
    return createGatewayController({ root, route, store, actions, navigate, appContext });
  }

  if (route.view === 'operator') {
    return createOperatorController({ root, route, store, actions, appContext });
  }

  if (route.view === 'output') {
    return createOutputController({ root });
  }

  return createDesignerController({ root, route, store, actions, appContext });
}

export function getProjectExportFileName(session) {
  const rawName = getProjectNameViewModel(session).name || 'GFX Studio Project';
  const safeName = String(rawName)
    .trim()
    .toLowerCase()
    .replace(/&/g, ' and ')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')
    .slice(0, 80)
    || 'gfx-studio-project';

  return `${safeName}${PROJECT_EXPORT_FILE_EXTENSION}`;
}

export function getProjectNameViewModel(session) {
  return {
    name: normalizeProjectName(session?.meta?.projectName || session?.name)
  };
}

export function createDesignerUndoSnapshot(session, selectedLayerId = null) {
  const graphic = getGraphicById(session, session?.activeDesignGraphicId);
  if (!graphic) return null;

  return {
    activeDesignGraphicId: graphic.id,
    selectedLayerId: graphic.layers.some((layer) => layer.id === selectedLayerId) ? selectedLayerId : null,
    graphic: structuredClone(graphic)
  };
}

function createDesignerUndoActions(actions, options = {}) {
  const capture = () => options.capture?.();
  const wrap = (methodName) => (...args) => {
    capture();
    return actions?.[methodName]?.(...args);
  };

  return {
    ...actions,
    updateLayerProperties: wrap('updateLayerProperties'),
    addTextLayer: wrap('addTextLayer'),
    addRectangleLayer: wrap('addRectangleLayer'),
    addStarLayer: wrap('addStarLayer'),
    addImageAssetAndLayer: wrap('addImageAssetAndLayer'),
    addImageLayerFromAsset: wrap('addImageLayerFromAsset'),
    pasteCopiedLayer: wrap('pasteCopiedLayer'),
    reorderLayer: wrap('reorderLayer'),
    reorderLayerRelative: wrap('reorderLayerRelative'),
    deleteLayer: wrap('deleteLayer'),
    applyBrandColorToSelectedLayer: wrap('applyBrandColorToSelectedLayer')
  };
}

export function getGatewayShowViewModel(session, options = {}) {
  const graphics = Array.isArray(session?.graphics) ? session.graphics : [];
  const assets = Array.isArray(session?.assets) ? session.assets : [];
  const sequenceItems = Array.isArray(session?.operatorRundownItems) ? session.operatorRundownItems : [];
  const sessionId = session?.id || options.sessionId || 'demo';
  const baseHref = options.baseHref
    || (typeof window !== 'undefined'
      ? window.location.href
      : `http://localhost:8000/?view=gateway&session=${sessionId}`);

  return {
    id: sessionId,
    name: normalizeProjectName(session?.meta?.projectName || session?.name || 'Untitled Show'),
    savedGraphicCount: graphics.length,
    includedGraphicCount: graphics.filter((graphic) => graphic?.includeInShow === true).length,
    sequenceItemCount: sequenceItems.length,
    assetCount: assets.length,
    updatedAt: session?.meta?.updatedAt || null,
    links: getViewLinks(sessionId, baseHref, {
      publicAppBaseUrl: options.publicAppBaseUrl
    })
  };
}

export function createGatewayNewShowSeed(sessionId = 'demo') {
  const seed = createDefaultSession(sessionId);
  seed.meta.projectName = 'Untitled Show';
  seed.operatorPreviewGraphic = null;
  seed.programGraphic = null;
  seed.selectedOperatorRundownItemId = null;
  seed.lastLoadedPreviewRundownItemId = null;
  seed.lastTakenProgramRundownItemId = null;
  return seed;
}

export function createProjectExportPayload(session) {
  const project = exportProjectFromSession(session);
  return {
    project,
    json: serializeProject(project),
    fileName: getProjectExportFileName(session),
    mimeType: 'application/json'
  };
}

export function createProjectSaveRequestPayload(session) {
  const payload = createProjectExportPayload(session);
  return {
    name: getProjectNameViewModel(session).name,
    project: payload.project
  };
}

export async function applyProjectImportText(fileText, store, options = {}) {
  const result = importProjectToSessionSeed(fileText);
  if (!result.ok) {
    return {
      ok: false,
      message: `Import failed: ${result.error}`,
      project: null
    };
  }

  if (typeof store?.replaceSessionSeed !== 'function') {
    return {
      ok: false,
      message: 'Import failed: Session replacement is unavailable.',
      project: null
    };
  }

  const sessionSeed = options.mergeMeta && typeof options.mergeMeta === 'object'
    ? {
        ...result.sessionSeed,
        meta: {
          ...(result.sessionSeed.meta || {}),
          ...options.mergeMeta
        }
      }
    : result.sessionSeed;
  const replaced = await store.replaceSessionSeed(sessionSeed);
  if (!replaced) {
    return {
      ok: false,
      message: 'Import failed: Session replacement was rejected.',
      project: null
    };
  }

  return {
    ok: true,
    message: 'Project imported. Preview and Program were cleared.',
    project: result.project
  };
}

export async function applyPersistedProjectImportText(fileText, store, projectApi, options = {}) {
  const parsed = importProjectToSessionSeed(fileText);
  if (!parsed.ok) {
    return {
      ok: false,
      message: `Import failed: ${parsed.error}`,
      project: null,
      projectRow: null
    };
  }

  if (!projectApi?.importProject) {
    return {
      ok: false,
      message: 'Import failed: Saved Shows are unavailable right now.',
      project: null,
      projectRow: null
    };
  }

  const importedResult = await projectApi.importProject({
    name: parsed.project?.name || 'Imported Show',
    project: parsed.project
  });
  if (!importedResult.ok) {
    return {
      ok: false,
      message: getProjectApiStatusMessage(importedResult),
      project: null,
      projectRow: null
    };
  }

  const projectRow = importedResult.project;
  if (!projectRow?.id) {
    return {
      ok: false,
      message: 'Import failed: Saved Show copy was not returned.',
      project: null,
      projectRow: null
    };
  }

  const imported = importProjectToSessionSeed(projectRow?.project);
  if (!imported.ok || typeof store?.replaceSessionSeed !== 'function') {
    return {
      ok: false,
      message: `Import failed: ${imported.error || 'Session replacement is unavailable.'}`,
      project: null,
      projectRow: null
    };
  }

  const sessionSeed = {
    ...imported.sessionSeed,
    meta: {
      ...(imported.sessionSeed.meta || {}),
      projectName: projectRow.name || imported.project.name,
      persistedProjectId: projectRow.id,
      persistedProjectName: projectRow.name || imported.project.name,
      persistedProjectMode: 'account'
    }
  };
  const replaced = await store.replaceSessionSeed(sessionSeed);
  if (!replaced) {
    return {
      ok: false,
      message: 'Import failed: Session replacement was rejected.',
      project: null,
      projectRow: null
    };
  }
  options.onPersistedProjectReady?.();
  await store.startRemoteSync?.();

  resetProjectSaveBaseline(store.getState?.() || sessionSeed);

  return {
    ok: true,
    message: 'Show imported to your account. Preview and Program were cleared.',
    project: imported.project,
    projectRow
  };
}

function bindProjectFileControls(refs, store, options = {}) {
  if (!refs?.exportProjectButton || !refs.importProjectButton || !refs.importProjectInput) return;

  refs.exportProjectButton.addEventListener('click', () => {
    const payload = createProjectExportPayload(options.getSession?.() || store.getState());
    triggerProjectDownload(payload);
    setProjectFileStatus(refs.projectFileStatus, options.exportStatusMessage || 'Project exported.');
  });

  refs.importProjectButton.addEventListener('click', () => refs.importProjectInput.click());
  refs.importProjectInput.addEventListener('change', async () => {
    const [file] = Array.from(refs.importProjectInput.files || []);
    refs.importProjectInput.value = '';
    if (!file) return;

    try {
      const previousSession = options.getSession?.() || store.getState();
      const previousProjectId = getPersistedProjectId(previousSession);
      const fileText = await file.text();
      if (previousProjectId && options.projectApi?.importProject) {
        options.onBeforeProjectSwitch?.();
      }
      const result = previousProjectId && options.projectApi?.importProject
        ? await applyPersistedProjectImportText(fileText, store, options.projectApi, {
            onPersistedProjectReady: () => options.appContext?.markPersistedAuthoringReady?.()
          })
        : await applyProjectImportText(fileText, store);
      if (result.ok && result.projectRow) {
        resetProjectSaveBaseline(options.getSession?.() || store.getState());
      }
      setProjectFileStatus(refs.projectFileStatus, result.ok && options.importSuccessMessage
        ? options.importSuccessMessage
        : result.message);
      if (result.ok) options.onImported?.(result.project, { persistedImport: Boolean(result.projectRow), projectRow: result.projectRow || null });
    } catch (error) {
      setProjectFileStatus(refs.projectFileStatus, `Import failed: ${error.message || 'Could not read project file.'}`);
    }
  });
}

function bindProjectNameControls(refs, actions) {
  if (!refs?.projectNameInput) return;

  const commitProjectName = async () => {
    const renamed = await actions.setProjectName?.(refs.projectNameInput.value);
    if (renamed) setProjectFileStatus(refs.projectFileStatus, 'Show name updated. Save Show to keep it.');
  };

  refs.projectNameSaveButton?.addEventListener('click', commitProjectName);
  refs.projectNameInput.addEventListener('keydown', (event) => {
    if (event.key !== 'Enter') return;
    event.preventDefault();
    commitProjectName();
    refs.projectNameInput.blur();
  });
}

function renderProjectNameControls(refs, session) {
  if (!refs?.projectNameInput) return;
  const model = getProjectNameViewModel(session);
  const activeElement = refs.projectNameInput.ownerDocument?.activeElement || null;
  if (activeElement !== refs.projectNameInput) {
    refs.projectNameInput.value = model.name;
    refs.projectNameInput.setAttribute('value', model.name);
  }
  refs.projectNameInput.title = model.name;
}

function triggerProjectDownload(payload, doc = document) {
  const blob = new Blob([payload.json], { type: payload.mimeType });
  const url = URL.createObjectURL(blob);
  const link = doc.createElement('a');
  link.href = url;
  link.download = payload.fileName;
  link.rel = 'noopener';
  doc.body.append(link);
  link.click();
  link.remove();
  window.setTimeout(() => URL.revokeObjectURL(url), 0);
}

function setProjectFileStatus(root, message) {
  if (!root) return;
  root.textContent = message || '';
}

const PROJECT_SAVE_STATUS = {
  temporary: 'temporary',
  saved: 'saved',
  unsaved: 'unsaved',
  saving: 'saving',
  failed: 'failed',
  imported: 'imported'
};

const projectSaveState = {
  projectId: null,
  savedFingerprint: '',
  status: PROJECT_SAVE_STATUS.temporary,
  message: ''
};

export function getProjectSaveStatusViewModel(session, state = projectSaveState) {
  const projectId = getPersistedProjectId(session);
  if (!projectId) {
    return {
      projectId: null,
      isPersisted: false,
      canSave: false,
      status: PROJECT_SAVE_STATUS.temporary,
      label: 'Temporary — export to keep'
    };
  }

  if (state.projectId !== projectId) {
    return {
      projectId,
      isPersisted: true,
      canSave: true,
      status: PROJECT_SAVE_STATUS.saved,
      label: 'Saved'
    };
  }

  const status = state.status || PROJECT_SAVE_STATUS.saved;
  const labels = {
    [PROJECT_SAVE_STATUS.saved]: 'Saved',
    [PROJECT_SAVE_STATUS.unsaved]: 'Unsaved changes',
    [PROJECT_SAVE_STATUS.saving]: 'Saving...',
    [PROJECT_SAVE_STATUS.failed]: 'Save failed',
    [PROJECT_SAVE_STATUS.imported]: 'Imported. Save Show to update account copy.',
    [PROJECT_SAVE_STATUS.temporary]: 'Temporary — export to keep'
  };

  return {
    projectId,
    isPersisted: true,
    canSave: status !== PROJECT_SAVE_STATUS.saving,
    status,
    label: state.message || labels[status] || labels[PROJECT_SAVE_STATUS.saved]
  };
}

export function getProjectDirtyFingerprint(session) {
  const project = exportProjectFromSession(session);
  const portableProject = JSON.parse(serializeProject(project, {
    pretty: false,
    trailingNewline: false
  }));
  stripVolatileProjectTimestamps(portableProject);
  return JSON.stringify(portableProject);
}

function stripVolatileProjectTimestamps(value) {
  if (!value || typeof value !== 'object') return;
  if (Object.prototype.hasOwnProperty.call(value, 'createdAt')) {
    delete value.createdAt;
  }
  if (Object.prototype.hasOwnProperty.call(value, 'updatedAt')) {
    delete value.updatedAt;
  }
  if (Array.isArray(value)) {
    value.forEach(stripVolatileProjectTimestamps);
    return;
  }
  Object.values(value).forEach(stripVolatileProjectTimestamps);
}

function getPersistedProjectId(session) {
  return session?.meta?.persistedProjectId || null;
}

function resetProjectSaveBaseline(session, status = PROJECT_SAVE_STATUS.saved, message = '') {
  const projectId = getPersistedProjectId(session);
  projectSaveState.projectId = projectId;
  projectSaveState.savedFingerprint = projectId ? getProjectDirtyFingerprint(session) : '';
  projectSaveState.status = projectId ? status : PROJECT_SAVE_STATUS.temporary;
  projectSaveState.message = message;
}

function updateProjectSaveStateFromSession(session) {
  const projectId = getPersistedProjectId(session);
  if (!projectId) {
    projectSaveState.projectId = null;
    projectSaveState.savedFingerprint = '';
    projectSaveState.status = PROJECT_SAVE_STATUS.temporary;
    projectSaveState.message = '';
    return;
  }

  if (projectSaveState.projectId !== projectId) {
    resetProjectSaveBaseline(session);
    return;
  }

  if ([PROJECT_SAVE_STATUS.saving, PROJECT_SAVE_STATUS.failed, PROJECT_SAVE_STATUS.imported].includes(projectSaveState.status)) {
    return;
  }

  const fingerprint = getProjectDirtyFingerprint(session);
  projectSaveState.status = fingerprint === projectSaveState.savedFingerprint
    ? PROJECT_SAVE_STATUS.saved
    : PROJECT_SAVE_STATUS.unsaved;
  projectSaveState.message = '';
}

function renderProjectSaveControls(refs, session) {
  if (!refs?.projectSaveStatus) return;
  const model = getProjectSaveStatusViewModel(session);
  if (refs.projectSaveButton) {
    refs.projectSaveButton.hidden = !model.isPersisted;
    refs.projectSaveButton.disabled = !model.canSave;
  }
  refs.projectSaveStatus.textContent = model.label;
  refs.projectSaveStatus.dataset.projectSaveState = model.status;
}

function bindProjectWorkflowControls(refs, store, options = {}) {
  bindProjectFileControls(refs, store, options);
  const cleanupMenus = bindTopbarMenus(refs, options.appContext);

  refs.projectSaveButton?.addEventListener('click', async () => {
    let session = options.getSession?.() || store.getState();
    session = await commitProjectNameInputBeforeSave(refs, options.actions, session, options.getSession || (() => store.getState()));
    const projectId = getPersistedProjectId(session);
    if (!projectId || !options.projectApi?.saveProject) {
      projectSaveState.status = PROJECT_SAVE_STATUS.temporary;
      projectSaveState.message = '';
      renderProjectSaveControls(refs, session);
      return;
    }

    projectSaveState.projectId = projectId;
    projectSaveState.status = PROJECT_SAVE_STATUS.saving;
    projectSaveState.message = '';
    renderProjectSaveControls(refs, session);

    const result = await options.projectApi.saveProject(projectId, createProjectSaveRequestPayload(session));

    if (!result.ok) {
      projectSaveState.status = PROJECT_SAVE_STATUS.failed;
      projectSaveState.message = 'Save failed';
      setProjectFileStatus(refs.projectFileStatus, getProjectApiStatusMessage(result));
      renderProjectSaveControls(refs, options.getSession?.() || store.getState());
      return;
    }

    const normalizedName = result.project?.name;
    if (normalizedName && normalizedName !== getProjectNameViewModel(store.getState()).name) {
      await options.actions?.setProjectName?.(normalizedName);
      session = options.getSession?.() || store.getState();
    }

    resetProjectSaveBaseline(session);
    renderProjectSaveControls(refs, session);
    setProjectFileStatus(refs.projectFileStatus, 'Show saved.');
  });

  return () => cleanupMenus?.();
}

export async function commitProjectNameInputBeforeSave(refs, actions, session, getSession) {
  const input = refs?.projectNameInput;
  if (!input || !actions?.setProjectName) return session;
  const visibleName = String(input.value || '');
  const currentName = getProjectNameViewModel(session).name;
  if (normalizeProjectName(visibleName, currentName) === currentName) return session;

  await actions.setProjectName(visibleName);
  return getSession?.() || session;
}

function bindTopbarMenus(refs, appContext) {
  const menuPairs = [
    [refs.projectFileMenuButton, refs.projectFileMenu],
    [refs.projectAccountMenuButton, refs.projectAccountMenuPanel]
  ].filter(([button, panel]) => button && panel);

  if (appContext?.client && refs.projectAccountMenu && refs.projectAccountMenuPanel) {
    const email = appContext.user?.email || 'Signed in';
    refs.projectAccountMenu.hidden = false;
    refs.projectAccountMenuPanel.innerHTML = `
      <div class="topbar-menu-user" title="${escapeAttribute(email)}">${escapeHtml(email)}</div>
      <button class="topbar-menu-item" type="button" data-project-account-sign-out>Sign out</button>
    `;
    refs.projectAccountMenuPanel.querySelector('[data-project-account-sign-out]')?.addEventListener('click', async () => {
      await appContext.onSignOut?.();
    });
  }

  const closeMenus = () => {
    menuPairs.forEach(([button, panel]) => {
      panel.hidden = true;
      button.setAttribute('aria-expanded', 'false');
    });
  };

  menuPairs.forEach(([button, panel]) => {
    button.addEventListener('click', (event) => {
      event.stopPropagation();
      const nextHidden = !panel.hidden;
      closeMenus();
      panel.hidden = nextHidden;
      button.setAttribute('aria-expanded', String(!nextHidden));
    });
    panel.addEventListener('click', (event) => event.stopPropagation());
  });

  const handleDocumentKeyDown = (event) => {
    if (event.key === 'Escape') closeMenus();
  };
  document.addEventListener('click', closeMenus);
  document.addEventListener('keydown', handleDocumentKeyDown);

  return () => {
    document.removeEventListener('click', closeMenus);
    document.removeEventListener('keydown', handleDocumentKeyDown);
  };
}

function createGatewayController({ root, route, store, actions, navigate, appContext }) {
  const refs = mountGatewayView(root, {
    viewLinks: getAppViewLinks(route.sessionId, appContext),
    persistedLoading: Boolean(appContext?.projectApi?.listProjects)
  });
  let latestSession = store.getState();
  let gatewayMode = 'local';
  let persistedProjects = [];
  let activePersistedProjectId = appContext?.isPersistedAuthoringReady?.()
    ? latestSession?.meta?.persistedProjectId || null
    : null;
  let isPersistedProjectSwitchPending = false;
  const projectApi = appContext?.projectApi || null;

  if (!gatewayShowListState) {
    gatewayShowListState = createGatewayShowListFromSession(latestSession, {
      id: route.sessionId
    });
  }

  configureGatewayCopy(refs, projectApi?.listProjects ? 'persisted' : 'local');
  renderGatewayAccountControls(refs, appContext);
  if (projectApi?.listProjects) {
    gatewayMode = 'persisted-loading';
    renderPersistedGatewayLoading();
    setProjectFileStatus(refs.projectFileStatus, 'Loading saved Shows...');
  }
  initializePersistedGateway();

  async function initializePersistedGateway() {
    if (!projectApi?.listProjects) {
      renderLocalGateway();
      return;
    }

    const result = await projectApi.listProjects();
    if (result.ok) {
      gatewayMode = 'persisted';
      isPersistedProjectSwitchPending = false;
      persistedProjects = Array.isArray(result.projects) ? result.projects : [];
      configureGatewayCopy(refs, 'persisted');
      renderPersistedGateway();
      setProjectFileStatus(refs.projectFileStatus, persistedProjects.length
        ? 'Saved Shows loaded.'
        : '');
      return;
    }

    gatewayMode = 'local';
    isPersistedProjectSwitchPending = false;
    configureGatewayCopy(refs, 'local');
    renderLocalGateway();
    if (isProjectPersistenceFallback(result)) {
      setProjectFileStatus(refs.projectFileStatus, 'Saved Shows are not enabled here. Temporary local mode is active.');
    } else {
      setProjectFileStatus(refs.projectFileStatus, getProjectApiStatusMessage(result));
    }
  }

  async function activateShow(showId, view = null) {
    const seed = getGatewayShowSessionSeed(gatewayShowListState, showId);
    if (!seed || typeof store.replaceSessionSeed !== 'function') {
      setProjectFileStatus(refs.projectFileStatus, 'Open Show failed: Session replacement is unavailable.');
      return false;
    }

    const isAlreadyActiveShow = gatewayShowListState?.activeShowId === showId;
    gatewayShowListState = {
      ...gatewayShowListState,
      activeShowId: showId
    };
    if (!isAlreadyActiveShow) {
      const replaced = await store.replaceSessionSeed(seed);
      if (!replaced) {
        setProjectFileStatus(refs.projectFileStatus, 'Open Show failed.');
        return false;
      }
    }

    renderGatewayShows(refs, getGatewayShowsViewModel(gatewayShowListState, {
      sessionId: route.sessionId,
      baseHref: window.location.href,
      publicAppBaseUrl: appContext?.publicAppBaseUrl
    }));
    if (view) {
      if (view === 'output') {
        window.open(getAppViewLinks(route.sessionId, appContext).output, '_blank', 'noreferrer');
      } else {
        navigate?.(view);
      }
    }
    return true;
  }

  async function refreshPersistedProjects(message = '') {
    if (!projectApi?.listProjects) return false;
    const result = await projectApi.listProjects();
    if (!result.ok) {
      isPersistedProjectSwitchPending = false;
      renderPersistedGateway();
      setProjectFileStatus(refs.projectFileStatus, getProjectApiStatusMessage(result));
      return false;
    }
    persistedProjects = Array.isArray(result.projects) ? result.projects : [];
    isPersistedProjectSwitchPending = false;
    renderPersistedGateway();
    if (message) setProjectFileStatus(refs.projectFileStatus, message);
    return true;
  }

  async function openPersistedProject(projectId, view = null, projectEnvelope = null) {
    beginPersistedProjectSwitch(projectId, 'Opening saved Show...');
    const result = projectEnvelope || await projectApi.openProject(projectId);
    if (!result?.ok && !projectEnvelope) {
      isPersistedProjectSwitchPending = false;
      renderPersistedGateway();
      setProjectFileStatus(refs.projectFileStatus, getProjectApiStatusMessage(result));
      return false;
    }

    const projectRow = projectEnvelope?.project || result.project;
    const project = projectRow?.project;
    const imported = importProjectToSessionSeed(project);
    if (!imported.ok || typeof store.replaceSessionSeed !== 'function') {
      isPersistedProjectSwitchPending = false;
      renderPersistedGateway();
      setProjectFileStatus(refs.projectFileStatus, `Open Show failed: ${imported.error || 'Session replacement is unavailable.'}`);
      return false;
    }

    const sessionSeed = {
      ...imported.sessionSeed,
      meta: {
        ...(imported.sessionSeed.meta || {}),
        projectName: projectRow.name || imported.project.name,
        persistedProjectId: projectRow.id || projectId,
        persistedProjectName: projectRow.name || imported.project.name,
        persistedProjectMode: 'account'
      }
    };
    const replaced = await store.replaceSessionSeed(sessionSeed);
    if (!replaced) {
      isPersistedProjectSwitchPending = false;
      renderPersistedGateway();
      setProjectFileStatus(refs.projectFileStatus, 'Open Show failed.');
      return false;
    }
    appContext?.markPersistedAuthoringReady?.();
    await store.startRemoteSync?.();

    resetProjectSaveBaseline(sessionSeed);
    activePersistedProjectId = projectRow.id || projectId;
    await refreshPersistedProjects('Show opened. Preview and Program were cleared.');
    if (view) {
      if (view === 'output') {
        window.open(getAppViewLinks(route.sessionId, appContext).output, '_blank', 'noreferrer');
      } else {
        navigate?.(view);
      }
    }
    return true;
  }

  async function createLocalShowFromHome() {
    if (gatewayMode === 'persisted-loading') {
      setProjectFileStatus(refs.projectFileStatus, 'Saved Shows are still loading.');
      return;
    }
    if (gatewayMode === 'persisted') {
      await createPersistedShowFromHome();
      return;
    }

    gatewayShowListState = addGatewayNewShow(gatewayShowListState);
    const created = await activateShow(gatewayShowListState.activeShowId);
    setProjectFileStatus(refs.projectFileStatus, created
      ? 'New local Show created. Preview and Program were cleared.'
      : 'Create New Show failed.');
  }

  async function createPersistedShowFromHome() {
    beginPersistedProjectSwitch(null, 'Creating saved Show...');
    const name = getNextPersistedUntitledShowName(persistedProjects);
    const seed = createGatewayNewShowSeed(route.sessionId);
    seed.meta.projectName = name;
    const payload = createProjectExportPayload(seed);
    const result = await projectApi.createProject({
      name,
      project: payload.project,
      source: 'created'
    });

    if (!result.ok) {
      isPersistedProjectSwitchPending = false;
      renderPersistedGateway();
      setProjectFileStatus(refs.projectFileStatus, getProjectApiStatusMessage(result));
      return;
    }

    await openPersistedProject(result.project.id, null, result);
    setProjectFileStatus(refs.projectFileStatus, 'New saved Show created. Preview and Program were cleared.');
  }

  refs.createNewShowButton?.addEventListener('click', createLocalShowFromHome);
  refs.templateCreateShowButton?.addEventListener('click', createLocalShowFromHome);

  refs.importProjectButton?.addEventListener('click', () => refs.importProjectInput?.click());
  refs.importProjectInput?.addEventListener('change', async () => {
    const [file] = Array.from(refs.importProjectInput.files || []);
    refs.importProjectInput.value = '';
    if (!file) return;
    try {
      if (gatewayMode === 'persisted-loading') {
        setProjectFileStatus(refs.projectFileStatus, 'Saved Shows are still loading.');
        return;
      }
      if (gatewayMode === 'persisted') {
        beginPersistedProjectSwitch(null, 'Importing Show to your account...');
        const fileText = await file.text();
        const parsed = JSON.parse(fileText);
        const result = await projectApi.importProject({
          name: parsed?.name || parsed?.project?.name || 'Imported Show',
          project: parsed
        });
        if (!result.ok) {
          isPersistedProjectSwitchPending = false;
          renderPersistedGateway();
          setProjectFileStatus(refs.projectFileStatus, getProjectApiStatusMessage(result));
          return;
        }
        await refreshPersistedProjects('Show imported to your account.');
        await openPersistedProject(result.project.id, null, result);
        return;
      }

      const result = addImportedGatewayShow(gatewayShowListState, await file.text());
      if (!result.ok) {
        setProjectFileStatus(refs.projectFileStatus, `Import failed: ${result.error}`);
        return;
      }

      gatewayShowListState = result.gatewayState;
      const activated = await activateShow(result.show.id);
      setProjectFileStatus(refs.projectFileStatus, activated
        ? 'Show imported into local list. Preview and Program were cleared.'
        : 'Import failed: Session replacement was rejected.');
    } catch (error) {
      if (gatewayMode === 'persisted') {
        isPersistedProjectSwitchPending = false;
        renderPersistedGateway();
      }
      setProjectFileStatus(refs.projectFileStatus, `Import failed: ${error.message || 'Could not read project file.'}`);
    }
  });

  refs.showList?.addEventListener('click', async (event) => {
    const openControl = event.target.closest('[data-gateway-open-show]');
    const actionControl = event.target.closest('[data-gateway-show-action]');
    const control = openControl || actionControl;
    if (!control) return;

    const showId = control.dataset.showId;
    const show = gatewayMode === 'persisted'
      ? persistedProjects.find((item) => item.id === showId)
      : gatewayShowListState?.shows?.find((item) => item.id === showId);
    if (!show) return;

    event.preventDefault();
    const action = control.dataset.gatewayOpenShow || control.dataset.gatewayShowAction;

    if (action === 'designer' || action === 'operator' || action === 'output') {
      if (gatewayMode === 'persisted') {
        await openPersistedProject(showId, action);
        return;
      }
      await activateShow(showId, action);
      return;
    }

    if (action === 'rename') {
      const nextName = window.prompt('Rename Show', show.name);
      if (nextName === null) return;
      if (gatewayMode === 'persisted') {
        const result = await projectApi.patchProject(showId, { name: nextName });
        if (!result.ok) {
          setProjectFileStatus(refs.projectFileStatus, getProjectApiStatusMessage(result));
          return;
        }
        await refreshPersistedProjects('Show renamed.');
        if (activePersistedProjectId === showId) {
          await actions?.setProjectName?.(result.project?.name || nextName);
        }
        return;
      }
      gatewayShowListState = renameGatewayShow(gatewayShowListState, showId, nextName);
      const activated = gatewayShowListState.activeShowId === showId
        ? await activateShow(showId)
        : true;
      setProjectFileStatus(refs.projectFileStatus, activated ? 'Show renamed.' : 'Rename failed.');
      return;
    }

    if (action === 'duplicate') {
      if (gatewayMode === 'persisted') return;
      gatewayShowListState = duplicateGatewayShow(gatewayShowListState, showId);
      const activated = await activateShow(gatewayShowListState.activeShowId);
      setProjectFileStatus(refs.projectFileStatus, activated
        ? 'Show duplicated. Preview and Program were cleared.'
        : 'Duplicate failed.');
      return;
    }

    if (action === 'delete') {
      const nextState = deleteGatewayShow(gatewayShowListState, showId);
      if (nextState.deletionBlocked) {
        setProjectFileStatus(refs.projectFileStatus, nextState.message || 'Keep at least one local Show in the gateway.');
        return;
      }
      gatewayShowListState = nextState;
      if (showId === gatewayShowListState.activeShowId) {
        renderGatewayShows(refs, getGatewayShowsViewModel(gatewayShowListState, {
          sessionId: route.sessionId,
          baseHref: window.location.href
        }));
        return;
      }
      const activated = await activateShow(gatewayShowListState.activeShowId);
      setProjectFileStatus(refs.projectFileStatus, activated ? 'Show deleted.' : 'Delete failed.');
      return;
    }

    if (action === 'archive') {
      if (gatewayMode !== 'persisted') return;
      const result = await projectApi.patchProject(showId, { archived: true });
      if (!result.ok) {
        setProjectFileStatus(refs.projectFileStatus, getProjectApiStatusMessage(result));
        return;
      }
      if (activePersistedProjectId === showId) {
        beginPersistedProjectSwitch(null, 'Archiving current Show...');
        activePersistedProjectId = null;
        appContext?.clearPersistedAuthoringReady?.();
        await store.replaceSessionSeed?.(createGatewayNewShowSeed(route.sessionId));
      }
      persistedProjects = persistedProjects.filter((project) => project.id !== showId);
      isPersistedProjectSwitchPending = false;
      renderPersistedGateway();
      setProjectFileStatus(refs.projectFileStatus, 'Show archived.');
      return;
    }

    if (action === 'export') {
      if (gatewayMode === 'persisted') {
        const result = await projectApi.exportProject(showId);
        if (!result.ok || !result.project) {
          setProjectFileStatus(refs.projectFileStatus, getProjectApiStatusMessage(result));
          return;
        }
        triggerProjectDownload({
          project: result.project,
          json: serializeProject(result.project),
          fileName: result.fileName || getGatewayShowFileName(show.name),
          mimeType: 'application/json'
        });
        setProjectFileStatus(refs.projectFileStatus, 'Show exported.');
        return;
      }
      const payload = createGatewayShowExportPayload(show);
      if (!payload) {
        setProjectFileStatus(refs.projectFileStatus, 'Export failed.');
        return;
      }
      triggerProjectDownload(payload);
      setProjectFileStatus(refs.projectFileStatus, 'Show exported.');
    }
  });

  const controller = {
    render(session) {
      latestSession = session;
      if (gatewayMode === 'persisted') {
        if (!isPersistedProjectSwitchPending && appContext?.isPersistedAuthoringReady?.()) {
          activePersistedProjectId = session?.meta?.persistedProjectId || activePersistedProjectId;
        }
        renderPersistedGateway();
      } else if (gatewayMode === 'persisted-loading') {
        renderPersistedGatewayLoading();
      } else {
        gatewayShowListState = syncGatewayActiveShowFromSession(gatewayShowListState, session);
        renderLocalGateway();
      }
    }
  };

  return controller;

  function renderLocalGateway() {
    renderGatewayShows(refs, getGatewayShowsViewModel(gatewayShowListState, {
      sessionId: route.sessionId,
      baseHref: window.location.href,
      publicAppBaseUrl: appContext?.publicAppBaseUrl
    }));
  }

  function renderPersistedGateway() {
    renderGatewayShows(refs, getPersistedGatewayShowsViewModel(persistedProjects, {
      activeProjectId: isPersistedProjectSwitchPending ? null : activePersistedProjectId,
      sessionId: route.sessionId,
      baseHref: window.location.href,
      publicAppBaseUrl: appContext?.publicAppBaseUrl
    }));
  }

  function renderPersistedGatewayLoading() {
    renderGatewayShows(refs, getPersistedGatewayShowsLoadingViewModel());
  }

  function beginPersistedProjectSwitch(projectId = null, message = 'Loading saved Show...') {
    isPersistedProjectSwitchPending = true;
    activePersistedProjectId = projectId;
    renderPersistedGateway();
    setProjectFileStatus(refs.projectFileStatus, message);
    appContext?.onBeforeProjectSwitch?.();
  }
}

function renderGatewayShows(refs, model) {
  if (!refs?.showList) return;
  refs.showList.innerHTML = renderGatewayShowListMarkup(model);
}

function configureGatewayCopy(refs, mode) {
  if (!refs) return;
  const persisted = mode === 'persisted';
  if (refs.gatewayHeroCopy) {
    refs.gatewayHeroCopy.innerHTML = persisted
      ? 'Saved Shows live in your account. Live Preview and Program state are not saved.'
      : 'Create and operate broadcast Shows. Local drafts live in this browser session for now; export a <code>.gfxproject.json</code> copy to keep them.';
  }
  if (refs.gatewayModeBadge) {
    refs.gatewayModeBadge.textContent = persisted ? 'Saved to account' : 'Temporary';
  }
  if (refs.gatewayHelper) {
    refs.gatewayHelper.innerHTML = persisted
      ? 'Open a saved Show to work. Use Export for a portable copy. Explicit cloud save for edits is coming next.'
      : 'Temporary local drafts. Open a Show to work, or export <code>.gfxproject.json</code> when you want a durable copy.';
  }
}

function renderGatewayAccountControls(refs, appContext) {
  const root = refs?.gatewayAccountControls;
  if (!root || !appContext?.client || !appContext?.onSignOut) return;

  const email = appContext.user?.email || 'Signed in';
  root.hidden = false;
  root.innerHTML = `
    <div class="topbar-auth-controls" data-gateway-auth-controls>
      <span class="topbar-auth-user" title="${escapeAttribute(email)}">${escapeHtml(email)}</span>
      <button class="tool-btn secondary" type="button" data-gateway-sign-out>Sign out</button>
    </div>
  `;

  root.querySelector('[data-gateway-sign-out]')?.addEventListener('click', () => {
    appContext.onSignOut();
  });
}

export function renderGatewayShowListMarkup(model) {
  const shows = Array.isArray(model?.shows) ? model.shows : [];
  if (!shows.length) {
    return `<div class="empty-note">${escapeHtml(model?.emptyMessage || 'No local Shows yet.')}</div>`;
  }

  return shows.map((show) => show.isLoadingPlaceholder ? renderGatewayShowLoadingPlaceholder(show) : `
    <article class="gateway-show-item${show.isActive ? ' is-active' : ''}" data-gateway-show-card data-show-id="${escapeAttribute(show.id)}">
      <div class="gateway-show-item-heading">
        <div>
          <div class="gateway-kicker">${escapeHtml(show.kickerLabel || (show.isActive ? 'Current Show' : 'Local Show'))}</div>
          <h2>${escapeHtml(show.name)}</h2>
          ${show.updatedAt ? `<p class="gateway-show-updated">Updated ${escapeHtml(formatGatewayDate(show.updatedAt))}</p>` : ''}
        </div>
        <div class="gateway-show-badges">
          ${renderGatewayCardBadge(show.statusLabel)}
          ${renderGatewayCardBadge(show.sourceLabel)}
          ${renderGatewayCardBadge(show.storageLabel)}
          ${renderGatewayCardBadge(show.persistenceLabel, 'gateway-card-badge--warning')}
        </div>
      </div>
      <div class="gateway-show-stats">
        <div class="gateway-stat">
          <span>${show.savedGraphicCount}</span>
          <label>Saved graphics</label>
        </div>
        ${show.includedGraphicCount === null ? '' : `<div class="gateway-stat">
          <span>${show.includedGraphicCount}</span>
          <label>Included</label>
        </div>`}
        <div class="gateway-stat">
          <span>${show.sequenceItemCount}</span>
          <label>Sequence items</label>
        </div>
        <div class="gateway-stat">
          <span>${show.assetCount}</span>
          <label>Assets</label>
        </div>
      </div>
      <div class="gateway-show-actions gateway-show-actions--primary" aria-label="Open Show surfaces">
        <a class="tool-btn primary" href="${escapeAttribute(show.links.designer)}" data-gateway-open-show="designer" data-show-id="${escapeAttribute(show.id)}">Open Designer</a>
        <a class="tool-btn" href="${escapeAttribute(show.links.operator)}" data-gateway-open-show="operator" data-show-id="${escapeAttribute(show.id)}">Open Operator</a>
        <a class="tool-btn" href="${escapeAttribute(show.links.output)}" target="_blank" rel="noreferrer" data-gateway-open-show="output" data-show-id="${escapeAttribute(show.id)}">Open Output</a>
      </div>
      <div class="gateway-show-actions gateway-show-actions--management" aria-label="Manage Show card">
        <button class="tool-btn secondary" type="button" data-gateway-show-action="rename" data-show-id="${escapeAttribute(show.id)}">Rename</button>
        ${show.mode === 'persisted' ? '' : `<button class="tool-btn secondary" type="button" data-gateway-show-action="duplicate" data-show-id="${escapeAttribute(show.id)}">Duplicate</button>`}
        <button class="tool-btn secondary" type="button" title="Export this Show card as a .gfxproject.json file" data-gateway-show-action="export" data-show-id="${escapeAttribute(show.id)}">Export${show.mode === 'persisted' ? '' : ' This Show'}</button>
        ${show.mode === 'persisted'
          ? `<button class="tool-btn secondary danger-subtle" type="button" title="Archive this saved Show" data-gateway-show-action="archive" data-show-id="${escapeAttribute(show.id)}">Archive</button>`
          : `<button class="tool-btn secondary danger-subtle" type="button" title="Delete this session-only Show card" data-gateway-show-action="delete" data-show-id="${escapeAttribute(show.id)}">Delete</button>`}
      </div>
    </article>
  `).join('');
}

function renderGatewayShowLoadingPlaceholder(show) {
  return `
    <article class="gateway-show-item gateway-show-item--loading" data-gateway-show-loading data-show-id="${escapeAttribute(show.id)}" aria-busy="true">
      <div class="gateway-show-item-heading">
        <div>
          <div class="gateway-kicker">${escapeHtml(show.kickerLabel || 'Saved Show')}</div>
          <h2>${escapeHtml(show.name || 'Loading saved Shows...')}</h2>
        </div>
        <div class="gateway-show-badges">
          ${renderGatewayCardBadge(show.storageLabel || 'Saved to account')}
        </div>
      </div>
      <div class="gateway-show-stats">
        <div class="gateway-stat">
          <span>${escapeHtml(show.savedGraphicCount)}</span>
          <label>Saved graphics</label>
        </div>
        <div class="gateway-stat">
          <span>${escapeHtml(show.sequenceItemCount)}</span>
          <label>Sequence items</label>
        </div>
        <div class="gateway-stat">
          <span>${escapeHtml(show.assetCount)}</span>
          <label>Assets</label>
        </div>
      </div>
      <div class="gateway-show-actions gateway-show-actions--primary" aria-hidden="true">
        <span class="tool-btn primary is-disabled">Open Designer</span>
        <span class="tool-btn is-disabled">Open Operator</span>
        <span class="tool-btn is-disabled">Open Output</span>
      </div>
    </article>
  `;
}

function renderGatewayCardBadge(label, modifier = '') {
  if (!label) return '';
  return `<span class="gateway-card-badge${modifier ? ` ${modifier}` : ''}">${escapeHtml(label)}</span>`;
}

export function getPersistedAuthoringRestoreMessage(session, appContext) {
  if (!appContext?.projectApi) return '';
  if (appContext.isSessionRestorePending?.()) return 'Restoring saved Show...';
  if (!appContext.isPersistedAuthoringReady?.()) return 'Open a saved Show from Home.';
  if (!getPersistedProjectId(session)) return 'Open a saved Show from Home.';
  return '';
}

function renderDesignerRestoreState(refs, message) {
  renderProjectNameRestoreState(refs, message);
  renderProjectSaveControls(refs, createGatewayNewShowSeed('restoring'));
  setProjectFileStatus(refs.projectFileStatus, message);
  refs.addTextButton.disabled = true;
  refs.addRectangleButton.disabled = true;
  refs.addAccentStripButton.disabled = true;
  refs.addPillButton.disabled = true;
  refs.addBadgeButton.disabled = true;
  refs.addStarButton.disabled = true;
  refs.uploadImageButton.disabled = true;
  if (refs.brandCard) refs.brandCard.innerHTML = `<div class="empty-note">${escapeHtml(message)}</div>`;
  if (refs.imageBin) refs.imageBin.innerHTML = '';
  if (refs.graphicLibrary) refs.graphicLibrary.innerHTML = '';
  if (refs.designerElements) refs.designerElements.innerHTML = '';
  if (refs.layerList) refs.layerList.innerHTML = '';
  if (refs.contextToolbar) refs.contextToolbar.innerHTML = '';
  if (refs.layerInspector) refs.layerInspector.innerHTML = '';
  if (refs.diagnostics) refs.diagnostics.innerHTML = '';
  renderGraphicOrEmpty(refs.previewRoot, null, message);
}

function renderOperatorRestoreState(refs, message) {
  renderProjectNameRestoreState(refs, message);
  renderProjectSaveControls(refs, createGatewayNewShowSeed('restoring'));
  setProjectFileStatus(refs.projectFileStatus, message);
  refs.readNextButton.disabled = true;
  refs.takeButton.disabled = true;
  refs.swapButton.disabled = true;
  refs.clearPreviewButton.disabled = true;
  refs.clearProgramButton.disabled = true;
  refs.clearBothButton.disabled = true;
  if (refs.graphicBin) refs.graphicBin.innerHTML = `<div class="empty-note">${escapeHtml(message)}</div>`;
  if (refs.shortcuts) refs.shortcuts.innerHTML = '';
  if (refs.diagnostics) refs.diagnostics.innerHTML = '';
  renderSnapshotStatus(refs.previewStatus, { state: 'empty', label: 'Empty', detail: message });
  renderSnapshotStatus(refs.programStatus, { state: 'empty', label: 'Empty', detail: message });
  renderGraphicOrEmpty(refs.previewRoot, null, message);
  renderGraphicOrEmpty(refs.programRoot, null, message);
}

function renderProjectNameRestoreState(refs, message) {
  if (!refs?.projectNameInput) return;
  refs.projectNameInput.value = message;
  refs.projectNameInput.setAttribute('value', message);
  refs.projectNameInput.title = message;
}

function formatGatewayDate(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return 'recently';
  return date.toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit'
  });
}

function getAppViewLinks(sessionId, appContext = {}) {
  return getViewLinks(sessionId, window.location.href, {
    publicAppBaseUrl: appContext?.publicAppBaseUrl
  });
}

function createDesignerController({ root, route, store, actions, appContext }) {
  const refs = mountDesignerView(root, {
    viewLinks: getAppViewLinks(route.sessionId, appContext)
  });
  let selectedLayerId = null;
  let latestSession = store.getState();
  let dragState = null;
  let resizeState = null;
  let rotationState = null;
  let editingTextLayerId = null;
  let editingTextDraft = null;
  let copiedDesignerLayer = null;
  let lastTextLayerPointerDown = null;
  let isRenderingDesignerCanvas = false;
  let designerUndoSnapshot = null;

  const designerActions = createDesignerUndoActions(actions, {
    capture: captureDesignerUndoSnapshot
  });

  function captureDesignerUndoSnapshot() {
    const snapshot = createDesignerUndoSnapshot(latestSession, selectedLayerId);
    if (!snapshot) return false;
    designerUndoSnapshot = snapshot;
    return true;
  }

  function clearDesignerUndoSnapshot() {
    designerUndoSnapshot = null;
  }

  function clearDesignerTransientState() {
    selectedLayerId = null;
    editingTextLayerId = null;
    editingTextDraft = null;
    copiedDesignerLayer = null;
    lastTextLayerPointerDown = null;
    dragState = null;
    resizeState = null;
    rotationState = null;
    clearDesignerUndoSnapshot();
    root.classList.remove('is-dragging-layer', 'is-resizing-layer', 'is-rotating-layer');
    document.body?.classList.remove('is-dragging-layer', 'is-resizing-layer', 'is-rotating-layer');
    refs.previewRoot?.querySelectorAll('[data-text-edit-layer]').forEach((editor) => editor.remove());
    refs.previewRoot?.querySelectorAll('.is-editing-text').forEach((node) => node.classList.remove('is-editing-text'));
  }

  function undoDesignerEdit() {
    const snapshot = designerUndoSnapshot;
    if (!snapshot || !actions?.restoreDesignerGraphic) return false;

    designerUndoSnapshot = null;
    selectedLayerId = snapshot.selectedLayerId;
    editingTextLayerId = null;
    editingTextDraft = null;
    lastTextLayerPointerDown = null;

    const restored = actions.restoreDesignerGraphic(snapshot.graphic, snapshot.activeDesignGraphicId);
    if (isPromiseLike(restored)) {
      return restored.then((didRestore) => {
        if (!didRestore) {
          designerUndoSnapshot = snapshot;
          return false;
        }
        controller.render(latestSession);
        return true;
      });
    }
    if (!restored) {
      designerUndoSnapshot = snapshot;
      return false;
    }

    controller.render(latestSession);
    return true;
  }

  function selectLayer(layerId) {
    if (editingTextLayerId && editingTextLayerId !== layerId) {
      commitEditingTextDraft();
      editingTextLayerId = null;
      editingTextDraft = null;
    }
    if (lastTextLayerPointerDown?.layerId !== layerId) lastTextLayerPointerDown = null;
    selectedLayerId = layerId;
    controller.render(latestSession);
  }

  function clearDesignerLayerSelection() {
    if (!selectedLayerId && !editingTextLayerId && !lastTextLayerPointerDown) return false;
    commitEditingTextDraft();
    selectedLayerId = null;
    editingTextLayerId = null;
    editingTextDraft = null;
    lastTextLayerPointerDown = null;
    controller.render(latestSession);
    return true;
  }

  function beginLayerDrag(event, layerId) {
    if (resizeState || rotationState) return;
    if (editingTextLayerId === layerId) return;
    const graphic = getGraphicById(latestSession, latestSession.activeDesignGraphicId);
    const layer = graphic?.layers.find((item) => item.id === layerId);
    const stage = refs.previewRoot.querySelector('.graphic-stage');
    if (!graphic || !layer || !stage) return;

    if (layer.type === 'text' && isRepeatedTextLayerEditGesture(event, lastTextLayerPointerDown, layerId)) {
      event.preventDefault();
      beginTextEditing(event, layerId);
      return;
    }
    lastTextLayerPointerDown = layer.type === 'text'
      ? {
          layerId,
          at: Date.now(),
          clientX: event.clientX,
          clientY: event.clientY
        }
      : null;

    event.preventDefault();
    selectedLayerId = layerId;
    const stageRect = stage.getBoundingClientRect();
    if (!stageRect.width || !stageRect.height) return;

    dragState = {
      graphicId: graphic.id,
      layerId,
      startClientX: event.clientX,
      startClientY: event.clientY,
      startX: layer.x,
      startY: layer.y,
      scaleX: graphic.width / stageRect.width,
      scaleY: graphic.height / stageRect.height,
      x: layer.x,
      y: layer.y
    };
    root.classList.add('is-dragging-layer');
    controller.render(latestSession);
  }

  function beginLayerResize(event, layerId, handle) {
    if (editingTextLayerId || rotationState) return;
    const graphic = getGraphicById(latestSession, latestSession.activeDesignGraphicId);
    const layer = graphic?.layers.find((item) => item.id === layerId);
    const stage = refs.previewRoot.querySelector('.graphic-stage');
    if (!graphic || !layer || !stage || !canResizeLayer(layer)) return;

    event.preventDefault();
    selectedLayerId = layerId;
    const stageRect = stage.getBoundingClientRect();
    if (!stageRect.width || !stageRect.height) return;

    resizeState = {
      graphicId: graphic.id,
      layerId,
      handle,
      startClientX: event.clientX,
      startClientY: event.clientY,
      startX: layer.x,
      startY: layer.y,
      startWidth: layer.width,
      startHeight: layer.height,
      scaleX: graphic.width / stageRect.width,
      scaleY: graphic.height / stageRect.height,
      x: layer.x,
      y: layer.y,
      width: layer.width,
      height: layer.height
    };
    root.classList.add('is-resizing-layer');
    controller.render(latestSession);
  }

  function beginLayerRotation(event, layerId) {
    if (editingTextLayerId || dragState || resizeState) return;
    const graphic = getGraphicById(latestSession, latestSession.activeDesignGraphicId);
    const layer = graphic?.layers.find((item) => item.id === layerId);
    const stage = refs.previewRoot.querySelector('.graphic-stage');
    if (!graphic || !layer || !stage || !canRotateLayer(layer)) return;

    event.preventDefault();
    selectedLayerId = layerId;
    const stageRect = stage.getBoundingClientRect();
    if (!stageRect.width || !stageRect.height) return;

    const centerX = layer.x + (layer.width / 2);
    const centerY = layer.y + (layer.height / 2);
    const startAngle = getPointerAngleDegrees(event, stageRect, graphic, centerX, centerY);

    rotationState = {
      graphicId: graphic.id,
      layerId,
      centerX,
      centerY,
      startAngle,
      startRotation: Number(layer.rotation) || 0,
      rotation: Number(layer.rotation) || 0
    };
    root.classList.add('is-rotating-layer');
    controller.render(latestSession);
  }

  function handlePointerMove(event) {
    if (resizeState) {
      updateResizeDraft(event);
      return;
    }
    if (rotationState) {
      updateRotationDraft(event);
      return;
    }
    if (!dragState) return;

    dragState.x = Math.round(dragState.startX + ((event.clientX - dragState.startClientX) * dragState.scaleX));
    dragState.y = Math.round(dragState.startY + ((event.clientY - dragState.startClientY) * dragState.scaleY));

    const node = refs.previewRoot.querySelector(`[data-layer-id="${dragState.layerId}"]`);
    if (!node) return;
    node.style.left = `${dragState.x}px`;
    node.style.top = `${dragState.y}px`;
  }

  function updateResizeDraft(event) {
    if (!resizeState) return;

    const dx = (event.clientX - resizeState.startClientX) * resizeState.scaleX;
    const dy = (event.clientY - resizeState.startClientY) * resizeState.scaleY;
    const draft = getResizeDraft(resizeState, dx, dy);
    Object.assign(resizeState, draft);

    const node = refs.previewRoot.querySelector(`[data-layer-id="${resizeState.layerId}"]`);
    if (!node) return;
    node.style.left = `${resizeState.x}px`;
    node.style.top = `${resizeState.y}px`;
    node.style.width = `${resizeState.width}px`;
    node.style.height = `${resizeState.height}px`;
  }

  function updateRotationDraft(event) {
    if (!rotationState) return;

    const graphic = getGraphicById(latestSession, rotationState.graphicId);
    const layer = graphic?.layers.find((item) => item.id === rotationState.layerId);
    const stage = refs.previewRoot.querySelector('.graphic-stage');
    const stageRect = stage?.getBoundingClientRect();
    if (!graphic || !layer || !stageRect?.width || !stageRect?.height) return;

    const angle = getPointerAngleDegrees(
      event,
      stageRect,
      graphic,
      rotationState.centerX,
      rotationState.centerY
    );
    rotationState.rotation = Math.round(rotationState.startRotation + angle - rotationState.startAngle);

    const node = refs.previewRoot.querySelector(`[data-layer-id="${rotationState.layerId}"]`);
    if (!node) return;
    node.style.transform = getLayerTransformStyle({
      ...layer,
      rotation: rotationState.rotation
    });
    node.style.transformOrigin = 'center center';
  }

  function endLayerDrag() {
    if (resizeState) {
      endLayerResize();
      return;
    }
    if (rotationState) {
      endLayerRotation();
      return;
    }
    if (!dragState) return;

    const finalPosition = {
      x: dragState.x,
      y: dragState.y
    };
    const { graphicId, layerId } = dragState;
    dragState = null;
    root.classList.remove('is-dragging-layer');
    designerActions.updateLayerProperties(graphicId, layerId, finalPosition);
  }

  function endLayerResize() {
    if (!resizeState) return;

    const finalBounds = {
      x: resizeState.x,
      y: resizeState.y,
      width: resizeState.width,
      height: resizeState.height
    };
    const { graphicId, layerId } = resizeState;
    resizeState = null;
    root.classList.remove('is-resizing-layer');
    designerActions.updateLayerProperties(graphicId, layerId, finalBounds);
  }

  function endLayerRotation() {
    if (!rotationState) return;

    const finalRotation = {
      rotation: rotationState.rotation
    };
    const { graphicId, layerId } = rotationState;
    rotationState = null;
    root.classList.remove('is-rotating-layer');
    designerActions.updateLayerProperties(graphicId, layerId, finalRotation);
  }

  window.addEventListener('pointermove', handlePointerMove);
  window.addEventListener('pointerup', endLayerDrag);
  refs.contextToolbar.addEventListener('pointerdown', exitTextEditingForDesignerControl, { capture: true });
  refs.contextToolbar.addEventListener('focusin', exitTextEditingForDesignerControl);
  refs.layerInspector.addEventListener('pointerdown', exitTextEditingForDesignerControl, { capture: true });
  refs.layerInspector.addEventListener('focusin', exitTextEditingForDesignerControl);
  refs.resetButton.addEventListener('click', () => store.resetSession());
  bindProjectNameControls(refs, actions);
  const cleanupProjectWorkflowControls = bindProjectWorkflowControls(refs, store, {
    getSession: () => latestSession,
    actions,
    appContext,
    projectApi: appContext?.projectApi,
    onBeforeProjectSwitch: clearDesignerTransientState,
    onImported: (project, context = {}) => {
      clearDesignerTransientState();
      if (context.persistedImport) {
        resetProjectSaveBaseline(store.getState());
        renderProjectSaveControls(refs, store.getState());
        return;
      }
      if (getPersistedProjectId(store.getState())) {
        projectSaveState.projectId = getPersistedProjectId(store.getState());
        projectSaveState.status = PROJECT_SAVE_STATUS.imported;
        projectSaveState.message = 'Imported. Save Show to update account copy.';
        renderProjectSaveControls(refs, store.getState());
      }
    }
  });
  refs.addTextButton.addEventListener('click', async () => {
    const graphic = getGraphicById(latestSession, latestSession.activeDesignGraphicId);
    if (!graphic) return;

    const layer = createDefaultTextLayer({
      id: createLayerId(),
      ...getBrandTextDefaults(latestSession.brandSettings)
    }, graphic.layers.length);
    const added = await designerActions.addTextLayer(graphic.id, layer);
    if (!added) return;

    selectedLayerId = layer.id;
    controller.render(latestSession);
  });
  refs.addRectangleButton.addEventListener('click', async () => {
    const graphic = getGraphicById(latestSession, latestSession.activeDesignGraphicId);
    if (!graphic) return;

    const layer = createDefaultRectangleLayer({
      id: createLayerId('rect'),
      ...getBrandElementDefaults(latestSession.brandSettings, 'rectangle')
    }, graphic.layers.length);
    const added = await designerActions.addRectangleLayer(graphic.id, layer);
    if (!added) return;

    selectedLayerId = layer.id;
    controller.render(latestSession);
  });
  refs.addAccentStripButton.addEventListener('click', async () => {
    const graphic = getGraphicById(latestSession, latestSession.activeDesignGraphicId);
    if (!graphic) return;

    const layer = createDefaultAccentStripLayer({
      id: createLayerId('strip'),
      ...getBrandElementDefaults(latestSession.brandSettings, 'accentStrip')
    }, graphic.layers.length);
    const added = await designerActions.addRectangleLayer(graphic.id, layer);
    if (!added) return;

    selectedLayerId = layer.id;
    controller.render(latestSession);
  });
  refs.addPillButton.addEventListener('click', async () => {
    const graphic = getGraphicById(latestSession, latestSession.activeDesignGraphicId);
    if (!graphic) return;

    const layer = createDefaultPillLayer({
      id: createLayerId('pill'),
      ...getBrandElementDefaults(latestSession.brandSettings, 'pill')
    }, graphic.layers.length);
    const added = await designerActions.addRectangleLayer(graphic.id, layer);
    if (!added) return;

    selectedLayerId = layer.id;
    controller.render(latestSession);
  });
  refs.addBadgeButton.addEventListener('click', async () => {
    const graphic = getGraphicById(latestSession, latestSession.activeDesignGraphicId);
    if (!graphic) return;

    const layer = createDefaultBadgeLayer({
      id: createLayerId('badge'),
      ...getBrandElementDefaults(latestSession.brandSettings, 'badge')
    }, graphic.layers.length);
    const added = await designerActions.addRectangleLayer(graphic.id, layer);
    if (!added) return;

    selectedLayerId = layer.id;
    controller.render(latestSession);
  });
  refs.addStarButton.addEventListener('click', async () => {
    const graphic = getGraphicById(latestSession, latestSession.activeDesignGraphicId);
    if (!graphic) return;

    const layer = createDefaultStarLayer({
      id: createLayerId('star'),
      ...getBrandElementDefaults(latestSession.brandSettings, 'star')
    }, graphic.layers.length);
    const added = await designerActions.addStarLayer(graphic.id, layer);
    if (!added) return;

    selectedLayerId = layer.id;
    controller.render(latestSession);
  });
  refs.uploadImageButton.addEventListener('click', () => refs.uploadImageInput.click());
  refs.uploadImageInput.addEventListener('change', async () => {
    const [file] = Array.from(refs.uploadImageInput.files || []);
    refs.uploadImageInput.value = '';
    if (!file) return;
    await handleImageUpload(file);
  });
  const handleDesignerWindowKeyDown = (event) => {
    const key = String(event?.key || '').toLowerCase();
    const commandKey = !!(event?.metaKey || event?.ctrlKey);
    if (editingTextLayerId && commandKey && !event?.altKey && !event?.shiftKey && key === 'z') {
      event.preventDefault();
      endTextEditing();
      undoDesignerEdit();
      return;
    }
    if (editingTextLayerId && event.key === 'Escape') {
      event.preventDefault();
      endTextEditing();
      return;
    }
    handleDesignerKeyboardShortcut(event, latestSession, selectedLayerId, designerActions, {
      isTextEditing: () => !!editingTextLayerId,
      clearSelectedLayer: () => {
        selectedLayerId = null;
        editingTextLayerId = null;
      },
      setCopiedLayer: (layer) => {
        copiedDesignerLayer = structuredClone(layer);
      },
      getCopiedLayer: () => copiedDesignerLayer,
      createPastedLayerId: (layer) => createLayerId(`${layer?.type || 'layer'}-copy`),
      selectLayer: (layerId) => {
        selectedLayerId = layerId;
        editingTextLayerId = null;
      },
      undo: undoDesignerEdit,
      rerender: () => controller.render(latestSession)
    });
  };
  window.addEventListener('keydown', handleDesignerWindowKeyDown, { capture: true });

  async function handleImageUpload(file) {
    const graphic = getGraphicById(latestSession, latestSession.activeDesignGraphicId);
    if (!graphic) return;

    try {
      setUploadStatus(refs.uploadStatus, '');
      const { asset, layer } = await createImageUploadPayload(file, graphic.layers.length, graphic);
      const added = await designerActions.addImageAssetAndLayer(graphic.id, asset, layer);
      if (!added) {
        setUploadStatus(refs.uploadStatus, 'Image upload was rejected.');
        return;
      }

      selectedLayerId = layer.id;
      controller.render(latestSession);
    } catch (error) {
      setUploadStatus(refs.uploadStatus, error.message || 'Image upload failed.');
    }
  }

  async function addImageLayerFromBin(assetId) {
    const graphic = getGraphicById(latestSession, latestSession.activeDesignGraphicId);
    const asset = getAssetById(latestSession.assets, assetId);
    if (!graphic || !asset || asset.type !== 'image') return;

    const layer = createImageLayerFromAsset(asset, graphic.layers.length, graphic);
    const added = await designerActions.addImageLayerFromAsset(graphic.id, asset.id, layer);
    if (!added) return;

    selectedLayerId = layer.id;
    controller.render(latestSession);
  }

  const controller = {
    render(session) {
      latestSession = session;
      const restoreMessage = getPersistedAuthoringRestoreMessage(session, appContext);
      if (restoreMessage) {
        clearDesignerTransientState();
        renderDesignerRestoreState(refs, restoreMessage);
        return;
      }
      updateProjectSaveStateFromSession(session);
      renderProjectNameControls(refs, session);
      renderProjectSaveControls(refs, session);
      const graphic = getGraphicById(session, session.activeDesignGraphicId);
      const selectedLayer = graphic?.layers.find((layer) => layer.id === selectedLayerId) || null;
      if (selectedLayerId && !selectedLayer) selectedLayerId = null;
      const editingLayer = graphic?.layers.find((layer) => layer.id === editingTextLayerId && layer.type === 'text') || null;
      if (editingTextLayerId && !editingLayer) {
        editingTextLayerId = null;
      }
      refs.addTextButton.disabled = !graphic;
      refs.addRectangleButton.disabled = !graphic;
      refs.addAccentStripButton.disabled = !graphic;
      refs.addPillButton.disabled = !graphic;
      refs.addBadgeButton.disabled = !graphic;
      refs.addStarButton.disabled = !graphic;
      refs.uploadImageButton.disabled = !graphic;
      renderDesignerImageBin(refs.imageBin, session, designerActions, {
        disabled: !graphic,
        onAddImageLayerFromAsset: addImageLayerFromBin
      });
      renderDesignerBrandCard(refs.brandCard, session, designerActions, {
        graphicId: graphic?.id,
        selectedLayerId
      });
      renderGraphicLibrary(refs.graphicLibrary, session, actions, {
        createId: () => createLayerId('graphic'),
        confirmDelete: (activeGraphic) => window.confirm(`Delete "${activeGraphic.name}" from saved graphics?`)
      });
      renderDesignerElements(refs.designerElements, session, actions, {
        createPresetId: (presetId) => createLayerId(`graphic-preset-${presetId}`)
      });
      renderDesignerLayerList(refs.layerList, graphic, session.assets, selectedLayerId, selectLayer, designerActions, {
        onDeleteLayer: deleteLayer
      });
      renderDesignerContextToolbar(refs.contextToolbar, graphic, selectedLayer, session.assets, designerActions);
      renderLayerInspector(refs.layerInspector, graphic, selectedLayer, session.assets, designerActions);
      renderSessionDiagnostics(refs.diagnostics, session, route, store);
      if (graphic) {
        isRenderingDesignerCanvas = true;
        try {
          renderGraphicById(refs.previewRoot, session, session.activeDesignGraphicId, {
            assets: session.assets,
            interactive: true,
            showSafeMargins: true,
            selectedLayerId,
            editingTextLayerId,
            onLayerPointerDown: beginLayerDrag,
            onResizeHandlePointerDown: beginLayerResize,
            onRotationHandlePointerDown: beginLayerRotation,
            onCanvasPointerDown: clearDesignerLayerSelection,
            onTextLayerDoubleClick: beginTextEditing,
            onTextEditInput: updateEditingText,
            onTextEditExit: endTextEditing
          });
        } finally {
          isRenderingDesignerCanvas = false;
        }
        focusTextEditingOverlay();
      } else {
        renderGraphicOrEmpty(refs.previewRoot, null, 'No design graphic selected.');
      }
    },
    destroy() {
      clearDesignerTransientState();
      window.removeEventListener('pointermove', handlePointerMove);
      window.removeEventListener('pointerup', endLayerDrag);
      window.removeEventListener('keydown', handleDesignerWindowKeyDown, { capture: true });
      cleanupProjectWorkflowControls?.();
    }
  };

  function deleteLayer(layerId) {
    const graphic = getGraphicById(latestSession, latestSession.activeDesignGraphicId);
    return handleDesignerLayerRowDelete(graphic, layerId, designerActions, {
      onDeleted: (deletedLayerId) => {
        if (selectedLayerId === deletedLayerId) selectedLayerId = null;
        if (editingTextLayerId === deletedLayerId) {
          editingTextLayerId = null;
        }
        controller.render(latestSession);
      }
    });
  }

  function beginTextEditing(event, layerId) {
    const graphic = getGraphicById(latestSession, latestSession.activeDesignGraphicId);
    const layer = graphic?.layers.find((item) => item.id === layerId);
    if (!graphic || layer?.type !== 'text') return false;

    captureDesignerUndoSnapshot();
    selectedLayerId = layerId;
    editingTextLayerId = layerId;
    editingTextDraft = { graphicId: graphic.id, layerId, text: layer.text || '' };
    lastTextLayerPointerDown = null;
    controller.render(latestSession);
    return true;
  }

  function updateEditingText(layerId, text) {
    const graphic = getGraphicById(latestSession, latestSession.activeDesignGraphicId);
    if (!graphic || layerId !== editingTextLayerId) return false;
    editingTextDraft = { graphicId: graphic.id, layerId, text };
    applyTextDraftToSession(editingTextDraft);

    const updated = actions.updateLayerProperties(graphic.id, layerId, { text });
    const inspectorInput = refs.layerInspector.querySelector('[data-layer-field="text"]');
    if (inspectorInput) inspectorInput.value = text;
    return updated;
  }

  function endTextEditing(layerId, text) {
    if (isRenderingDesignerCanvas) return false;
    if (layerId && layerId !== editingTextLayerId) return false;
    if (!editingTextLayerId) {
      refs.previewRoot.querySelectorAll('[data-text-edit-layer]').forEach((editor) => editor.remove());
      return false;
    }

    const activeEditingLayerId = editingTextLayerId;
    if (typeof text === 'string') {
      updateEditingText(activeEditingLayerId, text);
    } else {
      const editor = refs.previewRoot.querySelector(`[data-text-edit-layer="${activeEditingLayerId}"]`);
      if (editor) {
        updateEditingText(activeEditingLayerId, editor.value);
      } else {
        commitEditingTextDraft();
      }
    }
    editingTextLayerId = null;
    editingTextDraft = null;
    lastTextLayerPointerDown = null;
    controller.render(latestSession);
    return true;
  }

  function commitEditingTextDraft() {
    if (!editingTextDraft) return false;
    applyTextDraftToSession(editingTextDraft);
    actions.updateLayerProperties(editingTextDraft.graphicId, editingTextDraft.layerId, {
      text: editingTextDraft.text
    });
    return true;
  }

  function applyTextDraftToSession(draft) {
    const graphic = getGraphicById(latestSession, draft?.graphicId);
    const layer = graphic?.layers.find((item) => item.id === draft?.layerId && item.type === 'text');
    if (!layer) return false;
    layer.text = draft.text;
    return true;
  }

  function focusTextEditingOverlay() {
    if (!editingTextLayerId) return;
    window.requestAnimationFrame(() => {
      const editor = refs.previewRoot.querySelector(`[data-text-edit-layer="${editingTextLayerId}"]`);
      if (!editor || document.activeElement === editor) return;
      editor.focus();
      editor.setSelectionRange?.(editor.value.length, editor.value.length);
    });
  }

  function exitTextEditingForDesignerControl() {
    if (!editingTextLayerId) return false;
    const activeEditingLayerId = editingTextLayerId;
    const editor = refs.previewRoot.querySelector(`[data-text-edit-layer="${activeEditingLayerId}"]`);
    if (editor) {
      const graphic = getGraphicById(latestSession, latestSession.activeDesignGraphicId);
      editingTextDraft = { graphicId: graphic?.id, layerId: activeEditingLayerId, text: editor.value };
      applyTextDraftToSession(editingTextDraft);
    } else {
      applyTextDraftToSession(editingTextDraft);
    }

    selectedLayerId = activeEditingLayerId;
    editingTextLayerId = null;
    editingTextDraft = null;
    lastTextLayerPointerDown = null;
    refs.previewRoot.querySelectorAll('[data-text-edit-layer]').forEach((textEditor) => textEditor.remove());
    refs.previewRoot.querySelectorAll('.is-editing-text').forEach((layerNode) => layerNode.classList.remove('is-editing-text'));
    return true;
  }

  return controller;
}

export function getGraphicLibraryViewModel(session) {
  const graphics = Array.isArray(session?.graphics) ? session.graphics : [];
  const activeGraphic = getGraphicById(session, session?.activeDesignGraphicId) || graphics[0] || null;

  return {
    graphics: graphics.map((graphic) => ({
      id: graphic.id,
      name: graphic.name || 'Untitled Graphic',
      active: graphic.id === activeGraphic?.id,
      includeInShow: graphic.includeInShow === true,
      layerCount: Array.isArray(graphic.layers) ? graphic.layers.length : 0,
      thumbnail: getGraphicThumbnailViewModel(graphic)
    })),
    activeGraphicId: activeGraphic?.id || '',
    activeGraphicName: activeGraphic?.name || '',
    canDelete: graphics.length > 1 && !!activeGraphic
  };
}

export function getDesignerStarterPresetViewModel() {
  return getDesignerStarterPresets().map((preset) => ({
    id: preset.id,
    name: preset.name,
    description: preset.description,
    thumbnail: getGraphicThumbnailViewModel(createDesignerStarterGraphic(preset.id, {
      id: `starter-preview-${preset.id}`
    }))
  }));
}

export function getDesignerBrandViewModel(session) {
  const textDefaults = getBrandTextDefaults(session?.brandSettings);

  return {
    typography: {
      fontFamily: textDefaults.fontFamily,
      fontSize: textDefaults.fontSize,
      fontWeight: textDefaults.fontWeight,
      fontStyle: textDefaults.fontStyle
    },
    elements: BRAND_ELEMENT_OPTIONS.map(([id, label, colorLabel, property, markClass]) => {
      const defaults = getBrandElementDefaults(session?.brandSettings, id);
      return {
        id,
        label,
        colorLabel,
        property,
        markClass,
        color: toColorInputValue(defaults.color || defaults.fill)
      };
    })
  };
}

export function renderDesignerBrandCardMarkup(session) {
  const model = getDesignerBrandViewModel(session);

  return `
    <div class="brand-card" data-brand-card>
      <div class="brand-typography-grid" data-brand-typography>
        <div class="brand-field brand-field--wide">
          <label for="brandFontFamilyInput">Font</label>
          <select id="brandFontFamilyInput" data-brand-typography-field="fontFamily">
            ${renderSelectOptions(FONT_FAMILY_OPTIONS, model.typography.fontFamily)}
          </select>
        </div>
        <div class="brand-field">
          <label for="brandFontSizeInput">Size</label>
          <select id="brandFontSizeInput" data-brand-typography-field="fontSize">
            ${renderSelectOptions(FONT_SIZE_OPTIONS, String(model.typography.fontSize))}
          </select>
        </div>
        <div class="brand-field">
          <label for="brandFontWeightInput">Weight</label>
          <select id="brandFontWeightInput" data-brand-typography-field="fontWeight">
            ${renderSelectOptions(FONT_WEIGHT_OPTIONS, model.typography.fontWeight)}
          </select>
        </div>
        <div class="brand-field">
          <label for="brandFontStyleInput">Style</label>
          <select id="brandFontStyleInput" data-brand-typography-field="fontStyle">
            ${renderSelectOptions(FONT_STYLE_OPTIONS, model.typography.fontStyle)}
          </select>
        </div>
      </div>
      <div class="brand-section-label">Colors</div>
      <div class="brand-color-grid" data-brand-elements>
        ${model.elements.map((element) => `
          <div
            class="brand-color-cell"
            data-brand-element="${escapeAttribute(element.id)}"
            aria-label="${escapeAttribute(element.colorLabel)}"
            title="${escapeAttribute(element.colorLabel)}"
          >
            <span class="${escapeAttribute(element.markClass)} brand-element-mark" aria-hidden="true">${element.id === 'text' ? 'T' : ''}</span>
            <input
              type="color"
              value="${escapeAttribute(element.color)}"
              aria-label="${escapeAttribute(element.colorLabel)}"
              data-brand-element-color="${escapeAttribute(element.id)}"
            />
          </div>
        `).join('')}
      </div>
    </div>
  `;
}

export function handleDesignerBrandCommand(command, actions) {
  if (!command || typeof command !== 'object') return false;

  if (command.type === 'updateTypography') {
    if (!['fontFamily', 'fontSize', 'fontWeight', 'fontStyle'].includes(command.field)) return false;
    return actions.updateBrandTypography?.({ [command.field]: command.value }) || false;
  }

  if (command.type === 'updateElementColor') {
    if (!BRAND_ELEMENT_OPTIONS.some(([id]) => id === command.elementType)) return false;
    return actions.updateBrandElementDefault?.(command.elementType, command.color) || false;
  }

  if (command.type === 'applyElementColor') {
    if (!BRAND_ELEMENT_OPTIONS.some(([id]) => id === command.elementType)) return false;
    return actions.applyBrandColorToSelectedLayer?.(command.graphicId, command.layerId, command.elementType) || false;
  }

  return false;
}

export function getDesignerImageBinViewModel(session) {
  return (Array.isArray(session?.assets) ? session.assets : [])
    .filter((asset) => asset?.type === 'image')
    .map((asset) => ({
      id: asset.id,
      fileName: asset.fileName || 'Untitled image',
      mimeType: asset.mimeType || 'image',
      width: Number.isFinite(Number(asset.width)) ? Number(asset.width) : null,
      height: Number.isFinite(Number(asset.height)) ? Number(asset.height) : null,
      dataUrl: typeof asset.dataUrl === 'string' && asset.dataUrl.startsWith('data:image/') ? asset.dataUrl : ''
    }));
}

export function renderDesignerImageBinMarkup(session, options = {}) {
  const assets = getDesignerImageBinViewModel(session);
  const disabled = options.disabled ? ' disabled' : '';

  return `
    <div class="designer-image-bin" data-designer-image-bin-panel>
      ${assets.length ? `
        <div class="designer-image-bin-list" role="list" data-designer-image-bin-list>
          ${assets.map((asset) => {
            const meta = asset.width && asset.height ? `${asset.width}x${asset.height}` : asset.mimeType;
            return `
              <div class="designer-image-bin-item" role="listitem" data-image-bin-asset="${escapeAttribute(asset.id)}">
                <span class="designer-image-bin-thumb" aria-hidden="true">
                  ${asset.dataUrl ? `<img src="${escapeAttribute(asset.dataUrl)}" alt="" />` : '<span class="generic-graphic-thumb generic-graphic-thumb--image generic-graphic-thumb--designer" data-generic-graphic-thumbnail><span class="generic-graphic-thumb-mark" aria-hidden="true"></span><span class="generic-graphic-thumb-swatches" aria-hidden="true"></span></span>'}
                </span>
                <span class="designer-image-bin-name" title="${escapeAttribute(asset.fileName)}">
                  <span>${escapeHtml(asset.fileName)}</span>
                  <small>${escapeHtml(meta)}</small>
                </span>
                <button
                  class="tool-btn designer-image-bin-add"
                  type="button"
                  data-image-bin-add="${escapeAttribute(asset.id)}"
                  title="Add image to canvas"
                  aria-label="Add ${escapeAttribute(asset.fileName)} to canvas"
                  ${disabled}
                >+</button>
              </div>
            `;
          }).join('')}
        </div>
      ` : '<div class="designer-image-bin-empty">Uploaded images will appear here.</div>'}
    </div>
  `;
}

export function renderGraphicLibraryMarkup(session) {
  const model = getGraphicLibraryViewModel(session);

  if (!model.graphics.length) {
    return '<div class="empty-note">No saved graphics.</div>';
  }

  return `
    <div class="graphic-card-browser" data-graphic-card-browser>
      <button
        class="graphic-card graphic-card--new"
        type="button"
        data-graphic-browser-action="create"
      >
        <span class="graphic-card-preview graphic-card-preview--new" aria-hidden="true">+</span>
        <span class="graphic-card-body">
          <span class="graphic-card-name">New graphic</span>
          <span class="graphic-card-meta">Create and open</span>
        </span>
      </button>
      ${model.graphics.map((graphic) => `
        <div class="graphic-card${graphic.active ? ' is-active' : ''}${graphic.includeInShow ? ' is-included' : ''}" data-graphic-card-shell="${escapeAttribute(graphic.id)}">
          <button
            class="graphic-card-open"
            type="button"
            data-graphic-card="${escapeAttribute(graphic.id)}"
            aria-pressed="${graphic.active ? 'true' : 'false'}"
          >
            ${renderGraphicThumbnailMarkup(graphic.thumbnail, graphic.name, 'designer')}
            <span class="graphic-card-body">
              <span class="graphic-card-name">${escapeHtml(graphic.name)}</span>
              <span class="graphic-card-meta">${graphic.layerCount} ${graphic.layerCount === 1 ? 'layer' : 'layers'}</span>
            </span>
          </button>
          <label class="graphic-card-include" data-graphic-card-include>
            <input
              type="checkbox"
              data-graphic-card-include-in-show
              data-graphic-id="${escapeAttribute(graphic.id)}"
              aria-label="Include in Show metadata only: ${escapeAttribute(graphic.name)}"
              title="Include in Show metadata only; Operator filtering is deferred"
              ${graphic.includeInShow ? ' checked' : ''}
            />
            <span>Include in Show</span>
          </label>
          <div class="graphic-card-actions" aria-label="${escapeAttribute(graphic.name)} actions">
            <button class="graphic-card-action" type="button" data-graphic-card-action="rename" data-graphic-id="${escapeAttribute(graphic.id)}">Rename</button>
            <button class="graphic-card-action" type="button" data-graphic-card-action="duplicate" data-graphic-id="${escapeAttribute(graphic.id)}">Duplicate</button>
            <button class="graphic-card-action graphic-card-action--danger" type="button" data-graphic-card-action="delete" data-graphic-id="${escapeAttribute(graphic.id)}"${model.canDelete ? '' : ' disabled'}>Delete</button>
          </div>
        </div>
      `).join('')}
    </div>
  `;
}

export function renderDesignerElementsMarkup() {
  const starterPresets = getDesignerStarterPresetViewModel();

  return `
    <div class="designer-starter-presets designer-starter-presets--elements" data-designer-starter-presets>
      <div class="designer-starter-heading">Starter graphics</div>
      <div class="designer-starter-grid">
        ${starterPresets.map((preset) => `
          <button
            class="designer-starter-card"
            type="button"
            data-designer-starter-preset="${escapeAttribute(preset.id)}"
          >
            ${renderGraphicThumbnailMarkup(preset.thumbnail, preset.name, 'designer-element')}
            <span class="designer-starter-name">${escapeHtml(preset.name)}</span>
            <span class="designer-starter-description">${escapeHtml(preset.description)}</span>
          </button>
        `).join('')}
      </div>
    </div>
  `;
}

export function createGraphicLibraryCreatePayload(session, id = createTimestampId('graphic')) {
  return {
    id,
    name: getNextGraphicName(session)
  };
}

export function handleGraphicLibraryCommand(command, session, actions, options = {}) {
  const model = getGraphicLibraryViewModel(session);
  const activeGraphic = getGraphicById(session, model.activeGraphicId);
  const targetGraphic = getGraphicById(session, command.graphicId) || activeGraphic;

  switch (command.type) {
    case 'select':
      if (!command.graphicId || command.graphicId === model.activeGraphicId) return false;
      return actions.setActiveDesignGraphic(command.graphicId);
    case 'create':
      return actions.createGraphic(createGraphicLibraryCreatePayload(session, command.id || options.createId?.()));
    case 'createPreset': {
      const graphic = createDesignerStarterGraphic(command.presetId, {
        id: command.id || options.createPresetId?.(command.presetId)
      });
      if (!graphic) return false;
      return actions.createGraphic(graphic);
    }
    case 'rename': {
      if (!targetGraphic) return false;
      const name = String(command.name || '').trim();
      if (!name || name === targetGraphic.name) return false;
      return actions.renameGraphic(targetGraphic.id, name);
    }
    case 'setIncludeInShow': {
      const graphic = getGraphicById(session, command.graphicId);
      if (!graphic) return false;
      return actions.setGraphicIncludeInShow?.(graphic.id, command.includeInShow === true) || false;
    }
    case 'duplicate':
      if (!targetGraphic) return false;
      return actions.duplicateGraphic(targetGraphic.id);
    case 'delete': {
      if (!targetGraphic || !model.canDelete) return false;
      const confirmDelete = options.confirmDelete || (() => true);
      if (!confirmDelete(targetGraphic)) return false;
      return actions.deleteGraphic(targetGraphic.id);
    }
    default:
      return false;
  }
}

export function canDeleteSelectedLayer(graphic, selectedLayerId) {
  return !!graphic?.layers?.some((layer) => layer.id === selectedLayerId);
}

export function handleDesignerLayerRowDelete(graphic, layerId, actions, options = {}) {
  if (!canDeleteSelectedLayer(graphic, layerId)) return false;

  const deleted = actions.deleteLayer?.(graphic.id, layerId);
  if (!deleted) return false;

  options.onDeleted?.(layerId);
  return true;
}

function renderGraphicLibrary(root, session, actions, options = {}) {
  if (!root) return;
  root.innerHTML = renderGraphicLibraryMarkup(session);

  const select = root.querySelector('[data-graphic-library-select]');
  const nameInput = root.querySelector('[data-graphic-library-name]');
  root.querySelectorAll('[data-graphic-card-shell]').forEach((card) => {
    card.addEventListener('click', (event) => {
      if (event.target.closest('[data-graphic-card-action]')) return;
      if (event.target.closest('[data-graphic-card-include]')) return;
      handleGraphicLibraryCommand({ type: 'select', graphicId: card.dataset.graphicCardShell }, session, actions);
    });
  });
  root.querySelectorAll('[data-graphic-card]').forEach((card) => {
    card.addEventListener('click', () => {
      handleGraphicLibraryCommand({ type: 'select', graphicId: card.dataset.graphicCard }, session, actions);
    });
  });
  root.querySelectorAll('[data-graphic-browser-action]').forEach((button) => {
    button.addEventListener('click', () => {
      handleGraphicLibraryCommand({
        type: button.dataset.graphicBrowserAction
      }, session, actions, options);
    });
  });
  root.querySelectorAll('[data-graphic-card-action]').forEach((button) => {
    button.addEventListener('click', () => {
      const action = button.dataset.graphicCardAction;
      const graphicId = button.dataset.graphicId;
      const graphic = getGraphicById(session, graphicId);
      const promptRename = options.promptRename || ((currentName) => window.prompt('Rename graphic', currentName));
      const name = action === 'rename' && graphic ? promptRename(graphic.name || 'Untitled Graphic') : undefined;
      handleGraphicLibraryCommand({
        type: action,
        graphicId,
        name
      }, session, actions, options);
    });
  });
  root.querySelectorAll('[data-graphic-card-include-in-show]').forEach((input) => {
    input.addEventListener('click', (event) => event.stopPropagation());
    input.addEventListener('change', () => {
      handleGraphicLibraryCommand({
        type: 'setIncludeInShow',
        graphicId: input.dataset.graphicId,
        includeInShow: input.checked
      }, session, actions, options);
    });
  });
  select?.addEventListener('change', () => {
    handleGraphicLibraryCommand({ type: 'select', graphicId: select.value }, session, actions);
  });
  nameInput?.addEventListener('keydown', (event) => {
    if (event.key !== 'Enter') return;
    event.preventDefault();
    handleGraphicLibraryCommand({ type: 'rename', name: nameInput.value }, session, actions);
    nameInput.blur();
  });

  root.querySelectorAll('[data-graphic-library-action]').forEach((button) => {
    button.addEventListener('click', () => {
      handleGraphicLibraryCommand({
        type: button.dataset.graphicLibraryAction,
        name: nameInput?.value
      }, session, actions, options);
    });
  });
}

function renderDesignerElements(root, session, actions, options = {}) {
  if (!root) return;
  root.innerHTML = renderDesignerElementsMarkup();

  root.querySelectorAll('[data-designer-starter-preset]').forEach((button) => {
    button.addEventListener('click', () => {
      handleGraphicLibraryCommand({
        type: 'createPreset',
        presetId: button.dataset.designerStarterPreset
      }, session, actions, options);
    });
  });
}

function renderDesignerBrandCard(root, session, actions, options = {}) {
  if (!root) return;
  root.innerHTML = renderDesignerBrandCardMarkup(session);

  root.querySelectorAll('[data-brand-typography-field]').forEach((input) => {
    input.addEventListener('change', () => {
      handleDesignerBrandCommand({
        type: 'updateTypography',
        field: input.dataset.brandTypographyField,
        value: input.value
      }, actions);
    });
  });

  root.querySelectorAll('[data-brand-element-color]').forEach((input) => {
    input.addEventListener('change', () => {
      handleDesignerBrandCommand({
        type: 'updateElementColor',
        elementType: input.dataset.brandElementColor,
        color: input.value
      }, actions);
    });
  });
}

function renderDesignerImageBin(root, session, actions, options = {}) {
  if (!root) return;
  root.innerHTML = renderDesignerImageBinMarkup(session, {
    disabled: options.disabled
  });

  root.querySelectorAll('[data-image-bin-add]').forEach((button) => {
    button.addEventListener('click', () => {
      options.onAddImageLayerFromAsset?.(button.dataset.imageBinAdd);
    });
  });
}

function getNextGraphicName(session) {
  const existingNames = new Set((session?.graphics || []).map((graphic) => graphic.name));
  let index = (session?.graphics?.length || 0) + 1;
  let name = `Untitled Graphic ${index}`;
  while (existingNames.has(name)) {
    index += 1;
    name = `Untitled Graphic ${index}`;
  }
  return name;
}

function createTimestampId(prefix) {
  return `${prefix}-${Date.now()}`;
}

function canResizeLayer(layer) {
  return layer?.type === 'text' || layer?.type === 'rectangle' || layer?.type === 'image' || layer?.type === 'star';
}

function canRotateLayer(layer) {
  return canResizeLayer(layer);
}

function getPointerAngleDegrees(event, stageRect, graphic, centerX, centerY) {
  const pointerX = (event.clientX - stageRect.left) * (graphic.width / stageRect.width);
  const pointerY = (event.clientY - stageRect.top) * (graphic.height / stageRect.height);
  return Math.atan2(pointerY - centerY, pointerX - centerX) * (180 / Math.PI);
}

function getResizeDraft(state, dx, dy) {
  const minWidth = 20;
  const minHeight = 20;
  const right = state.startX + state.startWidth;
  const bottom = state.startY + state.startHeight;
  let x = state.startX;
  let y = state.startY;
  let width = state.startWidth;
  let height = state.startHeight;

  if (state.handle.includes('left')) {
    x = Math.min(state.startX + dx, right - minWidth);
    width = right - x;
  }

  if (state.handle.includes('right')) {
    width = Math.max(minWidth, state.startWidth + dx);
  }

  if (state.handle.includes('top')) {
    y = Math.min(state.startY + dy, bottom - minHeight);
    height = bottom - y;
  }

  if (state.handle.includes('bottom')) {
    height = Math.max(minHeight, state.startHeight + dy);
  }

  return {
    x: Math.round(x),
    y: Math.round(y),
    width: Math.round(width),
    height: Math.round(height)
  };
}

function createOperatorController({ root, route, store, actions, appContext }) {
  const refs = mountOperatorView(root, {
    viewLinks: getAppViewLinks(route.sessionId, appContext)
  });
  let selectedOperatorGraphicId = null;
  const sectionCollapseState = {
    sequence: false,
    addGraphics: false
  };
  let latestSession = store.getState();

  function clearOperatorTransientState() {
    selectedOperatorGraphicId = null;
  }

  refs.readNextButton.addEventListener('click', () => actions.readNextRundownItemToPreview());
  refs.takeButton.addEventListener('click', () => actions.takePreview());
  refs.swapButton.addEventListener('click', () => actions.swapPreviewProgram());
  refs.clearPreviewButton.addEventListener('click', () => actions.clearPreviewGraphic());
  refs.clearProgramButton.addEventListener('click', () => actions.clearProgramGraphic());
  refs.clearBothButton.addEventListener('click', () => actions.clearBoth());
  refs.resetButton.addEventListener('click', () => store.resetSession());
  bindProjectNameControls(refs, actions);
  const cleanupProjectWorkflowControls = bindProjectWorkflowControls(refs, store, {
    getSession: () => latestSession,
    actions,
    appContext,
    projectApi: appContext?.projectApi,
    onBeforeProjectSwitch: clearOperatorTransientState,
    onImported: (project, context = {}) => {
      clearOperatorTransientState();
      if (context.persistedImport) {
        resetProjectSaveBaseline(store.getState());
        renderProjectSaveControls(refs, store.getState());
        return;
      }
      if (getPersistedProjectId(store.getState())) {
        projectSaveState.projectId = getPersistedProjectId(store.getState());
        projectSaveState.status = PROJECT_SAVE_STATUS.imported;
        projectSaveState.message = 'Imported. Save Show to update account copy.';
        renderProjectSaveControls(refs, store.getState());
      }
    }
  });
  const handleOperatorWindowKeyDown = (event) => {
    handleOperatorKeyboardShortcut(event, latestSession, actions, {
      rerender: () => controller.render(latestSession)
    });
  };
  window.addEventListener('keydown', handleOperatorWindowKeyDown);

  const controller = {
    render(session) {
      latestSession = session;
      const restoreMessage = getPersistedAuthoringRestoreMessage(session, appContext);
      if (restoreMessage) {
        clearOperatorTransientState();
        renderOperatorRestoreState(refs, restoreMessage);
        return;
      }
      refs.readNextButton.disabled = false;
      refs.takeButton.disabled = false;
      refs.swapButton.disabled = false;
      refs.clearPreviewButton.disabled = false;
      refs.clearProgramButton.disabled = false;
      refs.clearBothButton.disabled = false;
      updateProjectSaveStateFromSession(session);
      renderProjectNameControls(refs, session);
      renderProjectSaveControls(refs, session);
      const model = getOperatorGraphicBinViewModel(session, selectedOperatorGraphicId);
      selectedOperatorGraphicId = model.selectedGraphicId || null;
      renderGraphicBin(refs.graphicBin, session, actions, {
        selectedGraphicId: selectedOperatorGraphicId,
        collapsedSections: sectionCollapseState,
        onSelect: (graphicId) => {
          selectedOperatorGraphicId = graphicId;
        },
        rerender: () => controller.render(latestSession)
      });
      refs.shortcuts.innerHTML = renderOperatorShortcutHelpMarkup();
      renderSessionDiagnostics(refs.diagnostics, session, route, store);
      renderSnapshotStatus(refs.previewStatus, getPreviewSnapshotStatus(session));
      renderSnapshotStatus(refs.programStatus, getProgramSnapshotStatus(session));
      renderGraphicOrEmpty(refs.previewRoot, session.operatorPreviewGraphic?.graphic, '', session.operatorPreviewGraphic?.assets);
      renderGraphicOrEmpty(refs.programRoot, session.programGraphic?.graphic, '', session.programGraphic?.assets);
    },
    destroy() {
      clearOperatorTransientState();
      window.removeEventListener('keydown', handleOperatorWindowKeyDown);
      cleanupProjectWorkflowControls?.();
    }
  };

  return controller;
}

function createOutputController({ root }) {
  const refs = mountOutputView(root);

  return {
    render(session) {
      const outputState = getOutputRenderState(session);
      renderGraphic(refs.outputRoot, outputState.graphic, {
        assets: outputState.assets
      });
    }
  };
}

export function getPreviewSnapshotStatus(session) {
  return getSnapshotStatus(session?.operatorPreviewGraphic);
}

export function getProgramSnapshotStatus(session) {
  return getSnapshotStatus(session?.programGraphic);
}

export function getOutputRenderState(session) {
  return {
    graphic: session?.programGraphic?.graphic || null,
    assets: session?.programGraphic?.assets || null
  };
}

export function getLayerVisualKind(layer) {
  const visualType = getLayerVisualType(layer);
  if (visualType === 'text') return 'text';
  if (visualType === 'image') return 'image';
  if (['rectangle', 'accent-strip', 'pill', 'badge', 'star'].includes(visualType)) return 'shape';
  return 'missing';
}

export function getGenericThumbnailKind(summary) {
  if (!summary || summary.kind === 'missing') return 'missing';
  if (summary.kind === 'empty') return 'empty';
  if (summary.kind === 'text') return 'text';
  if (summary.kind === 'image') return 'image';
  if (summary.kind === 'shape') return summary.visualType || 'shape';
  if (summary.kind === 'mixed') return 'mixed';
  return 'missing';
}

export function getGraphicVisualSummary(graphic) {
  if (!graphic) {
    return {
      kind: 'missing',
      visualType: 'missing',
      label: 'Missing graphic',
      layerCount: 0,
      swatches: []
    };
  }

  const layers = Array.isArray(graphic.layers) ? graphic.layers : [];
  const visualTypes = layers.map(getLayerVisualType);
  const visualKinds = layers.map(getLayerVisualKind);
  const textCount = visualKinds.filter((kind) => kind === 'text').length;
  const imageCount = visualKinds.filter((kind) => kind === 'image').length;
  const shapeCount = visualKinds.filter((kind) => kind === 'shape').length;
  let kind = 'empty';
  let visualType = 'empty';

  if (layers.length) {
    const dominantCount = Math.max(textCount, imageCount, shapeCount);
    const dominantKinds = [
      ['text', textCount],
      ['image', imageCount],
      ['shape', shapeCount]
    ].filter(([, count]) => count === dominantCount && count > 0);

    if (dominantKinds.length === 1) {
      kind = dominantKinds[0][0];
    } else if (dominantKinds.some(([dominantKind]) => dominantKind === 'text')) {
      kind = 'text';
    } else {
      kind = 'mixed';
    }
    if (kind === 'shape') {
      const shapeTypes = visualTypes.filter((type) => ['rectangle', 'accent-strip', 'pill', 'badge', 'star'].includes(type));
      visualType = new Set(shapeTypes).size === 1 ? shapeTypes[0] : 'shape';
    } else {
      visualType = kind;
    }
  }

  const swatches = layers
    .map((layer) => layer.type === 'text' ? layer.color : layer.fill)
    .filter((color) => /^#[0-9a-f]{6}$/i.test(String(color || '')))
    .slice(0, 3);

  return {
    kind,
    visualType,
    label: graphic.name || 'Untitled Graphic',
    layerCount: layers.length,
    swatches
  };
}

export function getGraphicThumbnailViewModel(graphic) {
  const summary = getGraphicVisualSummary(graphic);
  const type = getGenericThumbnailKind(summary);

  return {
    ...summary,
    type,
    mark: getThumbnailMark(type)
  };
}

function getThumbnailMark(type) {
  if (type === 'text') return 'T';
  if (type === 'image') return '';
  if (type === 'mixed') return '';
  if (type === 'empty') return '';
  if (type === 'missing') return '?';
  return '';
}

function renderGraphicThumbnailMarkup(thumbnail, label = '', context = 'operator') {
  const model = thumbnail || getGraphicThumbnailViewModel(null);
  const title = `${label || model.label} thumbnail`;
  const contextClass = context ? ` generic-graphic-thumb--${escapeAttribute(context)}` : '';
  const operatorClass = context === 'operator' ? ` operator-graphic-thumb operator-graphic-thumb--${escapeAttribute(model.type)}` : '';
  const markClass = context === 'operator' ? ' operator-graphic-thumb-mark' : '';
  const swatchesClass = context === 'operator' ? ' operator-graphic-thumb-swatches' : '';
  const swatchClass = context === 'operator' ? ' operator-graphic-thumb-swatch' : '';
  const operatorAttribute = context === 'operator' ? ' data-operator-graphic-thumbnail' : '';
  return `
    <span class="generic-graphic-thumb generic-graphic-thumb--${escapeAttribute(model.type)}${operatorClass}${contextClass}" data-generic-graphic-thumbnail${operatorAttribute} title="${escapeAttribute(title)}" aria-label="${escapeAttribute(title)}">
      <span class="generic-graphic-thumb-mark${markClass}" aria-hidden="true">${escapeHtml(model.mark)}</span>
      <span class="generic-graphic-thumb-swatches${swatchesClass}" aria-hidden="true">
        ${model.swatches.map((color) => `<span class="generic-graphic-thumb-swatch${swatchClass}" style="background:${escapeAttribute(color)}"></span>`).join('')}
      </span>
    </span>
  `;
}

function getSnapshotStatus(snapshot) {
  if (!snapshot?.graphic) {
    return {
      state: 'empty',
      label: 'Empty',
      detail: 'No snapshot loaded'
    };
  }

  return {
    state: 'loaded',
    label: snapshot.graphic.name || snapshot.sourceGraphicId || 'Loaded graphic',
    detail: `${snapshot.sourceGraphicId || 'unknown'} snapshot`
  };
}

function renderSnapshotStatus(root, status) {
  if (!root) return;
  root.innerHTML = `
    <span class="snapshot-status-state snapshot-status-state--${escapeAttribute(status.state)}">${escapeHtml(status.label)}</span>
    <span class="snapshot-status-detail">${escapeHtml(status.detail)}</span>
  `;
}

export function getOperatorGraphicBinViewModel(session, selectedGraphicId = null) {
  const graphics = Array.isArray(session?.graphics) ? session.graphics : [];
  const selectedGraphic = getGraphicById(session, selectedGraphicId)
    || getGraphicById(session, session?.operatorPreviewGraphic?.sourceGraphicId)
    || graphics[0]
    || null;

  return {
    graphics: graphics.map((graphic, index) => ({
      id: graphic.id,
      name: graphic.name || 'Untitled Graphic',
      selected: graphic.id === selectedGraphic?.id,
      loaded: graphic.id === session?.operatorPreviewGraphic?.sourceGraphicId,
      hotkey: index < 9 ? String(index + 1) : '',
      thumbnail: getGraphicThumbnailViewModel(graphic)
    })),
    selectedGraphicId: selectedGraphic?.id || '',
    canLoad: !!selectedGraphic
  };
}

export function getOperatorRundownViewModel(session) {
  const items = Array.isArray(session?.operatorRundownItems) ? session.operatorRundownItems : [];
  let lastAddedLabel = '';

  const viewItems = items.map((item, index) => {
      const sourceGraphic = getGraphicById(session, item.sourceGraphicId);
      const selected = item.id === session?.selectedOperatorRundownItemId;
      const previewLoaded = item.id === session?.lastLoadedPreviewRundownItemId
        || item.id === session?.operatorPreviewGraphic?.sourceRundownItemId;
      const programTaken = item.id === session?.lastTakenProgramRundownItemId
        || item.id === session?.programGraphic?.sourceRundownItemId;

      return {
        id: item.id,
        number: index + 1,
        label: item.label || sourceGraphic?.name || 'Untitled Sequence Item',
        sourceGraphicId: item.sourceGraphicId || '',
        sourceGraphicName: sourceGraphic?.name || 'Missing source',
        missingSource: !sourceGraphic,
        thumbnail: getGraphicThumbnailViewModel(sourceGraphic),
        selected,
        previewLoaded,
        programTaken
      };
    });

  const lastItem = viewItems.at(-1);
  if (lastItem) lastAddedLabel = lastItem.label;

  return {
    items: viewItems,
    summary: {
      itemCount: viewItems.length,
      lastAddedLabel,
      selectedLabel: viewItems.find((item) => item.selected)?.label || '',
      previewLabel: viewItems.find((item) => item.previewLoaded)?.label || '',
      programLabel: viewItems.find((item) => item.programTaken)?.label || ''
    }
  };
}

export function getOperatorRundownManagementViewModel(session, selectedGraphicId = null) {
  const graphics = Array.isArray(session?.graphics) ? session.graphics : [];
  const items = Array.isArray(session?.operatorRundownItems) ? session.operatorRundownItems : [];
  const selectedGraphic = getGraphicById(session, selectedGraphicId) || graphics[0] || null;
  const selectedIndex = items.findIndex((item) => item.id === session?.selectedOperatorRundownItemId);
  const selectedItem = selectedIndex >= 0 ? items[selectedIndex] : null;
  const nextItem = selectedIndex < 0
    ? items.find((item) => getGraphicById(session, item.sourceGraphicId)) || null
    : items[selectedIndex + 1] || null;
  const nextSource = nextItem ? getGraphicById(session, nextItem.sourceGraphicId) : null;
  const canReadNext = !!nextItem && !!nextSource;

  let helperText = '';
  if (!selectedItem && items.length) helperText = 'Select a row to manage.';
  else if (selectedItem && !nextItem) helperText = '';
  else if (nextItem && !nextSource) helperText = 'Next source missing.';

  return {
    graphics,
    selectedGraphicId: selectedGraphic?.id || '',
    selectedRundownItemId: selectedItem?.id || '',
    canAdd: !!selectedGraphic,
    canRemove: !!selectedItem,
    canDuplicate: !!selectedItem,
    canMoveUp: selectedIndex > 0,
    canMoveDown: selectedIndex >= 0 && selectedIndex < items.length - 1,
    canReadNext,
    helperText
  };
}

function renderOperatorSectionHeaderMarkup({
  id,
  label,
  summary = '',
  collapsed = false,
  controlLabel
}) {
  return `
    <button
      class="operator-collapsible-header"
      type="button"
      data-toggle-operator-section="${escapeAttribute(id)}"
      aria-expanded="${collapsed ? 'false' : 'true'}"
      aria-controls="operator-section-${escapeAttribute(id)}"
    >
      <span class="operator-collapsible-title">${escapeHtml(label)}</span>
      ${summary ? `<span class="operator-collapsible-summary">${escapeHtml(summary)}</span>` : ''}
      <span class="operator-collapsible-action">${escapeHtml(controlLabel || (collapsed ? 'Expand' : 'Collapse'))}</span>
    </button>
  `;
}

function getOperatorRundownSummaryText(summary) {
  const count = Number(summary?.itemCount || 0);
  const itemWord = count === 1 ? 'item' : 'items';
  const pieces = [`${count} ${itemWord}`];
  if (summary?.lastAddedLabel) pieces.push(`Added: ${summary.lastAddedLabel}`);
  else if (summary?.selectedLabel) pieces.push(`Selected: ${summary.selectedLabel}`);
  return pieces.join(' • ');
}

export function renderOperatorRundownMarkup(session, options = {}) {
  const model = getOperatorRundownViewModel(session);
  const collapsed = !!options.collapsed;
  const header = renderOperatorSectionHeaderMarkup({
    id: 'sequence',
    label: 'Sequence',
    summary: getOperatorRundownSummaryText(model.summary),
    collapsed
  });

  if (!model.items.length) {
    return `
      <section class="operator-collapsible-section operator-collapsible-section--sequence${collapsed ? ' is-collapsed' : ''}" data-operator-collapsible-section="sequence">
        ${header}
        ${collapsed ? '' : `
          <div class="operator-rundown operator-rundown-primary" id="operator-section-sequence" data-operator-rundown data-surface-section="operator-rundown">
            <div class="empty-note">No sequence items available.</div>
          </div>
        `}
      </section>
    `;
  }

  return `
    <section class="operator-collapsible-section operator-collapsible-section--sequence${collapsed ? ' is-collapsed' : ''}" data-operator-collapsible-section="sequence">
      ${header}
      ${collapsed ? '' : `
        <div class="operator-rundown operator-rundown-primary" id="operator-section-sequence" data-operator-rundown data-surface-section="operator-rundown">
          <div class="operator-rundown-list" role="list" aria-label="Operator sequence" data-operator-rundown-list>
            ${model.items.map((item) => `
              <div
                class="operator-rundown-row${item.selected ? ' is-selected' : ''}${item.previewLoaded ? ' is-preview' : ''}${item.programTaken ? ' is-program' : ''}${item.missingSource ? ' is-missing' : ''}"
                role="listitem"
                data-rundown-item-row="${escapeAttribute(item.id)}"
                data-rundown-reorder-row="${escapeAttribute(item.id)}"
                draggable="true"
              >
                <button
                  class="operator-rundown-select"
                  type="button"
                  data-select-rundown-item="${escapeAttribute(item.id)}"
                  aria-pressed="${item.selected ? 'true' : 'false'}"
                >
                  <span class="drag-reorder-handle operator-rundown-drag" title="Drag to reorder" aria-label="Drag to reorder sequence row" data-rundown-drag-handle>::</span>
                  <span class="operator-rundown-number">${escapeHtml(String(item.number))}</span>
                  ${renderGraphicThumbnailMarkup(item.thumbnail, item.label)}
                  <span class="operator-rundown-copy">
                    <span class="operator-rundown-label">${escapeHtml(item.label)}</span>
                    <span class="operator-rundown-source">${escapeHtml(item.missingSource ? 'Source unavailable' : item.sourceGraphicName)}</span>
                  </span>
                  <span class="operator-rundown-state">
                    ${item.selected ? '<span class="operator-fast-action-indicator">Selected</span>' : ''}
                    ${item.previewLoaded ? '<span class="operator-fast-action-badge">Preview</span>' : ''}
                    ${item.programTaken ? '<span class="operator-rundown-badge operator-rundown-badge--program">Program</span>' : ''}
                    ${item.missingSource ? '<span class="operator-rundown-badge operator-rundown-badge--missing">Missing</span>' : ''}
                  </span>
                </button>
                <button class="tool-btn" type="button" data-load-rundown-preview="${escapeAttribute(item.id)}"${item.missingSource ? ' disabled' : ''}>Load</button>
                <button class="tool-btn danger operator-rundown-delete" type="button" data-remove-rundown-item="${escapeAttribute(item.id)}" title="Remove from sequence" aria-label="Remove from sequence">
                  <span class="operator-rundown-delete-icon" aria-hidden="true"></span>
                </button>
              </div>
            `).join('')}
          </div>
        </div>
      `}
    </section>
  `;
}

export function renderOperatorRundownManagementMarkup(session, selectedGraphicId = null) {
  getOperatorRundownManagementViewModel(session, selectedGraphicId);
  return '';
}

export function renderOperatorGraphicBinMarkup(session, selectedGraphicId = null, options = {}) {
  const model = getOperatorGraphicBinViewModel(session, selectedGraphicId);
  const sequenceCollapsed = !!options.collapsedSections?.sequence;
  const addGraphicsCollapsed = !!options.collapsedSections?.addGraphics;

  if (!model.graphics.length) {
    return '<div class="empty-note">No saved graphics available.</div>';
  }

  return `
    ${renderOperatorRundownMarkup(session, { collapsed: sequenceCollapsed })}
    <section class="operator-collapsible-section operator-collapsible-section--add-graphics${addGraphicsCollapsed ? ' is-collapsed' : ''}" data-surface-section="operator-fast-actions" data-operator-collapsible-section="addGraphics" aria-label="Add saved graphics to sequence">
      ${renderOperatorSectionHeaderMarkup({
        id: 'addGraphics',
        label: 'Add Graphic',
        summary: `${model.graphics.length} saved ${model.graphics.length === 1 ? 'graphic' : 'graphics'}`,
        collapsed: addGraphicsCollapsed
      })}
      ${addGraphicsCollapsed ? '' : `
        <div class="operator-secondary-body" id="operator-section-addGraphics">
          <div class="operator-add-graphic-list" role="list" aria-label="Saved Designer graphics">
            ${model.graphics.map((graphic) => `
              <div class="operator-add-graphic-row" role="listitem" data-operator-graphic-row="${escapeAttribute(graphic.id)}">
                <div class="operator-add-graphic-summary">
                  <span class="operator-fast-action-hotkey">${escapeHtml(graphic.hotkey)}</span>
                  ${renderGraphicThumbnailMarkup(graphic.thumbnail, graphic.name)}
                  <span class="operator-fast-action-name">${escapeHtml(graphic.name)}</span>
                </div>
                <button class="tool-btn operator-add-graphic-button" type="button" data-add-rundown-graphic="${escapeAttribute(graphic.id)}" title="Add to Sequence" aria-label="Add ${escapeAttribute(graphic.name)} to Sequence">+</button>
              </div>
            `).join('')}
          </div>
        </div>
      `}
    </section>
  `;
}

export function handleOperatorRundownCommand(command, session, actions) {
  if (command.type === 'readNext') {
    if (!getOperatorRundownManagementViewModel(session).canReadNext) return false;
    return actions.readNextRundownItemToPreview();
  }

  if (command.type === 'add') {
    if (!getGraphicById(session, command.graphicId)) return false;
    return actions.addGraphicToRundown(command.graphicId);
  }

  if (command.type === 'remove') {
    const item = (session?.operatorRundownItems || []).find((rundownItem) => rundownItem.id === command.rundownItemId);
    if (!item) return false;
    return actions.removeRundownItem(command.rundownItemId);
  }

  if (command.type === 'duplicate') {
    const item = (session?.operatorRundownItems || []).find((rundownItem) => rundownItem.id === command.rundownItemId);
    if (!item) return false;
    return actions.duplicateRundownItem(command.rundownItemId);
  }

  if (command.type === 'reorder') {
    const items = session?.operatorRundownItems || [];
    const index = items.findIndex((rundownItem) => rundownItem.id === command.rundownItemId);
    const item = items[index];
    if (!item) return false;
    if (command.direction === 'backward' && index <= 0) return false;
    if (command.direction === 'forward' && index >= items.length - 1) return false;
    return actions.reorderRundownItem(command.rundownItemId, command.direction);
  }

  const item = (session?.operatorRundownItems || []).find((rundownItem) => rundownItem.id === command.rundownItemId);
  if (!item) return false;

  if (command.type === 'select') {
    return actions.selectRundownItem(command.rundownItemId);
  }

  if (command.type !== 'load') return false;
  if (!getGraphicById(session, item.sourceGraphicId)) return false;
  return actions.loadRundownItemToPreview(command.rundownItemId);
}

export function getOperatorRundownDragReorderSteps(session, draggedRundownItemId, targetRundownItemId, placement = 'before') {
  const items = Array.isArray(session?.operatorRundownItems) ? session.operatorRundownItems : [];
  const fromIndex = items.findIndex((item) => item.id === draggedRundownItemId);
  const targetIndex = items.findIndex((item) => item.id === targetRundownItemId);
  if (fromIndex < 0 || targetIndex < 0 || fromIndex === targetIndex) return [];

  let insertIndex = placement === 'after' ? targetIndex + 1 : targetIndex;
  if (fromIndex < insertIndex) insertIndex -= 1;
  insertIndex = Math.max(0, Math.min(items.length - 1, insertIndex));
  if (insertIndex === fromIndex) return [];

  const direction = insertIndex < fromIndex ? 'backward' : 'forward';
  return Array.from({ length: Math.abs(insertIndex - fromIndex) }, () => direction);
}

export function getOperatorRundownPointerDropTarget(rowModels, clientY, draggedRundownItemId) {
  const rows = Array.isArray(rowModels) ? rowModels.filter((row) => row?.id) : [];
  const candidates = rows.filter((row) => row.id !== draggedRundownItemId);
  if (!candidates.length) return null;

  for (const row of candidates) {
    const top = Number(row.top);
    const height = Number(row.height);
    if (!Number.isFinite(top) || !Number.isFinite(height)) continue;
    const midpoint = top + (height / 2);
    if (clientY < midpoint) {
      return {
        targetRundownItemId: row.id,
        placement: 'before'
      };
    }
  }

  return {
    targetRundownItemId: candidates.at(-1).id,
    placement: 'after'
  };
}

export function getDesignerLayerStackPointerDropTarget(rowModels, clientY, draggedLayerId) {
  const rows = Array.isArray(rowModels) ? rowModels.filter((row) => row?.id) : [];
  const candidates = rows.filter((row) => row.id !== draggedLayerId);
  if (!candidates.length) return null;

  for (const row of candidates) {
    const top = Number(row.top);
    const height = Number(row.height);
    if (!Number.isFinite(top) || !Number.isFinite(height)) continue;
    const midpoint = top + (height / 2);
    if (clientY < midpoint) {
      return {
        targetLayerId: row.id,
        placement: 'before'
      };
    }
  }

  return {
    targetLayerId: candidates.at(-1).id,
    placement: 'after'
  };
}

export async function runOperatorRundownDragReorder(command, session, actions, options = {}) {
  const steps = getOperatorRundownDragReorderSteps(
    session,
    command.draggedRundownItemId,
    command.targetRundownItemId,
    command.placement
  );
  if (!steps.length) return false;

  for (const direction of steps) {
    await runOperatorRundownCommand({
      type: 'reorder',
      rundownItemId: command.draggedRundownItemId,
      direction
    }, session, actions);
  }
  options.rerender?.();
  return true;
}

export function renderOperatorShortcutHelpMarkup() {
  const shortcuts = [
    ['1-9', 'Select sequence row'],
    ['Arrow Up / Down', 'Move selection'],
    ['L', 'Load selected row to Preview'],
    ['N', 'Next to Preview'],
    ['Enter', 'Take to Program'],
    ['S', 'Swap'],
    ['Esc', 'Clear Preview'],
    ['Shift+Delete / Shift+Backspace', 'Clear Program'],
    ['Shift+Esc', 'Clear Both']
  ];

  return `
    <div class="operator-shortcut-help" data-operator-shortcut-help data-surface-section="operator-shortcuts">
      <div class="operator-shortcut-help-title">Shortcuts</div>
      <div class="operator-shortcut-help-grid">
        ${shortcuts.map(([key, label]) => `
          <div class="operator-shortcut-help-item">
            <kbd>${escapeHtml(key)}</kbd>
            <span>${escapeHtml(label)}</span>
          </div>
        `).join('')}
      </div>
      <div class="operator-future-controls-note" data-operator-future-controls-note>
        Future: element controls for scores, clocks, timers, and widgets.
      </div>
    </div>
  `;
}

export function handleOperatorGraphicBinCommand(command, session, actions, options = {}) {
  if (command.type === 'select') {
    if (!getGraphicById(session, command.graphicId)) return false;
    options.setSelectedGraphicId?.(command.graphicId);
    return true;
  }

  if (command.type !== 'load') return false;
  if (!getGraphicById(session, command.graphicId)) return false;
  return actions.loadGraphicToPreview(command.graphicId);
}

export async function runOperatorRundownCommand(command, session, actions, options = {}) {
  const didRun = await handleOperatorRundownCommand(command, session, actions);
  if (didRun) options.rerender?.();
  return !!didRun;
}

export async function runOperatorGraphicBinCommand(command, session, actions, options = {}) {
  const didRun = await handleOperatorGraphicBinCommand(command, session, actions, options);
  if (didRun) options.rerender?.();
  return !!didRun;
}

export function isKeyboardShortcutSuppressed(event) {
  const target = event?.target;
  if (!target) return false;

  const tagName = String(target.tagName || '').toLowerCase();
  if (['input', 'textarea', 'select'].includes(tagName)) return true;
  if (target.isContentEditable) return true;
  if (typeof target.closest === 'function' && target.closest('[contenteditable="true"]')) return true;
  return false;
}

export function handleDesignerKeyboardShortcut(event, session, selectedLayerId, actions, options = {}) {
  if (isKeyboardShortcutSuppressed(event)) return false;
  if (options.isTextEditing?.()) return false;

  const graphic = getGraphicById(session, session?.activeDesignGraphicId);
  const key = String(event?.key || '').toLowerCase();
  const commandKey = !!(event?.metaKey || event?.ctrlKey);

  if (commandKey && !event?.altKey && !event?.shiftKey && key === 'z') {
    if (typeof options.undo !== 'function') return false;
    event?.preventDefault?.();
    return options.undo();
  }

  if (commandKey && !event?.altKey && !event?.shiftKey && key === 'c') {
    const layer = graphic?.layers.find((item) => item.id === selectedLayerId);
    if (!layer) return false;
    event?.preventDefault?.();
    options.setCopiedLayer?.(layer);
    return true;
  }

  if (commandKey && !event?.altKey && !event?.shiftKey && key === 'v') {
    const copiedLayer = options.getCopiedLayer?.();
    if (!graphic || !copiedLayer) return false;

    const pastedLayer = createPastedDesignerLayerPayload(copiedLayer, {
      id: options.createPastedLayerId?.(copiedLayer)
    });
    if (!pastedLayer) return false;

    event?.preventDefault?.();
    const pasted = actions.pasteCopiedLayer?.(graphic.id, pastedLayer);
    if (isPromiseLike(pasted)) {
      return pasted.then((didPaste) => {
        if (!didPaste) return false;
        options.selectLayer?.(pastedLayer.id);
        options.rerender?.();
        return true;
      });
    }
    if (!pasted) return false;

    options.selectLayer?.(pastedLayer.id);
    options.rerender?.();
    return true;
  }

  if (event?.altKey || event?.ctrlKey || event?.metaKey || event?.shiftKey) return false;
  if (!['Delete', 'Backspace'].includes(event?.key)) return false;

  if (!canDeleteSelectedLayer(graphic, selectedLayerId)) return false;

  event?.preventDefault?.();
  const deleted = actions.deleteLayer(graphic.id, selectedLayerId);
  if (isPromiseLike(deleted)) {
    return deleted.then((didDelete) => {
      if (!didDelete) return false;
      options.clearSelectedLayer?.();
      options.rerender?.();
      return true;
    });
  }
  if (!deleted) return false;

  options.clearSelectedLayer?.();
  options.rerender?.();
  return true;
}

export function createPastedDesignerLayerPayload(layer, options = {}) {
  if (!layer || typeof layer !== 'object') return null;
  const id = options.id || createTimestampId(`${layer.type || 'layer'}-copy`);
  const offset = Number.isFinite(Number(options.offset)) ? Number(options.offset) : 24;
  const copied = structuredClone(layer);

  return {
    ...copied,
    id,
    x: (Number(copied.x) || 0) + offset,
    y: (Number(copied.y) || 0) + offset
  };
}

function isPromiseLike(value) {
  return value && typeof value.then === 'function';
}

export function isRepeatedTextLayerEditGesture(event, lastPointerDown, layerId) {
  if (!lastPointerDown || lastPointerDown.layerId !== layerId) return false;

  const elapsed = Date.now() - lastPointerDown.at;
  const dx = Math.abs(Number(event?.clientX || 0) - lastPointerDown.clientX);
  const dy = Math.abs(Number(event?.clientY || 0) - lastPointerDown.clientY);
  return elapsed <= 500 && dx <= 8 && dy <= 8;
}

export function getNextOperatorRundownItemId(session, selectedRundownItemId, direction) {
  const items = Array.isArray(session?.operatorRundownItems) ? session.operatorRundownItems : [];
  if (!items.length) return '';

  const currentIndex = items.findIndex((item) => item.id === selectedRundownItemId);
  if (currentIndex < 0) return items[0].id;

  const offset = direction === 'up' ? -1 : 1;
  const nextIndex = (currentIndex + offset + items.length) % items.length;
  return items[nextIndex].id;
}

export function getOperatorRundownItemIdForNumberKey(session, event) {
  const key = event?.key || '';
  const code = event?.code || '';
  const keyMatch = /^[1-9]$/.test(key) ? key : '';
  const codeMatch = /^Digit[1-9]$/.test(code) ? code.replace('Digit', '') : '';
  const number = Number(keyMatch || codeMatch);
  if (!number) return '';

  const items = Array.isArray(session?.operatorRundownItems) ? session.operatorRundownItems : [];
  return items[number - 1]?.id || '';
}

export function handleOperatorKeyboardShortcut(event, session, actions, options = {}) {
  if (isKeyboardShortcutSuppressed(event)) return false;

  const key = event?.key || '';
  const hasCommandModifier = !!(event?.altKey || event?.ctrlKey || event?.metaKey);
  const prevent = () => event?.preventDefault?.();
  const selectedRundownItemId = options.getSelectedRundownItemId?.()
    || session?.selectedOperatorRundownItemId
    || session?.operatorRundownItems?.[0]?.id
    || '';

  if (!hasCommandModifier && !event?.shiftKey) {
    const numberRundownItemId = getOperatorRundownItemIdForNumberKey(session, event);
    if ((/^[0-9]$/.test(key) || /^Digit[0-9]$/.test(event?.code || '')) && !numberRundownItemId) return false;
    if (numberRundownItemId) {
      prevent();
      actions.selectRundownItem(numberRundownItemId);
      options.rerender?.();
      return true;
    }
  }

  if (!hasCommandModifier && (key === 'ArrowDown' || key === 'ArrowUp')) {
    const nextRundownItemId = getNextOperatorRundownItemId(session, selectedRundownItemId, key === 'ArrowUp' ? 'up' : 'down');
    if (!nextRundownItemId) return false;
    prevent();
    actions.selectRundownItem(nextRundownItemId);
    options.rerender?.();
    return true;
  }

  if (!hasCommandModifier && key.toLowerCase() === 'l') {
    const selectedItem = (session?.operatorRundownItems || []).find((item) => item.id === selectedRundownItemId);
    if (!selectedItem || !getGraphicById(session, selectedItem.sourceGraphicId)) return false;
    prevent();
    actions.loadRundownItemToPreview(selectedRundownItemId);
    return true;
  }

  if (!hasCommandModifier && key.toLowerCase() === 'n') {
    prevent();
    actions.readNextRundownItemToPreview();
    return true;
  }

  if (!hasCommandModifier && !event?.shiftKey && key.toLowerCase() === 's') {
    prevent();
    actions.swapPreviewProgram();
    return true;
  }

  if (!hasCommandModifier && key === 'Enter') {
    prevent();
    actions.takePreview();
    return true;
  }

  if (!hasCommandModifier && event?.shiftKey && key === 'Escape') {
    prevent();
    actions.clearBoth();
    return true;
  }

  if (!hasCommandModifier && !event?.shiftKey && key === 'Escape') {
    prevent();
    actions.clearPreviewGraphic();
    return true;
  }

  if (!hasCommandModifier && event?.shiftKey && (key === 'Delete' || key === 'Backspace')) {
    prevent();
    actions.clearProgramGraphic();
    return true;
  }

  return false;
}

function renderGraphicBin(root, session, actions, options = {}) {
  if (!root) return;
  root.innerHTML = renderOperatorGraphicBinMarkup(session, options.selectedGraphicId, {
    collapsedSections: options.collapsedSections
  });

  const sectionToggleButtons = root.querySelectorAll('[data-toggle-operator-section]');
  const addRundownButtons = root.querySelectorAll('[data-add-rundown-graphic]');
  const removeRundownButtons = root.querySelectorAll('[data-remove-rundown-item]');
  const duplicateRundownButton = root.querySelector('[data-duplicate-rundown-item]');
  const moveRundownButtons = root.querySelectorAll('[data-move-rundown-item]');
  const rundownSelectButtons = root.querySelectorAll('[data-select-rundown-item]');
  const rundownLoadButtons = root.querySelectorAll('[data-load-rundown-preview]');
  const rundownList = root.querySelector('[data-operator-rundown-list]');
  const rundownReorderRows = root.querySelectorAll('[data-rundown-reorder-row]');
  let draggedRundownItemId = null;
  let pointerDragState = null;

  const clearDropState = () => {
    rundownReorderRows.forEach((row) => {
      row.classList.remove('is-drop-before', 'is-drop-after');
      delete row.dataset.dropPlacement;
    });
  };

  const getPointerDropTarget = (clientY) => getOperatorRundownPointerDropTarget(
    Array.from(rundownReorderRows).map((row) => {
      const bounds = row.getBoundingClientRect();
      return {
        id: row.dataset.rundownReorderRow,
        top: bounds.top,
        height: bounds.height
      };
    }),
    clientY,
    pointerDragState?.draggedRundownItemId
  );

  const setPointerDropTarget = (dropTarget) => {
    clearDropState();
    if (!dropTarget) return;
    const row = Array.from(rundownReorderRows).find((candidate) => candidate.dataset.rundownReorderRow === dropTarget.targetRundownItemId);
    if (!row) return;
    row.dataset.dropPlacement = dropTarget.placement;
    row.classList.add(dropTarget.placement === 'after' ? 'is-drop-after' : 'is-drop-before');
  };

  const finishPointerDrag = async (event) => {
    if (!pointerDragState) return;
    const state = pointerDragState;
    pointerDragState = null;
    document.removeEventListener('pointermove', updatePointerDrag);
    document.removeEventListener('pointerup', finishPointerDrag);
    document.removeEventListener('pointercancel', cancelPointerDrag);
    state.row.classList.remove('is-dragging');
    rundownList?.classList.remove('is-pointer-reordering');
    clearDropState();

    if (!state.active || !state.dropTarget) return;
    event?.preventDefault?.();
    await runOperatorRundownDragReorder({
      draggedRundownItemId: state.draggedRundownItemId,
      targetRundownItemId: state.dropTarget.targetRundownItemId,
      placement: state.dropTarget.placement
    }, session, actions, {
      rerender: options.rerender
    });
  };

  const cancelPointerDrag = () => {
    if (!pointerDragState) return;
    const state = pointerDragState;
    pointerDragState = null;
    document.removeEventListener('pointermove', updatePointerDrag);
    document.removeEventListener('pointerup', finishPointerDrag);
    document.removeEventListener('pointercancel', cancelPointerDrag);
    state.row.classList.remove('is-dragging');
    rundownList?.classList.remove('is-pointer-reordering');
    clearDropState();
  };

  function updatePointerDrag(event) {
    if (!pointerDragState) return;
    const dx = Math.abs(event.clientX - pointerDragState.startX);
    const dy = Math.abs(event.clientY - pointerDragState.startY);
    if (!pointerDragState.active && Math.max(dx, dy) < 4) return;

    pointerDragState.active = true;
    pointerDragState.row.classList.add('is-dragging');
    rundownList?.classList.add('is-pointer-reordering');
    event.preventDefault();
    const dropTarget = getPointerDropTarget(event.clientY);
    pointerDragState.dropTarget = dropTarget;
    setPointerDropTarget(dropTarget);
  }

  sectionToggleButtons.forEach((button) => {
    button.addEventListener('click', () => {
      const section = button.dataset.toggleOperatorSection;
      if (!section || !options.collapsedSections) return;
      options.collapsedSections[section] = !options.collapsedSections[section];
      options.rerender?.();
    });
  });

  addRundownButtons.forEach((button) => {
    button.addEventListener('click', async () => {
      const graphicId = button.dataset.addRundownGraphic || options.selectedGraphicId;
      options.onSelect?.(graphicId);
      await runOperatorRundownCommand({ type: 'add', graphicId }, session, actions, {
        rerender: options.rerender
      });
    });
  });
  removeRundownButtons.forEach((button) => {
    button.addEventListener('click', async () => {
      const rundownItemId = button.dataset.removeRundownItem || session.selectedOperatorRundownItemId;
      await runOperatorRundownCommand({
        type: 'remove',
        rundownItemId
      }, session, actions, {
        rerender: options.rerender
      });
    });
  });
  duplicateRundownButton?.addEventListener('click', async () => {
    await runOperatorRundownCommand({
      type: 'duplicate',
      rundownItemId: session.selectedOperatorRundownItemId
    }, session, actions, {
      rerender: options.rerender
    });
  });
  moveRundownButtons.forEach((button) => {
    button.addEventListener('click', async () => {
      await runOperatorRundownCommand({
        type: 'reorder',
        rundownItemId: session.selectedOperatorRundownItemId,
        direction: button.dataset.moveRundownItem
      }, session, actions, {
        rerender: options.rerender
      });
    });
  });
  rundownSelectButtons.forEach((button) => {
    button.addEventListener('click', async () => {
      const rundownItemId = button.dataset.selectRundownItem;
      await runOperatorRundownCommand({ type: 'select', rundownItemId }, session, actions, {
        rerender: options.rerender
      });
    });
  });
  rundownLoadButtons.forEach((button) => {
    button.addEventListener('click', async () => {
      const rundownItemId = button.dataset.loadRundownPreview;
      await runOperatorRundownCommand({ type: 'load', rundownItemId }, session, actions, {
        rerender: options.rerender
      });
    });
  });
  rundownReorderRows.forEach((row) => {
    row.querySelector('[data-rundown-drag-handle]')?.addEventListener('pointerdown', (event) => {
      if (event.button !== 0) return;
      const draggedId = row.dataset.rundownReorderRow;
      if (!draggedId) return;
      event.preventDefault();
      event.stopPropagation();
      pointerDragState = {
        draggedRundownItemId: draggedId,
        row,
        startX: event.clientX,
        startY: event.clientY,
        active: false,
        dropTarget: null
      };
      document.addEventListener('pointermove', updatePointerDrag);
      document.addEventListener('pointerup', finishPointerDrag);
      document.addEventListener('pointercancel', cancelPointerDrag);
    });
    row.addEventListener('dragstart', (event) => {
      draggedRundownItemId = row.dataset.rundownReorderRow;
      row.classList.add('is-dragging');
      if (event.dataTransfer) {
        event.dataTransfer.effectAllowed = 'move';
        event.dataTransfer.setData('text/plain', draggedRundownItemId);
      }
    });
    row.addEventListener('dragover', (event) => {
      if (!draggedRundownItemId || draggedRundownItemId === row.dataset.rundownReorderRow) return;
      event.preventDefault();
      const bounds = row.getBoundingClientRect();
      const placement = event.clientY > bounds.top + (bounds.height / 2) ? 'after' : 'before';
      clearDropState();
      row.dataset.dropPlacement = placement;
      row.classList.add(placement === 'after' ? 'is-drop-after' : 'is-drop-before');
    });
    row.addEventListener('dragleave', (event) => {
      if (!row.contains(event.relatedTarget)) {
        row.classList.remove('is-drop-before', 'is-drop-after');
        delete row.dataset.dropPlacement;
      }
    });
    row.addEventListener('drop', async (event) => {
      if (!draggedRundownItemId || draggedRundownItemId === row.dataset.rundownReorderRow) return;
      event.preventDefault();
      const placement = row.dataset.dropPlacement || 'before';
      const targetRundownItemId = row.dataset.rundownReorderRow;
      clearDropState();
      await runOperatorRundownDragReorder({
        draggedRundownItemId,
        targetRundownItemId,
        placement
      }, session, actions, {
        rerender: options.rerender
      });
    });
    row.addEventListener('dragend', () => {
      draggedRundownItemId = null;
      row.classList.remove('is-dragging');
      clearDropState();
    });
  });
}

function renderSessionDiagnostics(root, session, route, store) {
  if (!root) return;

  const rows = [
    ['Session', route.sessionId],
    ['Revision', String(store.getRevision?.() ?? 'n/a')],
    ['Graphics', String(session.graphics?.length ?? 0)],
    ['Design', session.activeDesignGraphicId || 'none'],
    ['Preview', getSnapshotLabel(session.operatorPreviewGraphic)],
    ['Program', getProgramLabel(session.programGraphic)],
    ['Local cache', store.hasLocalCache?.() ? 'yes' : 'no']
  ];

  root.innerHTML = rows.map(([label, value]) => `
    <div class="diagnostic-row">
      <span>${label}</span>
      <strong>${escapeHtml(value)}</strong>
    </div>
  `).join('');
}

function getProgramLabel(programGraphic) {
  if (!programGraphic) return 'none';
  return `${programGraphic.sourceGraphicId || 'unknown'} snapshot`;
}

function getSnapshotLabel(snapshot) {
  if (!snapshot) return 'none';
  return `${snapshot.sourceGraphicId || 'unknown'} snapshot`;
}

function renderDesignerLayerList(root, graphic, assets, selectedLayerId, selectLayer, actions = {}, options = {}) {
  root.innerHTML = '';

  if (!graphic) {
    root.innerHTML = '<div class="empty-note">No design graphic selected.</div>';
    return;
  }

  if (!graphic?.layers?.length) {
    root.innerHTML = '<div class="empty-note">No layers in this graphic.</div>';
    return;
  }

  let pointerDragState = null;

  const layerRows = () => Array.from(root.querySelectorAll('[data-layer-stack-item]'));
  const clearDropState = () => {
    layerRows().forEach((item) => {
      item.classList.remove('is-drop-before', 'is-drop-after');
      delete item.dataset.dropPlacement;
    });
  };
  const getPointerDropTarget = (clientY) => getDesignerLayerStackPointerDropTarget(
    layerRows().map((item) => {
      const bounds = item.getBoundingClientRect();
      return {
        id: item.dataset.layerStackItem,
        top: bounds.top,
        height: bounds.height
      };
    }),
    clientY,
    pointerDragState?.layerId
  );
  const setPointerDropTarget = (dropTarget) => {
    clearDropState();
    if (!dropTarget) return;
    const item = layerRows().find((candidate) => candidate.dataset.layerStackItem === dropTarget.targetLayerId);
    if (!item) return;
    item.dataset.dropPlacement = dropTarget.placement;
    item.classList.add(dropTarget.placement === 'after' ? 'is-drop-after' : 'is-drop-before');
  };
  const cancelPointerDrag = () => {
    if (!pointerDragState) return;
    const state = pointerDragState;
    pointerDragState = null;
    window.removeEventListener('pointermove', updatePointerDrag);
    window.removeEventListener('pointerup', finishPointerDrag);
    window.removeEventListener('pointercancel', cancelPointerDrag);
    state.item.classList.remove('is-dragging');
    root.classList.remove('is-pointer-reordering');
    clearDropState();
  };
  const finishPointerDrag = async (event) => {
    if (!pointerDragState) return;
    const state = pointerDragState;
    pointerDragState = null;
    window.removeEventListener('pointermove', updatePointerDrag);
    window.removeEventListener('pointerup', finishPointerDrag);
    window.removeEventListener('pointercancel', cancelPointerDrag);
    state.item.classList.remove('is-dragging');
    root.classList.remove('is-pointer-reordering');
    clearDropState();

    if (!state.active || !state.dropTarget) return;
    event?.preventDefault?.();
    const reordered = await handleDesignerLayerStackReorder(
      graphic,
      state.layerId,
      state.dropTarget.targetLayerId,
      state.dropTarget.placement,
      actions,
      { stackOrder: 'front-to-back' }
    );
    if (reordered) selectLayer(state.layerId);
  };
  function updatePointerDrag(event) {
    if (!pointerDragState) return;
    const dx = Math.abs(event.clientX - pointerDragState.startX);
    const dy = Math.abs(event.clientY - pointerDragState.startY);
    if (!pointerDragState.active && Math.max(dx, dy) < 4) return;

    pointerDragState.active = true;
    pointerDragState.item.classList.add('is-dragging');
    root.classList.add('is-pointer-reordering');
    event.preventDefault();
    const dropTarget = getPointerDropTarget(event.clientY);
    pointerDragState.dropTarget = dropTarget;
    setPointerDropTarget(dropTarget);
  }

  getDesignerLayerStackLayers(graphic).forEach((layer) => {
    const row = getLayerRowViewModel(layer, assets);
    const item = document.createElement('div');
    item.className = 'layer-list-item';
    item.draggable = true;
    item.title = row.title;
    item.dataset.layerStackItem = layer.id;
    item.dataset.layerVisualType = row.visualType;
    item.classList.toggle('is-selected', layer.id === selectedLayerId);
    item.innerHTML = `
      <button
        class="layer-list-select"
        type="button"
        aria-label="${escapeAttribute(row.title)}"
        data-layer-row-select="${escapeAttribute(layer.id)}"
      >
        <span class="drag-reorder-handle layer-list-drag-handle" title="Drag to reorder" aria-label="Drag to reorder layer" data-layer-drag-handle>::</span>
        <span class="layer-list-icon layer-list-icon--${escapeAttribute(row.visualType)}" aria-hidden="true">${row.iconText}</span>
        <span class="layer-list-label">${escapeHtml(row.label)}</span>
      </button>
      <button
        class="layer-list-delete"
        type="button"
        title="Delete layer"
        aria-label="Delete layer"
        draggable="false"
        data-layer-row-delete="${escapeAttribute(layer.id)}"
      >
        <span class="layer-list-delete-icon" aria-hidden="true"></span>
      </button>
    `;
    item.addEventListener('click', (event) => {
      if (event.target.closest('[data-layer-row-delete]')) return;
      selectLayer(layer.id);
    });
    item.querySelector('[data-layer-row-delete]')?.addEventListener('click', (event) => {
      event.stopPropagation();
      options.onDeleteLayer?.(layer.id);
    });
    item.querySelector('[data-layer-drag-handle]')?.addEventListener('pointerdown', (event) => {
      if (event.button !== 0) return;
      event.preventDefault();
      event.stopPropagation();
      pointerDragState = {
        layerId: layer.id,
        item,
        startX: event.clientX,
        startY: event.clientY,
        active: false,
        dropTarget: null
      };
      window.addEventListener('pointermove', updatePointerDrag);
      window.addEventListener('pointerup', finishPointerDrag);
      window.addEventListener('pointercancel', cancelPointerDrag);
    });
    item.querySelector('[data-layer-drag-handle]')?.addEventListener('click', (event) => {
      event.preventDefault();
      event.stopPropagation();
    });
    item.addEventListener('dragstart', (event) => {
      if (event.target.closest('[data-layer-row-delete]')) {
        event.preventDefault();
        return;
      }
      if (!event.dataTransfer) return;
      event.dataTransfer.effectAllowed = 'move';
      event.dataTransfer.setData('text/plain', layer.id);
      item.classList.add('is-dragging');
    });
    item.addEventListener('dragend', () => {
      item.classList.remove('is-dragging');
      clearDropState();
    });
    item.addEventListener('dragover', (event) => {
      event.preventDefault();
      if (event.dataTransfer) event.dataTransfer.dropEffect = 'move';
      const placement = getLayerStackDropPlacement(event, item);
      item.classList.toggle('is-drop-before', placement === 'before');
      item.classList.toggle('is-drop-after', placement === 'after');
    });
    item.addEventListener('dragleave', () => {
      item.classList.remove('is-drop-before', 'is-drop-after');
    });
    item.addEventListener('drop', async (event) => {
      event.preventDefault();
      if (!event.dataTransfer) return;
      const draggedLayerId = event.dataTransfer.getData('text/plain');
      const placement = getLayerStackDropPlacement(event, item);
      const reordered = await handleDesignerLayerStackReorder(graphic, draggedLayerId, layer.id, placement, actions, {
        stackOrder: 'front-to-back'
      });
      item.classList.remove('is-drop-before', 'is-drop-after');
      if (reordered) selectLayer(draggedLayerId);
    });
    root.appendChild(item);
  });
}

function getLayerStackDropPlacement(event, target) {
  const rect = target.getBoundingClientRect();
  return event.clientY < rect.top + (rect.height / 2) ? 'before' : 'after';
}

export function getDesignerLayerStackLayers(graphic) {
  return [...(graphic?.layers || [])].reverse();
}

export function getLayerRowViewModel(layer, assets) {
  const visualType = getLayerVisualType(layer);
  const label = getLayerLabel(layer, assets, visualType);
  const typeName = getLayerVisualTypeName(visualType);

  return {
    visualType,
    label,
    title: `${typeName} layer: ${label}. Drag to reorder layer.`,
    iconText: visualType === 'text' ? 'T' : ''
  };
}

export function getLayerVisualType(layer) {
  if (layer?.type === 'text') return 'text';
  if (layer?.type === 'image') return 'image';
  if (layer?.type === 'star') return 'star';
  if (layer?.type === 'rectangle') {
    const width = Number(layer.width) || 0;
    const height = Number(layer.height) || 0;
    const radius = Number(layer.borderRadius) || 0;
    if (radius >= 999 && Math.abs(width - height) <= 4) return 'badge';
    if (radius >= 999 && height <= 44) return 'accent-strip';
    if (radius >= 999) return 'pill';
    return 'rectangle';
  }
  return 'layer';
}

function getLayerVisualTypeName(visualType) {
  return {
    text: 'Text',
    image: 'Image',
    rectangle: 'Rectangle',
    'accent-strip': 'Accent Strip',
    pill: 'Pill',
    badge: 'Badge',
    star: 'Star'
  }[visualType] || 'Layer';
}

function getRenderOrderPlacementFromLayerStackPlacement(placement, stackOrder) {
  if (stackOrder !== 'front-to-back') return placement;
  if (placement === 'before') return 'after';
  if (placement === 'after') return 'before';
  return placement;
}

export function handleDesignerLayerStackReorder(graphic, layerId, targetLayerId, placement, actions, options = {}) {
  if (!graphic || !layerId || !targetLayerId || !actions?.reorderLayerRelative) return false;
  if (layerId === targetLayerId) return false;
  if (!['before', 'after'].includes(placement)) return false;
  return actions.reorderLayerRelative(
    graphic.id,
    layerId,
    targetLayerId,
    getRenderOrderPlacementFromLayerStackPlacement(placement, options.stackOrder)
  );
}

export function renderLayerInspector(root, graphic, layer, assets, actions) {
  if (!graphic) {
    root.innerHTML = '<div class="empty-note">No design graphic selected.</div>';
    return;
  }

  if (!graphic || !layer) {
    root.innerHTML = '<div class="empty-note">Select a layer to inspect it.</div>';
    return;
  }

  if (layer.type === 'rectangle' || layer.type === 'star') {
    renderRectangleInspector(root, graphic, layer, actions);
    return;
  }

  if (layer.type === 'image') {
    renderImageInspector(root, graphic, layer, assets, actions);
    return;
  }

  renderTextInspector(root, graphic, layer, actions);
}

export function renderDesignerContextToolbar(root, graphic, layer, assets, actions = {}) {
  if (!root) return;

  root.innerHTML = renderDesignerContextToolbarMarkup(graphic, layer, assets);
  bindDesignerContextToolbar(root, graphic, layer, actions);
}

export function renderDesignerContextToolbarMarkup(graphic, layer, assets) {
  if (!graphic) {
    return `
      <div class="context-toolbar-empty" data-context-toolbar-layer-type="empty">
        <span class="context-toolbar-state-icon context-toolbar-state-icon--canvas" aria-hidden="true"></span>
        <span class="context-toolbar-empty-copy">
          <span class="context-toolbar-label">Canvas</span>
          <span>No design graphic selected.</span>
        </span>
      </div>
    `;
  }

  if (!layer) {
    return `
      <div class="context-toolbar-empty" data-context-toolbar-layer-type="empty">
        <span class="context-toolbar-state-icon context-toolbar-state-icon--canvas" aria-hidden="true"></span>
        <span class="context-toolbar-empty-copy">
          <span class="context-toolbar-label">Canvas</span>
          <span>Select a layer to edit.</span>
        </span>
      </div>
    `;
  }

  if (layer.type === 'rectangle') return renderRectangleContextToolbar(layer);
  if (layer.type === 'star') return renderStarContextToolbar(layer);
  if (layer.type === 'image') return renderImageContextToolbar(layer);
  return renderTextContextToolbar(layer);
}

function renderTextContextToolbar(layer) {
  return `
    <div class="context-toolbar-group" data-context-toolbar-layer-type="text">
      <div class="context-toolbar-state">
        <span class="context-toolbar-state-icon context-toolbar-state-icon--text" aria-hidden="true">T</span>
      </div>
      <div class="context-toolbar-control-group" data-toolbar-control-group="text-type">
        <div class="context-toolbar-field">
          <label for="toolbarFontFamilyInput">Font</label>
          <select id="toolbarFontFamilyInput" data-toolbar-field="fontFamily">
            ${renderSelectOptions(FONT_FAMILY_OPTIONS, layer.fontFamily)}
          </select>
        </div>
        <div class="context-toolbar-field context-toolbar-field--small">
          <label for="toolbarFontSizeInput">Size</label>
          <input id="toolbarFontSizeInput" type="text" inputmode="numeric" value="${layer.fontSize}" data-toolbar-field="fontSize" />
        </div>
        <div class="context-toolbar-field">
          <label for="toolbarFontStyleInput">Style</label>
          <select id="toolbarFontStyleInput" data-toolbar-field="fontStyle">
            ${renderSelectOptions(FONT_STYLE_OPTIONS, layer.fontStyle || 'normal')}
          </select>
        </div>
      </div>
      <div class="context-toolbar-control-group" data-toolbar-control-group="text-color">
        ${renderToolbarColorField({
          id: 'toolbarTextColorInput',
          label: 'Text Color',
          value: layer.color,
          field: 'color'
        })}
        ${renderToolbarColorSwatches('color')}
      </div>
      <div class="context-toolbar-control-group" data-toolbar-control-group="text-stroke">
        ${renderToolbarColorField({
          id: 'toolbarTextStrokeColorInput',
          label: 'Stroke',
          value: layer.strokeColor,
          field: 'strokeColor'
        })}
        ${renderToolbarColorSwatches('strokeColor')}
        <div class="context-toolbar-field context-toolbar-field--small">
          <label for="toolbarTextStrokeWidthInput">Width</label>
          <input id="toolbarTextStrokeWidthInput" type="text" inputmode="numeric" value="${layer.strokeWidth ?? 0}" data-toolbar-field="strokeWidth" />
        </div>
      </div>
    </div>
  `;
}

function renderRectangleContextToolbar(layer) {
  return `
    <div class="context-toolbar-group" data-context-toolbar-layer-type="rectangle">
      <div class="context-toolbar-state">
        <span class="context-toolbar-state-icon context-toolbar-state-icon--${escapeAttribute(getLayerVisualType(layer))}" aria-hidden="true"></span>
      </div>
      <div class="context-toolbar-control-group" data-toolbar-control-group="shape-appearance">
        ${renderToolbarColorField({
          id: 'toolbarRectFillInput',
          label: 'Fill',
          value: layer.fill,
          field: 'fill'
        })}
        ${renderToolbarColorSwatches('fill')}
        <div class="context-toolbar-field context-toolbar-field--small">
          <label for="toolbarRectOpacityInput">Opacity</label>
          <input id="toolbarRectOpacityInput" type="text" inputmode="decimal" value="${layer.opacity}" data-toolbar-field="opacity" />
        </div>
      </div>
      <div class="context-toolbar-control-group" data-toolbar-control-group="shape-stroke">
        ${renderToolbarColorField({
          id: 'toolbarRectStrokeColorInput',
          label: 'Stroke',
          value: layer.strokeColor,
          field: 'strokeColor'
        })}
        ${renderToolbarColorSwatches('strokeColor')}
        <div class="context-toolbar-field context-toolbar-field--small">
          <label for="toolbarRectStrokeWidthInput">Width</label>
          <input id="toolbarRectStrokeWidthInput" type="text" inputmode="numeric" value="${layer.strokeWidth ?? 0}" data-toolbar-field="strokeWidth" />
        </div>
      </div>
      ${renderShapeSkewToolbarGroup(layer, 'toolbarRectSkewXInput')}
    </div>
  `;
}

function renderStarContextToolbar(layer) {
  return `
    <div class="context-toolbar-group" data-context-toolbar-layer-type="star">
      <div class="context-toolbar-state">
        <span class="context-toolbar-state-icon context-toolbar-state-icon--star" aria-hidden="true"></span>
      </div>
      <div class="context-toolbar-control-group" data-toolbar-control-group="shape-appearance">
        ${renderToolbarColorField({
          id: 'toolbarStarFillInput',
          label: 'Fill',
          value: layer.fill,
          field: 'fill'
        })}
        ${renderToolbarColorSwatches('fill')}
        <div class="context-toolbar-field context-toolbar-field--small">
          <label for="toolbarStarOpacityInput">Opacity</label>
          <input id="toolbarStarOpacityInput" type="text" inputmode="decimal" value="${layer.opacity}" data-toolbar-field="opacity" />
        </div>
      </div>
      <div class="context-toolbar-control-group" data-toolbar-control-group="shape-stroke">
        ${renderToolbarColorField({
          id: 'toolbarStarStrokeColorInput',
          label: 'Stroke',
          value: layer.strokeColor,
          field: 'strokeColor'
        })}
        ${renderToolbarColorSwatches('strokeColor')}
        <div class="context-toolbar-field context-toolbar-field--small">
          <label for="toolbarStarStrokeWidthInput">Width</label>
          <input id="toolbarStarStrokeWidthInput" type="text" inputmode="numeric" value="${layer.strokeWidth ?? 0}" data-toolbar-field="strokeWidth" />
        </div>
      </div>
      <div class="context-toolbar-control-group" data-toolbar-control-group="star-points">
        <div class="context-toolbar-field context-toolbar-field--small">
          <label for="toolbarStarPointsInput">Points</label>
          <select id="toolbarStarPointsInput" data-toolbar-field="points">
            ${renderSelectOptions(STAR_POINT_OPTIONS, String(layer.points || 5))}
          </select>
        </div>
      </div>
      ${renderShapeSkewToolbarGroup(layer, 'toolbarStarSkewXInput')}
    </div>
  `;
}

function renderShapeSkewToolbarGroup(layer, id) {
  return `
    <div class="context-toolbar-control-group" data-toolbar-control-group="shape-skew">
      <div class="context-toolbar-field context-toolbar-field--small">
        <label for="${id}">Skew X</label>
        <select id="${id}" data-toolbar-field="skewX">
          ${renderSelectOptions(SHAPE_SKEW_X_OPTIONS, String(layer.skewX ?? 0))}
        </select>
      </div>
    </div>
  `;
}

function renderImageContextToolbar(layer) {
  return `
    <div class="context-toolbar-group" data-context-toolbar-layer-type="image">
      <div class="context-toolbar-state">
        <span class="context-toolbar-state-icon context-toolbar-state-icon--image" aria-hidden="true"></span>
      </div>
      <div class="context-toolbar-control-group" data-toolbar-control-group="image-appearance">
        <div class="context-toolbar-field">
          <label for="toolbarImageFitInput">Fit</label>
          <select id="toolbarImageFitInput" data-toolbar-field="objectFit">
            ${renderSelectOptions(IMAGE_OBJECT_FIT_OPTIONS, layer.objectFit || 'contain')}
          </select>
        </div>
        <div class="context-toolbar-field context-toolbar-field--small">
          <label for="toolbarImageOpacityInput">Opacity</label>
          <input id="toolbarImageOpacityInput" type="text" inputmode="decimal" value="${layer.opacity}" data-toolbar-field="opacity" />
        </div>
      </div>
    </div>
  `;
}

function renderToolbarColorField({ id, label, value, field }) {
  const colorValue = toColorInputValue(value);

  return `
    <div class="context-toolbar-field context-toolbar-field--color">
      <label for="${id}">${label}</label>
      <span class="context-toolbar-color-control">
        <span class="context-toolbar-color-swatch" style="background: ${colorValue};" aria-hidden="true"></span>
        <input id="${id}" type="color" value="${colorValue}" data-toolbar-field="${field}" aria-label="${label}" />
      </span>
    </div>
  `;
}

function renderToolbarColorSwatches(field) {
  return `
    <div class="context-toolbar-swatches" role="group" aria-label="Color presets">
      ${TOOLBAR_COLOR_SWATCHES.map(([value, label]) => `
        <button
          class="context-toolbar-swatch-btn"
          type="button"
          data-toolbar-swatch="${field}"
          data-toolbar-swatch-value="${value}"
          style="background: ${value};"
          aria-label="${label}"
          title="${label}"
        ></button>
      `).join('')}
    </div>
  `;
}

function bindDesignerContextToolbar(root, graphic, layer, actions) {
  if (!graphic || !layer || typeof root.querySelectorAll !== 'function') return;

  root.querySelectorAll('[data-toolbar-field]').forEach((input) => {
    if (
      input.tagName === 'SELECT'
      || input.dataset.toolbarField === 'color'
      || input.dataset.toolbarField === 'fill'
      || input.dataset.toolbarField === 'strokeColor'
    ) {
      input.addEventListener('change', () => commitToolbarInput(input, graphic, layer, actions));
      return;
    }

    input.addEventListener('blur', () => commitToolbarInput(input, graphic, layer, actions));
    input.addEventListener('keydown', (event) => {
      if (event.key !== 'Enter') return;
      event.preventDefault();
      commitToolbarInput(input, graphic, layer, actions);
      input.blur();
    });
  });

  root.querySelectorAll('[data-toolbar-swatch]').forEach((button) => {
    button.addEventListener('click', () => {
      handleDesignerToolbarSwatchSelection(
        graphic,
        layer,
        button.dataset.toolbarSwatch,
        button.dataset.toolbarSwatchValue,
        actions
      );
    });
  });
}

function commitToolbarInput(input, graphic, layer, actions) {
  return handleDesignerToolbarFieldChange(graphic, layer, input.dataset.toolbarField, input.value, actions);
}

export function handleDesignerToolbarFieldChange(graphic, layer, field, rawValue, actions) {
  if (!graphic || !layer || !field || !actions?.updateLayerProperties) return false;
  if (!isToolbarFieldAllowedForLayer(layer, field)) return false;

  const value = normalizeLayerFieldValue(field, rawValue);
  if (value === null) return false;
  if (String(value) === String(layer[field] ?? '')) return false;

  return actions.updateLayerProperties(graphic.id, layer.id, {
    [field]: value
  });
}

export function handleDesignerToolbarSwatchSelection(graphic, layer, field, value, actions) {
  return handleDesignerToolbarFieldChange(graphic, layer, field, value, actions);
}

function isToolbarFieldAllowedForLayer(layer, field) {
  if (layer.type === 'text') return ['fontFamily', 'fontSize', 'fontStyle', 'color', 'strokeColor', 'strokeWidth'].includes(field);
  if (layer.type === 'rectangle') return ['fill', 'opacity', 'strokeColor', 'strokeWidth', 'skewX'].includes(field);
  if (layer.type === 'star') return ['fill', 'opacity', 'strokeColor', 'strokeWidth', 'points', 'skewX'].includes(field);
  if (layer.type === 'image') return ['objectFit', 'opacity'].includes(field);
  return false;
}

function renderTextInspector(root, graphic, layer, actions) {
  root.innerHTML = `
    <div class="inspector-heading" data-inspector-layer-type="text">
      <strong>Text Layer</strong>
      <span>Advanced position and size.</span>
    </div>
    <section class="inspector-section" data-inspector-group="position-bounds">
      <h3>Position and Size</h3>
      <div class="field-grid inspector-grid">
      <div class="field">
        <label for="layerXInput">X Position</label>
        <input id="layerXInput" type="text" inputmode="numeric" value="${layer.x}" data-layer-field="x" />
      </div>
      <div class="field">
        <label for="layerYInput">Y Position</label>
        <input id="layerYInput" type="text" inputmode="numeric" value="${layer.y}" data-layer-field="y" />
      </div>
      <div class="field">
        <label for="layerWidthInput">Width</label>
        <input id="layerWidthInput" type="text" inputmode="numeric" value="${layer.width}" data-layer-field="width" />
      </div>
      <div class="field">
        <label for="layerHeightInput">Height</label>
        <input id="layerHeightInput" type="text" inputmode="numeric" value="${layer.height}" data-layer-field="height" />
      </div>
      </div>
    </section>
  `;

  bindInspectorInputs(root, graphic, layer, actions);
}

function renderRectangleInspector(root, graphic, layer, actions) {
  const visualType = getLayerVisualType(layer);
  const typeName = getLayerVisualTypeName(visualType);

  root.innerHTML = `
    <div class="inspector-heading" data-inspector-layer-type="${escapeAttribute(visualType)}">
      <strong>${typeName} Layer</strong>
      <span>Advanced position and size.</span>
    </div>
    <section class="inspector-section" data-inspector-group="position-bounds">
      <h3>Position and Size</h3>
      <div class="field-grid inspector-grid">
      <div class="field">
        <label for="rectXInput">X Position</label>
        <input id="rectXInput" type="text" inputmode="numeric" value="${layer.x}" data-layer-field="x" />
      </div>
      <div class="field">
        <label for="rectYInput">Y Position</label>
        <input id="rectYInput" type="text" inputmode="numeric" value="${layer.y}" data-layer-field="y" />
      </div>
      <div class="field">
        <label for="rectWidthInput">Width</label>
        <input id="rectWidthInput" type="text" inputmode="numeric" value="${layer.width}" data-layer-field="width" />
      </div>
      <div class="field">
        <label for="rectHeightInput">Height</label>
        <input id="rectHeightInput" type="text" inputmode="numeric" value="${layer.height}" data-layer-field="height" />
      </div>
      </div>
    </section>
  `;

  bindInspectorInputs(root, graphic, layer, actions);
}

function renderImageInspector(root, graphic, layer, assets, actions) {
  const asset = getAssetById(assets, layer.assetId);
  root.innerHTML = `
    <div class="inspector-heading" data-inspector-layer-type="image">
      <strong>Image Layer</strong>
      <span>Source metadata plus advanced position and size.</span>
    </div>
    <section class="inspector-section" data-inspector-group="image-source">
      <h3>Source Image</h3>
      <div class="image-asset-summary" data-image-asset-summary>
        <strong class="image-asset-name">${escapeHtml(asset?.fileName || 'Missing image asset')}</strong>
        ${asset ? `<span class="image-asset-meta">${escapeHtml(asset.mimeType)} - ${asset.width}x${asset.height}</span>` : ''}
      </div>
    </section>
    <section class="inspector-section" data-inspector-group="position-bounds">
      <h3>Position and Size</h3>
      <div class="field-grid inspector-grid">
      <div class="field">
        <label for="imageXInput">X Position</label>
        <input id="imageXInput" type="text" inputmode="numeric" value="${layer.x}" data-layer-field="x" />
      </div>
      <div class="field">
        <label for="imageYInput">Y Position</label>
        <input id="imageYInput" type="text" inputmode="numeric" value="${layer.y}" data-layer-field="y" />
      </div>
      <div class="field">
        <label for="imageWidthInput">Width</label>
        <input id="imageWidthInput" type="text" inputmode="numeric" value="${layer.width}" data-layer-field="width" />
      </div>
      <div class="field">
        <label for="imageHeightInput">Height</label>
        <input id="imageHeightInput" type="text" inputmode="numeric" value="${layer.height}" data-layer-field="height" />
      </div>
      </div>
    </section>
  `;

  bindInspectorInputs(root, graphic, layer, actions);
}

function bindInspectorInputs(root, graphic, layer, actions) {
  root.querySelectorAll('[data-layer-field]').forEach((input) => {
    if (
      input.tagName === 'SELECT'
      || input.dataset.layerField === 'color'
      || input.dataset.layerField === 'fill'
    ) {
      input.addEventListener('change', () => commitLayerInput(input, graphic, layer, actions));
      return;
    }

    input.addEventListener('blur', () => commitLayerInput(input, graphic, layer, actions));
    input.addEventListener('keydown', (event) => {
      if (event.key !== 'Enter') return;
      event.preventDefault();
      commitLayerInput(input, graphic, layer, actions);
      input.blur();
    });
  });
}

function commitLayerInput(input, graphic, layer, actions) {
  const value = normalizeLayerFieldValue(input.dataset.layerField, input.value);
  if (value === null) return;
  if (String(value) === String(layer[input.dataset.layerField] ?? '')) return;

  actions.updateLayerProperties(graphic.id, layer.id, {
    [input.dataset.layerField]: value
  });
}

function normalizeLayerFieldValue(field, rawValue) {
  if (
    field === 'text'
    || field === 'color'
    || field === 'fill'
    || field === 'fontFamily'
    || field === 'fontWeight'
    || field === 'fontStyle'
    || field === 'textAlign'
    || field === 'objectFit'
    || field === 'strokeColor'
  ) {
    return rawValue;
  }

  const value = Number(rawValue);
  if (!Number.isFinite(value)) return null;
  if (field === 'fontSize' && value <= 0) return null;
  if ((field === 'width' || field === 'height') && value <= 0) return null;
  if (field === 'opacity') return Math.min(1, Math.max(0, value));
  if (field === 'points' && ![3, 4, 5, 6].includes(value)) return null;
  if (field === 'skewX' || field === 'skewY') return Math.min(30, Math.max(-30, value));
  if ((field === 'borderRadius' || field === 'strokeWidth') && value < 0) return null;
  return value;
}

function getLayerTransformStyle(layer) {
  const rotation = Number(layer.rotation) || 0;
  const skewX = (layer.type === 'rectangle' || layer.type === 'star') ? Number(layer.skewX) || 0 : 0;
  const skewY = (layer.type === 'rectangle' || layer.type === 'star') ? Number(layer.skewY) || 0 : 0;
  return [
    rotation ? `rotate(${rotation}deg)` : '',
    skewX ? `skewX(${skewX}deg)` : '',
    skewY ? `skewY(${skewY}deg)` : ''
  ].filter(Boolean).join(' ');
}

function getLayerLabel(layer, assets, visualType = getLayerVisualType(layer)) {
  if (layer.type === 'rectangle' || layer.type === 'star') {
    const typeName = getLayerVisualTypeName(visualType);
    if (visualType === 'rectangle' || visualType === 'star') return `${typeName} ${layer.width}x${layer.height}`;
    return typeName;
  }
  if (layer.type === 'image') {
    const asset = getAssetById(assets, layer.assetId);
    return asset?.fileName || layer.assetId || 'Image';
  }
  if (layer.type === 'text') return layer.text || layer.id || 'Text';
  return layer.id || 'Layer';
}

function createLayerId(prefix = 'text') {
  if (typeof window !== 'undefined' && window.crypto?.randomUUID) return `${prefix}-${window.crypto.randomUUID()}`;
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;
}

function renderGraphicOrEmpty(root, graphic, message, assets = null) {
  renderGraphic(root, graphic, { assets });
  if (graphic || !root || !message) return;

  const note = document.createElement('div');
  note.className = 'stage-empty-note';
  note.textContent = message;
  root.appendChild(note);
}

function toColorInputValue(value) {
  return /^#[0-9a-f]{6}$/i.test(String(value || '')) ? value : '#ffffff';
}

function renderSelectOptions(options, selectedValue) {
  return options.map(([value, label]) => `
    <option value="${escapeAttribute(value)}"${value === selectedValue ? ' selected' : ''}>${escapeHtml(label)}</option>
  `).join('');
}

async function createImageUploadPayload(file, layerIndex, graphic = null) {
  if (file.size > MAX_IMAGE_FILE_SIZE) {
    throw new Error('Image is too large. Maximum size is 5 MB.');
  }

  const extension = getFileExtension(file.name);
  const mimeTypeFromExtension = SUPPORTED_IMAGE_EXTENSION_TYPES[extension];
  if (!mimeTypeFromExtension) {
    throw new Error('Unsupported image type. Use JPG, PNG, or WebP.');
  }

  if (file.type && !SUPPORTED_IMAGE_TYPES.has(file.type)) {
    throw new Error('Unsupported image type. Use JPG, PNG, or WebP.');
  }

  const mimeType = SUPPORTED_IMAGE_TYPES.has(file.type) ? file.type : mimeTypeFromExtension;
  const rawDataUrl = await readFileAsDataUrl(file);
  const dataUrl = normalizeImageDataUrl(rawDataUrl, mimeType);
  const dimensions = await readImageDimensions(dataUrl);
  const assetId = createLayerId('asset');
  const bounds = getDefaultImageLayerBounds({
    width: dimensions.width,
    height: dimensions.height
  }, graphic);
  const layer = createDefaultImageLayer({
    id: createLayerId('image-layer'),
    assetId,
    ...bounds
  }, layerIndex);

  return {
    asset: {
      id: assetId,
      type: 'image',
      fileName: file.name,
      mimeType,
      dataUrl,
      width: dimensions.width,
      height: dimensions.height,
      createdAt: new Date().toISOString()
    },
    layer
  };
}

export function createImageLayerFromAsset(asset, layerIndex, graphic = null) {
  const bounds = getDefaultImageLayerBounds(asset, graphic);
  return createDefaultImageLayer({
    id: createLayerId('image-layer'),
    assetId: asset.id,
    ...bounds
  }, layerIndex);
}

export function getDefaultImageLayerBounds(asset, graphic = null) {
  const canvasWidth = Math.max(1, Number(graphic?.width) || 1920);
  const canvasHeight = Math.max(1, Number(graphic?.height) || 1080);
  const sourceWidth = Math.max(1, Number(asset?.width) || 600);
  const sourceHeight = Math.max(1, Number(asset?.height) || 400);
  const maxWidth = Math.round(canvasWidth * 0.42);
  const maxHeight = Math.round(canvasHeight * 0.42);
  const minWidth = Math.min(maxWidth, Math.max(160, Math.round(canvasWidth * 0.12)));
  const minHeight = Math.min(maxHeight, Math.max(96, Math.round(canvasHeight * 0.12)));
  const scale = Math.min(maxWidth / sourceWidth, maxHeight / sourceHeight);
  let width = Math.round(sourceWidth * scale);
  let height = Math.round(sourceHeight * scale);

  if (width < minWidth || height < minHeight) {
    const minScale = Math.max(minWidth / Math.max(width, 1), minHeight / Math.max(height, 1));
    width = Math.min(maxWidth, Math.round(width * minScale));
    height = Math.min(maxHeight, Math.round(height * minScale));
  }

  width = Math.max(1, width);
  height = Math.max(1, height);

  return {
    x: Math.round((canvasWidth - width) / 2),
    y: Math.round((canvasHeight - height) / 2),
    width,
    height
  };
}

function getFileExtension(fileName) {
  const name = String(fileName || '').toLowerCase();
  const dotIndex = name.lastIndexOf('.');
  return dotIndex >= 0 ? name.slice(dotIndex) : '';
}

function normalizeImageDataUrl(dataUrl, mimeType) {
  const value = String(dataUrl || '');
  if (value.startsWith(`data:${mimeType};`)) return value;
  if (/^data:[^;]*;base64,/i.test(value)) {
    return value.replace(/^data:[^;]*;/i, `data:${mimeType};`);
  }
  return value;
}

function readFileAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.addEventListener('load', () => resolve(String(reader.result || '')));
    reader.addEventListener('error', () => reject(new Error('Could not read image file.')));
    reader.readAsDataURL(file);
  });
}

function readImageDimensions(src) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.addEventListener('load', () => resolve({
      width: image.naturalWidth,
      height: image.naturalHeight
    }));
    image.addEventListener('error', () => reject(new Error('Image could not be loaded. Please try another JPG, PNG, or WebP file.')));
    image.src = src;
  });
}

function setUploadStatus(root, message) {
  if (!root) return;
  root.textContent = message;
}

function getAssetById(assets, assetId) {
  if (!assets || !assetId) return null;
  if (Array.isArray(assets)) return assets.find((asset) => asset.id === assetId) || null;
  return assets[assetId] || null;
}

function escapeAttribute(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('"', '&quot;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;');
}

function escapeHtml(value) {
  return String(value ?? '')
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;');
}
