export function mountGatewayView(root, options = {}) {
  const viewLinks = options.viewLinks || {};
  const persistedLoading = options.persistedLoading === true;
  const heroCopy = persistedLoading
    ? 'Loading saved Shows for this account.'
    : 'Create and operate broadcast Shows. Local drafts live in this browser session for now; export a <code>.gfxproject.json</code> copy to keep them.';
  const modeBadge = persistedLoading ? 'Saved to account' : 'Temporary';
  const helperCopy = persistedLoading
    ? 'Loading saved Shows...'
    : 'Temporary local drafts. Open a Show to work, or export <code>.gfxproject.json</code> when you want a durable copy.';

  root.innerHTML = `
    <div class="gateway-shell" data-gateway-root>
      <main class="gateway-main">
        <section class="gateway-hero">
          <div>
            <div class="brand">GFX Studio</div>
            <div class="surface-label">Home</div>
          </div>
          <div class="gateway-hero-side">
            <div class="gateway-account-controls" data-gateway-account-controls hidden></div>
            <p data-gateway-hero-copy>${heroCopy}</p>
          </div>
        </section>
        <section class="gateway-show-card" data-gateway-shell-card aria-label="Shows">
          <div class="gateway-show-heading">
            <div>
              <div class="gateway-kicker">Recent Shows</div>
              <h1>Your Shows</h1>
            </div>
            <span class="gateway-file-format" data-gateway-mode-badge>${modeBadge}</span>
          </div>
          <div class="gateway-show-actions gateway-show-actions--secondary">
            <button class="tool-btn primary" type="button" data-create-new-show>Create New Show</button>
            <button class="tool-btn secondary" type="button" data-import-project-trigger>Import Show / Project File</button>
            <input
              class="hidden-file-input"
              type="file"
              accept=".gfxproject.json,.json,application/json"
              aria-label="Import Show or Project file"
              data-import-project-file
            />
          </div>
          <p class="gateway-helper" data-gateway-helper>${helperCopy}</p>
          <div class="gateway-status" data-gateway-status data-project-file-status role="status" aria-live="polite"></div>
          <div class="gateway-show-list" data-gateway-show-list></div>
        </section>
        <section class="gateway-template-card" data-home-template-section aria-label="Show templates">
          <div class="gateway-show-heading">
            <div>
              <div class="gateway-kicker">Templates</div>
              <h1>Start from a template</h1>
            </div>
            <span class="gateway-file-format">Placeholders</span>
          </div>
          <div class="home-template-grid">
            <button class="home-template-card home-template-card--active" type="button" data-template-create-show>
              <span class="home-template-icon" aria-hidden="true">+</span>
              <strong>Blank Show</strong>
              <small>Create a new Show</small>
            </button>
            <button class="home-template-card" type="button" disabled aria-disabled="true">
              <span class="home-template-icon" aria-hidden="true">L3</span>
              <strong>Lower Thirds</strong>
              <small>Coming later</small>
            </button>
            <button class="home-template-card" type="button" disabled aria-disabled="true">
              <span class="home-template-icon" aria-hidden="true">SP</span>
              <strong>Sports</strong>
              <small>Coming later</small>
            </button>
            <button class="home-template-card" type="button" disabled aria-disabled="true">
              <span class="home-template-icon" aria-hidden="true">CH</span>
              <strong>Live Chat</strong>
              <small>Coming later</small>
            </button>
            <button class="home-template-card" type="button" disabled aria-disabled="true">
              <span class="home-template-icon" aria-hidden="true">00</span>
              <strong>Scoreboard</strong>
              <small>Coming later</small>
            </button>
            <button class="home-template-card" type="button" disabled aria-disabled="true">
              <span class="home-template-icon" aria-hidden="true">QR</span>
              <strong>QR / Callout</strong>
              <small>Coming later</small>
            </button>
          </div>
        </section>
      </main>
    </div>
  `;

  return collectRefs(root, {
    gatewayRoot: '[data-gateway-root]',
    gatewayHeroCopy: '[data-gateway-hero-copy]',
    gatewayAccountControls: '[data-gateway-account-controls]',
    gatewayModeBadge: '[data-gateway-mode-badge]',
    gatewayHelper: '[data-gateway-helper]',
    showList: '[data-gateway-show-list]',
    createNewShowButton: '[data-create-new-show]',
    templateCreateShowButton: '[data-template-create-show]',
    importProjectButton: '[data-import-project-trigger]',
    importProjectInput: '[data-import-project-file]',
    projectFileStatus: '[data-project-file-status]'
  });
}

