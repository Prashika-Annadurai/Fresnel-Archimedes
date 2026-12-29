/**
 * Interactive gameplay objects positioned across the coastal lighthouse platforms:
 * - Water Parcels
 * - Lightweighted Tokens
 * - Beacon-Prisms
 * - Archimedes Screw-Pumps
 */

export const OBJECT_TYPES = {
  WATER_PARCEL: 'water-parcel',
  LIGHTWEIGHT_TOKEN: 'lightweight-token',
  BEACON_PRISM: 'beacon-prism',
  ARCHIMEDES_SCREW: 'archimedes-screw',
};

/**
 * Creates the initial set of interactive objects positioned on the environment's platforms.
 * Every object's (x, y) represents its bottom-center resting point on a platform surface.
 */
export function createInitialObjects(platforms) {
  const byId = new Map(platforms.map((p) => [p.id, p]));

  const yOf = (platformId, fallbackY) => byId.get(platformId)?.y ?? fallbackY;

  return [
    // Water Parcels
    {
      id: 'parcel-cistern',
      type: OBJECT_TYPES.WATER_PARCEL,
      label: 'Water Parcel (Upper)',
      platformId: 'cistern-catwalk',
      x: 56,
      y: yOf('cistern-catwalk', 310),
      width: 28,
      height: 28,
      mass: 2.5,
      volume: 100,
      active: true,
      hovered: false,
      selected: false,
      phase: 0.2,
    },
    {
      id: 'parcel-jetty',
      type: OBJECT_TYPES.WATER_PARCEL,
      label: 'Water Parcel (Jetty)',
      platformId: 'coastal-jetty',
      x: 458,
      y: yOf('coastal-jetty', 444),
      width: 28,
      height: 28,
      mass: 2.5,
      volume: 100,
      active: true,
      hovered: false,
      selected: false,
      phase: 1.7,
    },

    // Lightweighted Tokens
    {
      id: 'token-terrace',
      type: OBJECT_TYPES.LIGHTWEIGHT_TOKEN,
      label: 'Lightweighted Token I',
      platformId: 'lighthouse-terrace',
      x: 148,
      y: yOf('lighthouse-terrace', 392),
      width: 22,
      height: 22,
      mass: 0.5,
      value: 1,
      active: false,
      hovered: false,
      selected: false,
      phase: 0.5,
    },
    {
      id: 'token-lodge',
      type: OBJECT_TYPES.LIGHTWEIGHT_TOKEN,
      label: 'Lightweighted Token II',
      platformId: 'lodge-watch-deck',
      x: 276,
      y: yOf('lodge-watch-deck', 334),
      width: 22,
      height: 22,
      mass: 0.5,
      value: 1,
      active: false,
      hovered: false,
      selected: false,
      phase: 2.1,
    },
    {
      id: 'token-jetty',
      type: OBJECT_TYPES.LIGHTWEIGHT_TOKEN,
      label: 'Lightweighted Token III',
      platformId: 'coastal-jetty',
      x: 488,
      y: yOf('coastal-jetty', 444),
      width: 22,
      height: 22,
      mass: 0.5,
      value: 1,
      active: false,
      hovered: false,
      selected: false,
      phase: 3.4,
    },

    // Beacon-Prisms
    {
      id: 'prism-lodge',
      type: OBJECT_TYPES.BEACON_PRISM,
      label: 'Beacon-Prism (Lodge)',
      platformId: 'lodge-watch-deck',
      x: 318,
      y: yOf('lodge-watch-deck', 334),
      width: 30,
      height: 36,
      mass: 1.5,
      refractionAngle: -0.25,
      active: true,
      hovered: false,
      selected: false,
      phase: 0.9,
    },
    {
      id: 'prism-shoal',
      type: OBJECT_TYPES.BEACON_PRISM,
      label: 'Beacon-Prism (Sea-Stack)',
      platformId: 'reef-shoal-pad',
      x: 872,
      y: yOf('reef-shoal-pad', 434),
      width: 30,
      height: 36,
      mass: 1.5,
      refractionAngle: 0.2,
      active: true,
      hovered: false,
      selected: false,
      phase: 2.4,
    },

    // Archimedes Screw-Pumps
    {
      id: 'screw-cistern',
      type: OBJECT_TYPES.ARCHIMEDES_SCREW,
      label: 'Archimedes Screw-Pump (Upper)',
      platformId: 'cistern-catwalk',
      x: 118,
      y: yOf('cistern-catwalk', 310),
      width: 46,
      height: 38,
      mass: 4.0,
      rotation: 0,
      angularVelocity: 3.8,
      direction: 1,
      flowOffset: 0,
      pumpRate: 1.8,
      active: true,
      hovered: false,
      selected: false,
      phase: 0.0,
    },
    {
      id: 'screw-jetty',
      type: OBJECT_TYPES.ARCHIMEDES_SCREW,
      label: 'Archimedes Screw-Pump (Jetty)',
      platformId: 'coastal-jetty',
      x: 516,
      y: yOf('coastal-jetty', 444),
      width: 46,
      height: 38,
      mass: 4.0,
      rotation: 0,
      angularVelocity: 0,
      direction: 1,
      flowOffset: 0,
      pumpRate: 2.2,
      active: false,
      hovered: false,
      selected: false,
      phase: 1.2,
    },
  ];
}
