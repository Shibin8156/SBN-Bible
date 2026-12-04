import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { RectAreaLightUniformsLib } from "three/addons/lights/RectAreaLightUniformsLib.js";
import {
  ArrowLeft,
  BookOpen,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronUp,
  Info,
  Layers,
  MapPin,
  RotateCw,
  Sun,
} from "lucide-react";
import type { Locale } from "../types/bible";
import { createProceduralTexturePack } from "../three/textures";
import { createSanctuaryMaterials } from "../three/materials";
import { getExhibitShadowHalfExtent } from "../three/geometry-helpers";
import {
  buildExhibitById,
  EXHIBIT_CATALOG,
  EXHIBIT_ORDER,
  type BuiltExhibit,
  type ExhibitId,
} from "../three/exhibits";

type LightingPreset = "daylight" | "candlelight" | "museum";
type CameraPreset = "overview" | "detail" | "top";

interface Props {
  locale: Locale;
  onExit: () => void;
  onOpenBibleRef: (bookSlug: string, chapter: number) => void;
}

// Pre-allocated scratch vectors at module scope (zero GC in 60fps loop)
const _camGoalPos = new THREE.Vector3();
const _camGoalTarget = new THREE.Vector3();
const _tmpVec = new THREE.Vector3();
const _pinWorld = new THREE.Vector3();
const _pinProj = new THREE.Vector3();
const _rayPointer = new THREE.Vector2();

const LIGHTING_PALETTES: Record<
  LightingPreset,
  {
    bgHex: number;
    fogDensity: number;
    keyColor: number;
    keyIntensity: number;
    skyColor: number;
    groundColor: number;
    hemiIntensity: number;
    exposure: number;
    labelEn: string;
    labelMl: string;
  }
> = {
  daylight: {
    bgHex: 0x161d2b,
    fogDensity: 0.016,
    keyColor: 0xfff0d6,
    keyIntensity: 1.95,
    skyColor: 0xa4c8f0,
    groundColor: 0x4b3a28,
    hemiIntensity: 0.78,
    exposure: 1.0,
    labelEn: "Day",
    labelMl: "പകൽ",
  },
  candlelight: {
    bgHex: 0x0d0b0a,
    fogDensity: 0.021,
    keyColor: 0xffb35c,
    keyIntensity: 1.72,
    skyColor: 0x5c4738,
    groundColor: 0x1a120b,
    hemiIntensity: 0.44,
    exposure: 1.0,
    labelEn: "Warm",
    labelMl: "തിരി",
  },
  museum: {
    bgHex: 0x10141c,
    fogDensity: 0.014,
    keyColor: 0xf6efe4,
    keyIntensity: 1.7,
    skyColor: 0x9db8dc,
    groundColor: 0x262930,
    hemiIntensity: 0.68,
    exposure: 1.02,
    labelEn: "Studio",
    labelMl: "സ്റ്റുഡിയോ",
  },
};

const CAMERA_LABELS: Record<CameraPreset, { en: string; ml: string }> = {
  overview: { en: "Front", ml: "മുന്നിൽ" },
  detail: { en: "Close", ml: "അടുത്ത്" },
  top: { en: "Top", ml: "മുകളിൽ" },
};

