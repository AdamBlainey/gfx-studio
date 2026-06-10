export function mountGatewayView(root, options = {}) {
  const viewLinks = options.viewLinks || {};

  root.innerHTML = `
    <div class="gateway-shell" data-gateway-root>
      <main class="gateway-main">
        <section class="gateway-hero">
          <div>
            <div class="brand">GFX Studio</div>
            <div class="surface-label">Gateway / Shows</div>
          </div>
          <p>Local show gateway prototype for opening, importing, exporting, and rehearsing the current Show before persistence, auth, backend storage, workspaces, or accounts.</p>
        </section>
        <section class="gateway-show-card" data-gateway-show-card aria-label="Current Show">
          <div class="gateway-show-heading">
            <div>
              <div class="gateway-kicker">Current Show</div>
              <h1 data-gateway-show-name>GFX Studio Demo</h1>
            </div>
            <span class="gateway-file-format">.gfxproject.json</span>
          </div>
          <div class="gateway-show-stats" data-gateway-show-stats>
            <div class="gateway-stat">
              <span data-gateway-saved-graphics-count>0</span>
              <label>Saved graphics</label>
            </div>
            <div class="gateway-stat">
              <span data-gateway-included-graphics-count>0</span>
              <label>Included</label>
            </div>
            <div class="gateway-stat">
              <span data-gateway-sequence-item-count>0</span>
              <label>Sequence items</label>
            </div>
            <div class="gateway-stat">
              <span data-gateway-asset-count>0</span>
              <label>Assets</label>
            </div>
          </div>
          <div class="gateway-show-actions">
            <a class="tool-btn primary" href="${viewLinks.designer || '#'}" data-gateway-open-designer>Open Designer</a>
            <a class="tool-btn" href="${viewLinks.operator || '#'}" data-gateway-open-operator>Open Operator</a>
            <a class="tool-btn" href="${viewLinks.output || '#'}" target="_blank" rel="noreferrer" data-gateway-open-output>Open Output</a>
          </div>
          <div class="gateway-show-actions gateway-show-actions--secondary">
            <button class="tool-btn secondary" type="button" data-create-new-show>Create New Show</button>
            <button class="tool-btn secondary" type="button" data-import-project-trigger>Import Show / Project File</button>
            <button class="tool-btn secondary" type="button" data-export-project>Export Show</button>
            <button class="tool-btn secondary" type="button" disabled title="Duplicate Show is deferred until local show storage exists.">Duplicate Show</button>
            <button class="tool-btn secondary" type="button" disabled title="Delete Show is deferred until local show storage exists.">Delete Show</button>
            <input
              class="hidden-file-input"
              type="file"
              accept=".gfxproject.json,.json,application/json"
              aria-label="Import Show or Project file"
              data-import-project-file
            />
          </div>
          <p class="gateway-helper">This prototype shows one current Show. Create New Show and Import replace the current session; multi-show cards are next.</p>
          <div class="gateway-status" data-gateway-status data-project-file-status role="status" aria-live="polite"></div>
        </section>
      </main>
    </div>
  `;

  return collectRefs(root, {
    gatewayRoot: '[data-gateway-root]',
    showName: '[data-gateway-show-name]',
    savedGraphicsCount: '[data-gateway-saved-graphics-count]',
    includedGraphicsCount: '[data-gateway-included-graphics-count]',
    sequenceItemCount: '[data-gateway-sequence-item-count]',
    assetCount: '[data-gateway-asset-count]',
    openDesignerLink: '[data-gateway-open-designer]',
    openOperatorLink: '[data-gateway-open-operator]',
    openOutputLink: '[data-gateway-open-output]',
    createNewShowButton: '[data-create-new-show]',
    exportProjectButton: '[data-export-project]',
    importProjectButton: '[data-import-project-trigger]',
    importProjectInput: '[data-import-project-file]',
    projectFileStatus: '[data-project-file-status]'
  });
}

export function mountDesignerView(root, options = {}) {
  const viewLinks = options.viewLinks || {};

  root.innerHTML = `
    <div class="app-shell designer-shell">
      ${renderTopbar('Designer', viewLinks)}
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
      ${renderTopbar('Operator', viewLinks)}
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

function renderTopbar(surfaceLabel, viewLinks) {
  return `
    <header class="app-topbar">
      <div class="top-cluster">
        <div class="brand">GFX Studio</div>
        <div class="surface-label">${surfaceLabel}</div>
      </div>
      <div class="topbar-actions">
        <div class="project-workflow-controls" data-project-workflow-controls>
          <div class="project-workflow-row" data-project-workflow-row>
            <div class="project-name-control" data-project-name-control>
              <label class="project-name-label" for="project-name-input-${surfaceLabel.toLowerCase()}">Project</label>
              <input
                id="project-name-input-${surfaceLabel.toLowerCase()}"
                class="project-name-input"
                type="text"
                value="GFX Studio Demo"
                data-project-name-input
                aria-label="Project name"
              />
              <button class="tool-btn secondary project-name-save" type="button" data-project-name-save>Rename</button>
            </div>
            <div class="project-file-controls" data-project-file-controls>
              <button class="tool-btn secondary" type="button" data-export-project>Export Project</button>
              <button class="tool-btn secondary" type="button" data-import-project-trigger>Import Project</button>
              <input
                class="hidden-file-input"
                type="file"
                accept=".gfxproject.json,.json,application/json"
                aria-label="Import Project file"
                data-import-project-file
              />
            </div>
          </div>
          <span class="project-file-status" data-project-file-status role="status" aria-live="polite"></span>
        </div>
        <nav class="top-cluster" aria-label="Surfaces">
          <a class="tool-btn" href="${viewLinks.designer || '#'}">Designer</a>
          <a class="tool-btn" href="${viewLinks.operator || '#'}">Operator</a>
          <a class="tool-btn" href="${viewLinks.output || '#'}" target="_blank" rel="noreferrer">Output</a>
        </nav>
      </div>
    </header>
  `;
}

function collectRefs(root, selectors) {
  return Object.fromEntries(
    Object.entries(selectors).map(([key, selector]) => [key, root.querySelector(selector)])
  );
}