export function mountDesignerView(root, options = {}) {
  const viewLinks = options.viewLinks || {};

  root.innerHTML = `
    <div class="app-shell designer-shell">
      ${renderTopbar('Designer', viewLinks, { showAccountControl: options.showAccountControl === true })}
      <main class="designer-workspace">
        <aside class="surface-sidebar">
          <section class="panel brand-panel" data-surface-section="designer-brand">
            <h2>Brand</h2>
            <div class="designer-brand-card" data-designer-brand-card></div>
          </section>
          <section class="panel" data-surface-section="designer-layer-controls">
            <h2>Design</h2>
            <div class="creative-tool-group" data-designer-creative-tools>
              <div class="shape-tool-group" data-designer-shape-tools>
                <button class="tool-btn creative-tool-btn" type="button" data-add-text-layer>
                  <span class="creative-tool-mark creative-tool-mark--text" aria-hidden="true">T</span>
                  <span>Text</span>
                </button>
                <button class="tool-btn creative-tool-btn" type="button" data-add-rectangle-layer>
                  <span class="creative-tool-mark creative-tool-mark--rectangle" aria-hidden="true"></span>
                  <span>Rectangle</span>
                </button>
                <button class="tool-btn creative-tool-btn" type="button" data-add-accent-strip-layer>
                  <span class="creative-tool-mark creative-tool-mark--strip" aria-hidden="true"></span>
                  <span>Strip</span>
                </button>
                <button class="tool-btn creative-tool-btn" type="button" data-add-pill-layer>
                  <span class="creative-tool-mark creative-tool-mark--pill" aria-hidden="true"></span>
                  <span>Pill</span>
                </button>
                <button class="tool-btn creative-tool-btn" type="button" data-add-badge-layer>
                  <span class="creative-tool-mark creative-tool-mark--badge" aria-hidden="true"></span>
                  <span>Badge</span>
                </button>
                <button class="tool-btn creative-tool-btn" type="button" data-add-star-layer>
                  <span class="creative-tool-mark creative-tool-mark--star" aria-hidden="true"></span>
                  <span>Star</span>
                </button>
              </div>
              <button class="tool-btn creative-tool-btn" type="button" data-upload-image-trigger>
                <span class="creative-tool-mark creative-tool-mark--image" aria-hidden="true"></span>
                <span>Upload Image</span>
              </button>
              <input class="hidden-file-input" type="file" accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp" data-upload-image />
            </div>
            <div class="upload-status" data-upload-status></div>
            <div class="designer-image-bin-host" data-designer-image-bin></div>
          </section>
          <section class="panel" data-surface-section="designer-layers">
            <h2>Layers</h2>
            <div class="designer-layer-stack-header">
              <div class="designer-layer-stack-heading">Layers</div>
            </div>
            <div class="layer-list" data-layer-list></div>
          </section>
          <section class="panel" data-surface-section="designer-elements">
            <h2>Elements</h2>
            <div class="designer-elements" data-designer-elements></div>
          </section>
          <section class="panel" data-surface-section="designer-inspector">
            <h2>Inspector</h2>
            <div class="layer-inspector" data-layer-inspector></div>
          </section>
          <details class="panel diagnostics-panel debug-panel" data-surface-section="session-diagnostics">
            <summary>Development Debug</summary>
            <div class="debug-panel-body">
              <div class="panel-heading-row">
                <h2>Session Diagnostics</h2>
                <button class="tool-btn secondary" type="button" data-reset-session>Reset Session</button>
              </div>
              <div class="session-diagnostics" data-session-diagnostics></div>
            </div>
          </details>
        </aside>
        <section class="canvas-workspace" data-surface-section="designer-canvas">
          <div class="designer-context-toolbar" data-surface-section="designer-context-toolbar" data-designer-context-toolbar></div>
          <div class="designer-stage-area">
            <div class="stage-preview stage-preview--large">
              <div class="stage-scale-frame">
                <div class="stage-render-root" data-designer-preview></div>
              </div>
            </div>
          </div>
          <section class="designer-graphics-tray" data-designer-graphics-tray data-surface-section="designer-graphics-tray" aria-label="Project graphics">
            <div class="designer-graphics-tray-header">
              <h2>Graphics</h2>
              <button
                class="tool-btn primary"
                type="button"
                data-designer-add-to-sequence
                aria-label="Add selected graphic to Sequence"
                disabled
              >Add to Sequence</button>
            </div>
            <div class="designer-graphics-tray-body">
              <div class="graphic-library" data-graphic-library></div>
            </div>
          </section>
        </section>
      </main>
    </div>
  `;

  return collectRefs(root, {
    brandCard: '[data-designer-brand-card]',
    graphicLibrary: '[data-graphic-library]',
    addToSequenceButton: '[data-designer-add-to-sequence]',
    designerElements: '[data-designer-elements]',
    layerList: '[data-layer-list]',
    layerInspector: '[data-layer-inspector]',
    contextToolbar: '[data-designer-context-toolbar]',
    previewRoot: '[data-designer-preview]',
    addTextButton: '[data-add-text-layer]',
    addRectangleButton: '[data-add-rectangle-layer]',
    addAccentStripButton: '[data-add-accent-strip-layer]',
    addPillButton: '[data-add-pill-layer]',
    addBadgeButton: '[data-add-badge-layer]',
    addStarButton: '[data-add-star-layer]',
    uploadImageButton: '[data-upload-image-trigger]',
    uploadImageInput: '[data-upload-image]',
    imageBin: '[data-designer-image-bin]',
    uploadStatus: '[data-upload-status]',
    exportProjectButton: '[data-export-project]',
    importProjectButton: '[data-import-project-trigger]',
    importProjectInput: '[data-import-project-file]',
    projectFileStatus: '[data-project-file-status]',
    projectSaveControls: '[data-project-save-controls]',
    projectSaveButton: '[data-save-project]',
    projectSaveStatus: '[data-project-save-status]',
    projectFileMenu: '[data-project-file-menu]',
    projectFileMenuButton: '[data-project-file-menu-trigger]',
    projectAccountMenu: '[data-project-account-menu]',
    projectAccountMenuButton: '[data-project-account-menu-trigger]',
    projectAccountMenuPanel: '[data-project-account-menu-panel]',
    projectNameInput: '[data-project-name-input]',
    projectNameSaveButton: '[data-project-name-save]',
    resetButton: '[data-reset-session]',
    diagnostics: '[data-session-diagnostics]'
  });
}

