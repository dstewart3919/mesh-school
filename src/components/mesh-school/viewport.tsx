// @ts-nocheck — three 0.187 ships without TypeScript declarations.
import { useEffect, useRef, useState } from "react";
import type { RefObject } from "react";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/addons/geometries/RoundedBoxGeometry.js";
import { EffectComposer } from "three/addons/postprocessing/EffectComposer.js";
import { OutputPass } from "three/addons/postprocessing/OutputPass.js";
import { RenderPass } from "three/addons/postprocessing/RenderPass.js";
import { ShaderPass } from "three/addons/postprocessing/ShaderPass.js";
import { TexturePass } from "three/addons/postprocessing/TexturePass.js";
import { UnrealBloomPass } from "three/addons/postprocessing/UnrealBloomPass.js";
import { Minus, Plus } from "lucide-react";
import { EMISSIVE_SHADERS, SHADER_INDEX, isSoftShader, usesBlend } from "@/lib/mesh-school/catalog";
import {
  OBJECT_FRAG,
  OBJECT_VERT,
  POINT_FRAG,
  POINT_VERT,
  RIBBON_FRAG,
  RIBBON_VERT,
  SKY_FRAG,
  SKY_VERT,
} from "@/lib/mesh-school/shaders";
import { ensureTangents } from "@/lib/mesh-school/tangents";
import { matcapCanvas } from "@/lib/mesh-school/textures";
import type { Live, MapSet, MeshStats, Settings, ShapeId } from "@/lib/mesh-school/types";
import { INITIAL_LIVE } from "@/lib/mesh-school/types";

function hueRgb(hue: number): [number, number, number] {
  const h = ((hue % 1) + 1) % 1;
  const i = Math.floor(h * 6);
  const f = h * 6 - i;
  if (i === 0) return [1, f, 0];
  if (i === 1) return [1 - f, 1, 0];
  if (i === 2) return [0, 1, f];
  if (i === 3) return [0, 1 - f, 1];
  if (i === 4) return [f, 0, 1];
  return [1, 0, 1 - f];
}

type Props = {
  settingsRef: RefObject<Settings>;
  liveRef: RefObject<Live>;
  mapsRef: RefObject<MapSet | null>;
  onStats: (stats: MeshStats) => void;
  onCubeFaces: (faces: HTMLCanvasElement[]) => void;
  dragMode: Settings["dragMode"];
};

type Uniforms = {
  uColor: { value: THREE.Texture | null };
  uNormal: { value: THREE.Texture | null };
  uSpec: { value: THREE.Texture | null };
  uMatcap: { value: THREE.Texture | null };
  uBloom: { value: THREE.Texture | null };
  uReflect: { value: THREE.Texture | null };
  uEnv: { value: THREE.CubeTexture | null };
  uUseColor: { value: number };
  uUseNormal: { value: number };
  uUseSpec: { value: number };
  uUseReflect: { value: number };
  uBloomColor: { value: THREE.Vector3 };
  uMode: { value: number };
  uOpacity: { value: number };
  uAmbient: { value: number };
  uLamp: { value: number };
  uIor: { value: number };
  uTime: { value: number };
  uFlip: { value: number };
  uWire: { value: number };
  uMaskPass: { value: number };
  uMaskScale: { value: number };
  uLightPos: { value: THREE.Vector3 };
};

function makeUniforms(flip: number): Uniforms {
  return {
    uColor: { value: null },
    uNormal: { value: null },
    uSpec: { value: null },
    uMatcap: { value: null },
    uBloom: { value: null },
    uReflect: { value: null },
    uEnv: { value: null },
    uUseColor: { value: 1 },
    uUseNormal: { value: 1 },
    uUseSpec: { value: 1 },
    uUseReflect: { value: 1 },
    uBloomColor: { value: new THREE.Vector3(1, 0.42, 0.08) },
    uMode: { value: 0 },
    uOpacity: { value: 1 },
    uAmbient: { value: 0.32 },
    uLamp: { value: 1.7 },
    uIor: { value: 1.45 },
    uTime: { value: 0 },
    uFlip: { value: flip },
    uWire: { value: 0 },
    uMaskPass: { value: 0 },
    uMaskScale: { value: 2 },
    uLightPos: { value: new THREE.Vector3(2.4, 2.2, 2.2) },
  };
}

