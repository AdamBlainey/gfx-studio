export function mountEditorView(root, options = {}) {
  const sessionId = options.sessionId || 'demo';
  const viewLinks = options.viewLinks || {};

  root.innerHTML = `
    <div class="editor-shell">
      <header class="editor-topbar">
        <div class="top-cluster">
          <div class="brand">GFX Studio</div>
          <div class="layout-name" data-layout-name></div>
        </div>
        <div class="top-cluster">
          <div class="session-chip">Session: <span data-session-id>${sessionId}</span></div>
          <a class="tool-btn" href="${viewLinks.scorekeeper || '#'}">Scorekeeper</a>
          <a class="tool-btn" href="${viewLinks.display || '#'}" target="_blank" rel="noreferrer">Display</a>
        </div>
      </header>

      <aside class="editor-sidebar">
        <div class="sidebar-card">
          <h3>Game Data</h3>
          <div class="field">
            <label for="presetSelect">Preset</label>
            <select id="presetSelect">
              <option value="basketball">Basketball</option>
              <option value="hockey">Hockey</option>
              <option value="football">Football</option>
              <option value="baseball">Baseball</option>
              <option value="custom">Custom</option>
            </select>
          </div>

          <div class="score-inline">
            <input id="awayTeamInput" type="text" placeholder="Away Team" />
            <button class="mini tool-btn" id="awayMinusBtn">-</button>
            <input id="awayScoreInput" type="number" min="0" />
            <button class="mini tool-btn" id="awayPlusBtn">+</button>
          </div>

          <div class="score-inline">
            <input id="homeTeamInput" type="text" placeholder="Home Team" />
            <button class="mini tool-btn" id="homeMinusBtn">-</button>
            <input id="homeScoreInput" type="number" min="0" />
            <button class="mini tool-btn" id="homePlusBtn">+</button>
          </div>

          <div class="field-grid">
            <div class="field">
              <label for="clockInput">Clock</label>
              <input id="clockInput" type="text" placeholder="10:00" />
            </div>
            <div class="field">
              <label for="periodLabelInput">Period Label</label>
              <input id="periodLabelInput" type="text" placeholder="Q" />
            </div>
            <div class="field">
              <label for="currentPeriodInput">Current Period</label>
              <input id="currentPeriodInput" type="number" min="1" />
            </div>
            <div class="field">
              <label for="maxPeriodsInput">Max Periods</label>
              <input id="maxPeriodsInput" type="number" min="1" />
            </div>
          </div>

          <div class="tool-row">
            <button class="tool-btn success" id="startPauseBtn">Start</button>
            <button class="tool-btn" id="resetClockBtn">Reset</button>
            <button class="tool-btn" id="nextPeriodBtn">Next Period</button>
          </div>
        </div>

        <div class="sidebar-card">
          <h3>Widgets</h3>
          <div class="widget-list" id="widgetList"></div>
        </div>

        <div class="sidebar-card">
          <h3>Selected Widget</h3>
          <div id="selectedWidgetPanel"></div>
        </div>

        <div class="sidebar-card">
          <h3>Layout</h3>
          <div class="tool-row">
            <button class="tool-btn" id="toggleGuidesBtn">Canvas Guides</button>
          </div>
          <div class="tiny-note">Editor is the only view allowed to change layout or styling.</div>
        </div>

        <div class="sidebar-card">
          <h3>Phase A Views</h3>
          <div class="view-link-list">
            <a class="view-link-card" href="${viewLinks.editor || '#'}">
              <span class="view-link-label">Editor</span>
              <span class="view-link-url">${viewLinks.editor || ''}</span>
            </a>
            <a class="view-link-card" href="${viewLinks.scorekeeper || '#'}">
              <span class="view-link-label">Scorekeeper</span>
              <span class="view-link-url">${viewLinks.scorekeeper || ''}</span>
            </a>
            <a class="view-link-card" href="${viewLinks.display || '#'}" target="_blank" rel="noreferrer">
              <span class="view-link-label">Display</span>
              <span class="view-link-url">${viewLinks.display || ''}</span>
            </a>
          </div>
        </div>
      </aside>

      <main class="editor-workspace" id="workspace">
        <div class="stage-viewport">
          <div class="stage-frame" id="stageFrame">
            <div class="editor-stage" id="stage">
              <div class="stage-label">1920 x 1080 broadcast canvas</div>
              <div class="safe-guide"></div>
              <div class="overlay-root" id="overlayRoot"></div>
            </div>
          </div>
        </div>
      </main>
    </div>
  `;

  return collectRefs(root, {
    layoutName: '[data-layout-name]',
    sessionId: '[data-session-id]',
    presetSelect: '#presetSelect',
    awayTeamInput: '#awayTeamInput',
    awayScoreInput: '#awayScoreInput',
    homeTeamInput: '#homeTeamInput',
    homeScoreInput: '#homeScoreInput',
    clockInput: '#clockInput',
    periodLabelInput: '#periodLabelInput',
    currentPeriodInput: '#currentPeriodInput',
    maxPeriodsInput: '#maxPeriodsInput',
    startPauseBtn: '#startPauseBtn',
    resetClockBtn: '#resetClockBtn',
    nextPeriodBtn: '#nextPeriodBtn',
    widgetList: '#widgetList',
    selectedWidgetPanel: '#selectedWidgetPanel',
    toggleGuidesBtn: '#toggleGuidesBtn',
    workspace: '#workspace',
    stageFrame: '#stageFrame',
    overlayRoot: '#overlayRoot'
  });
}

