import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import {
  Clock,
  Coins,
  Droplets,
  Eye,
  EyeOff,
  RotateCcw,
  RotateCw,
  Ruler,
  Scale,
} from "lucide-react";
import type { Locale } from "../types/bible";
import type { Measure3DDomain } from "../lib/measures-ai";
import {
  createMeasureSceneBuilder,
  type BuiltMeasureScene,
} from "../three/measure-scenes";

interface Props {
  locale: Locale;
  domain: Measure3DDomain;
  onSelectDomain?: (domain: Measure3DDomain) => void;
  unitId: string;
  metricValue: number;
  labelEn: string;
  labelMl: string;
  subtitleEn: string;
  subtitleMl: string;
  heightClass?: string;
}

const DOMAIN_ITEMS: Array<{
  id: Measure3DDomain;
  en: string;
  ml: string;
  Icon: typeof Ruler;
}> = [
  { id: "length", en: "Cubit 3D", ml: "മുഴം", Icon: Ruler },
  { id: "weight", en: "Scale 3D", ml: "തുലാസ്", Icon: Scale },
  { id: "currency", en: "Coins 3D", ml: "നാണയം", Icon: Coins },
  { id: "volume", en: "Jars 3D", ml: "ഭരണി", Icon: Droplets },
  { id: "time", en: "Sundial 3D", ml: "ഘടികാരം", Icon: Clock },
];