function asUniforms(u: Uniforms) {
  return u as unknown as { [key: string]: THREE.IUniform };
}

function makeShape(shape: ShapeId) {
  if (shape === "cube") {
    return {
      geo: ensureTangents(new RoundedBoxGeometry(1.82, 1.82, 1.82, 16, 0.16)),
      detail: "Rounded cube · 33 divisions a side",
    };
  }
  if (shape === "torus") {
    return {
      geo: ensureTangents(new THREE.TorusGeometry(1.05, 0.38, 72, 180)),
      detail: "Torus · 72 × 180",
    };
  }
  if (shape === "plane") {
    return {
      geo: ensureTangents(new THREE.PlaneGeometry(2.35, 2.35, 128, 128)),
      detail: "Plane · 128 × 128",
    };
  }
  return {
    geo: ensureTangents(new THREE.SphereGeometry(1.15, 128, 96)),
    detail: "Sphere · 128 × 96",
  };
}

function statsFor(geo: THREE.BufferGeometry, detail: string): MeshStats {
  const triangles = geo.index ? geo.index.count / 3 : geo.attributes.position.count / 3;
  return { triangles, vertices: geo.attributes.position.count, detail };
}

function canvasTexture(source: HTMLCanvasElement, colorSpace: THREE.ColorSpace) {
  const tex = new THREE.CanvasTexture(source);
  tex.colorSpace = colorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.anisotropy = 8;
  tex.needsUpdate = true;
  return tex;
}

const MIN_R = 2.35;
const MAX_R = 10;

