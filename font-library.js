export const UI_FONT_STACK = 'Inter, system-ui, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif';

export const WIDGET_FONTS = [
  {
    key: 'georgia',
    label: 'Georgia',
    stack: 'Georgia, serif'
  },
  {
    key: 'bebas-neue',
    label: 'Bebas Neue',
    stack: '"Bebas Neue", Impact, sans-serif'
  },
  {
    key: 'rajdhani',
    label: 'Rajdhani',
    stack: '"Rajdhani", "Arial Narrow", sans-serif'
  },
  {
    key: 'inter-tight',
    label: 'Inter Tight',
    stack: '"Inter Tight", Inter, sans-serif'
  }
];

const FONT_MAP = Object.fromEntries(WIDGET_FONTS.map((font) => [font.key, font]));

export function getRecommendedFontKeys(preset) {
  if (preset === 'baseball') return ['georgia'];
  if (preset === 'basketball') return ['bebas-neue'];
  if (preset === 'football') return ['rajdhani'];
  if (preset === 'hockey') return ['rajdhani'];
  return ['inter-tight'];
}

export function getDefaultFontKeyForPreset(preset) {
  return getRecommendedFontKeys(preset)[0] || 'inter-tight';
}

export function resolveFontStack(fontKey, preset = 'custom') {
  const font = FONT_MAP[fontKey] || FONT_MAP[getDefaultFontKeyForPreset(preset)] || FONT_MAP['inter-tight'];
  return font.stack;
}

export function resolveWidgetFontKey(widget, preset = 'custom') {
  return widget?.style?.fontKey || getDefaultFontKeyForPreset(preset);
}

export function buildFontSelectOptions(currentPreset, selectedFontKey) {
  const recommendedKeys = getRecommendedFontKeys(currentPreset);
  const recommendedFonts = recommendedKeys.map((key) => FONT_MAP[key]).filter(Boolean);
  const allFonts = WIDGET_FONTS;

  return `
    <optgroup label="Recommended for this sport">
      ${recommendedFonts.map((font) => optionMarkup(font, selectedFontKey)).join('')}
    </optgroup>
    <optgroup label="All Fonts">
      ${allFonts.map((font) => optionMarkup(font, selectedFontKey)).join('')}
    </optgroup>
  `;
}

function optionMarkup(font, selectedFontKey) {
  return `<option value="${font.key}" ${font.key === selectedFontKey ? 'selected' : ''}>${font.label}</option>`;
}
