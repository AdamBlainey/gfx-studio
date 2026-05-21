import {
  createDefaultGraphic,
  createDefaultRectangleLayer,
  createDefaultTextLayer
} from './session-model.js';

export const DESIGNER_STARTER_PRESETS = [
  {
    id: 'lower-third',
    name: 'Lower Third',
    description: 'A broadcast-ready name strap with headline and role text.'
  },
  {
    id: 'title-card',
    name: 'Title Card',
    description: 'A centered segment title with a simple accent panel.'
  },
  {
    id: 'sponsor-bug',
    name: 'Sponsor Bug',
    description: 'A compact corner bug for sponsor or station labels.'
  }
];

const PRESET_BUILDERS = {
  'lower-third': createLowerThirdPresetGraphic,
  'title-card': createTitleCardPresetGraphic,
  'sponsor-bug': createSponsorBugPresetGraphic
};

let presetInstanceCounter = 0;

export function getDesignerStarterPresets() {
  return DESIGNER_STARTER_PRESETS.map((preset) => ({ ...preset }));
}

export function createDesignerStarterGraphic(presetId, options = {}) {
  const builder = PRESET_BUILDERS[presetId];
  if (!builder) return null;

  const preset = DESIGNER_STARTER_PRESETS.find((item) => item.id === presetId);
  const instanceId = createPresetInstanceId(presetId, options.id);
  return builder({
    instanceId,
    name: options.name || preset.name
  });
}

function createLowerThirdPresetGraphic({ instanceId, name }) {
  return createDefaultGraphic({
    id: instanceId,
    name,
    layers: [
      createDefaultRectangleLayer({
        id: `${instanceId}-bar`,
        x: 160,
        y: 778,
        width: 1120,
        height: 154,
        fill: '#0f766e',
        opacity: 0.88,
        borderRadius: 22
      }),
      createDefaultRectangleLayer({
        id: `${instanceId}-accent`,
        x: 160,
        y: 778,
        width: 18,
        height: 154,
        fill: '#5eead4',
        opacity: 1,
        borderRadius: 22
      }),
      createDefaultTextLayer({
        id: `${instanceId}-headline`,
        text: 'Player Name',
        x: 218,
        y: 804,
        width: 790,
        height: 74,
        fontSize: 58,
        fontWeight: '800',
        color: '#ffffff'
      }),
      createDefaultTextLayer({
        id: `${instanceId}-label`,
        text: 'Title / Role',
        x: 222,
        y: 878,
        width: 720,
        height: 42,
        fontSize: 30,
        fontWeight: '700',
        color: '#ccfbf1'
      })
    ]
  });
}

function createTitleCardPresetGraphic({ instanceId, name }) {
  return createDefaultGraphic({
    id: instanceId,
    name,
    layers: [
      createDefaultRectangleLayer({
        id: `${instanceId}-panel`,
        x: 360,
        y: 360,
        width: 1200,
        height: 300,
        fill: '#111827',
        opacity: 0.84,
        borderRadius: 28
      }),
      createDefaultRectangleLayer({
        id: `${instanceId}-accent`,
        x: 520,
        y: 640,
        width: 880,
        height: 16,
        fill: '#38bdf8',
        opacity: 1,
        borderRadius: 999
      }),
      createDefaultTextLayer({
        id: `${instanceId}-headline`,
        text: 'Segment Title',
        x: 450,
        y: 438,
        width: 1020,
        height: 96,
        fontSize: 76,
        fontWeight: '800',
        textAlign: 'center',
        color: '#ffffff'
      }),
      createDefaultTextLayer({
        id: `${instanceId}-subtitle`,
        text: 'Tonight on GFX Studio',
        x: 520,
        y: 548,
        width: 880,
        height: 48,
        fontSize: 32,
        fontWeight: '700',
        textAlign: 'center',
        color: '#bae6fd'
      })
    ]
  });
}

function createSponsorBugPresetGraphic({ instanceId, name }) {
  return createDefaultGraphic({
    id: instanceId,
    name,
    layers: [
      createDefaultRectangleLayer({
        id: `${instanceId}-box`,
        x: 1430,
        y: 790,
        width: 330,
        height: 116,
        fill: '#172554',
        opacity: 0.9,
        borderRadius: 20
      }),
      createDefaultRectangleLayer({
        id: `${instanceId}-accent`,
        x: 1452,
        y: 812,
        width: 286,
        height: 8,
        fill: '#facc15',
        opacity: 1,
        borderRadius: 999
      }),
      createDefaultTextLayer({
        id: `${instanceId}-label`,
        text: 'SPONSOR',
        x: 1458,
        y: 830,
        width: 276,
        height: 50,
        fontSize: 34,
        fontWeight: '800',
        textAlign: 'center',
        color: '#ffffff'
      })
    ]
  });
}

function createPresetInstanceId(presetId, overrideId) {
  if (overrideId) return overrideId;
  presetInstanceCounter += 1;
  return `graphic-preset-${presetId}-${Date.now()}-${presetInstanceCounter}`;
}