export function mountOperatorView(root, options = {}) {
  const viewLinks = options.viewLinks || {};

  root.innerHTML = `
    <div class="app-shell operator-shell">
      ${renderTopbar('Operator', viewLinks, { showAccountControl: options.showAccountControl === true })}
      <main class="operator-workspace">
        <section class="operator-live-core" data-surface-section="operator-live-core">
          <section class="operator-monitors" data-surface-section="operator-monitor-deck">
            <article class="monitor-panel monitor-panel--preview">
              <div class="monitor-label">Preview</div>
              <div class="stage-preview" data-surface-section="operator-preview">
                <div class="stage-scale-frame">
                  <div class="stage-render-root" data-preview-root></div>
                </div>
              </div>
            </article>
            <article class="monitor-panel monitor-panel--program">
              <div class="monitor-label">Program</div>
              <div class="stage-preview" data-surface-section="operator-program">
                <div class="stage-scale-frame">
                  <div class="stage-render-root" data-program-root></div>
                </div>
              </div>
            </article>
          </section>
          <section class="panel operator-primary-panel" data-surface-section="operator-live-controls">
            <div class="operator-actions">
              <div class="operator-action-group operator-action-group--next" data-surface-section="operator-next-actions">
                <button class="tool-btn" type="button" data-read-next-preview>Next</button>
              </div>
              <div class="operator-action-group operator-action-group--transition" data-surface-section="operator-transition-actions">
                <button class="tool-btn primary" type="button" data-take>Take</button>
                <button class="tool-btn" type="button" data-swap-preview-program title="Swap Preview and Program" aria-label="Swap Preview and Program">Swap</button>
              </div>
              <div class="operator-action-group operator-action-group--clear" data-surface-section="operator-clear-actions">
                <button class="tool-btn" type="button" data-clear-preview>Clear Preview</button>
                <button class="tool-btn" type="button" data-clear-program>Clear Program</button>
                <button class="tool-btn warn" type="button" data-clear-both>Clear Both</button>
              </div>
            </div>
          </section>
        </section>
        <section class="operator-sequence-panel" data-surface-section="operator-sequence-rundown" aria-label="Operator sequence workflow">
          <div class="graphic-bin" data-graphic-bin data-surface-section="operator-graphic-bin"></div>
        </section>
        <section class="panel operator-shortcuts-panel" data-surface-section="operator-shortcuts-card">
          <div data-operator-shortcuts-host></div>
        </section>
        <details class="panel diagnostics-panel debug-panel operator-debug-panel" data-surface-section="session-diagnostics">
          <summary>Development Debug</summary>
          <div class="debug-panel-body">
            <div class="panel-heading-row">
              <h2>Session Diagnostics</h2>
              <button class="tool-btn secondary" type="button" data-reset-session>Reset Session</button>
            </div>
            <div class="session-diagnostics" data-session-diagnostics></div>
          </div>
        </details>
      </main>
    </div>
  `;

  return collectRefs(root, {
    graphicBin: '[data-graphic-bin]',
    readNextButton: '[data-read-next-preview]',
    takeButton: '[data-take]',
    swapButton: '[data-swap-preview-program]',
    clearPreviewButton: '[data-clear-preview]',
    clearProgramButton: '[data-clear-program]',
    clearBothButton: '[data-clear-both]',
    exportProjectButton: '[data-export-project]',
    importProjectButton: '[data-import-project-trigger]',
    importProjectInput: '[data-import-project-file]',
    projectFileStatus: '[data-project-file-status]',
    projectSaveControls: '[data-project-save-controls]',
    projectSaveButton: '[data-save-project]',
    projectSaveStatus: '[data-project-save-status]',
    projectFileMenu: '[data-project-file-menu]',
    projectFileMenuButton: '[data-project-file-menu-trigger]',
    projectAccountMenu: '[data-project-account-menu]',
    projectAccountMenuButton: '[data-project-account-menu-trigger]',
    projectAccountMenuPanel: '[data-project-account-menu-panel]',
    projectNameInput: '[data-project-name-input]',
    projectNameSaveButton: '[data-project-name-save]',
    resetButton: '[data-reset-session]',
    diagnostics: '[data-session-diagnostics]',
    shortcuts: '[data-operator-shortcuts-host]',
    previewStatus: '[data-preview-status]',
    programStatus: '[data-program-status]',
    previewRoot: '[data-preview-root]',
    programRoot: '[data-program-root]'
  });
}