export function mountScorekeeperView(root, options = {}) {
  const sessionId = options.sessionId || 'demo';
  const viewLinks = options.viewLinks || {};

  root.innerHTML = `
    <div class="scorekeeper-shell">
      <div class="scorekeeper-panel">
        <div class="scorekeeper-header">
          <div>
            <div class="scorekeeper-title">Scorekeeper</div>
            <div class="scorekeeper-subtitle">Safe game controls only</div>
          </div>
          <div class="scorekeeper-link-row">
            <div class="session-chip">Session: <span data-session-id>${sessionId}</span></div>
            <a class="tool-btn" href="${viewLinks.editor || '#'}">Editor</a>
            <a class="tool-btn" href="${viewLinks.display || '#'}" target="_blank" rel="noreferrer">Display</a>
          </div>
        </div>

        <div class="scorekeeper-grid">
          <section class="scorekeeper-card">
            <h3>Teams & Scores</h3>

            <div class="scorekeeper-score-row">
              <div class="field">
                <label for="skAwayTeam">Away Team</label>
                <input id="skAwayTeam" type="text" />
              </div>
              <button class="tool-btn" id="skAwayMinus">-</button>
              <div class="field">
                <label for="skAwayScore">Away Score</label>
                <input id="skAwayScore" type="number" min="0" />
              </div>
              <button class="tool-btn" id="skAwayPlus">+</button>
            </div>

            <div class="scorekeeper-score-row">
              <div class="field">
                <label for="skHomeTeam">Home Team</label>
                <input id="skHomeTeam" type="text" />
              </div>
              <button class="tool-btn" id="skHomeMinus">-</button>
              <div class="field">
                <label for="skHomeScore">Home Score</label>
                <input id="skHomeScore" type="number" min="0" />
              </div>
              <button class="tool-btn" id="skHomePlus">+</button>
            </div>
          </section>

          <section class="scorekeeper-card">
            <h3>Clock & Period</h3>
            <div class="field-grid">
              <div class="field">
                <label for="skClock">Clock</label>
                <input id="skClock" type="text" />
              </div>
              <div class="field">
                <label for="skPeriodLabel">Period Label</label>
                <input id="skPeriodLabel" type="text" />
              </div>
              <div class="field">
                <label for="skCurrentPeriod">Current Period</label>
                <input id="skCurrentPeriod" type="number" min="1" />
              </div>
              <div class="field">
                <label for="skMaxPeriods">Max Periods</label>
                <input id="skMaxPeriods" type="number" min="1" />
              </div>
            </div>
            <div class="tool-row scorekeeper-actions">
              <button class="tool-btn success" id="skStartPause">Start</button>
              <button class="tool-btn" id="skResetClock">Reset</button>
              <button class="tool-btn" id="skNextPeriod">Next Period</button>
            </div>
          </section>
        </div>

        <div class="scorekeeper-view-links">
          <a class="view-link-card" href="${viewLinks.editor || '#'}">
            <span class="view-link-label">Editor URL</span>
            <span class="view-link-url">${viewLinks.editor || ''}</span>
          </a>
          <a class="view-link-card" href="${viewLinks.scorekeeper || '#'}">
            <span class="view-link-label">Scorekeeper URL</span>
            <span class="view-link-url">${viewLinks.scorekeeper || ''}</span>
          </a>
          <a class="view-link-card" href="${viewLinks.display || '#'}" target="_blank" rel="noreferrer">
            <span class="view-link-label">Display URL</span>
            <span class="view-link-url">${viewLinks.display || ''}</span>
          </a>
        </div>
      </div>
    </div>
  `;

  return collectRefs(root, {
    sessionId: '[data-session-id]',
    awayTeamInput: '#skAwayTeam',
    awayScoreInput: '#skAwayScore',
    awayMinusBtn: '#skAwayMinus',
    awayPlusBtn: '#skAwayPlus',
    homeTeamInput: '#skHomeTeam',
    homeScoreInput: '#skHomeScore',
    homeMinusBtn: '#skHomeMinus',
    homePlusBtn: '#skHomePlus',
    clockInput: '#skClock',
    periodLabelInput: '#skPeriodLabel',
    currentPeriodInput: '#skCurrentPeriod',
    maxPeriodsInput: '#skMaxPeriods',
    startPauseBtn: '#skStartPause',
    resetClockBtn: '#skResetClock',
    nextPeriodBtn: '#skNextPeriod'
  });
}

export function mountDisplayView(root) {
  root.innerHTML = `
    <div class="display-overlay-root" id="displayOverlayRoot"></div>
  `;

  return collectRefs(root, {
    overlayRoot: '#displayOverlayRoot'
  });
}

function collectRefs(root, selectors) {
  return Object.fromEntries(
    Object.entries(selectors).map(([key, selector]) => [key, root.querySelector(selector)])
  );
}
