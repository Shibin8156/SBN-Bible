import * as THREE from "three";
import type { ProceduralTexturePack } from "./textures";

export interface SanctuaryMaterialLibrary {
  brushedGold: THREE.MeshPhysicalMaterial;
  castGoldTrim: THREE.MeshPhysicalMaterial;
  hammeredBronze: THREE.MeshStandardMaterial;
  silverCap: THREE.MeshStandardMaterial;
  acaciaWood: THREE.MeshStandardMaterial;
  cedarWood: THREE.MeshStandardMaterial;
  pitchedWood: THREE.MeshStandardMaterial;
  oliveWood: THREE.MeshStandardMaterial;
  courtyardStone: THREE.MeshStandardMaterial;
  jerusalemAshlar: THREE.MeshStandardMaterial;
  cliffLimestone: THREE.MeshStandardMaterial;
  sandstoneRock: THREE.MeshStandardMaterial;
  darkPlinthStone: THREE.MeshStandardMaterial;
  tabletStoneLeft: THREE.MeshStandardMaterial;
  tabletStoneRight: THREE.MeshStandardMaterial;
  sacredVeil: THREE.MeshStandardMaterial;
  ephodFabric: THREE.MeshStandardMaterial;
  royalBlueCloth: THREE.MeshStandardMaterial;
  linenWall: THREE.MeshStandardMaterial;
  ramSkinRed: THREE.MeshStandardMaterial;
  goatHairDark: THREE.MeshStandardMaterial;
  tachashHide: THREE.MeshStandardMaterial;
  bakedBread: THREE.MeshStandardMaterial;
  frankincenseResin: THREE.MeshPhysicalMaterial;
  almondBlossomWhite: THREE.MeshStandardMaterial;
  almondBudGreen: THREE.MeshStandardMaterial;
  waterSurface: THREE.MeshPhysicalMaterial;
  flameCore: THREE.MeshBasicMaterial;
  flameOuter: THREE.MeshBasicMaterial;
  incenseEmber: THREE.MeshBasicMaterial;
  incenseSmoke: THREE.MeshBasicMaterial;
  onyxGem: THREE.MeshPhysicalMaterial;
  whiteQuartz: THREE.MeshPhysicalMaterial;
  gemMaterials: THREE.MeshPhysicalMaterial[];
  bakedBrick: THREE.MeshStandardMaterial;
  bitumenCore: THREE.MeshStandardMaterial;
  serpentBronze: THREE.MeshPhysicalMaterial;
  linenShroud: THREE.MeshStandardMaterial;
  gardenFoliage: THREE.MeshStandardMaterial;
  carvedRockDark: THREE.MeshStandardMaterial;
  contactShadow: THREE.MeshBasicMaterial;
  dispose: () => void;
}

const HOSHEN_GEM_SPECS: Array<{ color: string; emissive: string }> = [
  { color: "#c91e3a", emissive: "#470712" }, // 1. Sardius (Ruby / Reuben)
  { color: "#eab308", emissive: "#4a3204" }, // 2. Topaz (Simeon)
  { color: "#159947", emissive: "#053618" }, // 3. Emerald / Carbuncle (Levi)
  { color: "#14b8a6", emissive: "#053d37" }, // 4. Turquoise / Emerald (Judah)
  { color: "#1d4ed8", emissive: "#07174d" }, // 5. Sapphire (Issachar)
  { color: "#e2e8f0", emissive: "#3a4556" }, // 6. Diamond / Rock Crystal (Zebulun)
  { color: "#ea580c", emissive: "#4a1702" }, // 7. Jacinth / Ligure (Dan)
  { color: "#d97706", emissive: "#452202" }, // 8. Agate (Naphtali)
  { color: "#7e22ce", emissive: "#2b0948" }, // 9. Amethyst (Gad)
  { color: "#ca8a04", emissive: "#3b2702" }, // 10. Beryl / Chrysolite (Asher)
  { color: "#334155", emissive: "#0f172a" }, // 11. Onyx (Joseph)
  { color: "#b91c1c", emissive: "#3d0707" }, // 12. Jasper (Benjamin)
];