export function Viewport({ settingsRef, liveRef, mapsRef, onStats, onCubeFaces, dragMode }: Props) {
  const wrapRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const onStatsRef = useRef(onStats);
  const onCubeRef = useRef(onCubeFaces);
  onStatsRef.current = onStats;
  onCubeRef.current = onCubeFaces;
  const [ready, setReady] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    const wrap = wrapRef.current;
    const live = liveRef.current;
    if (!canvas || !wrap || !live) return;

    let renderer: THREE.WebGLRenderer;
    try {
      renderer = new THREE.WebGLRenderer({
        canvas,
        antialias: true,
        alpha: false,
        powerPreference: "high-performance",
      });
    } catch {
      setError("This browser could not start the 3D view.");
      return;
    }

    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setClearColor(0x10141a, 1);
    const dpr = Math.min(window.devicePixelRatio || 1, 1.6);
    renderer.setPixelRatio(dpr);

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x10141a);
    const camera = new THREE.PerspectiveCamera(36, 1, 0.08, 90);

    const frontU = makeUniforms(0);
    const backU = makeUniforms(1);
    const frontMat = new THREE.ShaderMaterial({
      uniforms: asUniforms(frontU),
      vertexShader: OBJECT_VERT,
      fragmentShader: OBJECT_FRAG,
      side: THREE.FrontSide,
    });
    const backMat = new THREE.ShaderMaterial({
      uniforms: asUniforms(backU),
      vertexShader: OBJECT_VERT,
      fragmentShader: OBJECT_FRAG,
      side: THREE.BackSide,
    });

    let built = makeShape("sphere");
    const group = new THREE.Group();
    const frontMesh = new THREE.Mesh(built.geo, frontMat);
    const backMesh = new THREE.Mesh(built.geo, backMat);
    backMesh.visible = false;
    group.add(backMesh, frontMesh);
    group.quaternion.set(live.qx, live.qy, live.qz, live.qw);
    scene.add(group);

    const skyU = { uTime: { value: 0 } };
    const sky = new THREE.Mesh(
      new THREE.SphereGeometry(42, 40, 28),
      new THREE.ShaderMaterial({
        uniforms: skyU,
        vertexShader: SKY_VERT,
        fragmentShader: SKY_FRAG,
        side: THREE.BackSide,
        depthWrite: false,
      }),
    );
    sky.frustumCulled = false;
    sky.renderOrder = -2;
    scene.add(sky);

    const envScene = new THREE.Scene();
    const envSky = sky.clone();
    envSky.frustumCulled = false;
    const envBulbMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.4, 1.55, 0.62) });
    const envBulb = new THREE.Mesh(new THREE.SphereGeometry(0.36, 16, 12), envBulbMat);
    envScene.add(envSky, envBulb);
    const cubeTarget = new THREE.WebGLCubeRenderTarget(128, {
      type: THREE.UnsignedByteType,
      generateMipmaps: false,
      minFilter: THREE.LinearFilter,
      magFilter: THREE.LinearFilter,
      colorSpace: THREE.LinearSRGBColorSpace,
    });
    const cubeCamera = new THREE.CubeCamera(0.1, 80, cubeTarget);
    frontU.uEnv.value = cubeTarget.texture;
    backU.uEnv.value = cubeTarget.texture;
    const faceSize = 64;
    const faceBuf = new Uint8Array(128 * 128 * 4);
    const faceCanvas = Array.from({ length: 6 }, () => {
      const face = document.createElement("canvas");
      face.width = faceSize;
      face.height = faceSize;
      return face;
    });
    onCubeRef.current(faceCanvas);
    let faceTick = 0;

    const matcapTex = canvasTexture(matcapCanvas(), THREE.SRGBColorSpace);
    matcapTex.wrapS = THREE.ClampToEdgeWrapping;
    matcapTex.wrapT = THREE.ClampToEdgeWrapping;
    frontU.uMatcap.value = matcapTex;
    backU.uMatcap.value = matcapTex;

    const bulbMat = new THREE.MeshBasicMaterial({ color: new THREE.Color(3.1, 2.0, 1.1) });
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.085, 20, 14), bulbMat);
    const haloMat = new THREE.MeshBasicMaterial({
      color: new THREE.Color(1.15, 0.68, 0.26),
      transparent: true,
      opacity: 0.32,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const halo = new THREE.Mesh(new THREE.SphereGeometry(0.22, 18, 12), haloMat);
    halo.renderOrder = 6;
    scene.add(halo, bulb);

    const orbit = new THREE.Mesh(
      new THREE.SphereGeometry(1, 28, 20),
      new THREE.MeshBasicMaterial({
        color: 0xcbb892,
        wireframe: true,
        transparent: true,
        opacity: 0.14,
        depthWrite: false,
      }),
    );
    orbit.renderOrder = 4;
    scene.add(orbit);

    const linePositions = new Float32Array(6);
    const lineGeo = new THREE.BufferGeometry();
    lineGeo.setAttribute("position", new THREE.BufferAttribute(linePositions, 3));
    const guide = new THREE.Line(
      lineGeo,
      new THREE.LineBasicMaterial({ color: 0xe6a23c, transparent: true, opacity: 0.9 }),
    );
    guide.renderOrder = 5;
    scene.add(guide);

    const auraCount = 480;
    const origins = new Float32Array(auraCount * 3);
    const seeds = new Float32Array(auraCount);
    for (let i = 0; i < auraCount; i++) {
      seeds[i] = Math.random();
      const y = 1 - (i / (auraCount - 1)) * 2;
      const ring = Math.sqrt(Math.max(0, 1 - y * y));
      const theta = i * 2.399963;
      origins[i * 3] = Math.cos(theta) * ring * 1.28;
      origins[i * 3 + 1] = y * 1.15;
      origins[i * 3 + 2] = Math.sin(theta) * ring * 1.28;
    }
    const auraGeo = new THREE.BufferGeometry();
    auraGeo.setAttribute("position", new THREE.BufferAttribute(origins, 3));
    auraGeo.setAttribute("aOrigin", new THREE.BufferAttribute(origins.slice(), 3));
    auraGeo.setAttribute("aSeed", new THREE.BufferAttribute(seeds, 1));
    const auraU = {
      uTime: { value: 0 },
      uKind: { value: 0 },
    };
    const auraMat = new THREE.ShaderMaterial({
      uniforms: auraU,
      vertexShader: POINT_VERT,
      fragmentShader: POINT_FRAG,
      transparent: true,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
    });
    const aura = new THREE.Points(auraGeo, auraMat);
    aura.frustumCulled = false;
    aura.visible = false;
    aura.renderOrder = 7;
    scene.add(aura);

    const ribbonU = { uTime: { value: 0 } };
    const ribbon = new THREE.Mesh(
      new THREE.TorusGeometry(1.48, 0.028, 12, 96),
      new THREE.ShaderMaterial({
        uniforms: ribbonU,
        vertexShader: RIBBON_VERT,
        fragmentShader: RIBBON_FRAG,
        transparent: true,
        depthWrite: false,
        blending: THREE.AdditiveBlending,
        side: THREE.DoubleSide,
      }),
    );
    ribbon.rotation.x = 1.05;
    ribbon.visible = false;
    ribbon.renderOrder = 6;
    scene.add(ribbon);

    const beautyComposer = new EffectComposer(renderer);
    beautyComposer.renderToScreen = false;
    beautyComposer.setPixelRatio(dpr);
    beautyComposer.addPass(new RenderPass(scene, camera));
    const sceneBloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.65, 0.4, 0.96);
    beautyComposer.addPass(sceneBloom);

    const maskScene = new THREE.Scene();
    maskScene.background = new THREE.Color(0x000000);
    const maskFrontMat = new THREE.ShaderMaterial({
      uniforms: asUniforms(frontU),
      vertexShader: OBJECT_VERT,
      fragmentShader: OBJECT_FRAG,
      side: THREE.FrontSide,
    });
    const maskBackMat = new THREE.ShaderMaterial({
      uniforms: asUniforms(backU),
      vertexShader: OBJECT_VERT,
      fragmentShader: OBJECT_FRAG,
      side: THREE.BackSide,
    });
    const maskGroup = new THREE.Group();
    const maskBack = new THREE.Mesh(built.geo, maskBackMat);
    const maskFront = new THREE.Mesh(built.geo, maskFrontMat);
    maskBack.visible = false;
    maskGroup.add(maskBack, maskFront);
    maskScene.add(maskGroup);
    const maskComposer = new EffectComposer(renderer);
    maskComposer.renderToScreen = false;
    maskComposer.setPixelRatio(dpr);
    maskComposer.addPass(new RenderPass(maskScene, camera));
    const maskBloom = new UnrealBloomPass(new THREE.Vector2(256, 256), 0.85, 0.45, 0);
    maskComposer.addPass(maskBloom);

    const blackTex = new THREE.DataTexture(new Uint8Array([0, 0, 0, 255]), 1, 1);
    blackTex.needsUpdate = true;
    const beautyPass = new TexturePass(blackTex);
    const addPass = new ShaderPass({
      uniforms: {
        tDiffuse: { value: null },
        tMask: { value: blackTex },
        uMask: { value: 0 },
      },
      vertexShader: /* glsl */ `
        varying vec2 vUv;
        void main() {
          vUv = uv;
          gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        uniform sampler2D tDiffuse;
        uniform sampler2D tMask;
        uniform float uMask;
        varying vec2 vUv;
        void main() {
          vec3 base = texture2D(tDiffuse, vUv).rgb;
          vec3 extra = texture2D(tMask, vUv).rgb * uMask;
          gl_FragColor = vec4(base + extra, 1.0);
        }
      `,
    });
    const finalComposer = new EffectComposer(renderer);
    finalComposer.setPixelRatio(dpr);
    finalComposer.addPass(beautyPass);
    finalComposer.addPass(addPass);
    finalComposer.addPass(new OutputPass());

    const lightPos = new THREE.Vector3();
    const camPos = new THREE.Vector3();
    let shapeNow: ShapeId | "" = "";
    let mapKey = "";
    let colorTex: THREE.Texture | null = null;
    let normalTex: THREE.Texture | null = null;
    let specTex: THREE.Texture | null = null;
    let bloomTex: THREE.Texture | null = null;
    let reflectTex: THREE.Texture | null = null;
    let lastTime = performance.now();
    let announced = false;

    const resize = () => {
      const w = wrap.clientWidth;
      const h = wrap.clientHeight;
      if (w < 2 || h < 2) return;
      const ratio = Math.min(window.devicePixelRatio || 1, 1.6);
      renderer.setPixelRatio(ratio);
      renderer.setSize(w, h, false);
      beautyComposer.setPixelRatio(ratio);
      beautyComposer.setSize(w, h);
      maskComposer.setPixelRatio(ratio);
      maskComposer.setSize(w, h);
      finalComposer.setPixelRatio(ratio);
      finalComposer.setSize(w, h);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
    };
    resize();
    const observer = new ResizeObserver(resize);
    observer.observe(wrap);

    const place = (r: number, theta: number, phi: number, target: THREE.Vector3) => {
      const sp = Math.sin(phi);
      target.set(r * sp * Math.sin(theta), r * Math.cos(phi), r * sp * Math.cos(theta));
    };

    const tick = () => {
      const now = performance.now();
      const dt = Math.min(0.05, (now - lastTime) / 1000);
      lastTime = now;
      const s = settingsRef.current;
      const pose = liveRef.current;
      if (!s || !pose) return;

      if (s.shape !== shapeNow) {
        shapeNow = s.shape;
        const next = makeShape(s.shape);
        const prev = frontMesh.geometry;
        frontMesh.geometry = next.geo;
        backMesh.geometry = next.geo;
        maskFront.geometry = next.geo;
        maskBack.geometry = next.geo;
        if (prev !== next.geo) prev.dispose();
        pose.qx = INITIAL_LIVE.qx;
        pose.qy = INITIAL_LIVE.qy;
        pose.qz = INITIAL_LIVE.qz;
        pose.qw = INITIAL_LIVE.qw;
        onStatsRef.current(statsFor(next.geo, next.detail));
      }

      const maps = mapsRef.current;
      if (maps) {
        const key = `${s.style}:${s.seed}`;
        if (key !== mapKey) {
          mapKey = key;
          colorTex?.dispose();
          normalTex?.dispose();
          specTex?.dispose();
          bloomTex?.dispose();
          reflectTex?.dispose();
          colorTex = canvasTexture(maps.color, THREE.SRGBColorSpace);
          normalTex = canvasTexture(maps.normal, THREE.NoColorSpace);
          specTex = canvasTexture(maps.specular, THREE.NoColorSpace);
          bloomTex = canvasTexture(maps.bloom, THREE.NoColorSpace);
          reflectTex = canvasTexture(maps.reflect, THREE.NoColorSpace);
          frontU.uColor.value = colorTex;
          backU.uColor.value = colorTex;
          frontU.uNormal.value = normalTex;
          backU.uNormal.value = normalTex;
          frontU.uSpec.value = specTex;
          backU.uSpec.value = specTex;
          frontU.uReflect.value = reflectTex;
          backU.uReflect.value = reflectTex;
          frontU.uBloom.value = bloomTex;
          backU.uBloom.value = bloomTex;
        }
      }

      place(pose.camRadius, pose.camTheta, pose.camPhi, camPos);
      camera.position.copy(camPos);
      camera.lookAt(0, 0, 0);
      place(s.lightRadius, pose.lightTheta, pose.lightPhi, lightPos);
      bulb.position.copy(lightPos);
      halo.position.copy(lightPos);
      const hot = Math.max(s.pointIntensity, 0);
      bulbMat.color.setRGB(2.5 * hot, 1.65 * hot, 0.85 * hot);
      bulb.visible = hot > 0.02;
      halo.visible = hot > 0.02;
      orbit.visible = s.dragMode === "light";
      guide.visible = s.dragMode === "light";
      orbit.scale.setScalar(s.lightRadius);
      linePositions[3] = lightPos.x;
      linePositions[4] = lightPos.y;
      linePositions[5] = lightPos.z;
      lineGeo.attributes.position.needsUpdate = true;

      group.quaternion.set(pose.qx, pose.qy, pose.qz, pose.qw);

      const time = frontU.uTime.value + dt;
      frontU.uTime.value = time;
      backU.uTime.value = time;
      skyU.uTime.value = time;
      sky.visible = s.skybox;
      auraU.uTime.value = time;
      ribbonU.uTime.value = time;
      const kind =
        s.aura === "embers" ? 0 : s.aura === "smoke" ? 1 : s.aura === "sparks" ? 2 : s.aura === "dust" ? 3 : 4;
      auraU.uKind.value = kind;
      aura.visible = s.aura !== "off" && s.aura !== "ribbon";
      ribbon.visible = s.aura === "ribbon";
      ribbon.rotation.y = time * 0.35;
      ribbon.rotation.z = Math.sin(time * 0.4) * 0.25;

      envBulb.position.copy(lightPos);
      const lampHot = Math.min(Math.max(s.pointIntensity, 0), 1.8);
      envBulb.visible = lampHot > 0.02;
      envBulbMat.color.setRGB(2.6 * lampHot, 1.7 * lampHot, 0.7 * lampHot);
      const tone = renderer.toneMapping;
      renderer.toneMapping = THREE.NoToneMapping;
      cubeCamera.update(renderer, envScene);
      renderer.toneMapping = tone;
      if (faceTick++ % 8 === 0) {
        const step = 128 / faceSize;
        for (let face = 0; face < 6; face++) {
          renderer.readRenderTargetPixels(cubeTarget, 0, 0, 128, 128, faceBuf, face);
          const ctx = faceCanvas[face].getContext("2d");
          if (!ctx) continue;
          const image = ctx.createImageData(faceSize, faceSize);
          for (let y = 0; y < faceSize; y++) {
            for (let x = 0; x < faceSize; x++) {
              const src = ((127 - y * step) * 128 + x * step) * 4;
              const dst = (y * faceSize + x) * 4;
              image.data[dst] = faceBuf[src];
              image.data[dst + 1] = faceBuf[src + 1];
              image.data[dst + 2] = faceBuf[src + 2];
              image.data[dst + 3] = 255;
            }
          }
          ctx.putImageData(image, 0, 0);
        }
      }

      const pairs: [Uniforms, Uniforms] = [frontU, backU];
      for (const u of pairs) {
        u.uUseColor.value = s.showColor ? 1 : 0;
        u.uUseNormal.value = s.showNormal ? 1 : 0;
        u.uUseSpec.value = s.showSpecular ? 1 : 0;
        u.uUseReflect.value = s.showReflect ? 1 : 0;
        const tint = hueRgb(s.bloomHue);
        u.uBloomColor.value.set(tint[0], tint[1], tint[2]);
        u.uMode.value = SHADER_INDEX[s.shader];
        u.uOpacity.value = s.opacity;
        u.uAmbient.value = s.ambient;
        u.uLamp.value = s.pointIntensity;
        u.uIor.value = s.ior;
        u.uWire.value = s.wireframe ? 1 : 0;
        u.uMaskPass.value = 0;
        u.uMaskScale.value = s.bloomMaskScale;
        u.uLightPos.value.copy(lightPos);
      }

      const blend = usesBlend(s);
      const soft = isSoftShader(s.shader);
      frontMat.transparent = blend;
      backMat.transparent = blend;
      frontMat.depthWrite = !blend;
      backMat.depthWrite = blend && !soft;
      frontMat.wireframe = s.wireframe;
      frontMat.side = s.wireframe ? THREE.DoubleSide : THREE.FrontSide;
      backMesh.visible = (blend || s.shape === "plane") && !s.wireframe;
      frontMesh.renderOrder = blend ? 2 : 0;
      backMesh.renderOrder = 1;

      sceneBloom.enabled = s.bloom;
      sceneBloom.strength = s.bloom ? s.bloomStrength : 0;
      sceneBloom.radius = 0.42;
      sceneBloom.threshold = EMISSIVE_SHADERS.has(s.shader) ? 0.42 : 0.92;

      maskFrontMat.wireframe = s.wireframe;
      maskBackMat.wireframe = s.wireframe;
      maskBack.visible = backMesh.visible;
      maskGroup.quaternion.copy(group.quaternion);

      beautyComposer.render();
      if (s.bloomMask && s.bloomMaskScale > 0.001) {
        frontU.uMaskPass.value = 1;
        backU.uMaskPass.value = 1;
        maskBloom.strength = 0.85;
        maskBloom.radius = 0.45;
        maskBloom.threshold = 0;
        maskComposer.render();
        addPass.uniforms.tMask.value = maskComposer.readBuffer.texture;
        addPass.uniforms.uMask.value = 1;
      } else {
        addPass.uniforms.tMask.value = blackTex;
        addPass.uniforms.uMask.value = 0;
      }
      beautyPass.map = beautyComposer.readBuffer.texture;
      finalComposer.render();
      if (!announced) {
        announced = true;
        setReady(true);
      }
    };

    renderer.setAnimationLoop(tick);

    return () => {
      renderer.setAnimationLoop(null);
      observer.disconnect();
      beautyComposer.dispose();
      maskComposer.dispose();
      finalComposer.dispose();
      maskFrontMat.dispose();
      maskBackMat.dispose();
      blackTex.dispose();
      frontMesh.geometry.dispose();
      frontMat.dispose();
      backMat.dispose();
      colorTex?.dispose();
      normalTex?.dispose();
      specTex?.dispose();
      bloomTex?.dispose();
      reflectTex?.dispose();
      matcapTex.dispose();
      bulb.geometry.dispose();
      halo.geometry.dispose();
      bulbMat.dispose();
      haloMat.dispose();
      orbit.geometry.dispose();
      (orbit.material as THREE.Material).dispose();
      lineGeo.dispose();
      (guide.material as THREE.Material).dispose();
      auraGeo.dispose();
      auraMat.dispose();
      ribbon.geometry.dispose();
      (ribbon.material as THREE.Material).dispose();
      sky.geometry.dispose();
      (sky.material as THREE.Material).dispose();
      envBulb.geometry.dispose();
      envBulbMat.dispose();
      cubeTarget.dispose();
      renderer.dispose();
    };
  }, [liveRef, mapsRef, settingsRef]);

  useEffect(() => {
    const wrap = wrapRef.current;
    if (!wrap) return;
    const pointers = new Map<number, { x: number; y: number }>();
    let pinch = 0;
    let dragging = false;
    let lastX = 0;
    let lastY = 0;
    const qX = new THREE.Quaternion();
    const qY = new THREE.Quaternion();
    const qDelta = new THREE.Quaternion();
    const qCur = new THREE.Quaternion();
    const axisX = new THREE.Vector3(1, 0, 0);
    const axisY = new THREE.Vector3(0, 1, 0);

    const pinchDistance = () => {
      const pts = [...pointers.values()];
      if (pts.length < 2) return 0;
      return Math.hypot(pts[0].x - pts[1].x, pts[0].y - pts[1].y);
    };

    const down = (event: PointerEvent) => {
      if ((event.target as HTMLElement).closest("button")) return;
      wrap.setPointerCapture(event.pointerId);
      pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
      if (pointers.size === 1) {
        dragging = true;
        lastX = event.clientX;
        lastY = event.clientY;
      } else {
        dragging = false;
        pinch = pinchDistance();
      }
    };

    const move = (event: PointerEvent) => {
      if (!pointers.has(event.pointerId)) return;
      pointers.set(event.pointerId, { x: event.clientX, y: event.clientY });
      const pose = liveRef.current;
      const s = settingsRef.current;
      if (!pose || !s) return;
      if (pointers.size >= 2) {
        const next = pinchDistance();
        if (s.dragMode === "camera" && pinch > 0 && next > 0) {
          pose.camRadius = Math.min(MAX_R, Math.max(MIN_R, pose.camRadius * (pinch / next)));
        }
        pinch = next;
        return;
      }
      if (!dragging) return;
      const dx = event.clientX - lastX;
      const dy = event.clientY - lastY;
      lastX = event.clientX;
      lastY = event.clientY;
      if (s.dragMode === "light") {
        pose.lightTheta -= dx * 0.008;
        pose.lightPhi = Math.min(Math.PI - 0.12, Math.max(0.12, pose.lightPhi + dy * 0.008));
      } else if (s.dragMode === "object") {
        qX.setFromAxisAngle(axisX, dy * 0.008);
        qY.setFromAxisAngle(axisY, dx * 0.008);
        qDelta.copy(qY).multiply(qX);
        qCur.set(pose.qx, pose.qy, pose.qz, pose.qw).premultiply(qDelta);
        pose.qx = qCur.x;
        pose.qy = qCur.y;
        pose.qz = qCur.z;
        pose.qw = qCur.w;
      } else {
        pose.camTheta -= dx * 0.0032;
        pose.camPhi = Math.min(Math.PI - 0.18, Math.max(0.18, pose.camPhi + dy * 0.0032));
      }
    };

    const up = (event: PointerEvent) => {
      pointers.delete(event.pointerId);
      if (pointers.size < 2) pinch = 0;
      if (pointers.size === 0) dragging = false;
    };

    const wheel = (event: WheelEvent) => {
      const s = settingsRef.current;
      const pose = liveRef.current;
      if (!s || !pose || s.dragMode !== "camera") return;
      event.preventDefault();
      pose.camRadius = Math.min(MAX_R, Math.max(MIN_R, pose.camRadius * Math.exp(event.deltaY * 0.0011)));
    };

    wrap.addEventListener("pointerdown", down);
    wrap.addEventListener("pointermove", move);
    wrap.addEventListener("pointerup", up);
    wrap.addEventListener("pointercancel", up);
    wrap.addEventListener("wheel", wheel, { passive: false });
    return () => {
      wrap.removeEventListener("pointerdown", down);
      wrap.removeEventListener("pointermove", move);
      wrap.removeEventListener("pointerup", up);
      wrap.removeEventListener("pointercancel", up);
      wrap.removeEventListener("wheel", wheel);
    };
  }, [liveRef, settingsRef]);

  const zoom = (factor: number) => {
    const pose = liveRef.current;
    if (!pose) return;
    pose.camRadius = Math.min(MAX_R, Math.max(MIN_R, pose.camRadius * factor));
  };

  return (
    <div ref={wrapRef} className="relative h-full min-h-0 w-full touch-none" aria-label="3D model stage">
      <canvas ref={canvasRef} className="h-full w-full" />
      {!ready && !error ? (
        <p className="pointer-events-none absolute inset-0 flex items-center justify-center text-sm text-muted">
          Lighting the studio…
        </p>
      ) : null}
      {error ? (
        <p className="absolute inset-0 flex items-center justify-center px-6 text-center text-sm text-fg">{error}</p>
      ) : null}
      {dragMode === "camera" ? (
        <div className="absolute right-3 bottom-3 flex flex-col gap-2">
          <button
            type="button"
            className="flex h-11 w-11 items-center justify-center rounded-full border border-border bg-surface text-fg"
            aria-label="Zoom in"
            onClick={() => zoom(0.86)}
          >
            <Plus className="h-5 w-5" />
          </button>
          <button
            type="button"
            className="flex h-11 w-11 items-center justify-center rounded-full border border-border bg-surface text-fg"
            aria-label="Zoom out"
            onClick={() => zoom(1.16)}
          >
            <Minus className="h-5 w-5" />
          </button>
        </div>
      ) : null}
    </div>
  );
}
