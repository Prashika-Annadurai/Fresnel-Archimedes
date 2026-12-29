/**
 * Central asset registry and loader.
 * Holds coastal theme palettes, typography tokens, and image/audio preloaders.
 */

export const PALETTE = {
  // Sky & atmosphere
  skyTop: '#06101f',
  skyMid: '#0d223d',
  skyHorizon: '#1c4266',
  horizonGlow: 'rgba(69, 132, 178, 0.24)',
  moonGlow: 'rgba(225, 238, 255, 0.22)',
  moonCore: '#edf4ff',
  star: '#e7f1ff',
  cloud: 'rgba(130, 165, 204, 0.14)',

  // Ocean & foam
  seaDeep: '#061729',
  seaMid: '#0b2945',
  seaSurface: '#133e63',
  seaHighlight: 'rgba(72, 145, 196, 0.24)',
  seaFoam: 'rgba(195, 232, 252, 0.42)',
  splashFoam: 'rgba(220, 244, 255, 0.55)',

  // Coastal cliffs & rocks
  cliffDark: '#131a23',
  cliffMid: '#212b38',
  cliffLight: '#313f50',
  cliffRim: '#44566b',
  cliffMoss: '#234243',
  cliffMossHighlight: '#315958',

  // Lighthouse masonry & lantern
  towerLight: '#f2efe9',
  towerLightShade: '#d5d0c7',
  towerStripe: '#c43b33',
  towerStripeShade: '#962923',
  towerShadow: 'rgba(8, 17, 30, 0.28)',
  lanternMetal: '#1a232e',
  lanternMetalLight: '#3b4b5e',
  copperDome: '#2b6b64',
  copperHighlight: '#3f8f85',
  beamCore: 'rgba(255, 232, 158, 0.42)',
  beamMid: 'rgba(255, 224, 130, 0.15)',
  beamEdge: 'rgba(255, 214, 110, 0)',
  lampGlow: '#ffe699',

  // Upper cisterns & pipework
  cisternBody: '#33485c',
  cisternHighlight: '#4b667f',
  cisternShade: '#1f2e3d',
  cisternBand: '#7a8c9e',
  cisternWater: '#3898c9',
  pipeMetal: '#526578',

  // Lodges & platforms
  lodgeWall: '#cfc6b8',
  lodgeWallShade: '#a69d8f',
  lodgeRoof: '#2b394a',
  lodgeRoofEdge: '#43556b',
  timber: '#5e4330',
  timberLight: '#7d5b42',
  timberDark: '#3d2a1d',
  windowWarm: '#ffcf70',
  windowGlow: 'rgba(255, 207, 112, 0.28)',

  // Placement pads & interactive objects
  slotIdle: 'rgba(130, 198, 245, 0.28)',
  slotHover: 'rgba(245, 185, 66, 0.75)',
  slotBorder: 'rgba(186, 224, 255, 0.55)',
  parcelGlass: 'rgba(175, 228, 255, 0.34)',
  parcelWater: '#2ea3dc',
  parcelWaterLight: '#7ce0ff',
  brass: '#d9a441',
  brassLight: '#ffd87a',
  brassDark: '#8c6320',
  prismCore: '#a8f2ff',
  prismEdge: '#56c7eb',
  screwBronze: '#b8763e',
  screwHighlight: '#df9c5e',
  uiPanel: 'rgba(8, 19, 34, 0.76)',
  uiBorder: 'rgba(186, 218, 248, 0.28)',
  uiText: '#f4f7fb',
  uiMuted: '#a6bdd6',
  uiAccent: '#f5b942',
  uiAccentHover: '#ffd06b',
};

export class AssetManager {
  constructor() {
    this.images = new Map();
    this.audio = new Map();
    this.palette = PALETTE;
    this.loaded = false;
  }

  /**
   * Preloads all configured game assets.
   * Currently initializes procedural palette and empty manifest;
   * add image/audio entries to `manifest` as external assets are introduced.
   */
  async loadAll() {
    const manifest = {
      images: [
        // Example: { key: 'ship', src: './assets/ship.png' }
      ],
    };

    const imagePromises = manifest.images.map(({ key, src }) =>
      this.loadImage(key, src)
    );

    await Promise.all(imagePromises);
    this.loaded = true;
  }

  loadImage(key, src) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => {
        this.images.set(key, img);
        resolve(img);
      };
      img.onerror = () => reject(new Error(`Failed to load image: ${src}`));
      img.src = src;
    });
  }

  getImage(key) {
    return this.images.get(key) ?? null;
  }

  getPalette() {
    return this.palette;
  }
}