export function Measure3DStage({
  locale,
  domain,
  onSelectDomain,
  unitId,
  metricValue,
  labelEn,
  labelMl,
  subtitleEn,
  subtitleMl,
  heightClass = "h-[330px] sm:h-[380px]",
}: Props) {
  const mountRef = useRef<HTMLDivElement | null>(null);

  const [webglUnavailable, setWebglUnavailable] = useState(false);
  const [autoRotate, setAutoRotate] = useState(false);
  const [controlsCollapsed, setControlsCollapsed] = useState(false);
  const [timeHour, setTimeHour] = useState<number>(6);

  const effectiveMetric = domain === "time" ? timeHour : metricValue;

  const stateRef = useRef({
    domain,
    unitId,
    metricValue: effectiveMetric,
    autoRotate,
  });

  const actionsRef = useRef<{
    switchDomain?: (d: Measure3DDomain) => void;
    resetView?: () => void;
    wakeLoop?: () => void;
  }>({});

  useEffect(() => {
    stateRef.current.unitId = unitId;
    stateRef.current.metricValue = domain === "time" ? timeHour : metricValue;
    actionsRef.current.wakeLoop?.();
  }, [unitId, metricValue, timeHour, domain]);

  useEffect(() => {
    stateRef.current.autoRotate = autoRotate;
    actionsRef.current.wakeLoop?.();
  }, [autoRotate]);

  useEffect(() => {
    stateRef.current.domain = domain;
    actionsRef.current.switchDomain?.(domain);
  }, [domain]);

  useEffect(() => {
    const mount = mountRef.current;
    if (!mount) return;

    // 1. Safe WebGL & Software-GL capability probe
    const probeResult = (() => {
      try {
        const probe = document.createElement("canvas");
        const gl =
          probe.getContext("webgl2", { failIfMajorPerformanceCaveat: false }) ||
          probe.getContext("webgl");
        if (!gl) return { supported: false, isSoftwareGl: true };
        const ext = gl.getExtension("WEBGL_debug_renderer_info");
        const param = ext ? ext.UNMASKED_RENDERER_WEBGL : gl.RENDERER;
        const gpu = String(gl.getParameter(param) || "");
        gl.getExtension("WEBGL_lose_context")?.loseContext();
        return {
          supported: true,
          isSoftwareGl: /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu),
        };
      } catch {
        return { supported: false, isSoftwareGl: true };
      }
    })();

    if (!probeResult.supported) {
      setWebglUnavailable(true);
      return;
    }

    const isSoftwareGl = probeResult.isSoftwareGl;
    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: !isSoftwareGl,
        powerPreference: "high-performance",
      });
    } catch {
      setWebglUnavailable(true);
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.12;
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;

    const initW = mount.clientWidth || 640;
    const initH = mount.clientHeight || 360;
    renderer.setSize(initW, initH);
    renderer.domElement.style.display = "block";
    renderer.domElement.style.width = "100%";
    renderer.domElement.style.height = "100%";
    renderer.domElement.setAttribute("data-testid", "measure-3d-canvas");
    mount.appendChild(renderer.domElement);

    // 2. Scene, RoomEnvironment IBL, Camera & 3-Point Warm Studio Lighting
    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x161310);

    const pmrem = new THREE.PMREMGenerator(renderer);
    const envTarget = pmrem.fromScene(new RoomEnvironment(), 0.04);
    scene.environment = envTarget.texture;
    pmrem.dispose();

    const camera = new THREE.PerspectiveCamera(40, initW / initH, 0.1, 40);
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.07;
    controls.enablePan = false;
    controls.minDistance = 2.1;
    controls.maxDistance = 6.2;
    controls.maxPolarAngle = Math.PI * 0.485;
    controls.minPolarAngle = 0.25;
    controls.autoRotateSpeed = 1.25;

    const hemi = new THREE.HemisphereLight(0xf6e6cb, 0x3b2f24, 0.72);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xfff0d4, 2.25);
    keyLight.position.set(3.4, 5.2, 3.8);
    if (!isSoftwareGl) {
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.camera.near = 0.5;
      keyLight.shadow.camera.far = 16;
      keyLight.shadow.camera.left = -3.2;
      keyLight.shadow.camera.right = 3.2;
      keyLight.shadow.camera.top = 3.2;
      keyLight.shadow.camera.bottom = -3.2;
      keyLight.shadow.bias = -0.0005;
    }
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0xaac8eb, 0.85);
    rimLight.position.set(-4.2, 2.4, -3.5);
    scene.add(rimLight);

    // Subtle dark museum studio pedestal horizon floor
    const studioFloorGeo = new THREE.CircleGeometry(9, 48);
    const studioFloorMat = new THREE.MeshStandardMaterial({
      color: new THREE.Color("#1d1915"),
      roughness: 0.92,
      metalness: 0.05,
    });
    const studioFloor = new THREE.Mesh(studioFloorGeo, studioFloorMat);
    studioFloor.rotation.x = -Math.PI / 2;
    studioFloor.position.y = -0.32;
    studioFloor.receiveShadow = true;
    scene.add(studioFloor);

    // 3. Scene Builder & Active Exhibit Management
    const maxAniso = isSoftwareGl ? 1 : Math.min(8, renderer.capabilities.getMaxAnisotropy());
    const builder = createMeasureSceneBuilder(isSoftwareGl, maxAniso);
    let activeScene: BuiltMeasureScene | null = null;

    function loadDomain(d: Measure3DDomain) {
      if (activeScene) {
        scene.remove(activeScene.root);
        activeScene.dispose();
        activeScene = null;
      }
      const next = builder.build(d);
      activeScene = next;
      scene.add(next.root);

      camera.position.copy(next.cameraPos);
      controls.target.copy(next.cameraTarget);
      controls.update();

      // Apply immediate dynamic state so first drawn frame matches current unit
      next.updateDynamic(
        {
          metricValue: stateRef.current.metricValue,
          unitId: stateRef.current.unitId,
          isRoyal: stateRef.current.unitId === "royal-cubit",
        },
        0.5
      );
      requestRender(4);
    }

    // 4. Coalesced On-Demand + Damped Animation Scheduler
    let rafId = 0;
    let disposed = false;
    let settleFrames = 0;
    let lastTime = performance.now();

    function drawLoop(now: number) {
      rafId = 0;
      if (disposed) return;

      const dt = Math.min(0.05, Math.max(0.001, (now - lastTime) / 1000));
      lastTime = now;

      let stillNeedsFrames = false;
      if (activeScene) {
        const dynamicMoving = activeScene.updateDynamic(
          {
            metricValue: stateRef.current.metricValue,
            unitId: stateRef.current.unitId,
            isRoyal: stateRef.current.unitId === "royal-cubit",
          },
          dt
        );
        if (dynamicMoving) stillNeedsFrames = true;
      }

      controls.autoRotate = stateRef.current.autoRotate;
      const controlsMoved = controls.update();
      if (controlsMoved || stateRef.current.autoRotate) {
        stillNeedsFrames = true;
      }

      renderer.render(scene, camera);

      if (settleFrames > 0 || stillNeedsFrames) {
        settleFrames = Math.max(0, settleFrames - 1);
        if (!isSoftwareGl || stillNeedsFrames || settleFrames > 0) {
          rafId = requestAnimationFrame(drawLoop);
        }
      }
    }

    function requestRender(extraFrames = 2) {
      if (disposed) return;
      settleFrames = Math.max(settleFrames, extraFrames);
      if (!rafId) {
        lastTime = performance.now();
        rafId = requestAnimationFrame(drawLoop);
      }
    }

    actionsRef.current.switchDomain = (d) => loadDomain(d);
    actionsRef.current.wakeLoop = () => requestRender(8);
    actionsRef.current.resetView = () => {
      if (activeScene) {
        camera.position.copy(activeScene.cameraPos);
        controls.target.copy(activeScene.cameraTarget);
        controls.update();
        requestRender(4);
      }
    };

    const handleControlChange = () => requestRender(3);
    controls.addEventListener("change", handleControlChange);

    const resizeObserver = new ResizeObserver((entries) => {
      const entry = entries[0];
      if (!entry || disposed) return;
      const w = Math.max(240, Math.floor(entry.contentRect.width));
      const h = Math.max(200, Math.floor(entry.contentRect.height));
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      requestRender(2);
    });
    resizeObserver.observe(mount);

    // Load initial exhibit cleanly
    loadDomain(stateRef.current.domain);

    return () => {
      disposed = true;
      if (rafId) cancelAnimationFrame(rafId);
      resizeObserver.disconnect();
      controls.removeEventListener("change", handleControlChange);
      controls.dispose();
      if (activeScene) {
        scene.remove(activeScene.root);
        activeScene.dispose();
      }
      builder.dispose();
      studioFloorGeo.dispose();
      studioFloorMat.dispose();
      envTarget.dispose();
      renderer.dispose();
      if (renderer.domElement.parentNode === mount) {
        mount.removeChild(renderer.domElement);
      }
    };
  }, []);

  if (webglUnavailable) {
    return (
      <div
        className={`rounded-2xl border border-[#1b1815]/12 dark:border-white/12 bg-[#161310] text-[#f4efe6] p-6 flex flex-col items-center justify-center text-center gap-2 ${heightClass}`}
      >
        <p className="font-display text-lg font-semibold">
          {locale === "ml" ? labelMl : labelEn}
        </p>
        <p className="text-xs text-[#b7ada0] max-w-md">
          {locale === "ml"
            ? "ഈ ഉപകരണത്തിൽ 3D ദൃശ്യം ലഭ്യമല്ല — മുകളിലുള്ള 2D മ്യൂസിയം ചിത്രവും സ്കെയിലുകളും ഉപയോഗിക്കാം."
            : "Interactive 3D view is unavailable on this browser context—switch to the Pictorial Plate above for the full visual study."}
        </p>
      </div>
    );
  }

  return (
    <div
      data-testid="measure-3d-stage"
      className={`relative overflow-hidden rounded-2xl border border-[#1b1815]/15 dark:border-white/15 bg-[#161310] select-none ${heightClass}`}
    >
      {/* Isolated WebGL Mount Container (never mutated directly by React JSX children) */}
      <div
        ref={mountRef}
        className="w-full h-full cursor-grab active:cursor-grabbing"
        aria-label={`Interactive 3D exhibit for ${labelEn}`}
      />

      {/* Clean Top-Left Corner Caption Strip (solid warm espresso fill, ZERO backdrop-blur!) */}
      <div className="pointer-events-none absolute top-2.5 left-2.5 sm:top-3 sm:left-3 max-w-[68%] sm:max-w-[75%] rounded-xl border border-[#d4b47b]/25 bg-[#161310]/90 px-3 py-1.5 sm:px-3.5 sm:py-2 text-[#f4efe6] shadow-md">
        <p className="text-[9.5px] sm:text-[10px] font-semibold uppercase tracking-[0.12em] text-[#d4b47b] truncate">
          {locale === "ml" ? "3D സംവേദനാത്മക മാതൃക · കറക്കി നോക്കൂ" : "Interactive 3D Studio · Drag to Orbit"}
        </p>
        <h4 className="font-display text-xs sm:text-base font-semibold leading-tight mt-0.5 truncate">
          {locale === "ml" ? labelMl : labelEn}
        </h4>
        <p className="text-[10px] sm:text-[11px] text-[#c7bdb0] leading-snug mt-0.5 line-clamp-1 sm:line-clamp-none">
          {locale === "ml" ? subtitleMl : subtitleEn}
        </p>
      </div>

      {/* Collapsible Compact Dock Toggle on Top-Right */}
      <button
        type="button"
        onClick={() => setControlsCollapsed((p) => !p)}
        title={controlsCollapsed ? "Show 3D controls" : "Hide 3D controls"}
        className="absolute top-3 right-3 inline-flex items-center gap-1 rounded-lg border border-white/15 bg-[#161310]/90 px-2.5 py-1.5 text-[11px] font-semibold text-[#f4efe6] hover:border-[#d4b47b] cursor-pointer transition-colors"
      >
        {controlsCollapsed ? <Eye className="h-3.5 w-3.5" /> : <EyeOff className="h-3.5 w-3.5" />}
        <span className="hidden sm:inline">
          {controlsCollapsed
            ? locale === "ml"
              ? "നിയന്ത്രണം"
              : "Controls"
            : locale === "ml"
              ? "മറയ്ക്കുക"
              : "Clean View"}
        </span>
      </button>

      {/* Unobstructed Bottom Dock Bar inside Canvas Viewport (ZERO backdrop-blur!) */}
      {!controlsCollapsed && (
        <div className="absolute inset-x-3 bottom-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-white/12 bg-[#161310]/92 px-3 py-2 text-xs text-[#f4efe6] shadow-lg">
          {/* Scene Domain Switcher */}
          <div className="flex flex-nowrap sm:flex-wrap items-center gap-1 overflow-x-auto no-scrollbar">
            {DOMAIN_ITEMS.map(({ id, en, ml, Icon }) => {
              const active = domain === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => onSelectDomain?.(id)}
                  className={`inline-flex items-center gap-1 rounded-lg px-2 py-1 text-[11px] font-semibold whitespace-nowrap cursor-pointer transition-colors ${
                    active
                      ? "bg-[#d4b47b] text-[#1b1815]"
                      : "bg-white/[0.06] text-[#d6cec2] hover:bg-white/[0.12]"
                  }`}
                >
                  <Icon className="h-3 w-3 shrink-0" />
                  <span>{locale === "ml" ? ml : en}</span>
                </button>
              );
            })}
          </div>

          {/* Contextual Interactive Slider & Camera Controls */}
          <div className="flex items-center gap-2 ml-auto">
            {domain === "time" && (
              <div className="flex items-center gap-2 pr-1">
                <label
                  htmlFor="sundial-3d-hour"
                  className="font-mono-tabular text-[11px] font-semibold text-[#d4b47b] whitespace-nowrap"
                >
                  {locale === "ml" ? `${timeHour}-ാം മണിക്കൂർ` : `${timeHour}th hr`}
                </label>
                <input
                  id="sundial-3d-hour"
                  type="range"
                  min={1}
                  max={11}
                  step={1}
                  value={timeHour}
                  onChange={(e) => setTimeHour(Number(e.target.value))}
                  className="w-20 sm:w-28 accent-[#d4b47b] cursor-pointer"
                />
              </div>
            )}

            <button
              type="button"
              onClick={() => setAutoRotate((r) => !r)}
              className={`inline-flex items-center gap-1 rounded-lg border px-2 py-1 text-[11px] font-semibold cursor-pointer transition-colors ${
                autoRotate
                  ? "border-[#d4b47b] bg-[#d4b47b]/20 text-[#f6e3ba]"
                  : "border-white/15 bg-white/[0.05] text-[#d6cec2] hover:border-white/30"
              }`}
            >
              <RotateCw className="h-3 w-3" />
              <span>{locale === "ml" ? "കറങ്ങുക" : "Spin"}</span>
            </button>

            <button
              type="button"
              onClick={() => actionsRef.current.resetView?.()}
              className="inline-flex items-center gap-1 rounded-lg border border-white/15 bg-white/[0.05] px-2 py-1 text-[11px] font-semibold text-[#d6cec2] hover:border-white/30 cursor-pointer transition-colors"
              title={locale === "ml" ? "ക്യാമറ പുനഃസജ്ജമാക്കുക" : "Reset 3D camera angle"}
            >
              <RotateCcw className="h-3 w-3" />
              <span className="hidden sm:inline">{locale === "ml" ? "പുനഃസ്ഥാപിക്കുക" : "Reset"}</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
