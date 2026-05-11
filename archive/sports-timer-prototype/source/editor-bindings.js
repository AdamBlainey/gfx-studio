import { buildFontSelectOptions, resolveWidgetFontKey } from './font-library.js';
import { recordDebugEvent } from './debug-runtime.js';
import { formatTime, getDisplayClockSeconds } from './game-logic.js';
import { bindSportEditorControls, renderSportEditorControls } from './sport-modules.js';

export function bindEditorView(refs, store, actions, overlayRenderer) {
  let dragState = null;

  function trace(type, detail) {
    console.log('[gfx-trace][editor-bindings]', type, detail);
    recordDebugEvent(type, { source: 'editor-bindings', ...detail });
  }

  function getSelectedWidget(session) {
    return session.layout.widgets.find((widget) => widget.id === session.ui.selectedWidgetId);
  }

  function clamp(value, min, max) {
    return Math.min(max, Math.max(min, value));
  }

  function clampWidget(widget) {
    widget.x = clamp(widget.x, 0, 1920 - widget.w);
    widget.y = clamp(widget.y, 0, 1080 - widget.h);
  }

  function computeScale() {
    const rect = refs.workspace.getBoundingClientRect();
    const availableW = Math.max(320, rect.width - 48);
    const availableH = Math.max(180, rect.height - 48);
    const scale = Math.min(availableW / 1920, availableH / 1080);
    document.body.style.setProperty('--stage-scale', scale);
    refs.stageFrame.style.width = `${1920 * scale}px`;
    refs.stageFrame.style.height = `${1080 * scale}px`;
    return scale;
  }

  function widgetField(label, value, type = 'number', extra = '') {
    return `<div class="field"><label>${label}</label><input type="${type}" value="${value}" ${extra} data-label="${label}"></div>`;
  }

  function renderSelectedWidgetPanel(session) {
    const widget = getSelectedWidget(session);
    if (!widget) {
      refs.selectedWidgetPanel.innerHTML = '<div class="tiny-note">Select a widget to edit its properties.</div>';
      return;
    }

    refs.selectedWidgetPanel.innerHTML = `
      <div class="field-grid">
        ${widgetField('X', widget.x)}
        ${widgetField('Y', widget.y)}
        ${widgetField('Width', widget.w)}
        ${widgetField('Height', widget.h)}
        ${widgetField('Font Size', widget.style.fontSize)}
        ${widgetField('Radius', widget.style.borderRadius)}
        ${widgetField('Padding X', widget.style.paddingX)}
        ${widgetField('Padding Y', widget.style.paddingY)}
      </div>
      <div class="field">
        <label>Text Color</label>
        <input type="color" value="${toColor(widget.style.color)}" data-label="Text Color">
      </div>
      <div class="field">
        <label>Font Family</label>
        <select data-label="Font Family">
          ${buildFontSelectOptions(session.game.preset, resolveWidgetFontKey(widget, session.game.preset))}
        </select>
      </div>
      <div class="field">
        <label>Background Color</label>
        <input type="text" value="${widget.style.backgroundColor}" data-label="Background Color">
        <div class="tiny-note">Use a color value, or turn the background off for floating text.</div>
      </div>
      <div class="field">
        <label>Text Align</label>
        <select data-label="Text Align">
          <option value="left" ${widget.style.textAlign === 'left' ? 'selected' : ''}>Left</option>
          <option value="center" ${widget.style.textAlign === 'center' ? 'selected' : ''}>Center</option>
          <option value="right" ${widget.style.textAlign === 'right' ? 'selected' : ''}>Right</option>
        </select>
      </div>
      <div class="tool-row">
        <button class="tool-btn" id="toggleBackgroundBtn">${widget.style.backgroundEnabled === false ? 'Background Off' : 'Background On'}</button>
        <button class="tool-btn" id="toggleItalicBtn">${widget.style.italic ? 'Italic On' : 'Italic Off'}</button>
      </div>
    `;

    refs.selectedWidgetPanel.querySelectorAll('input, select').forEach((input) => {
      input.addEventListener('input', () => {
        const label = input.dataset.label;
        store.update((draft) => {
          const current = draft.layout.widgets.find((item) => item.id === widget.id);
          if (!current) return;
          if (label === 'X') current.x = clamp(parseInt(input.value || 0, 10), 0, 1920 - current.w);
          if (label === 'Y') current.y = clamp(parseInt(input.value || 0, 10), 0, 1080 - current.h);
          if (label === 'Width') current.w = clamp(parseInt(input.value || 0, 10), 40, 1920);
          if (label === 'Height') current.h = clamp(parseInt(input.value || 0, 10), 30, 1080);
          if (label === 'Font Size') current.style.fontSize = clamp(parseInt(input.value || 0, 10), 10, 240);
          if (label === 'Radius') current.style.borderRadius = clamp(parseInt(input.value || 0, 10), 0, 80);
          if (label === 'Padding X') current.style.paddingX = clamp(parseInt(input.value || 0, 10), 0, 100);
          if (label === 'Padding Y') current.style.paddingY = clamp(parseInt(input.value || 0, 10), 0, 100);
          if (label === 'Text Color') current.style.color = input.value;
          if (label === 'Font Family') current.style.fontKey = input.value;
          if (label === 'Background Color') current.style.backgroundColor = input.value;
          if (label === 'Text Align') current.style.textAlign = input.value;
          clampWidget(current);
        });
      });
    });

    refs.selectedWidgetPanel.querySelector('#toggleBackgroundBtn')?.addEventListener('click', () => {
      store.update((draft) => {
        const current = draft.layout.widgets.find((item) => item.id === widget.id);
        if (current) current.style.backgroundEnabled = current.style.backgroundEnabled === false;
      });
    });

    refs.selectedWidgetPanel.querySelector('#toggleItalicBtn')?.addEventListener('click', () => {
      store.update((draft) => {
        const current = draft.layout.widgets.find((item) => item.id === widget.id);
        if (current) current.style.italic = !current.style.italic;
      });
    });
  }

  function renderWidgetList(session) {
    refs.widgetList.innerHTML = '';
    session.layout.widgets.forEach((widget) => {
      const row = document.createElement('div');
      row.className = 'list-row';

      const selectBtn = document.createElement('button');
      selectBtn.textContent = widget.name;
      if (session.ui.selectedWidgetId === widget.id) selectBtn.classList.add('selected');
      selectBtn.addEventListener('click', () => {
        store.update((draft) => {
          draft.ui.selectedWidgetId = widget.id;
        });
      });

      const toggleBtn = document.createElement('button');
      toggleBtn.textContent = widget.visible ? 'Hide' : 'Show';
      toggleBtn.addEventListener('click', () => {
        store.update((draft) => {
          const current = draft.layout.widgets.find((item) => item.id === widget.id);
          if (current) current.visible = !current.visible;
        });
      });

      row.appendChild(selectBtn);
      row.appendChild(toggleBtn);
      refs.widgetList.appendChild(row);
    });
  }

  function beginWidgetDrag(event, widgetId) {
    event.preventDefault();
    const session = store.getState();
    const widget = session.layout.widgets.find((item) => item.id === widgetId);
    if (!widget) return;
    dragState = {
      widgetId,
      startX: event.clientX,
      startY: event.clientY,
      originX: widget.x,
      originY: widget.y
    };
    store.update((draft) => {
      draft.ui.selectedWidgetId = widgetId;
    });
  }

  function handlePointerMove(event) {
    if (!dragState) return;
    const scale = computeScale() || 1;
    store.update((draft) => {
      const widget = draft.layout.widgets.find((item) => item.id === dragState.widgetId);
      if (!widget) return;
      widget.x = Math.round(dragState.originX + ((event.clientX - dragState.startX) / scale));
      widget.y = Math.round(dragState.originY + ((event.clientY - dragState.startY) / scale));
      clampWidget(widget);
    });
  }

  function endDrag() {
    dragState = null;
  }

  refs.presetSelect.addEventListener('change', (event) => {
    trace('handler fired', { control: 'presetSelect', value: event.target.value });
    actions.applyPreset(event.target.value);
  });
  refs.awayTeamInput.addEventListener('input', (event) => {
    trace('handler fired', { control: 'awayTeamInput', value: event.target.value });
    actions.setTeamName('away', event.target.value);
  });
  refs.homeTeamInput.addEventListener('input', (event) => {
    trace('handler fired', { control: 'homeTeamInput', value: event.target.value });
    actions.setTeamName('home', event.target.value);
  });
  refs.awayMinusBtn.addEventListener('click', () => {
    trace('handler fired', { control: 'awayMinusBtn' });
    actions.adjustScore('away', -1);
  });
  refs.awayPlusBtn.addEventListener('click', () => {
    trace('handler fired', { control: 'awayPlusBtn' });
    actions.adjustScore('away', 1);
  });
  refs.awayScoreInput.addEventListener('input', (event) => {
    trace('handler fired', { control: 'awayScoreInput', value: event.target.value });
    actions.setScore('away', event.target.value);
  });
  refs.homeMinusBtn.addEventListener('click', () => {
    trace('handler fired', { control: 'homeMinusBtn' });
    actions.adjustScore('home', -1);
  });
  refs.homePlusBtn.addEventListener('click', () => {
    trace('handler fired', { control: 'homePlusBtn' });
    actions.adjustScore('home', 1);
  });
  refs.homeScoreInput.addEventListener('input', (event) => {
    trace('handler fired', { control: 'homeScoreInput', value: event.target.value });
    actions.setScore('home', event.target.value);
  });
  refs.clockInput.addEventListener('input', (event) => {
    trace('handler fired', { control: 'clockInput', value: event.target.value });
    actions.setClockFromString(event.target.value);
  });
  refs.periodLabelInput.addEventListener('input', (event) => {
    trace('handler fired', { control: 'periodLabelInput', value: event.target.value });
    actions.setPeriodLabel(event.target.value);
  });
  refs.currentPeriodInput.addEventListener('input', (event) => {
    trace('handler fired', { control: 'currentPeriodInput', value: event.target.value });
    actions.setCurrentPeriod(event.target.value);
  });
  refs.maxPeriodsInput.addEventListener('input', (event) => {
    trace('handler fired', { control: 'maxPeriodsInput', value: event.target.value });
    actions.setMaxPeriods(event.target.value);
  });
  refs.startPauseBtn.addEventListener('click', () => {
    trace('handler fired', { control: 'startPauseBtn', running: store.getState().game.clock.running });
    actions.toggleClock();
  });
  refs.resetClockBtn.addEventListener('click', () => {
    trace('handler fired', { control: 'resetClockBtn' });
    actions.resetClock();
  });
  refs.nextPeriodBtn.addEventListener('click', () => {
    trace('handler fired', { control: 'nextPeriodBtn' });
    actions.nextPeriod();
  });
  refs.restoreDefaultSessionBtn?.addEventListener('click', () => {
    const presetLabel = store.getState().game.preset;
    trace('handler fired', { control: 'restoreDefaultSessionBtn', preset: presetLabel });
    const confirmed = window.confirm(`Reset this session to the default ${presetLabel} setup? This will replace game data and layout changes for every connected view.`);
    trace('confirmation result', { control: 'restoreDefaultSessionBtn', confirmed });
    if (!confirmed) return;
    actions.restoreDefaultSession();
  });

  refs.overlayRoot.addEventListener('pointerup', endDrag);
  window.addEventListener('pointermove', handlePointerMove);
  window.addEventListener('pointerup', endDrag);
  window.addEventListener('resize', computeScale);

  const render = (session) => {
    refs.layoutName.textContent = `${session.meta.layoutName} · session: ${session.sessionId}`;
    if (refs.sessionId) refs.sessionId.textContent = session.sessionId;
    refs.presetSelect.value = session.game.preset;
    refs.awayTeamInput.value = session.game.teams.away.name;
    refs.homeTeamInput.value = session.game.teams.home.name;
    refs.awayScoreInput.value = session.game.teams.away.score;
    refs.homeScoreInput.value = session.game.teams.home.score;
    refs.clockInput.value = formatTime(getDisplayClockSeconds(session));
    refs.periodLabelInput.value = session.game.period.label;
    refs.currentPeriodInput.value = session.game.period.current;
    refs.maxPeriodsInput.value = session.game.period.max;
    refs.startPauseBtn.textContent = session.game.clock.running ? 'Pause' : 'Start';
    refs.startPauseBtn.classList.toggle('warn', session.game.clock.running);
    computeScale();
    renderSportEditorControls(refs, session);
    bindSportEditorControls(refs, session, actions);
    renderWidgetList(session);
    renderSelectedWidgetPanel(session);
    overlayRenderer.render(session);
  };

  return {
    render,
    beginWidgetDrag
  };
}

function toColor(value) {
  if (typeof value === 'string' && value.startsWith('#')) return value;
  const rgb = String(value || '').match(/^rgba?\((\d+),\s*(\d+),\s*(\d+)/i);
  if (!rgb) return '#ffffff';
  return `#${[rgb[1], rgb[2], rgb[3]].map((part) => Number(part).toString(16).padStart(2, '0')).join('')}`;
}