export function mountOutputView(root) {
  root.innerHTML = `
    <div class="output-render-root" data-output-root data-surface-section="output-program"></div>
  `;

  return collectRefs(root, {
    outputRoot: '[data-output-root]'
  });
}

function renderTopbar(surfaceLabel, viewLinks, options = {}) {
  const accountControl = options.showAccountControl ? `
    <div class="project-account-menu" data-project-account-menu hidden>
      <button class="tool-btn secondary icon-tool-btn" type="button" aria-label="Account" title="Account" aria-haspopup="menu" aria-expanded="false" data-project-account-menu-trigger>
        ${renderUserIcon()}
      </button>
      <div class="topbar-menu-panel project-account-menu-panel" role="menu" aria-label="Account menu" data-project-account-menu-panel hidden></div>
    </div>
  ` : '';
  return `
    <header class="app-topbar">
      <div class="top-cluster topbar-identity">
        <div class="brand">GFX Studio</div>
        <div class="surface-label">${surfaceLabel}</div>
      </div>
      <nav class="surface-nav" aria-label="Surfaces">
        <a class="tool-btn" href="${viewLinks.gateway || '#'}">Home</a>
        <a class="tool-btn" href="${viewLinks.designer || '#'}">Design</a>
        <a class="tool-btn" href="${viewLinks.operator || '#'}">Operate</a>
        <a class="tool-btn" href="${viewLinks.output || '#'}" target="_blank" rel="noreferrer">Output</a>
      </nav>
      <div class="topbar-actions">
        <div class="project-workflow-controls" data-project-workflow-controls>
          <div class="project-workflow-row" data-project-workflow-row>
            <div class="project-name-control" data-project-name-control>
              <label class="project-name-label" for="project-name-input-${surfaceLabel.toLowerCase()}">Show</label>
              <input
                id="project-name-input-${surfaceLabel.toLowerCase()}"
                class="project-name-input"
                type="text"
                value="GFX Studio Demo"
                data-project-name-input
                aria-label="Show name"
              />
            </div>
            <div class="project-save-controls" data-project-save-controls>
              <button class="tool-btn primary project-save-button" type="button" data-save-project hidden>Save Show</button>
              <span class="project-save-status" data-project-save-status role="status" aria-live="polite">Temporary — export to keep</span>
            </div>
            <div class="project-menu-control" data-project-file-controls>
              <button class="tool-btn secondary icon-tool-btn" type="button" aria-label="Show menu" title="Show menu" aria-haspopup="menu" aria-expanded="false" data-project-file-menu-trigger>
                ${renderCogIcon()}
              </button>
              <div class="topbar-menu-panel project-file-menu" data-project-file-menu hidden>
                <button class="topbar-menu-item" type="button" data-export-project>Export Show</button>
                <button class="topbar-menu-item" type="button" data-import-project-trigger>Import Show</button>
              </div>
              <input
                class="hidden-file-input"
                type="file"
                accept=".gfxproject.json,.json,application/json"
                aria-label="Import Show file"
                data-import-project-file
              />
            </div>
            ${accountControl}
          </div>
          <span class="project-file-status" data-project-file-status role="status" aria-live="polite"></span>
        </div>
      </div>
    </header>
  `;
}

function renderCogIcon() {
  return `
    <svg class="topbar-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <circle cx="12" cy="12" r="3.2"></circle>
      <path d="M19.4 13.5a7.8 7.8 0 0 0 0-3l2-1.5-2-3.4-2.4 1a8 8 0 0 0-2.6-1.5L14 2.5h-4l-.4 2.6A8 8 0 0 0 7 6.6l-2.4-1-2 3.4 2 1.5a7.8 7.8 0 0 0 0 3l-2 1.5 2 3.4 2.4-1a8 8 0 0 0 2.6 1.5l.4 2.6h4l.4-2.6a8 8 0 0 0 2.6-1.5l2.4 1 2-3.4-2-1.5Z"></path>
    </svg>
  `;
}

function renderUserIcon() {
  return `
    <svg class="topbar-icon" viewBox="0 0 24 24" aria-hidden="true" focusable="false">
      <circle cx="12" cy="8" r="4"></circle>
      <path d="M4.5 21a7.5 7.5 0 0 1 15 0"></path>
    </svg>
  `;
}

function collectRefs(root, selectors) {
  return Object.fromEntries(
    Object.entries(selectors).map(([key, selector]) => [key, root.querySelector(selector)])
  );
}
