import { useEffect, useRef, useState, type MutableRefObject } from "react";
import * as THREE from "three";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import {
  computeCodexBreathAngle,
  computeHarmonicWaveOffset,
  computeScrollChoreography,
  dampScalar,
  SANCTUARY_CAMERA_PRESETS,
  type SanctuaryFocus,
} from "../../lib/ark-scene-config";
import fallbackStageImg from "../../assets/images/ark_fallback_stage_1798565446459.jpg";

interface Props {
  focus: SanctuaryFocus;
  scrollProgressRef?: MutableRefObject<number>;
  reducedMotion?: boolean;
}

// Module-scope reusable math helpers (zero allocations inside render loop)
const _targetLook = new THREE.Vector3();
const _dummy = new THREE.Object3D();
const _color = new THREE.Color();
const _accentColor = new THREE.Color();
const _otBaseEmissive = new THREE.Color("#2953A8");
const _otPulseEmissive = new THREE.Color("#68A1FF");
const _ntBaseEmissive = new THREE.Color("#C28222");
const _ntPulseEmissive = new THREE.Color("#FFD074");
const _liveAmberBeam = new THREE.Color("#E5B567");
const _liveCyanBeam = new THREE.Color("#8DB9FF");

const GIMBAL_1_RADIUS = 1.62; // Bible · 66 Spines
const GIMBAL_2_RADIUS = 2.05; // Songs · Resonance
const GIMBAL_3_RADIUS = 2.58; // Live · 4 Apertures
const OT_COUNT = 39;
const NT_COUNT = 27;
const TOTAL_BOOKS = OT_COUNT + NT_COUNT;
const HARMONIC_NODES = 12;
const LIVE_APERTURES = 4;

function detectSoftwareWebGL(): boolean {
  try {
    const probe = document.createElement("canvas");
    const gl = probe.getContext("webgl2");
    if (!gl) return true;
    const ext = gl.getExtension("WEBGL_debug_renderer_info");
    const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
    const gpu = String(gl.getParameter(param) || "");
    gl.getExtension("WEBGL_lose_context")?.loseContext();
    return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
  } catch {
    return true;
  }
}

function createParchmentTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    const grad = ctx.createLinearGradient(0, 0, 512, 0);
    grad.addColorStop(0, "#E4D3B2");
    grad.addColorStop(0.16, "#FAF3E4");
    grad.addColorStop(0.84, "#F5EBD6");
    grad.addColorStop(1, "#D2BE98");
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 512);

    ctx.strokeStyle = "rgba(186, 138, 62, 0.56)";
    ctx.lineWidth = 4;
    ctx.strokeRect(32, 32, 448, 448);

    ctx.fillStyle = "rgba(32, 26, 22, 0.34)";
    for (let i = 0; i < 18; i++) {
      const y = 76 + i * 20;
      const lineW = i % 6 === 5 ? 235 : i === 0 ? 175 : 372;
      ctx.fillRect(68, y, lineW, i === 0 ? 6 : 3);
    }

    // Illuminated drop-cap accent
    ctx.fillStyle = "rgba(229, 181, 103, 0.8)";
    ctx.fillRect(68, 70, 26, 26);
    ctx.strokeStyle = "rgba(138, 92, 26, 0.92)";
    ctx.lineWidth = 2;
    ctx.strokeRect(68, 70, 26, 26);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createDialFloorTexture(): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 512;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    ctx.clearRect(0, 0, 512, 512);
    const rad = ctx.createRadialGradient(256, 256, 8, 256, 256, 250);
    rad.addColorStop(0, "rgba(229, 181, 103, 0.28)");
    rad.addColorStop(0.28, "rgba(229, 181, 103, 0.11)");
    rad.addColorStop(0.62, "rgba(56, 98, 178, 0.08)");
    rad.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = rad;
    ctx.fillRect(0, 0, 512, 512);

    ctx.strokeStyle = "rgba(229, 181, 103, 0.24)";
    ctx.lineWidth = 1.5;
    for (const r of [84, 134, 188, 224, 242]) {
      ctx.beginPath();
      ctx.arc(256, 256, r, 0, Math.PI * 2);
      ctx.stroke();
    }
    for (let i = 0; i < 66; i++) {
      const a = (i / 66) * Math.PI * 2;
      const r0 = i % 11 === 0 ? 174 : 183;
      const r1 = 194;
      ctx.beginPath();
      ctx.moveTo(256 + Math.cos(a) * r0, 256 + Math.sin(a) * r0);
      ctx.lineTo(256 + Math.cos(a) * r1, 256 + Math.sin(a) * r1);
      ctx.stroke();
    }
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createSoftGlowSprite(innerHex: string, midHex: string): THREE.CanvasTexture {
  const canvas = document.createElement("canvas");
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext("2d");
  if (ctx) {
    const rad = ctx.createRadialGradient(64, 64, 2, 64, 64, 62);
    rad.addColorStop(0, innerHex);
    rad.addColorStop(0.32, midHex);
    rad.addColorStop(0.7, "rgba(229, 181, 103, 0.08)");
    rad.addColorStop(1, "rgba(0, 0, 0, 0)");
    ctx.fillStyle = rad;
    ctx.fillRect(0, 0, 128, 128);
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function buildCurvedPageGeometry(side: -1 | 1): THREE.BufferGeometry {
  const segsX = 14;
  const segsY = 6;
  const width = 0.72;
  const height = 0.96;
  const geo = new THREE.PlaneGeometry(width, height, segsX, segsY);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const rawX = pos.getX(i);
    const t = side === 1 ? (rawX + width / 2) / width : (width / 2 - rawX) / width;
    const arch = Math.sin(t * Math.PI * 0.92) * 0.14 - t * 0.06;
    pos.setX(i, side * (0.04 + t * width));
    pos.setZ(i, arch);
  }
  geo.computeVertexNormals();
  return geo;
}

export function ArkSanctuaryCanvas({
  focus,
  scrollProgressRef,
  reducedMotion = false,
}: Props) {
  const mountRef = useRef<HTMLDivElement | null>(null);
  const focusRef = useRef<SanctuaryFocus>(focus);
  const reducedMotionRef = useRef<boolean>(reducedMotion);
  const scrollRef = useRef<MutableRefObject<number> | undefined>(scrollProgressRef);
  const [webglFailed, setWebglFailed] = useState(false);

  useEffect(() => {
    focusRef.current = focus;
  }, [focus]);

  useEffect(() => {
    reducedMotionRef.current = reducedMotion;
  }, [reducedMotion]);

  useEffect(() => {
    scrollRef.current = scrollProgressRef;
  }, [scrollProgressRef]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = detectSoftwareWebGL();
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: "high-performance",
        alpha: false,
      });
    } catch {
      setWebglFailed(true);
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.18;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.domElement.style.display = "block";
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    container.appendChild(renderer.domElement);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setWebglFailed(true);
    };
    const onContextRestored = () => setWebglFailed(false);
    renderer.domElement.addEventListener("webglcontextlost", onContextLost);
    renderer.domElement.addEventListener("webglcontextrestored", onContextRestored);

    const scene = new THREE.Scene();
    const bgHex = "#070B14";
    scene.background = new THREE.Color(bgHex);
    scene.fog = new THREE.FogExp2(bgHex, 0.036);

    const width = Math.max(320, container.clientWidth);
    const height = Math.max(320, container.clientHeight);
    const initialPreset = SANCTUARY_CAMERA_PRESETS[focusRef.current];
    const camera = new THREE.PerspectiveCamera(initialPreset.fov, width / height, 0.1, 80);
    camera.position.set(...initialPreset.cameraPos);
    camera.lookAt(...initialPreset.lookAt);

    // Procedural Studio Environment Reflections (crisp brass, glass & sapphire speculars)
    const pmrem = new THREE.PMREMGenerator(renderer);
    const roomEnv = new RoomEnvironment();
    const envTarget = pmrem.fromScene(roomEnv, 0.04);
    scene.environment = envTarget.texture;
    roomEnv.dispose();
    pmrem.dispose();

    // Lighting rig tuned for warm gold Codex + dual cool/warm rim separation
    const hemiLight = new THREE.HemisphereLight("#8FB4F0", "#0E1524", 0.72);
    scene.add(hemiLight);

    const keyLight = new THREE.DirectionalLight("#FFE6B8", 2.5);
    keyLight.position.set(5.4, 7.2, 5.2);
    if (!isSoftwareGl) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.bias = -0.0005;
      keyLight.shadow.normalBias = 0.02;
      keyLight.shadow.camera.near = 1;
      keyLight.shadow.camera.far = 22;
      const d = 6.2;
      keyLight.shadow.camera.left = -d;
      keyLight.shadow.camera.right = d;
      keyLight.shadow.camera.top = d;
      keyLight.shadow.camera.bottom = -d;
    }
    scene.add(keyLight);

    const amberRim = new THREE.DirectionalLight("#E5B567", 2.0);
    amberRim.position.set(6.0, 2.8, -5.2);
    scene.add(amberRim);

    const coolRim = new THREE.DirectionalLight("#5B94FF", 1.75);
    coolRim.position.set(-6.2, 2.4, -5.4);
    scene.add(coolRim);

    const warmCoreLight = new THREE.PointLight("#E5B567", 5.8, 10.5, 1.7);
    warmCoreLight.position.set(0, 0.55, 0.45);
    scene.add(warmCoreLight);

    const codexFrontLight = new THREE.PointLight("#FFE3AF", 3.6, 5.8, 1.8);
    codexFrontLight.position.set(0.2, 0.55, 1.85);
    scene.add(codexFrontLight);

    // Track disposable GPU resources for spotless unmount cleanup
    const geometries: THREE.BufferGeometry[] = [];
    const materials: THREE.Material[] = [];
    const textures: THREE.Texture[] = [];
    const instancedMeshes: THREE.InstancedMesh[] = [];

    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    const parchmentTex = createParchmentTexture();
    parchmentTex.anisotropy = maxAniso;
    const dialFloorTex = createDialFloorTexture();
    dialFloorTex.anisotropy = maxAniso;
    const moteTex = createSoftGlowSprite("rgba(255, 240, 204, 1)", "rgba(229, 181, 103, 0.55)");
    const bloomTex = createSoftGlowSprite("rgba(255, 224, 152, 0.85)", "rgba(229, 181, 103, 0.34)");
    textures.push(parchmentTex, dialFloorTex, moteTex, bloomTex);

    // Shared PBR materials
    const brassMat = new THREE.MeshPhysicalMaterial({
      color: "#E5B567",
      metalness: 0.94,
      roughness: 0.2,
      anisotropy: isSoftwareGl ? 0 : 0.72,
      clearcoat: 0.35,
      clearcoatRoughness: 0.18,
    });
    const darkBrassMat = new THREE.MeshStandardMaterial({
      color: "#6B512A",
      metalness: 0.88,
      roughness: 0.4,
    });
    const obsidianHullMat = new THREE.MeshStandardMaterial({
      color: "#0A101C",
      metalness: 0.48,
      roughness: 0.56,
    });
    const coverLeatherMat = new THREE.MeshStandardMaterial({
      color: "#101D36",
      metalness: 0.22,
      roughness: 0.74,
    });
    const pageMat = new THREE.MeshStandardMaterial({
      map: parchmentTex,
      color: "#FFF4DC",
      emissive: "#A66E24",
      emissiveIntensity: 0.48,
      roughness: 0.72,
      metalness: 0.02,
      side: THREE.DoubleSide,
    });
    const bookmarkMat = new THREE.MeshStandardMaterial({
      color: "#E5B567",
      emissive: "#8F6018",
      emissiveIntensity: 0.38,
      roughness: 0.45,
      metalness: 0.52,
      side: THREE.DoubleSide,
    });
    const crystalLightMat = new THREE.MeshPhysicalMaterial({
      color: "#FFF6DB",
      emissive: "#FFCA68",
      emissiveIntensity: 2.0,
      metalness: 0.1,
      roughness: 0.06,
      transparent: true,
      opacity: 0.92,
      depthWrite: false,
    });

    // Gimbal 1 · Old & New Testament Spine Materials (distinct emissive variation + focus pulse)
    const otSpineMat = new THREE.MeshStandardMaterial({
      color: "#234078",
      emissive: "#2953A8",
      emissiveIntensity: 0.32,
      metalness: 0.72,
      roughness: 0.28,
    });
    const ntSpineMat = new THREE.MeshStandardMaterial({
      color: "#D9A44E",
      emissive: "#C28222",
      emissiveIntensity: 0.36,
      metalness: 0.82,
      roughness: 0.22,
    });

    // Gimbal 2 · Songs Harmonic Resonance ShaderMaterial (smooth low-amplitude sine wave)
    const resonanceMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uTime: { value: 0 },
        uAmp: { value: 0.026 },
        uColor: { value: new THREE.Color("#F0C982") },
        uGlow: { value: 0.78 },
      },
      vertexShader: /* glsl */ `
        uniform float uTime;
        uniform float uAmp;
        varying vec2 vUv;
        void main() {
          vUv = uv;
          float angle = uv.x * 6.28318530718;
          float wave = sin(angle * 4.0 + uTime * 1.45) + 0.32 * sin(angle * 8.0 - uTime * 0.95);
          vec3 radial = normalize(vec3(position.x, position.y, 0.0));
          vec3 displaced = position + radial * (wave * uAmp) + vec3(0.0, 0.0, wave * uAmp * 0.55);
          gl_Position = projectionMatrix * modelViewMatrix * vec4(displaced, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform vec3 uColor;
        uniform float uGlow;
        varying vec2 vUv;
        void main() {
          float shimmer = 0.72 + 0.28 * sin(vUv.x * 6.28318530718 * 6.0);
          gl_FragColor = vec4(uColor * (1.08 + shimmer * 0.22), uGlow * shimmer);
        }
      `,
    });

    // Gimbal 3 · Live Cardinal Aperture Lenses & Directional Beam Shader
    const liveApertureLensMat = new THREE.MeshStandardMaterial({
      color: "#DDEAFF",
      emissive: "#8DB9FF",
      emissiveIntensity: 0.9,
      metalness: 0.15,
      roughness: 0.08,
    });
    const apertureBeamMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uColor: { value: new THREE.Color("#8DB9FF") },
        uOpacity: { value: 0.05 },
      },
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        varying vec3 vNormalView;
        varying vec3 vViewDir;
        void main() {
          vUv = uv;
          vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
          vNormalView = normalize(normalMatrix * normal);
          vViewDir = normalize(-mvPos.xyz);
          gl_Position = projectionMatrix * mvPos;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform vec3 uColor;
        uniform float uOpacity;
        varying vec2 vUv;
        varying vec3 vNormalView;
        varying vec3 vViewDir;
        void main() {
          float fresnel = pow(abs(dot(normalize(vNormalView), normalize(vViewDir))), 1.75);
          // For ConeGeometry with apex rotated toward lens, vUv.y = 1 near lens, 0 outward
          float vFade = smoothstep(0.0, 0.72, vUv.y) * (1.0 - smoothstep(0.9, 1.0, vUv.y));
          gl_FragColor = vec4(uColor, fresnel * vFade * uOpacity);
        }
      `,
    });

    // Overhead Fresnel Volumetric Amber Falloff (zero harsh cone edges)
    const canopyBeamMat = new THREE.ShaderMaterial({
      transparent: true,
      depthWrite: false,
      side: THREE.DoubleSide,
      blending: THREE.AdditiveBlending,
      uniforms: {
        uColor: { value: new THREE.Color("#E5B567") },
        uIntensity: { value: 0.21 },
      },
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        varying vec3 vNormalView;
        varying vec3 vViewDir;
        void main() {
          vUv = uv;
          vec4 mvPos = modelViewMatrix * vec4(position, 1.0);
          vNormalView = normalize(normalMatrix * normal);
          vViewDir = normalize(-mvPos.xyz);
          gl_Position = projectionMatrix * mvPos;
        }
      `,
      fragmentShader: /* glsl */ `
        uniform vec3 uColor;
        uniform float uIntensity;
        varying vec2 vUv;
        varying vec3 vNormalView;
        varying vec3 vViewDir;
        void main() {
          float fresnel = pow(abs(dot(normalize(vNormalView), normalize(vViewDir))), 2.4);
          float vFade = smoothstep(0.0, 0.34, vUv.y) * (1.0 - smoothstep(0.45, 1.0, vUv.y));
          gl_FragColor = vec4(uColor, fresnel * vFade * uIntensity);
        }
      `,
    });

    const floorHaloMat = new THREE.MeshBasicMaterial({
      map: dialFloorTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.92,
      blending: THREE.AdditiveBlending,
    });
    const coreBloomMat = new THREE.SpriteMaterial({
      map: bloomTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.85,
      blending: THREE.AdditiveBlending,
    });
    const prismHaloMat = new THREE.SpriteMaterial({
      map: bloomTex,
      transparent: true,
      depthWrite: false,
      opacity: 0.78,
      blending: THREE.AdditiveBlending,
    });

    materials.push(
      brassMat,
      darkBrassMat,
      obsidianHullMat,
      coverLeatherMat,
      pageMat,
      bookmarkMat,
      crystalLightMat,
      otSpineMat,
      ntSpineMat,
      resonanceMat,
      liveApertureLensMat,
      apertureBeamMat,
      canopyBeamMat,
      floorHaloMat,
      coreBloomMat,
      prismHaloMat
    );

    const astrolabeRoot = new THREE.Group();
    astrolabeRoot.position.y = 0.28;
    scene.add(astrolabeRoot);

    // Overhead Fresnel volumetric amber falloff cone
    const canopyBeamGeo = new THREE.ConeGeometry(2.85, 7.2, 48, 1, true);
    const canopyBeamMesh = new THREE.Mesh(canopyBeamGeo, canopyBeamMat);
    canopyBeamMesh.position.set(0, 1.65, 0);
    astrolabeRoot.add(canopyBeamMesh);
    geometries.push(canopyBeamGeo);

    // Soft additive bloom halos around the Codex and crystal beacon
    const coreBloomSprite = new THREE.Sprite(coreBloomMat);
    coreBloomSprite.scale.set(4.1, 4.1, 1);
    coreBloomSprite.position.set(0, 0.22, -0.4);
    astrolabeRoot.add(coreBloomSprite);

    const prismHaloSprite = new THREE.Sprite(prismHaloMat);
    prismHaloSprite.scale.set(1.42, 1.42, 1);
    prismHaloSprite.position.set(0, 0.94, 0.08);
    astrolabeRoot.add(prismHaloSprite);

    // Recessed Dark Plinth & Watchmaker Dial Floor (generous clearance below 2.58 outer halo + bezels)
    const floorGeo = new THREE.PlaneGeometry(11.6, 11.6);
    const floorMesh = new THREE.Mesh(floorGeo, floorHaloMat);
    floorMesh.rotation.x = -Math.PI / 2;
    floorMesh.position.y = -3.34;
    astrolabeRoot.add(floorMesh);
    geometries.push(floorGeo);

    const plinthProfile = [
      new THREE.Vector2(0.0, 0.0),
      new THREE.Vector2(1.48, 0.0),
      new THREE.Vector2(1.78, 0.09),
      new THREE.Vector2(2.04, 0.28),
      new THREE.Vector2(1.92, 0.34),
      new THREE.Vector2(1.56, 0.16),
      new THREE.Vector2(0.95, 0.08),
      new THREE.Vector2(0.0, 0.08),
    ];
    const plinthGeo = new THREE.LatheGeometry(plinthProfile, 56);
    const plinthMesh = new THREE.Mesh(plinthGeo, obsidianHullMat);
    plinthMesh.position.y = -3.32;
    plinthMesh.receiveShadow = !isSoftwareGl;
    astrolabeRoot.add(plinthMesh);
    geometries.push(plinthGeo);

    const plinthRimGeo = new THREE.TorusGeometry(1.96, 0.022, 12, 84);
    const plinthRim = new THREE.Mesh(plinthRimGeo, brassMat);
    plinthRim.rotation.x = Math.PI / 2;
    plinthRim.position.y = -3.0;
    astrolabeRoot.add(plinthRim);
    geometries.push(plinthRimGeo);

    const plinthInnerInlayGeo = new THREE.TorusGeometry(1.55, 0.012, 10, 72);
    const plinthInnerInlay = new THREE.Mesh(plinthInnerInlayGeo, darkBrassMat);
    plinthInnerInlay.rotation.x = Math.PI / 2;
    plinthInnerInlay.position.y = -3.15;
    astrolabeRoot.add(plinthInnerInlay);
    geometries.push(plinthInnerInlayGeo);

    // ---------------------------------------------------------
    // CENTERPIECE: Open Bible Codex with Subtle Page-Breath Wings
    // ---------------------------------------------------------
    const codexGroup = new THREE.Group();
    const spineGeo = new THREE.CylinderGeometry(0.072, 0.072, 1.04, 20, 1, false, 0, Math.PI);
    const spineMesh = new THREE.Mesh(spineGeo, coverLeatherMat);
    spineMesh.rotation.y = Math.PI;
    codexGroup.add(spineMesh);
    geometries.push(spineGeo);

    const coverGeo = new THREE.BoxGeometry(0.79, 1.04, 0.044);
    const giltEdgeGeo = new THREE.BoxGeometry(0.75, 0.99, 0.036);
    const leftPageGeo = buildCurvedPageGeometry(-1);
    const rightPageGeo = buildCurvedPageGeometry(1);
    geometries.push(coverGeo, giltEdgeGeo, leftPageGeo, rightPageGeo);

    // Hinged Left Wing
    const leftWingGroup = new THREE.Group();
    const leftCover = new THREE.Mesh(coverGeo, coverLeatherMat);
    leftCover.position.set(-0.42, 0, -0.05);
    leftCover.rotation.y = -0.14;
    const leftEdge = new THREE.Mesh(giltEdgeGeo, brassMat);
    leftEdge.position.set(-0.41, 0, -0.015);
    leftEdge.rotation.y = -0.12;
    const leftPage = new THREE.Mesh(leftPageGeo, pageMat);
    leftPage.position.z = 0.01;
    leftWingGroup.add(leftCover, leftEdge, leftPage);
    codexGroup.add(leftWingGroup);

    // Hinged Right Wing
    const rightWingGroup = new THREE.Group();
    const rightCover = new THREE.Mesh(coverGeo, coverLeatherMat);
    rightCover.position.set(0.42, 0, -0.05);
    rightCover.rotation.y = 0.14;
    const rightEdge = new THREE.Mesh(giltEdgeGeo, brassMat);
    rightEdge.position.set(0.41, 0, -0.015);
    rightEdge.rotation.y = 0.12;
    const rightPage = new THREE.Mesh(rightPageGeo, pageMat);
    rightPage.position.z = 0.01;
    rightWingGroup.add(rightCover, rightEdge, rightPage);
    codexGroup.add(rightWingGroup);

    const bookmarkGeo = new THREE.PlaneGeometry(0.054, 0.56);
    const bookmarkMesh = new THREE.Mesh(bookmarkGeo, bookmarkMat);
    bookmarkMesh.position.set(0, -0.74, 0.03);
    bookmarkMesh.rotation.x = 0.14;
    codexGroup.add(bookmarkMesh);
    geometries.push(bookmarkGeo);

    const prismGeo = new THREE.OctahedronGeometry(0.132, 0);
    const prismMesh = new THREE.Mesh(prismGeo, crystalLightMat);
    prismMesh.scale.set(0.78, 1.85, 0.78);
    prismMesh.position.set(0, 0.78, 0.08);
    codexGroup.add(prismMesh);
    geometries.push(prismGeo);

    codexGroup.rotation.set(-0.2, 0.12, 0);
    codexGroup.position.y = 0.14;
    astrolabeRoot.add(codexGroup);

    // ---------------------------------------------------------
    // GIMBAL 1 — Bible · 66 Spines (tilted inner ring, OT/NT emissive variation)
    // ---------------------------------------------------------
    const gimbal1Group = new THREE.Group();
    const g1TorusGeo = new THREE.TorusGeometry(GIMBAL_1_RADIUS, 0.022, 14, 96);
    gimbal1Group.add(new THREE.Mesh(g1TorusGeo, darkBrassMat));
    geometries.push(g1TorusGeo);

    const spinePlateGeo = new THREE.BoxGeometry(0.032, 0.17, 0.095);
    geometries.push(spinePlateGeo);

    const otSpineInst = new THREE.InstancedMesh(spinePlateGeo, otSpineMat, OT_COUNT);
    const ntSpineInst = new THREE.InstancedMesh(spinePlateGeo, ntSpineMat, NT_COUNT);
    otSpineInst.frustumCulled = false;
    ntSpineInst.frustumCulled = false;
    instancedMeshes.push(otSpineInst, ntSpineInst);

    for (let i = 0; i < TOTAL_BOOKS; i++) {
      const a = (i / TOTAL_BOOKS) * Math.PI * 2;
      _dummy.position.set(
        Math.cos(a) * GIMBAL_1_RADIUS,
        Math.sin(a) * GIMBAL_1_RADIUS,
        0
      );
      _dummy.rotation.set(0, 0, a + Math.PI / 2);
      const isNT = i >= OT_COUNT;
      _dummy.scale.set(1, isNT ? 0.92 : 1.06, 1);
      _dummy.updateMatrix();
      if (isNT) {
        ntSpineInst.setMatrixAt(i - OT_COUNT, _dummy.matrix);
      } else {
        otSpineInst.setMatrixAt(i, _dummy.matrix);
      }
    }
    otSpineInst.instanceMatrix.needsUpdate = true;
    ntSpineInst.instanceMatrix.needsUpdate = true;
    otSpineInst.computeBoundingSphere();
    ntSpineInst.computeBoundingSphere();
    gimbal1Group.add(otSpineInst, ntSpineInst);

    gimbal1Group.rotation.set(1.18, 0.24, -0.18);
    astrolabeRoot.add(gimbal1Group);

    // ---------------------------------------------------------
    // GIMBAL 2 — Songs · Resonance (thin luminous middle ring with harmonic sine wave)
    // ---------------------------------------------------------
    const gimbal2Group = new THREE.Group();
    const g2TorusGeo = new THREE.TorusGeometry(GIMBAL_2_RADIUS, 0.018, 14, 168);
    gimbal2Group.add(new THREE.Mesh(g2TorusGeo, resonanceMat));
    geometries.push(g2TorusGeo);

    const harmonicBeadGeo = new THREE.OctahedronGeometry(0.056, 0);
    const harmonicBeadInst = new THREE.InstancedMesh(harmonicBeadGeo, brassMat, HARMONIC_NODES);
    harmonicBeadInst.frustumCulled = false;
    instancedMeshes.push(harmonicBeadInst);
    gimbal2Group.add(harmonicBeadInst);
    geometries.push(harmonicBeadGeo);

    gimbal2Group.rotation.set(-0.56, 0.62, 0.16);
    astrolabeRoot.add(gimbal2Group);

    // ---------------------------------------------------------
    // GIMBAL 3 — Live · 4 Apertures (outer halo with 4 cardinal light nodes & faint directional beams)
    // ---------------------------------------------------------
    const gimbal3Group = new THREE.Group();
    const g3OuterGeo = new THREE.TorusGeometry(GIMBAL_3_RADIUS, 0.042, 16, 128);
    gimbal3Group.add(new THREE.Mesh(g3OuterGeo, brassMat));
    const g3HairlineGeo = new THREE.TorusGeometry(GIMBAL_3_RADIUS - 0.11, 0.013, 12, 128);
    gimbal3Group.add(new THREE.Mesh(g3HairlineGeo, darkBrassMat));
    geometries.push(g3OuterGeo, g3HairlineGeo);

    const tickGeo = new THREE.BoxGeometry(0.018, 0.095, 0.032);
    const g3TickInst = new THREE.InstancedMesh(tickGeo, brassMat, 48);
    for (let i = 0; i < 48; i++) {
      const a = (i / 48) * Math.PI * 2;
      _dummy.position.set(
        Math.cos(a) * GIMBAL_3_RADIUS,
        Math.sin(a) * GIMBAL_3_RADIUS,
        0
      );
      _dummy.rotation.set(0, 0, a + Math.PI / 2);
      const isCardinal = i % 12 === 0;
      _dummy.scale.set(isCardinal ? 2.0 : 1, isCardinal ? 1.55 : 1, 1);
      _dummy.updateMatrix();
      g3TickInst.setMatrixAt(i, _dummy.matrix);
    }
    g3TickInst.instanceMatrix.needsUpdate = true;
    g3TickInst.computeBoundingSphere();
    gimbal3Group.add(g3TickInst);
    instancedMeshes.push(g3TickInst);
    geometries.push(tickGeo);

    // 4 Cardinal Live Projection Apertures (Audience, Stage, OBS, Remote)
    const apertureBezelGeo = new THREE.CylinderGeometry(0.09, 0.11, 0.09, 20);
    const apertureLensGeo = new THREE.SphereGeometry(0.068, 16, 12);
    const apertureBeamGeo = new THREE.ConeGeometry(0.58, 2.75, 28, 1, true);
    geometries.push(apertureBezelGeo, apertureLensGeo, apertureBeamGeo);

    for (let i = 0; i < LIVE_APERTURES; i++) {
      const a = (i / LIVE_APERTURES) * Math.PI * 2;
      const nodeGroup = new THREE.Group();
      nodeGroup.position.set(
        Math.cos(a) * GIMBAL_3_RADIUS,
        Math.sin(a) * GIMBAL_3_RADIUS,
        0
      );
      nodeGroup.rotation.z = a - Math.PI / 2;

      const bezel = new THREE.Mesh(apertureBezelGeo, darkBrassMat);
      const lens = new THREE.Mesh(apertureLensGeo, liveApertureLensMat);
      lens.position.y = 0.04;

      const beam = new THREE.Mesh(apertureBeamGeo, apertureBeamMat);
      beam.position.y = 1.44;
      // Rotate cone so tip originates near the aperture lens and flares outward
      beam.rotation.x = Math.PI;

      nodeGroup.add(bezel, lens, beam);
      gimbal3Group.add(nodeGroup);
    }

    gimbal3Group.rotation.set(0.28, -0.24, 0.1);
    astrolabeRoot.add(gimbal3Group);

    // ---------------------------------------------------------
    // Sparse Drifting Sanctuary Dust Motes
    // ---------------------------------------------------------
    const moteCount = 115;
    const motePositions = new Float32Array(moteCount * 3);
    const moteSpeeds = new Float32Array(moteCount);
    for (let i = 0; i < moteCount; i++) {
      const r = 1.9 + Math.random() * 6.0;
      const a = Math.random() * Math.PI * 2;
      motePositions[i * 3] = Math.cos(a) * r;
      motePositions[i * 3 + 1] = (Math.random() - 0.5) * 6.2;
      motePositions[i * 3 + 2] = Math.sin(a) * r;
      moteSpeeds[i] = 0.045 + Math.random() * 0.1;
    }
    const moteGeo = new THREE.BufferGeometry();
    moteGeo.setAttribute("position", new THREE.BufferAttribute(motePositions, 3));
    const moteMat = new THREE.PointsMaterial({
      size: 0.105,
      map: moteTex,
      transparent: true,
      opacity: 0.62,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const motes = new THREE.Points(moteGeo, moteMat);
    scene.add(motes);
    geometries.push(moteGeo);
    materials.push(moteMat);

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    // Damped pointer orbit with smooth return-to-rest & hover pulse
    let pointerX = 0;
    let pointerY = 0;
    let dragYawTarget = 0;
    let dragPitchTarget = 0;
    let dragYaw = 0;
    let dragPitch = 0;
    let dragging = false;
    let hovered = false;
    let lastReleaseTime = 0;
    let lastClientX = 0;
    let lastClientY = 0;

    const onPointerDown = (e: PointerEvent) => {
      if ((e.target as HTMLElement | null)?.closest("button, a, [role='tab']")) return;
      dragging = true;
      lastClientX = e.clientX;
      lastClientY = e.clientY;
    };
    const onPointerMove = (e: PointerEvent) => {
      const rect = container.getBoundingClientRect();
      if (rect.width > 0 && rect.height > 0) {
        pointerX = ((e.clientX - rect.left) / rect.width - 0.5) * 2;
        pointerY = ((e.clientY - rect.top) / rect.height - 0.5) * 2;
      }
      if (dragging) {
        const dx = e.clientX - lastClientX;
        const dy = e.clientY - lastClientY;
        lastClientX = e.clientX;
        lastClientY = e.clientY;
        dragYawTarget += dx * 0.0062;
        dragPitchTarget = THREE.MathUtils.clamp(
          dragPitchTarget + dy * 0.0038,
          -0.36,
          0.36
        );
      }
    };
    const onPointerUp = () => {
      if (dragging) {
        dragging = false;
        lastReleaseTime = performance.now();
      }
    };
    const onPointerEnter = () => {
      hovered = true;
    };
    const onPointerLeave = () => {
      hovered = false;
      pointerX = 0;
      pointerY = 0;
    };

    window.addEventListener("pointerdown", onPointerDown, { passive: true });
    window.addEventListener("pointermove", onPointerMove, { passive: true });
    window.addEventListener("pointerup", onPointerUp, { passive: true });
    window.addEventListener("pointercancel", onPointerUp, { passive: true });
    container.addEventListener("pointerenter", onPointerEnter, { passive: true });
    container.addEventListener("pointerleave", onPointerLeave, { passive: true });

    const onResize = () => {
      const w = Math.max(320, container.clientWidth);
      const h = Math.max(320, container.clientHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h, false);
    };
    const resizeObserver = new ResizeObserver(onResize);
    resizeObserver.observe(container);
    renderer.setSize(width, height, false);

    // Zero-React-state render loop
    let frameId = 0;
    let disposed = false;
    let prevTime = performance.now();
    let elapsed = 0;
    let ringAccum = 0;
    let resonanceAmp = 0.026;
    let liveBeamOpacity = 0.05;
    let spinePulseMix = 0;

    const currentLook = new THREE.Vector3(...initialPreset.lookAt);

    function updateScene(deltaSec: number) {
      const focusKey = focusRef.current;
      const preset = SANCTUARY_CAMERA_PRESETS[focusKey];
      const reduced = reducedMotionRef.current;
      const motionScale = reduced ? 0 : 1;
      const scrollP = scrollRef.current?.current ?? 0;
      const choreo = computeScrollChoreography(scrollP, reduced);

      elapsed += deltaSec * motionScale;
      ringAccum += deltaSec * motionScale;

      // Smooth return-to-rest for drag orbit after release
      if (!dragging && performance.now() - lastReleaseTime > 750) {
        dragYawTarget = dampScalar(dragYawTarget, 0, 1.35, deltaSec);
        dragPitchTarget = dampScalar(dragPitchTarget, 0, 1.35, deltaSec);
      }
      dragYaw = dampScalar(dragYaw, dragYawTarget, 5.8, deltaSec);
      dragPitch = dampScalar(dragPitch, dragPitchTarget, 5.8, deltaSec);

      const isNarrow = camera.aspect < 0.92;
      const offsetX = isNarrow ? 0 : preset.lookAt[0];
      const offsetY = isNarrow ? 0.18 : preset.lookAt[1];

      const parallaxScale = reduced ? 0 : 1;
      const targetCamX =
        preset.cameraPos[0] + pointerX * 0.45 * parallaxScale + choreo.camOffsetX;
      const targetCamY =
        preset.cameraPos[1] -
        pointerY * 0.28 * parallaxScale +
        (isNarrow ? 0.42 : 0) +
        choreo.camOffsetY;
      const targetCamZ =
        (isNarrow ? preset.cameraPos[2] + 3.2 : preset.cameraPos[2]) + choreo.camOffsetZ;

      camera.position.x = dampScalar(camera.position.x, targetCamX, 3.4, deltaSec);
      camera.position.y = dampScalar(camera.position.y, targetCamY, 3.4, deltaSec);
      camera.position.z = dampScalar(camera.position.z, targetCamZ, 3.4, deltaSec);

      // Smooth FOV easing across Sanctuary / Bible / Songs / Live focus states
      const targetFov = isNarrow ? preset.fov + 4 : preset.fov;
      const nextFov = dampScalar(camera.fov, targetFov, 3.2, deltaSec);
      if (Math.abs(nextFov - camera.fov) > 0.01) {
        camera.fov = nextFov;
        camera.updateProjectionMatrix();
      }

      _targetLook.set(offsetX, offsetY, preset.lookAt[2]);
      currentLook.x = dampScalar(currentLook.x, _targetLook.x, 3.8, deltaSec);
      currentLook.y = dampScalar(currentLook.y, _targetLook.y, 3.8, deltaSec);
      currentLook.z = dampScalar(currentLook.z, _targetLook.z, 3.8, deltaSec);
      camera.lookAt(currentLook);

      // Root astrolabe parallax tilt + scroll elevation
      astrolabeRoot.rotation.y =
        dragYaw + choreo.sculptureYaw + Math.sin(elapsed * 0.16) * 0.06;
      astrolabeRoot.rotation.x =
        dragPitch + choreo.sculpturePitch + Math.sin(elapsed * 0.2) * 0.02;
      astrolabeRoot.position.y = dampScalar(
        astrolabeRoot.position.y,
        0.28 + choreo.sculptureOffsetY,
        3.8,
        deltaSec
      );

      // Gimbal 1 — Bible · 66 Spines (emissive focus/hover pulse)
      gimbal1Group.rotation.y =
        0.32 + ringAccum * preset.ringSpeeds.inner + choreo.ringTwist * 0.85;
      gimbal1Group.rotation.z = -0.24 + ringAccum * preset.ringSpeeds.inner * 0.28;
      const wantSpinePulse = focusKey === "bible" ? 1 : hovered ? 0.45 : 0;
      spinePulseMix = dampScalar(spinePulseMix, wantSpinePulse, 3.6, deltaSec);
      const breathWave = reduced ? 0.5 : 0.5 + 0.5 * Math.sin(elapsed * 2.1);
      otSpineMat.emissive.copy(_otBaseEmissive).lerp(_otPulseEmissive, spinePulseMix * (0.45 + 0.4 * breathWave));
      otSpineMat.emissiveIntensity = 0.3 + spinePulseMix * (0.42 + 0.24 * breathWave);
      ntSpineMat.emissive.copy(_ntBaseEmissive).lerp(_ntPulseEmissive, spinePulseMix * (0.45 + 0.4 * breathWave));
      ntSpineMat.emissiveIntensity = 0.36 + spinePulseMix * (0.46 + 0.28 * breathWave);

      // Gimbal 2 — Songs · Harmonic Resonance Ring
      gimbal2Group.rotation.x =
        -0.56 + ringAccum * preset.ringSpeeds.middle - choreo.ringTwist * 0.72;
      gimbal2Group.rotation.y = 0.62 - ringAccum * preset.ringSpeeds.middle * 0.4;
      const targetAmp = reduced ? 0.012 : focusKey === "songs" ? 0.052 : 0.024;
      resonanceAmp = dampScalar(resonanceAmp, targetAmp, 3.4, deltaSec);
      resonanceMat.uniforms.uTime.value = elapsed;
      resonanceMat.uniforms.uAmp.value = resonanceAmp;
      resonanceMat.uniforms.uGlow.value = focusKey === "songs" ? 0.96 : 0.68;

      for (let i = 0; i < HARMONIC_NODES; i++) {
        const a = (i / HARMONIC_NODES) * Math.PI * 2;
        const offset = computeHarmonicWaveOffset(a, elapsed, resonanceAmp);
        const r = GIMBAL_2_RADIUS + offset;
        _dummy.position.set(Math.cos(a) * r, Math.sin(a) * r, offset * 0.55);
        _dummy.rotation.set(0, 0, a);
        _dummy.scale.setScalar(i % 3 === 0 ? 1.2 : 0.8);
        _dummy.updateMatrix();
        harmonicBeadInst.setMatrixAt(i, _dummy.matrix);
      }
      harmonicBeadInst.instanceMatrix.needsUpdate = true;

      // Gimbal 3 — Live · 4 Cardinal Projection Apertures
      gimbal3Group.rotation.y =
        -0.24 + ringAccum * preset.ringSpeeds.outer + choreo.ringTwist * 0.52;
      gimbal3Group.rotation.z = 0.1 + ringAccum * preset.ringSpeeds.outer * 0.24;
      const targetBeamOpacity = focusKey === "live" ? 0.68 : 0.09;
      liveBeamOpacity = dampScalar(liveBeamOpacity, targetBeamOpacity, 3.2, deltaSec);
      apertureBeamMat.uniforms.uOpacity.value = liveBeamOpacity;
      apertureBeamMat.uniforms.uColor.value.lerp(
        focusKey === "live" ? _liveCyanBeam : _liveAmberBeam,
        1 - Math.exp(-3.0 * Math.min(deltaSec, 0.1))
      );
      liveApertureLensMat.emissiveIntensity = focusKey === "live" ? 2.1 : 0.88;

      // Centerpiece Open Bible Codex — gentle float & page-breath wing motion
      const floatY = Math.sin(elapsed * 1.05) * 0.06;
      const breathAngle = computeCodexBreathAngle(elapsed, reduced);
      codexGroup.position.y = 0.14 + floatY;
      codexGroup.rotation.y = 0.12 + Math.sin(elapsed * 0.4) * 0.1;
      leftWingGroup.rotation.y = -breathAngle;
      rightWingGroup.rotation.y = breathAngle;
      prismMesh.rotation.y = elapsed * 0.78;
      prismMesh.position.y = 0.8 + Math.sin(elapsed * 1.65) * 0.045;
      prismHaloSprite.position.y = 0.94 + floatY + Math.sin(elapsed * 1.65) * 0.045;
      const bloomPulse = 3.9 + Math.sin(elapsed * 1.25) * 0.26;
      coreBloomSprite.scale.set(bloomPulse, bloomPulse, 1);

      // Sparse drifting dust motes
      if (!reduced) {
        const moteAttr = moteGeo.attributes.position as THREE.BufferAttribute;
        for (let i = 0; i < moteCount; i++) {
          let my = moteAttr.getY(i) + deltaSec * moteSpeeds[i];
          if (my > 3.2) my = -3.0;
          moteAttr.setY(i, my);
        }
        moteAttr.needsUpdate = true;
        motes.rotation.y = elapsed * 0.025;
      }

      // Smooth accent lighting transitions per focus state
      const lerpRate = 1 - Math.exp(-3.2 * Math.min(deltaSec, 0.1));
      _color.set(preset.highlightHex);
      _accentColor.set(preset.accentHex);
      warmCoreLight.color.lerp(_color, lerpRate);
      coolRim.color.lerp(_accentColor, lerpRate);
    }

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      if (typeof gl.fenceSync !== "function") {
        frameId = window.setTimeout(cb, 80);
        return;
      }
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const state = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (state === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function tick() {
      if (disposed) return;
      const now = performance.now();
      const dt = Math.min((now - prevTime) / 1000, 0.08);
      prevTime = now;
      updateScene(dt);
      renderer.render(scene, camera);
      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    }

    updateScene(0.016);
    renderer.render(scene, camera);
    if (isSoftwareGl) {
      afterDraw(tick);
    } else {
      frameId = requestAnimationFrame(tick);
    }

    return () => {
      disposed = true;
      cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
      resizeObserver.disconnect();
      window.removeEventListener("pointerdown", onPointerDown);
      window.removeEventListener("pointermove", onPointerMove);
      window.removeEventListener("pointerup", onPointerUp);
      window.removeEventListener("pointercancel", onPointerUp);
      container.removeEventListener("pointerenter", onPointerEnter);
      container.removeEventListener("pointerleave", onPointerLeave);
      renderer.domElement.removeEventListener("webglcontextlost", onContextLost);
      renderer.domElement.removeEventListener("webglcontextrestored", onContextRestored);

      instancedMeshes.forEach((im) => im.dispose());
      geometries.forEach((g) => g.dispose());
      materials.forEach((m) => m.dispose());
      textures.forEach((t) => t.dispose());
      envTarget.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  if (webglFailed) {
    return (
      <div className="relative h-full w-full overflow-hidden bg-[#070B14]">
        <img
          src={fallbackStageImg}
          alt="Concentric brushed brass sanctuary rings suspended in deep midnight light"
          referrerPolicy="no-referrer"
          className="h-full w-full object-cover opacity-75"
        />
        <div
          aria-hidden="true"
          className="absolute inset-0 bg-gradient-to-r from-[#070B14]/94 via-[#070B14]/55 to-[#070B14]/30"
        />
      </div>
    );
  }

  return (
    <div
      ref={mountRef}
      data-testid="ark-sanctuary-3d-canvas"
      className="h-full w-full cursor-grab active:cursor-grabbing select-none touch-pan-y"
      aria-label="Interactive 3D Sanctuary Astrolabe and open Bible Codex with 66 orbiting scripture spines, harmonic songs ring, and 4 live projection apertures"
    />
  );
}
