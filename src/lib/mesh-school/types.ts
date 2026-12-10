export type ShapeId = "sphere" | "cube" | "torus" | "plane";
export type DragMode = "light" | "object" | "camera";
export type ShaderId =
  | "painted"
  | "toon"
  | "glass"
  | "hologram"
  | "xray"
  | "iridescent"
  | "lava"
  | "matcap"
  | "pixel"
  | "rim"
  | "dissolve"
  | "wipe"
  | "dither"
  | "contact"
  | "shield"
  | "gradient"
  | "pulse"
  | "oil"
  | "heat"
  | "flow"
  | "cracks"
  | "glitch"
  | "windows"
  | "triplanar"
  | "wet"
  | "scorch"
  | "lightning"
  | "fire"
  | "smoke"
  | "runes"
  | "bloomglow"
  | "sand"
  | "water"
  | "jelly"
  | "snow"
  | "velvet"
  | "enhance";
export type AuraId = "off" | "embers" | "smoke" | "sparks" | "dust" | "rain" | "ribbon";
export type TextureStyle =
  | "checker"
  | "brick"
  | "wood"
  | "scales"
  | "candy"
  | "stone"
  | "circuit"
  | "honey"
  | "marble"
  | "gold"
  | "silver";

export type Settings = {
  shape: ShapeId;
  dragMode: DragMode;
  style: TextureStyle;
  seed: number;
  showColor: boolean;
  showNormal: boolean;
  showSpecular: boolean;
  showReflect: boolean;
  bloomMask: boolean;
  bloomMaskScale: number;
  bloomHue: number;
  ambient: number;
  pointIntensity: number;
  lightRadius: number;
  wireframe: boolean;
  shader: ShaderId;
  bloom: boolean;
  bloomStrength: number;
  opacity: number;
  skybox: boolean;
  ior: number;
  aura: AuraId;
};

export type Live = {
  lightTheta: number;
  lightPhi: number;
  camTheta: number;
  camPhi: number;
  camRadius: number;
  qx: number;
  qy: number;
  qz: number;
  qw: number;
};

export type MapSet = {
  color: HTMLCanvasElement;
  normal: HTMLCanvasElement;
  specular: HTMLCanvasElement;
  bloom: HTMLCanvasElement;
  reflect: HTMLCanvasElement;
};

export type MeshStats = {
  triangles: number;
  vertices: number;
  detail: string;
};

export const DEFAULT_SETTINGS: Settings = {
  shape: "sphere",
  dragMode: "light",
  style: "brick",
  seed: 2,
  showColor: true,
  showNormal: true,
  showSpecular: true,
  showReflect: true,
  ambient: 0.32,
  pointIntensity: 1.7,
  lightRadius: 3.35,
  wireframe: false,
  shader: "painted",
  bloom: false,
  bloomStrength: 0.65,
  bloomMask: false,
  bloomMaskScale: 2,
  bloomHue: 0.07,
  opacity: 1,
  skybox: true,
  ior: 1.45,
  aura: "off",
};

export const INITIAL_LIVE: Live = {
  lightTheta: 0.9,
  lightPhi: 0.78,
  camTheta: 0.62,
  camPhi: 1.08,
  camRadius: 5.6,
  qx: 0.16392948987530787,
  qy: 0.2617324717872762,
  qz: 0.08122292832231835,
  qw: 0.9476423753062605,
};