export function SacredSanctuary3DView({ locale, onExit, onOpenBibleRef }: Props) {
  const canvasMountRef = useRef<HTMLDivElement | null>(null);
  const pinElRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const scenePickerRef = useRef<HTMLDivElement | null>(null);

  const [exhibitId, setExhibitId] = useState<ExhibitId>("ark");
  const [sceneMenuOpen, setSceneMenuOpen] = useState<boolean>(false);
  const [selectedPartId, setSelectedPartId] = useState<string | null>(null);
  const [explodeRatio, setExplodeRatio] = useState<number>(0);
  const [lightingPreset, setLightingPreset] = useState<LightingPreset>("candlelight");
  const [cameraPreset, setCameraPreset] = useState<CameraPreset>("overview");
  const [autoRotate, setAutoRotate] = useState<boolean>(true);
  const [showPins, setShowPins] = useState<boolean>(true);
  const [showDetailsPanel, setShowDetailsPanel] = useState<boolean>(true);
  const [hudCollapsed, setHudCollapsed] = useState<boolean>(false);

  // Mutable ref bridge read by the WebGL loop so React updates never tear down the canvas
  const sceneStateRef = useRef({
    exhibitId: "ark" as ExhibitId,
    selectedPartId: null as string | null,
    targetExplode: 0,
    currentExplode: 0,
    lightingPreset: "candlelight" as LightingPreset,
    autoRotate: true,
    showPins: true,
    showDetailsPanel: true,
    hudCollapsed: false,
    camAnimating: false,
  });

  const actionsRef = useRef<{
    switchExhibit?: (id: ExhibitId) => void;
    applyLighting?: (preset: LightingPreset) => void;
    glideCamera?: (preset: CameraPreset) => void;
    focusPart?: (partId: string | null) => void;
  }>({});

  // Sync keyboard shortcuts: 'H' toggles HUD, 'Escape' closes menu -> clears part -> exits
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if (e.key === "h" || e.key === "H") {
        setSceneMenuOpen(false);
        setHudCollapsed((prev) => !prev);
      } else if (e.key === "Escape") {
        if (sceneMenuOpen) {
          setSceneMenuOpen(false);
        } else if (sceneStateRef.current.selectedPartId) {
          setSelectedPartId(null);
          actionsRef.current.focusPart?.(null);
        } else {
          onExit();
        }
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onExit, sceneMenuOpen]);

  // Close scene picker popover on outside pointer click
  useEffect(() => {
    if (!sceneMenuOpen) return;
    function handleOutside(e: PointerEvent) {
      if (scenePickerRef.current && !scenePickerRef.current.contains(e.target as Node)) {
        setSceneMenuOpen(false);
      }
    }
    window.addEventListener("pointerdown", handleOutside);
    return () => window.removeEventListener("pointerdown", handleOutside);
  }, [sceneMenuOpen]);

  useEffect(() => {
    sceneStateRef.current.targetExplode = explodeRatio;
  }, [explodeRatio]);

  useEffect(() => {
    sceneStateRef.current.autoRotate = autoRotate;
  }, [autoRotate]);

  useEffect(() => {
    sceneStateRef.current.showPins = showPins;
  }, [showPins]);

  useEffect(() => {
    sceneStateRef.current.showDetailsPanel = showDetailsPanel;
  }, [showDetailsPanel]);

  useEffect(() => {
    sceneStateRef.current.hudCollapsed = hudCollapsed;
  }, [hudCollapsed]);

  useEffect(() => {
    sceneStateRef.current.selectedPartId = selectedPartId;
  }, [selectedPartId]);

  useEffect(() => {
    sceneStateRef.current.exhibitId = exhibitId;
    setSelectedPartId(null);
    actionsRef.current.switchExhibit?.(exhibitId);
    actionsRef.current.glideCamera?.("overview");
  }, [exhibitId]);

  useEffect(() => {
    sceneStateRef.current.lightingPreset = lightingPreset;
    actionsRef.current.applyLighting?.(lightingPreset);
  }, [lightingPreset]);

  // Mount Three.js WebGL scene ONCE inside isolated ref container
  useEffect(() => {
    const mount = canvasMountRef.current;
    if (!mount) return;

    // 1. Software WebGL Guard
    const isSoftwareGl = (() => {
      const probe = document.createElement("canvas");
      const gl = probe.getContext("webgl2");
      if (!gl) return true;
      const ext = gl.getExtension("WEBGL_debug_renderer_info");
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
      const gpu = String(gl.getParameter(param));
      gl.getExtension("WEBGL_lose_context")?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    const initialPal = LIGHTING_PALETTES[sceneStateRef.current.lightingPreset];

    // 2. Renderer Setup (Three.js r160+)
    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: "high-performance",
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = initialPal.exposure;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.setSize(
      mount.clientWidth || window.innerWidth,
      mount.clientHeight || window.innerHeight
    );
    renderer.domElement.style.display = "block";
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    mount.appendChild(renderer.domElement);

    // 3. Scene, Environment Map (RoomEnvironment), Fog & Camera
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(initialPal.bgHex);
    const fog = new THREE.FogExp2(initialPal.bgHex, initialPal.fogDensity);
    scene.fog = fog;

    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTarget = pmremGenerator.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    pmremGenerator.dispose();

    const aspect =
      (mount.clientWidth || window.innerWidth) /
      Math.max(1, mount.clientHeight || window.innerHeight);
    const camera = new THREE.PerspectiveCamera(42, aspect, 0.1, 140);
    const initMeta = EXHIBIT_CATALOG[sceneStateRef.current.exhibitId];
    camera.position.set(...initMeta.cameraPos);

    // 4. OrbitControls
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(...initMeta.cameraTarget);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.06;
    controls.maxPolarAngle = Math.PI * 0.485;
    controls.minDistance = 1.25;
    controls.maxDistance = 26;
    controls.autoRotate = !isSoftwareGl && sceneStateRef.current.autoRotate;
    controls.autoRotateSpeed = 0.65;
    controls.update();

    controls.addEventListener("start", () => {
      sceneStateRef.current.camAnimating = false;
    });

    // 5. Studio 3-Point Warm/Cool Lighting + Adaptive Shadow Frustum + Flame Glow
    const keyLight = new THREE.DirectionalLight(initialPal.keyColor, initialPal.keyIntensity);
    keyLight.position.set(5.5, 9.5, 5.5);
    keyLight.castShadow = !isSoftwareGl;
    keyLight.shadow.mapSize.set(isSoftwareGl ? 1024 : 2048, isSoftwareGl ? 1024 : 2048);
    keyLight.shadow.camera.near = 0.5;
    keyLight.shadow.camera.far = 28;
    const applyShadowExtent = (id: ExhibitId) => {
      const d = getExhibitShadowHalfExtent(id);
      keyLight.shadow.camera.left = -d;
      keyLight.shadow.camera.right = d;
      keyLight.shadow.camera.top = d;
      keyLight.shadow.camera.bottom = -d;
      keyLight.shadow.camera.updateProjectionMatrix();
    };
    applyShadowExtent(sceneStateRef.current.exhibitId);
    keyLight.shadow.bias = -0.0004;
    keyLight.shadow.normalBias = 0.018;
    scene.add(keyLight);

    const hemiLight = new THREE.HemisphereLight(
      initialPal.skyColor,
      initialPal.groundColor,
      initialPal.hemiIntensity
    );
    scene.add(hemiLight);

    const rimLight = new THREE.DirectionalLight(0x94beff, 0.78);
    rimLight.position.set(-5.0, 4.5, -5.5);
    scene.add(rimLight);

    const fillBounceLight = new THREE.DirectionalLight(0xffe1b0, 0.34);
    fillBounceLight.position.set(-3.5, 1.8, 5.2);
    scene.add(fillBounceLight);

    const flameGlowLight = new THREE.PointLight(0xff9f3d, 0, 8.5, 1.6);
    flameGlowLight.position.set(0, 2.5, 0);
    scene.add(flameGlowLight);

    let softboxLight: THREE.RectAreaLight | null = null;
    if (!isSoftwareGl) {
      RectAreaLightUniformsLib.init();
      softboxLight = new THREE.RectAreaLight(0xffe6ba, 1.9, 5, 3);
      softboxLight.position.set(0, 5.2, 4.2);
      softboxLight.lookAt(0, 1.0, 0);
      scene.add(softboxLight);
    }

    // 6. Procedural Textures, PBR Materials & Grounded Sacred Courtyard Stage
    const texPack = createProceduralTexturePack(renderer.capabilities.getMaxAnisotropy());
    const mats = createSanctuaryMaterials(texPack, isSoftwareGl);

    const groundGeo = new THREE.CircleGeometry(52, 64);
    groundGeo.rotateX(-Math.PI / 2);
    const groundMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#2b2722"),
      map: texPack.stoneAlbedo,
      bumpMap: texPack.stoneBump,
      bumpScale: 0.018,
      roughness: 0.9,
      metalness: 0.04,
    });
    const groundMesh = new THREE.Mesh(groundGeo, groundMat);
    groundMesh.position.y = -0.14;
    groundMesh.receiveShadow = true;
    scene.add(groundMesh);

    // Subtle concentric bronze courtyard dial inlay framing the exhibit stage
    const stageRingGeo = new THREE.RingGeometry(7.25, 7.36, 72);
    stageRingGeo.rotateX(-Math.PI / 2);
    const stageRing = new THREE.Mesh(stageRingGeo, mats.hammeredBronze);
    stageRing.position.y = -0.132;
    scene.add(stageRing);

    // 7. Mount Initial Active Exhibit
    let activeExhibit: BuiltExhibit = buildExhibitById(sceneStateRef.current.exhibitId, mats);
    scene.add(activeExhibit.root);
    if (activeExhibit.animatedFlames.length > 0) {
      activeExhibit.animatedFlames[0].getWorldPosition(flameGlowLight.position);
      flameGlowLight.position.y += 0.28;
      flameGlowLight.intensity = 1.15;
    }

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

    function applyExplodeImmediate(exhibit: BuiltExhibit, factor: number) {
      for (const obj of exhibit.explodables) {
        const base = obj.userData.basePos as THREE.Vector3 | undefined;
        const offset = obj.userData.explodeOffset as THREE.Vector3 | undefined;
        if (!base || !offset) continue;
        _tmpVec.copy(offset).multiplyScalar(factor).add(base);
        obj.position.copy(_tmpVec);
      }
    }

    // 8. Raycasting Click Inspection on 3D Meshes
    const raycaster = new THREE.Raycaster();
    let downX = 0;
    let downY = 0;

    function onCanvasPointerDown(e: PointerEvent) {
      downX = e.clientX;
      downY = e.clientY;
    }

    function onCanvasPointerUp(e: PointerEvent) {
      const moved = Math.hypot(e.clientX - downX, e.clientY - downY);
      if (moved > 6) return;

      const rect = renderer.domElement.getBoundingClientRect();
      _rayPointer.x = ((e.clientX - rect.left) / rect.width) * 2 - 1;
      _rayPointer.y = -((e.clientY - rect.top) / rect.height) * 2 + 1;

      raycaster.setFromCamera(_rayPointer, camera);
      const hits = raycaster.intersectObjects(activeExhibit.root.children, true);
      for (const hit of hits) {
        const partId = hit.object.userData.partId as string | undefined;
        if (partId) {
          setSelectedPartId(partId);
          setShowDetailsPanel(true);
          actionsRef.current.focusPart?.(partId);
          return;
        }
      }
    }

    renderer.domElement.addEventListener("pointerdown", onCanvasPointerDown);
    renderer.domElement.addEventListener("pointerup", onCanvasPointerUp);

    // Expose actions for React HUD controls
    actionsRef.current.switchExhibit = (nextId: ExhibitId) => {
      scene.remove(activeExhibit.root);
      activeExhibit.dispose();
      activeExhibit = buildExhibitById(nextId, mats);
      scene.add(activeExhibit.root);
      applyShadowExtent(nextId);
      sceneStateRef.current.currentExplode = sceneStateRef.current.targetExplode;
      applyExplodeImmediate(activeExhibit, sceneStateRef.current.currentExplode);
      if (activeExhibit.animatedFlames.length > 0) {
        activeExhibit.root.updateMatrixWorld(true);
        activeExhibit.animatedFlames[0].getWorldPosition(flameGlowLight.position);
        flameGlowLight.position.y += 0.3;
        flameGlowLight.intensity = 1.15;
      } else {
        flameGlowLight.intensity = 0;
      }
    };

    actionsRef.current.applyLighting = (preset: LightingPreset) => {
      const pal = LIGHTING_PALETTES[preset];
      (scene.background as THREE.Color).setHex(pal.bgHex);
      fog.color.setHex(pal.bgHex);
      fog.density = pal.fogDensity;
      keyLight.color.setHex(pal.keyColor);
      keyLight.intensity = pal.keyIntensity;
      hemiLight.color.setHex(pal.skyColor);
      hemiLight.groundColor.setHex(pal.groundColor);
      hemiLight.intensity = pal.hemiIntensity;
      renderer.toneMappingExposure = pal.exposure;
    };

    actionsRef.current.glideCamera = (preset: CameraPreset) => {
      const meta = EXHIBIT_CATALOG[sceneStateRef.current.exhibitId];
      if (preset === "detail") {
        _camGoalPos.set(...meta.detailPos);
        _camGoalTarget.set(...meta.detailTarget);
      } else if (preset === "top") {
        _camGoalPos.set(...meta.topPos);
        _camGoalTarget.set(...meta.topTarget);
      } else {
        _camGoalPos.set(...meta.cameraPos);
        _camGoalTarget.set(...meta.cameraTarget);
      }
      sceneStateRef.current.camAnimating = true;
    };

    actionsRef.current.focusPart = (partId: string | null) => {
      if (!partId) {
        actionsRef.current.glideCamera?.("overview");
        return;
      }
      const targetRef = activeExhibit.partTargets.find((t) => t.partId === partId);
      if (!targetRef) return;
      activeExhibit.root.updateMatrixWorld(true);
      _camGoalTarget.copy(targetRef.anchorLocal);
      targetRef.object.localToWorld(_camGoalTarget);
      _camGoalPos.copy(_camGoalTarget).add(targetRef.focusOffset);
      sceneStateRef.current.camAnimating = true;
    };

    // 9. Responsive Resize Handler
    function handleResize() {
      if (!mount) return;
      const w = mount.clientWidth || window.innerWidth;
      const h = Math.max(1, mount.clientHeight || window.innerHeight);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    }
    const ro = new ResizeObserver(handleResize);
    ro.observe(mount);
    window.addEventListener("resize", handleResize);

    // 10. Animation Loop with Software-WebGL afterDraw Pacing & World-to-Screen Pin Projection
    let frameId = 0;
    let disposed = false;
    const clock = new THREE.Clock();

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync ? gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0) : null;
      gl.flush();
      const poll = () => {
        if (disposed) return;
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

    function updateProjectedPins() {
      const st = sceneStateRef.current;
      const visible = st.showPins && !st.hudCollapsed;
      const w = mount?.clientWidth || window.innerWidth;
      const h = mount?.clientHeight || window.innerHeight;
      const meta = EXHIBIT_CATALOG[st.exhibitId];
      const bottomSafe = st.showDetailsPanel ? 190 : 102;

      for (let i = 0; i < 6; i++) {
        const el = pinElRefs.current[i];
        if (!el) continue;
        const part = meta.parts[i];
        if (!visible || !part) {
          el.style.opacity = "0";
          el.style.pointerEvents = "none";
          continue;
        }
        const targetRef = activeExhibit.partTargets.find((t) => t.partId === part.id);
        if (!targetRef) {
          el.style.opacity = "0";
          el.style.pointerEvents = "none";
          continue;
        }
        _pinWorld.copy(targetRef.anchorLocal);
        targetRef.object.localToWorld(_pinWorld);
        _pinProj.copy(_pinWorld).project(camera);

        if (_pinProj.z > 1 || _pinProj.z < -1) {
          el.style.opacity = "0";
          el.style.pointerEvents = "none";
          continue;
        }

        const sx = (_pinProj.x * 0.5 + 0.5) * w;
        const sy = (-_pinProj.y * 0.5 + 0.5) * h;
        const inSafeBounds = sx > 24 && sx < w - 24 && sy > 76 && sy < h - bottomSafe;

        el.style.opacity = inSafeBounds ? "1" : "0";
        el.style.pointerEvents = inSafeBounds ? "auto" : "none";
        el.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) translate(-50%, -50%)`;
      }
    }

    function tick() {
      if (disposed) return;
      const dt = Math.min(0.05, Math.max(0.001, clock.getDelta()));
      const simDt = isSoftwareGl ? 0.35 : dt;
      const elapsed = clock.elapsedTime;
      const st = sceneStateRef.current;

      // Damped Exploded-View interpolation
      if (Math.abs(st.currentExplode - st.targetExplode) > 0.001) {
        st.currentExplode = THREE.MathUtils.damp(
          st.currentExplode,
          st.targetExplode,
          6.8,
          simDt
        );
        applyExplodeImmediate(activeExhibit, st.currentExplode);
      }

      // Damped Camera Preset / Part Focus transition
      if (st.camAnimating) {
        const alpha = 1 - Math.exp(-5.4 * simDt);
        camera.position.lerp(_camGoalPos, alpha);
        controls.target.lerp(_camGoalTarget, alpha);
        if (
          camera.position.distanceToSquared(_camGoalPos) < 0.0012 &&
          controls.target.distanceToSquared(_camGoalTarget) < 0.0012
        ) {
          camera.position.copy(_camGoalPos);
          controls.target.copy(_camGoalTarget);
          st.camAnimating = false;
        }
      }

      // Living flame flicker + warm glow light (Menorah / Brazen Altar / Solomon's Temple)
      if (activeExhibit.animatedFlames.length > 0) {
        for (const flame of activeExhibit.animatedFlames) {
          const ph = (flame.userData.phase as number) || 0;
          const sy = 1 + Math.sin(elapsed * 7.4 + ph) * 0.14 + Math.sin(elapsed * 13.1 + ph) * 0.05;
          const sx = 1 + Math.cos(elapsed * 5.8 + ph) * 0.06;
          flame.scale.set(sx, sy, sx);
          flame.rotation.z = Math.sin(elapsed * 4.6 + ph) * 0.05;
        }
        flameGlowLight.intensity = 1.05 + Math.sin(elapsed * 8.2) * 0.18;
      }

      // Organic ascending incense smoke wisps (Showbread & Incense Altar)
      if (activeExhibit.animatedSmoke.length > 0) {
        for (const wisp of activeExhibit.animatedSmoke) {
          const ph = (wisp.userData.phase as number) || 0;
          const cycle = (((elapsed * 0.36 + ph * 0.14) % 1) + 1) % 1;
          wisp.position.y = 0.08 + cycle * 1.02;
          wisp.position.x = Math.sin(elapsed * 1.3 + ph) * (0.03 + cycle * 0.06);
          wisp.position.z = Math.cos(elapsed * 1.05 + ph) * (0.03 + cycle * 0.06);
          const sc = (0.55 + cycle * 1.3) * (1 - Math.pow(cycle, 3) * 0.72);
          wisp.scale.set(sc * 1.15, sc * 0.85, sc * 1.15);
        }
      }

      controls.autoRotate =
        !isSoftwareGl && st.autoRotate && !st.camAnimating && !st.selectedPartId;
      controls.update();
      renderer.render(scene, camera);
      updateProjectedPins();

      if (isSoftwareGl) afterDraw(tick);
      else frameId = window.requestAnimationFrame(tick);
    }

    if (isSoftwareGl) {
      renderer.render(scene, camera);
      updateProjectedPins();
      afterDraw(tick);
    } else {
      frameId = window.requestAnimationFrame(tick);
    }

    return () => {
      disposed = true;
      window.cancelAnimationFrame(frameId);
      window.clearTimeout(frameId);
      window.removeEventListener("resize", handleResize);
      renderer.domElement.removeEventListener("pointerdown", onCanvasPointerDown);
      renderer.domElement.removeEventListener("pointerup", onCanvasPointerUp);
      ro.disconnect();
      controls.dispose();
      activeExhibit.dispose();
      groundGeo.dispose();
      groundMat.dispose();
      stageRingGeo.dispose();
      mats.dispose();
      texPack.dispose();
      envTarget.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === mount) {
        mount.removeChild(renderer.domElement);
      }
    };
  }, []);

  const meta = EXHIBIT_CATALOG[exhibitId];
  const currentIdx = EXHIBIT_ORDER.indexOf(exhibitId);
  const activePart = selectedPartId
    ? meta.parts.find((p) => p.id === selectedPartId) || null
    : null;

  function selectExhibit(nextId: ExhibitId) {
    setExhibitId(nextId);
    setCameraPreset("overview");
    setSelectedPartId(null);
    setSceneMenuOpen(false);
  }

  function stepExhibit(delta: number) {
    const nextIdx = (currentIdx + delta + EXHIBIT_ORDER.length) % EXHIBIT_ORDER.length;
    selectExhibit(EXHIBIT_ORDER[nextIdx]);
  }

  return (
    <div
      data-testid="sanctuary-3d-canvas"
      data-exhibit-id={exhibitId}
      className="fixed inset-0 z-50 bg-[#0b0e14] text-slate-100 overflow-hidden select-none"
      role="region"
      aria-label={locale === "ml" ? "3D ബൈബിൾ ശില്പശാല" : "3D Sacred Architecture Studio"}
    >
      {/* 1. Isolated Full-Bleed WebGL Canvas Container */}
      <div ref={canvasMountRef} className="absolute inset-0 cursor-grab active:cursor-grabbing" />

      {/* 1b. Static World-Projected Numbered Component Callout Pins */}
      <div className="pointer-events-none fixed inset-0 z-[5] overflow-hidden">
        {Array.from({ length: 6 }, (_, idx) => {
          const part = meta.parts[idx];
          const isSelected = part && selectedPartId === part.id;
          return (
            <button
              key={idx}
              ref={(el) => {
                pinElRefs.current[idx] = el;
              }}
              type="button"
              onClick={() => {
                if (!part) return;
                setSelectedPartId(part.id);
                setShowDetailsPanel(true);
                actionsRef.current.focusPart?.(part.id);
              }}
              title={part ? (locale === "ml" ? part.titleMl : part.titleEn) : undefined}
              className={`fixed top-0 left-0 flex items-center gap-1.5 rounded-full border px-2 py-0.5 text-[11px] font-bold transition-colors duration-200 cursor-pointer shadow-lg ${
                isSelected
                  ? "border-[#ffd97d] bg-[#d4af63] text-[#0c111b]"
                  : "border-[#d4af63]/65 bg-[#0c111b]/92 text-[#f3d485] hover:bg-[#1a2234]"
              }`}
              style={{ opacity: 0, pointerEvents: "none" }}
            >
              <span className="font-mono-tabular">{part ? part.number : ""}</span>
              {isSelected && part && (
                <span className="max-w-[140px] truncate pr-0.5 text-[10px]">
                  {locale === "ml" ? part.titleMl : part.titleEn}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* 2. Top 3-Zone Architectural Header (Solid/RGBA surfaces, zero backdrop-blur over WebGL) */}
      <div className="pointer-events-none absolute top-2.5 sm:top-3.5 left-2.5 sm:left-3.5 right-2.5 sm:right-3.5 z-20 flex items-start justify-between gap-1.5 sm:gap-2.5">
        {/* Top-Left: Back Action + Exhibit Spec */}
        <div className="pointer-events-auto flex items-center gap-2.5 rounded-xl border border-white/15 bg-[#0c111b]/92 px-1.5 sm:px-2.5 py-1.5 sm:py-2 shadow-[0_12px_30px_-10px_rgba(0,0,0,0.75)] min-w-0">
          <button
            type="button"
            onClick={onExit}
            aria-label={locale === "ml" ? "തിരികെ പോകുക" : "Back to reader"}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-white/14 bg-white/8 px-2 sm:px-2.5 text-xs font-medium text-white hover:bg-white/16 cursor-pointer transition-colors shrink-0"
          >
            <ArrowLeft className="h-3.5 w-3.5" aria-hidden="true" />
            <span className="hidden sm:inline">{locale === "ml" ? "തിരികെ" : "Back"}</span>
          </button>

          <div className="hidden md:block border-l border-white/14 pl-2.5 min-w-0">
            <h1 className="font-display text-sm font-bold text-white leading-tight truncate max-w-[230px]">
              {locale === "ml" ? meta.titleMl : meta.titleEn}
            </h1>
            <p className="font-mono-tabular text-[11px] text-[#e5be67] truncate max-w-[260px] mt-0.5">
              {locale === "ml" ? meta.refMl : meta.refEn} ·{" "}
              <span className="text-slate-300">
                {locale === "ml" ? meta.dimensionsMl : meta.dimensionsEn}
              </span>
            </p>
          </div>
        </div>

        {/* Top-Center: Compact Scene Stepper & 10-Scene Picker Popover */}
        <div ref={scenePickerRef} className="pointer-events-auto relative flex flex-col items-center min-w-0">
          <div className="flex items-center rounded-xl border border-white/16 bg-[#0c111b]/94 p-0.5 sm:p-1 shadow-[0_12px_30px_-10px_rgba(0,0,0,0.8)] max-w-full">
            <button
              type="button"
              onClick={() => stepExhibit(-1)}
              aria-label={locale === "ml" ? "മുമ്പത്തെ ദൃശ്യം" : "Previous 3D scene"}
              className="inline-flex h-8 w-7 sm:w-8 items-center justify-center rounded-lg text-slate-300 hover:bg-white/10 hover:text-white cursor-pointer transition-colors shrink-0"
            >
              <ChevronLeft className="h-4 w-4" aria-hidden="true" />
            </button>

            <button
              type="button"
              onClick={() => setSceneMenuOpen((o) => !o)}
              aria-expanded={sceneMenuOpen}
              className="inline-flex h-8 items-center gap-1.5 sm:gap-2 rounded-lg px-1.5 sm:px-2.5 text-xs font-medium text-white hover:bg-white/8 cursor-pointer transition-colors min-w-0"
            >
              <span className="font-mono-tabular rounded bg-[#d4af63]/20 px-1.5 py-0.5 text-[10px] sm:text-[11px] font-semibold text-[#ffd97d] shrink-0">
                {String(currentIdx + 1).padStart(2, "0")}/{EXHIBIT_ORDER.length}
              </span>
              <span className="max-w-[92px] sm:max-w-[190px] truncate font-semibold">
                {locale === "ml" ? meta.shortMl : meta.shortEn}
              </span>
              <ChevronDown
                className={`h-3.5 w-3.5 text-slate-400 shrink-0 transition-transform ${
                  sceneMenuOpen ? "rotate-180" : ""
                }`}
                aria-hidden="true"
              />
            </button>

            <button
              type="button"
              onClick={() => stepExhibit(1)}
              aria-label={locale === "ml" ? "അടുത്ത ദൃശ്യം" : "Next 3D scene"}
              className="inline-flex h-8 w-7 sm:w-8 items-center justify-center rounded-lg text-slate-300 hover:bg-white/10 hover:text-white cursor-pointer transition-colors shrink-0"
            >
              <ChevronRight className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>

          {sceneMenuOpen && (
            <div className="mt-2 w-[min(92vw,760px)] rounded-2xl border border-white/16 bg-[#0c111b]/96 p-2.5 shadow-[0_24px_54px_-12px_rgba(0,0,0,0.9)]">
              <div className="grid grid-cols-2 sm:grid-cols-5 gap-1.5">
                {EXHIBIT_ORDER.map((id, idx) => {
                  const item = EXHIBIT_CATALOG[id];
                  const active = exhibitId === id;
                  const shortRef = (locale === "ml" ? item.refMl : item.refEn).split("·")[0].trim();
                  return (
                    <button
                      key={id}
                      type="button"
                      onClick={() => selectExhibit(id)}
                      className={`flex flex-col items-start rounded-xl border px-2.5 py-2 text-left cursor-pointer transition-colors ${
                        active
                          ? "border-[#ffd97d] bg-[#d4af63]/18 text-white"
                          : "border-white/8 bg-white/4 text-slate-200 hover:border-white/18 hover:bg-white/10"
                      }`}
                    >
                      <div className="flex w-full items-center justify-between gap-1">
                        <span
                          className={`font-mono-tabular text-[10px] font-bold ${
                            active ? "text-[#ffd97d]" : "text-slate-400"
                          }`}
                        >
                          {String(idx + 1).padStart(2, "0")}
                        </span>
                        <span className="font-mono-tabular text-[10px] text-[#e5be67]/85 truncate">
                          {shortRef}
                        </span>
                      </div>
                      <span className="mt-1 text-xs font-semibold leading-snug line-clamp-1 w-full">
                        {locale === "ml" ? item.shortMl : item.shortEn}
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Top-Right: Scripture Chapter Link */}
        <button
          type="button"
          onClick={() => onOpenBibleRef(meta.bookSlug, meta.chapter)}
          className="pointer-events-auto inline-flex h-[40px] sm:h-[42px] items-center gap-1 sm:gap-1.5 rounded-xl border border-[#d4af63]/40 bg-[#0c111b]/92 px-2.5 sm:px-3 text-[11px] sm:text-xs font-medium text-[#f3d485] hover:bg-[#172032] shadow-[0_12px_30px_-10px_rgba(0,0,0,0.75)] cursor-pointer transition-colors shrink-0"
        >
          <BookOpen className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span className="whitespace-nowrap">
            {locale === "ml" ? "വേദഭാഗം" : meta.refEn.split("·")[0].split(":")[0].trim()}
          </span>
        </button>
      </div>

      {/* 3. Unified Collapsible Bottom Studio Console */}
      <div
        className={`fixed left-1/2 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-20 w-[min(820px,95vw)] -translate-x-1/2 transition-transform duration-300 ease-out ${
          hudCollapsed ? "translate-y-[calc(100%+18px)]" : "translate-y-0"
        }`}
      >
        {/* Top-attached Collapse / Expand Drawer Handle */}
        <div className="flex justify-center mb-1.5">
          <button
            type="button"
            onClick={() => setHudCollapsed((c) => !c)}
            className="inline-flex h-6 items-center gap-1 rounded-lg border border-white/15 bg-[#0e131e]/94 px-3 text-[11px] font-medium text-slate-300 hover:text-white cursor-pointer shadow-md"
          >
            {hudCollapsed ? (
              <>
                <ChevronUp className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{locale === "ml" ? "നിയന്ത്രണങ്ങൾ" : "Show HUD (H)"}</span>
              </>
            ) : (
              <>
                <ChevronDown className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{locale === "ml" ? "മറയ്ക്കുക" : "Hide HUD (H)"}</span>
              </>
            )}
          </button>
        </div>

        <div className="rounded-2xl border border-white/16 bg-[#0c111b]/94 px-3 sm:px-3.5 py-2 sm:py-2.5 shadow-[0_20px_50px_-12px_rgba(0,0,0,0.85)] space-y-2 sm:space-y-2.5">
          {/* Tier 1: Architectural & Biblical Details Strip */}
          {showDetailsPanel && (
            <div className="rounded-xl border border-white/10 bg-[#121927]/85 px-2.5 sm:px-3 py-2 space-y-1.5">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="min-w-0 flex items-baseline gap-2">
                  <span className="text-xs font-bold text-[#ffd97d] truncate">
                    {activePart
                      ? `${activePart.number}. ${locale === "ml" ? activePart.titleMl : activePart.titleEn}`
                      : locale === "ml"
                        ? meta.titleMl
                        : meta.titleEn}
                  </span>
                  <span className="hidden sm:inline font-mono-tabular text-[11px] text-slate-400 shrink-0">
                    ·{" "}
                    {activePart
                      ? locale === "ml"
                        ? activePart.specMl
                        : activePart.specEn
                      : locale === "ml"
                        ? meta.dimensionsMl
                        : meta.dimensionsEn}
                  </span>
                </div>

                {/* Uniform Numbered Inspection Chips (Zero Long Wrapping Text) */}
                <div className="flex flex-wrap items-center gap-1" role="group" aria-label="Inspect component">
                  <button
                    type="button"
                    onClick={() => {
                      setSelectedPartId(null);
                      setCameraPreset("overview");
                      actionsRef.current.focusPart?.(null);
                    }}
                    className={`h-6 rounded-md px-2 text-[11px] font-medium cursor-pointer transition-colors ${
                      !activePart
                        ? "bg-[#2563eb] text-white"
                        : "bg-white/8 text-slate-300 hover:bg-white/14 hover:text-white"
                    }`}
                  >
                    {locale === "ml" ? "എല്ലാം" : "All"}
                  </button>

                  {meta.parts.map((part) => {
                    const isActive = activePart?.id === part.id;
                    return (
                      <button
                        key={part.id}
                        type="button"
                        onClick={() => {
                          setSelectedPartId(part.id);
                          actionsRef.current.focusPart?.(part.id);
                        }}
                        title={locale === "ml" ? part.titleMl : part.titleEn}
                        aria-label={`${part.number}. ${locale === "ml" ? part.titleMl : part.titleEn}`}
                        className={`font-mono-tabular h-6 min-w-[24px] rounded-md px-1.5 text-[11px] font-semibold cursor-pointer transition-colors ${
                          isActive
                            ? "bg-[#d4af63] text-[#0c111b]"
                            : "bg-white/8 text-slate-200 hover:bg-white/14 hover:text-white"
                        }`}
                      >
                        {part.number}
                      </button>
                    );
                  })}
                </div>
              </div>

              <p className="text-xs text-slate-200 leading-relaxed">
                {activePart
                  ? locale === "ml"
                    ? activePart.descriptionMl
                    : activePart.descriptionEn
                  : locale === "ml"
                    ? meta.summaryMl
                    : meta.summaryEn}
              </p>
            </div>
          )}

          {/* Tier 2: Balanced Studio Controls */}
          <div className="flex flex-wrap items-center justify-between gap-2 sm:gap-2.5">
            {/* Group 1: Explode Slider */}
            <label className="flex items-center gap-2 text-xs font-medium text-slate-200">
              <Layers className="h-3.5 w-3.5 text-[#d4af63] shrink-0" aria-hidden="true" />
              <span className="whitespace-nowrap">
                {locale === "ml" ? "വേർതിരിക്കൽ" : "Explode"}
              </span>
              <input
                type="range"
                min={0}
                max={1}
                step={0.01}
                value={explodeRatio}
                onChange={(e) => setExplodeRatio(parseFloat(e.target.value))}
                className="w-20 sm:w-24 accent-[#d4af63] cursor-pointer"
              />
              <span className="font-mono-tabular w-8 text-right text-[11px] text-slate-400">
                {Math.round(explodeRatio * 100)}%
              </span>
            </label>

            {/* Group 2 + 3: Segmented Camera Angles & Studio Toggles */}
            <div className="flex flex-wrap items-center gap-1.5 sm:gap-2">
              <div
                className="inline-flex items-center rounded-lg border border-white/10 bg-white/5 p-0.5"
                role="group"
                aria-label="Camera angle"
              >
                {(["overview", "detail", "top"] as CameraPreset[]).map((cam) => {
                  const isActive = cameraPreset === cam && !selectedPartId;
                  return (
                    <button
                      key={cam}
                      type="button"
                      onClick={() => {
                        setSelectedPartId(null);
                        setCameraPreset(cam);
                        actionsRef.current.glideCamera?.(cam);
                      }}
                      className={`h-7 rounded-md px-2 sm:px-2.5 text-xs font-medium cursor-pointer transition-colors ${
                        isActive
                          ? "bg-[#2563eb] text-white"
                          : "text-slate-300 hover:text-white"
                      }`}
                    >
                      {locale === "ml" ? CAMERA_LABELS[cam].ml : CAMERA_LABELS[cam].en}
                    </button>
                  );
                })}
              </div>

              <div className="hidden sm:block h-4 w-px bg-white/12" aria-hidden="true" />

              <div className="flex flex-wrap items-center gap-1.5">
                <button
                  type="button"
                  onClick={() =>
                    setLightingPreset((prev) =>
                      prev === "candlelight"
                        ? "daylight"
                        : prev === "daylight"
                          ? "museum"
                          : "candlelight"
                    )
                  }
                  className="inline-flex h-7 items-center gap-1.5 rounded-lg border border-white/12 bg-white/7 px-2.5 text-xs font-medium text-amber-200 hover:bg-white/14 cursor-pointer transition-colors"
                  title={locale === "ml" ? "വെളിച്ചം മാറ്റുക" : "Switch lighting"}
                >
                  <Sun className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>
                    {locale === "ml"
                      ? LIGHTING_PALETTES[lightingPreset].labelMl
                      : LIGHTING_PALETTES[lightingPreset].labelEn}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={() => setShowPins((s) => !s)}
                  className={`inline-flex h-7 items-center gap-1 rounded-lg border px-2.5 text-xs font-medium cursor-pointer transition-colors ${
                    showPins
                      ? "border-[#d4af63]/40 bg-[#d4af63]/18 text-[#ffd97d]"
                      : "border-white/10 bg-white/5 text-slate-400 hover:text-slate-200"
                  }`}
                  title={locale === "ml" ? "3D പിന്നുകൾ" : "Toggle numbered 3D pins"}
                >
                  <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{locale === "ml" ? "പിൻ" : "Pins"}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setShowDetailsPanel((d) => !d)}
                  className={`inline-flex h-7 items-center gap-1 rounded-lg border px-2.5 text-xs font-medium cursor-pointer transition-colors ${
                    showDetailsPanel
                      ? "border-blue-400/40 bg-blue-500/18 text-blue-200"
                      : "border-white/10 bg-white/5 text-slate-400 hover:text-slate-200"
                  }`}
                  title={locale === "ml" ? "വിവരങ്ങൾ" : "Toggle scene notes"}
                >
                  <Info className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{locale === "ml" ? "വിവരം" : "Info"}</span>
                </button>

                <button
                  type="button"
                  onClick={() => setAutoRotate((a) => !a)}
                  className={`inline-flex h-7 items-center gap-1 rounded-lg border px-2.5 text-xs font-medium cursor-pointer transition-colors ${
                    autoRotate
                      ? "border-emerald-400/35 bg-emerald-500/18 text-emerald-300"
                      : "border-white/10 bg-white/5 text-slate-400 hover:text-slate-200"
                  }`}
                  title={locale === "ml" ? "ചുറ്റുക" : "Toggle auto-orbit"}
                >
                  <RotateCw className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{locale === "ml" ? "ചുറ്റുക" : "Orbit"}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