export function createSanctuaryMaterials(
  tex: ProceduralTexturePack,
  isSoftwareGl: boolean
): SanctuaryMaterialLibrary {
  const brushedGold = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color("#ebbc50"),
    metalness: 0.94,
    roughness: 0.55,
    roughnessMap: tex.goldRoughness,
    anisotropy: isSoftwareGl ? 0 : 0.72,
    anisotropyRotation: Math.PI * 0.25,
    bumpMap: tex.goldBump,
    bumpScale: 0.011,
    clearcoat: 0.3,
    clearcoatRoughness: 0.24,
    envMapIntensity: 1.28,
  });

  const castGoldTrim = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color("#ffdc82"),
    metalness: 0.96,
    roughness: 0.38,
    roughnessMap: tex.goldRoughness,
    bumpMap: tex.goldBump,
    bumpScale: 0.005,
    envMapIntensity: 1.38,
  });

  const hammeredBronze = new THREE.MeshStandardMaterial({
    color: new THREE.Color("#a86a3a"),
    metalness: 0.86,
    roughness: 0.68,
    roughnessMap: tex.bronzeRoughness,
    bumpMap: tex.bronzeBump,
    bumpScale: 0.02,
    envMapIntensity: 1.12,
  });

  const silverCap = new THREE.MeshStandardMaterial({
    color: new THREE.Color("#dce3ec"),
    metalness: 0.92,
    roughness: 0.22,
    bumpMap: tex.goldBump,
    bumpScale: 0.004,
    envMapIntensity: 1.18,
  });

  const acaciaWood = new THREE.MeshStandardMaterial({
    map: tex.woodAlbedo,
    bumpMap: tex.woodBump,
    bumpScale: 0.015,
    roughness: 0.76,
    metalness: 0.04,
  });

  const cedarWood = new THREE.MeshStandardMaterial({
    map: tex.cedarAlbedo,
    bumpMap: tex.cedarBump,
    bumpScale: 0.016,
    roughness: 0.72,
    metalness: 0.04,
  });

  const pitchedWood = new THREE.MeshStandardMaterial({
    map: tex.pitchWoodAlbedo,
    bumpMap: tex.cedarBump,
    bumpScale: 0.018,
    roughness: 0.52,
    metalness: 0.08,
  });

  const oliveWood = new THREE.MeshStandardMaterial({
    map: tex.oliveBarkAlbedo,
    bumpMap: tex.woodBump,
    bumpScale: 0.018,
    roughness: 0.78,
    metalness: 0.03,
  });

  const courtyardStone = new THREE.MeshStandardMaterial({
    map: tex.stoneAlbedo,
    bumpMap: tex.stoneBump,
    bumpScale: 0.024,
    roughness: 0.88,
    metalness: 0.02,
  });

  const jerusalemAshlar = new THREE.MeshStandardMaterial({
    map: tex.jerusalemStoneAlbedo,
    bumpMap: tex.jerusalemStoneBump,
    bumpScale: 0.024,
    roughness: 0.84,
    metalness: 0.03,
  });

  const cliffLimestone = new THREE.MeshStandardMaterial({
    map: tex.cliffRockAlbedo,
    bumpMap: tex.cliffRockBump,
    bumpScale: 0.035,
    roughness: 0.92,
    metalness: 0.02,
  });

  const sandstoneRock = new THREE.MeshStandardMaterial({
    color: new THREE.Color("#a97d56"),
    bumpMap: tex.cliffRockBump,
    bumpScale: 0.032,
    roughness: 0.9,
    metalness: 0.02,
  });

  const darkPlinthStone = new THREE.MeshStandardMaterial({
    color: new THREE.Color("#292520"),
    bumpMap: tex.stoneBump,
    bumpScale: 0.018,
    roughness: 0.78,
    metalness: 0.08,
  });

  const tabletStoneLeft = new THREE.MeshStandardMaterial({
    map: tex.tabletDecalLeft,
    bumpMap: tex.tabletBump,
    bumpScale: 0.014,
    roughness: 0.38,
    metalness: 0.14,
  });

  const tabletStoneRight = new THREE.MeshStandardMaterial({
    map: tex.tabletDecalRight,
    bumpMap: tex.tabletBump,
    bumpScale: 0.014,
    roughness: 0.38,
    metalness: 0.14,
  });

  const sacredVeil = new THREE.MeshStandardMaterial({
    map: tex.veilAlbedo,
    bumpMap: tex.veilBump,
    bumpScale: 0.014,
    roughness: 0.82,
    metalness: 0.08,
    side: THREE.DoubleSide,
  });

  const ephodFabric = new THREE.MeshStandardMaterial({
    map: tex.ephodAlbedo,
    bumpMap: tex.ephodBump,
    bumpScale: 0.016,
    roughness: 0.72,
    metalness: 0.22,
    side: THREE.DoubleSide,
  });

  const royalBlueCloth = new THREE.MeshStandardMaterial({
    color: new THREE.Color("#1f3f7a"),
    bumpMap: tex.linenShroudBump,
    bumpScale: 0.01,
    roughness: 0.86,
    metalness: 0.02,
    side: THREE.DoubleSide,
  });

  const linenWall = new THREE.MeshStandardMaterial({
    map: tex.linenShroudAlbedo,
    bumpMap: tex.linenShroudBump,
    bumpScale: 0.008,
    color: new THREE.Color("#f7f2e7"),
    roughness: 0.92,
    metalness: 0.0,
    side: THREE.DoubleSide,
  });

  const ramSkinRed = new THREE.MeshStandardMaterial({
    color: new THREE.Color("#852620"),
    bumpMap: tex.woodBump,
    bumpScale: 0.012,
    roughness: 0.82,
    metalness: 0.02,
  });

  const goatHairDark = new THREE.MeshStandardMaterial({
    color: new THREE.Color("#2b241f"),
    bumpMap: tex.linenShroudBump,
    bumpScale: 0.016,
    roughness: 0.92,
    metalness: 0.0,
  });

  const tachashHide = new THREE.MeshStandardMaterial({
    color: new THREE.Color("#3b3430"),
    bumpMap: tex.stoneBump,
    bumpScale: 0.012,
    roughness: 0.68,
    metalness: 0.04,
  });

  const bakedBread = new THREE.MeshStandardMaterial({
    map: tex.breadCrustAlbedo,
    bumpMap: tex.breadBump,
    bumpScale: 0.016,
    roughness: 0.86,
    metalness: 0.0,
  });

  const frankincenseResin = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color("#f8ecd4"),
    roughness: 0.34,
    metalness: 0.02,
    clearcoat: 0.55,
    clearcoatRoughness: 0.22,
  });

  const almondBlossomWhite = new THREE.MeshStandardMaterial({
    color: new THREE.Color("#fdf0eb"),
    roughness: 0.72,
    metalness: 0.0,
    side: THREE.DoubleSide,
  });

  const almondBudGreen = new THREE.MeshStandardMaterial({
    color: new THREE.Color("#6e8e4a"),
    roughness: 0.76,
    metalness: 0.0,
  });

  const waterSurface = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color("#3b82a6"),
    metalness: 0.06,
    roughness: 0.08,
    bumpMap: tex.waterRippleBump,
    bumpScale: 0.018,
    transmission: isSoftwareGl ? 0 : 0.72,
    transparent: true,
    opacity: isSoftwareGl ? 0.66 : 0.92,
    ior: 1.33,
    thickness: 0.4,
    envMapIntensity: 1.45,
  });

  const flameCore = new THREE.MeshBasicMaterial({
    color: new THREE.Color("#fff0ad"),
    transparent: true,
    opacity: 0.96,
  });

  const flameOuter = new THREE.MeshBasicMaterial({
    color: new THREE.Color("#ff8424"),
    transparent: true,
    opacity: 0.5,
    depthWrite: false,
  });

  const incenseEmber = new THREE.MeshBasicMaterial({
    color: new THREE.Color("#ff6a28"),
  });

  const incenseSmoke = new THREE.MeshBasicMaterial({
    color: new THREE.Color("#f2ece0"),
    transparent: true,
    opacity: 0.16,
    depthWrite: false,
  });

  const onyxGem = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color("#1f242d"),
    metalness: 0.06,
    roughness: 0.12,
    clearcoat: 1.0,
    clearcoatRoughness: 0.08,
    envMapIntensity: 1.45,
  });

  const whiteQuartz = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color("#f4f6f9"),
    metalness: 0.04,
    roughness: 0.1,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
    envMapIntensity: 1.5,
  });

  const gemMaterials = HOSHEN_GEM_SPECS.map(
    (spec) =>
      new THREE.MeshPhysicalMaterial({
        color: new THREE.Color(spec.color),
        emissive: new THREE.Color(spec.emissive),
        emissiveIntensity: 0.36,
        metalness: 0.08,
        roughness: 0.07,
        clearcoat: 1.0,
        clearcoatRoughness: 0.05,
        ior: 1.78,
        envMapIntensity: 1.65,
      })
  );

  const bakedBrick = new THREE.MeshStandardMaterial({
    map: tex.bakedBrickAlbedo,
    bumpMap: tex.bakedBrickBump,
    bumpScale: 0.024,
    roughness: 0.88,
    metalness: 0.02,
  });

  const bitumenCore = new THREE.MeshStandardMaterial({
    map: tex.bitumenAlbedo,
    roughness: 0.54,
    metalness: 0.08,
  });

  const serpentBronze = new THREE.MeshPhysicalMaterial({
    map: tex.serpentScaleAlbedo,
    bumpMap: tex.serpentScaleBump,
    bumpScale: 0.022,
    metalness: 0.9,
    roughness: 0.24,
    clearcoat: 0.38,
    clearcoatRoughness: 0.2,
    envMapIntensity: 1.35,
  });

  const linenShroud = new THREE.MeshStandardMaterial({
    map: tex.linenShroudAlbedo,
    bumpMap: tex.linenShroudBump,
    bumpScale: 0.01,
    roughness: 0.9,
    metalness: 0.0,
    side: THREE.DoubleSide,
  });

  const gardenFoliage = new THREE.MeshStandardMaterial({
    map: tex.oliveLeafAlbedo,
    roughness: 0.82,
    metalness: 0.0,
  });

  const carvedRockDark = new THREE.MeshStandardMaterial({
    color: new THREE.Color("#1f1b16"),
    bumpMap: tex.cliffRockBump,
    bumpScale: 0.024,
    roughness: 0.94,
    metalness: 0.0,
  });

  const contactShadow = new THREE.MeshBasicMaterial({
    map: tex.contactShadow,
    transparent: true,
    opacity: 0.52,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });

  const all: THREE.Material[] = [
    brushedGold,
    castGoldTrim,
    hammeredBronze,
    silverCap,
    acaciaWood,
    cedarWood,
    pitchedWood,
    oliveWood,
    courtyardStone,
    jerusalemAshlar,
    cliffLimestone,
    sandstoneRock,
    darkPlinthStone,
    tabletStoneLeft,
    tabletStoneRight,
    sacredVeil,
    ephodFabric,
    royalBlueCloth,
    linenWall,
    ramSkinRed,
    goatHairDark,
    tachashHide,
    bakedBread,
    frankincenseResin,
    almondBlossomWhite,
    almondBudGreen,
    waterSurface,
    flameCore,
    flameOuter,
    incenseEmber,
    incenseSmoke,
    onyxGem,
    whiteQuartz,
    ...gemMaterials,
    bakedBrick,
    bitumenCore,
    serpentBronze,
    linenShroud,
    gardenFoliage,
    carvedRockDark,
    contactShadow,
  ];

  return {
    brushedGold,
    castGoldTrim,
    hammeredBronze,
    silverCap,
    acaciaWood,
    cedarWood,
    pitchedWood,
    oliveWood,
    courtyardStone,
    jerusalemAshlar,
    cliffLimestone,
    sandstoneRock,
    darkPlinthStone,
    tabletStoneLeft,
    tabletStoneRight,
    sacredVeil,
    ephodFabric,
    royalBlueCloth,
    linenWall,
    ramSkinRed,
    goatHairDark,
    tachashHide,
    bakedBread,
    frankincenseResin,
    almondBlossomWhite,
    almondBudGreen,
    waterSurface,
    flameCore,
    flameOuter,
    incenseEmber,
    incenseSmoke,
    onyxGem,
    whiteQuartz,
    gemMaterials,
    bakedBrick,
    bitumenCore,
    serpentBronze,
    linenShroud,
    gardenFoliage,
    carvedRockDark,
    contactShadow,
    dispose: () => {
      for (const m of all) m.dispose();
    },
  };
}
