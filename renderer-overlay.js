import { formatTime, getDisplayClockSeconds } from './game-logic.js';

export function createOverlayRenderer(root, options = {}) {
  const settings = {
    interactive: false,
    showSelection: false,
    showLabels: false,
    onWidgetPointerDown: null,
    ...options
  };

  return {
    render(session) {
      const widgets = [...session.layout.widgets].sort((a, b) => a.z - b.z);
      const activeIds = new Set(widgets.map((widget) => widget.id));

      widgets.forEach((widget) => {
        const existing = root.querySelector(`[data-widget-id="${widget.id}"]`);
        const node = existing || document.createElement('div');
        node.className = 'overlay-widget';
        node.dataset.widgetId = widget.id;
        node.style.display = widget.visible ? 'flex' : 'none';
        node.style.left = `${widget.x}px`;
        node.style.top = `${widget.y}px`;
        node.style.width = `${widget.w}px`;
        node.style.height = `${widget.h}px`;
        node.style.zIndex = widget.z;
        node.style.color = widget.style.color;
        node.style.background = widget.style.backgroundColor;
        node.style.borderRadius = `${widget.style.borderRadius}px`;
        node.style.fontSize = `${widget.style.fontSize}px`;
        node.style.fontWeight = widget.style.fontWeight;
        node.style.textAlign = widget.style.textAlign;
        node.style.justifyContent = resolveJustifyContent(widget.style.textAlign);
        node.style.padding = `${widget.style.paddingY}px ${widget.style.paddingX}px`;
        node.style.fontStyle = widget.style.italic ? 'italic' : 'normal';
        node.classList.toggle('is-interactive', settings.interactive);
        node.classList.toggle('is-selected', settings.showSelection && session.ui.selectedWidgetId === widget.id);
        node.innerHTML = settings.showLabels
          ? `<span class="overlay-widget-label">${widget.name}</span><span class="overlay-widget-text">${resolveWidgetText(widget, session)}</span>`
          : `<span class="overlay-widget-text">${resolveWidgetText(widget, session)}</span>`;

        if (!existing) {
          if (settings.interactive && typeof settings.onWidgetPointerDown === 'function') {
            node.addEventListener('pointerdown', (event) => settings.onWidgetPointerDown(event, widget.id));
          }
          root.appendChild(node);
        }
      });

      [...root.querySelectorAll('.overlay-widget')].forEach((node) => {
        if (!activeIds.has(node.dataset.widgetId)) node.remove();
      });
    }
  };
}

function resolveJustifyContent(textAlign) {
  if (textAlign === 'left') return 'flex-start';
  if (textAlign === 'right') return 'flex-end';
  return 'center';
}

function resolveWidgetText(widget, session) {
  switch (widget.role) {
    case 'awayTeam':
      return session.game.teams.away.name || 'AWAY';
    case 'awayScore':
      return String(session.game.teams.away.score);
    case 'period':
      return `${session.game.period.label}${session.game.period.current}`;
    case 'clock':
      return formatTime(getDisplayClockSeconds(session));
    case 'homeScore':
      return String(session.game.teams.home.score);
    case 'homeTeam':
      return session.game.teams.home.name || 'HOME';
    default:
      return widget.name;
  }
}
