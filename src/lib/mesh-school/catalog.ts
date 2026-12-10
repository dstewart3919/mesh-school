import type { AuraId, Settings, ShaderId, ShapeId, TextureStyle } from "./types";

export type ShaderGroupId = "studio" | "mask" | "glow" | "warp" | "surface";

export type ShaderInfo = {
  id: ShaderId;
  name: string;
  group: ShaderGroupId;
  blurb: string;
};

export const SHADER_GROUPS: { id: ShaderGroupId; label: string }[] = [
  { id: "studio", label: "Studio" },
  { id: "mask", label: "Mask and cut" },
  { id: "glow", label: "Color and glow" },
  { id: "warp", label: "Warp and illusion" },
  { id: "surface", label: "Surface" },
];

// Order is the pixel-shader mode number. Do not reorder.
export const SHADERS: ShaderInfo[] = [
  {
    id: "painted",
    group: "studio",
    name: "Studio light",
    blurb: "A real lamp plus room light. Paint, bumps, and shine each do one job.",
  },
  {
    id: "toon",
    group: "studio",
    name: "Cartoon",
    blurb: "The lamp is chopped into flat bands, with an ink edge where the shape turns away.",
  },
  {
    id: "glass",
    group: "studio",
    name: "Refraction",
    blurb: "Rays bend as they enter. A higher index bends the sky picture more. Glass is about 1.5.",
  },
  {
    id: "hologram",
    group: "studio",
    name: "Hologram",
    blurb: "A bright rim and scan lines. The middle is mostly empty, like a projection.",
  },
  {
    id: "xray",
    group: "studio",
    name: "X-ray",
    blurb: "Only the silhouette stays bright. The facing part fades so you see the far side.",
  },
  {
    id: "iridescent",
    group: "studio",
    name: "Soap film",
    blurb: "Color shifts with the angle, the way a bubble does. The net did not change.",
  },
  {
    id: "lava",
    group: "studio",
    name: "Lava",
    blurb: "Cracks glow on their own. Bloom is a second pass that smears that brightness.",
  },
  {
    id: "matcap",
    group: "studio",
    name: "Sticker light",
    blurb: "A painted ball of light is stuck on using the facing direction. Cheap, and it lies.",
  },
  {
    id: "pixel",
    group: "studio",
    name: "Blocky",
    blurb: "The sticker is cut into big squares before it is wrapped. The net is still smooth.",
  },
  {
    id: "rim",
    group: "studio",
    name: "Edge glow",
    blurb: "The lamp still paints the middle. A bright band is added only where the surface turns away from you.",
  },
  {
    id: "dissolve",
    group: "mask",
    name: "Burn away",
    blurb: "Noise is compared to a moving cutoff. Pixels under the line are thrown away. A hot band sits on the edge.",
  },
  {
    id: "wipe",
    group: "mask",
    name: "Scan wipe",
    blurb: "Height on the shape, plus a little noise, decides which pixels stay. The scan line is a bright strip.",
  },
  {
    id: "dither",
    group: "mask",
    name: "Screen door",
    blurb: "A Bayer checker throws pixels away instead of mixing them. What remains is solid. That is cheaper than real glass.",
  },
  {
    id: "contact",
    group: "mask",
    name: "Soft contact",
    blurb: "Pixels near the floor fade out, the way smoke hides a hard line where it meets the ground.",
  },
  {
    id: "shield",
    group: "glow",
    name: "Energy shield",
    blurb: "The facing side is nearly empty. The rim, where the surface turns away, carries the glow.",
  },
  {
    id: "gradient",
    group: "glow",
    name: "Color ramp",
    blurb: "Brightness of the sticker picks a color from a ramp. One gray fire texture can become plasma or flame.",
  },
  {
    id: "pulse",
    group: "glow",
    name: "Flicker",
    blurb: "A sine wave and noise push the color past white so bloom has something bright to smear.",
  },
  {
    id: "oil",
    group: "glow",
    name: "Oil slick",
    blurb: "Thin-film color rides the view angle and a thickness noise. Same idea as a beetle shell or a puddle of oil.",
  },
  {
    id: "heat",
    group: "warp",
    name: "Heat haze",
    blurb: "Scrolling noise shoves the sticker's coordinates. The net stays still. The paint wobbles.",
  },
  {
    id: "flow",
    group: "warp",
    name: "Flow map",
    blurb: "A direction field drags the sticker along curves. The mesh does not rotate. The pixels do.",
  },
  {
    id: "cracks",
    group: "warp",
    name: "Deep cracks",
    blurb: "The view angle shifts the sticker, so cracks seem to sit under the surface. Orbit the camera to see it.",
  },
  {
    id: "glitch",
    group: "warp",
    name: "RGB split",
    blurb: "Red, green, and blue are read from slightly different spots. Tears jump on a timer.",
  },
  {
    id: "windows",
    group: "warp",
    name: "Fake rooms",
    blurb: "A flat sticker pretends to be a window with depth. Move the camera and the little rooms slide.",
  },
  {
    id: "triplanar",
    group: "surface",
    name: "Triplanar",
    blurb: "The sticker is projected from X, Y, and Z using world position. Seams matter less on a lumpy shape.",
  },
  {
    id: "wet",
    group: "surface",
    name: "Puddles",
    blurb: "Noise darkens some patches and lets the lamp sparkle there. The net is not dented. It only looks wet.",
  },
  {
    id: "scorch",
    group: "surface",
    name: "Scorch marks",
    blurb: "A blob in world space stamps soot onto whatever part of the shape sits there. Spin the model and the mark stays put in the room.",
  },
  {
    id: "lightning",
    group: "surface",
    name: "Lightning",
    blurb: "A few jagged paths are drawn in the pixel shader. They are not extra meshes.",
  },
  {
    id: "fire",
    group: "surface",
    name: "Fire",
    blurb: "Noise scrolls up the sticker and is painted with a hot ramp. Turn bloom on and the whites flare.",
  },
  {
    id: "smoke",
    group: "surface",
    name: "Smoke shell",
    blurb: "Soft noise sets the opacity. The rim is thicker than the middle, so it reads as a volume without a fluid sim.",
  },
  {
    id: "runes",
    group: "surface",
    name: "Runes",
    blurb: "Cells of the sticker flip on and off, and a trace scrolls. The glow is just a bright color, not a second model.",
  },
  {
    id: "bloomglow",
    group: "glow",
    name: "Bloom glow",
    blurb: "The surface is the black-and-white bloom texture, tinted by the mask color. The smear is still the Bloom mask pass.",
  },
  {
    id: "sand",
    group: "surface",
    name: "Sand",
    blurb: "Dune noise plus a grain sparkle. The grains pop on and off. Nothing is falling. It is still one surface.",
  },
  {
    id: "water",
    group: "surface",
    name: "Water",
    blurb: "The normal is shoved by scrolling waves. The rim reflects the sky. A brighter patch fakes caustics.",
  },
  {
    id: "jelly",
    group: "surface",
    name: "Jelly",
    blurb: "Light wraps past the dark side, the way a gummy does. The edge is brighter and more see-through.",
  },
  {
    id: "snow",
    group: "surface",
    name: "Snow",
    blurb: "The shadow side stays blue instead of black. A few grains glitter only when they turn away from you.",
  },
  {
    id: "velvet",
    group: "surface",
    name: "Velvet",
    blurb: "The facing side stays dull. The sheen shows up where the cloth turns away, the opposite of a shiny ball.",
  },
  {
    id: "enhance",
    group: "surface",
    name: "Enhance",
    blurb: "Each pixel is compared with its neighbors. The difference is pushed so edges and grain look sharper. The net does not gain triangles.",
  },
];

export const SHADER_INDEX: Record<ShaderId, number> = SHADERS.reduce(
  (map, shader, index) => {
    map[shader.id] = index;
    return map;
  },
  {} as Record<ShaderId, number>,
);

export const EMISSIVE_SHADERS = new Set<ShaderId>([
  "lava",
  "rim",
  "dissolve",
  "wipe",
  "shield",
  "gradient",
  "pulse",
  "oil",
  "cracks",
  "lightning",
  "fire",
  "runes",
  "bloomglow",
  "sand",
  "water",
  "snow",
  "enhance",
]);

const SOFT_SHADERS = new Set<ShaderId>([
  "glass",
  "hologram",
  "xray",
  "shield",
  "smoke",
  "contact",
  "water",
  "jelly",
]);

export type StyleInfo = {
  id: TextureStyle;
  name: string;
  blurb: string;
};

export const STYLES: StyleInfo[] = [
  {
    id: "checker",
    name: "Checker",
    blurb: "A test sticker. Cream squares are shiny, clay squares are dull, and the edges are beveled only in the bump map.",
  },
  {
    id: "brick",
    name: "Bricks",
    blurb: "Mortar sits low and bricks sit high. The bump map is that height, stored as color.",
  },
  {
    id: "wood",
    name: "Wood",
    blurb: "Rings are stripes of height and color. Polished grain throws the lamp back.",
  },
  {
    id: "scales",
    name: "Scales",
    blurb: "Each scale is a hill. Overlap is fake. The triangles underneath stay smooth.",
  },
  {
    id: "candy",
    name: "Candy",
    blurb: "Soft stripes, very shiny. The shine map is almost white, so the whole shape sparkles.",
  },
  {
    id: "stone",
    name: "Stone",
    blurb: "Cracks are the low parts. Stone is rough, so the shine map stays dark.",
  },
  {
    id: "circuit",
    name: "Circuit",
    blurb: "Metal traces are shiny and raised. The board around them is dull.",
  },
  {
    id: "honey",
    name: "Honey",
    blurb: "Cells dip at the walls. The surface looks wet because the shine map is bright.",
  },
  {
    id: "marble",
    name: "Marble",
    blurb: "Veins are paint, not deep cuts. The bump map is gentle. The shine map says polished.",
  },
  {
    id: "gold",
    name: "Gold",
    blurb: "A metal sticker. Paint is the gold color, shine is bright, and the bloom picture is white cracks on black.",
  },
  {
    id: "silver",
    name: "Silver",
    blurb: "Same idea as gold, cooler paint. The reflection map is almost white, so the sky shows up in the metal.",
  },
];

export const SHAPES: { id: ShapeId; name: string; note: string }[] = [
  { id: "sphere", name: "Sphere", note: "128 × 96" },
  { id: "cube", name: "Cube", note: "rounded" },
  { id: "torus", name: "Torus", note: "donut" },
  { id: "plane", name: "Plane", note: "flat sheet" },
];

export const AURAS: { id: AuraId; name: string; blurb: string }[] = [
  { id: "off", name: "Off", blurb: "No extra cards in the air." },
  {
    id: "embers",
    name: "Embers",
    blurb: "Billboard dots rise and fade. Each one is a camera-facing sprite, not a tiny mesh.",
  },
  {
    id: "smoke",
    name: "Smoke puffs",
    blurb: "Bigger, softer sprites drift up. The circle is thrown away outside the soft edge.",
  },
  {
    id: "sparks",
    name: "Sparks",
    blurb: "Small sprites burst outward from the shape and die. Additive, so they glow on top.",
  },
  {
    id: "dust",
    name: "Dust",
    blurb: "Slow motes hang around the shape. Cheap filler for a room that should not feel empty.",
  },
  {
    id: "rain",
    name: "Rain",
    blurb: "Streaks fall in world space and wrap. They do not stick to the sticker.",
  },
  {
    id: "ribbon",
    name: "Energy ribbon",
    blurb: "A thin ring with a scrolling bright band. A trail without a stack of particles.",
  },
];

export function shaderById(id: ShaderId): ShaderInfo {
  return SHADERS[SHADER_INDEX[id]];
}

export function styleById(id: TextureStyle): StyleInfo {
  return STYLES.find((s) => s.id === id) ?? STYLES[0];
}

export function auraById(id: AuraId) {
  return AURAS.find((a) => a.id === id) ?? AURAS[0];
}

export function usesBlend(settings: Settings): boolean {
  if (settings.wireframe) return false;
  if (settings.opacity < 0.999 && settings.shader !== "dither") return true;
  return SOFT_SHADERS.has(settings.shader);
}

export function isSoftShader(id: ShaderId): boolean {
  return (
    id === "glass" ||
    id === "hologram" ||
    id === "xray" ||
    id === "shield" ||
    id === "smoke" ||
    id === "water" ||
    id === "jelly"
  );
}

export type Lesson = { kicker: string; title: string; body: string };

const EFFECT_LESSON: Record<ShaderId, Lesson | null> = {
  painted: null,
  toon: {
    kicker: "Pixel shader",
    title: "Bands, not more triangles",
    body: "The cartoon look is a threshold on how much the lamp hits each pixel. The net underneath is still smooth.",
  },
  glass: null,
  hologram: {
    kicker: "Fresnel",
    title: "Bright where it turns away",
    body: "The facing pixels stay dim. Pixels whose normal points away from the camera get the scan and the glow.",
  },
  xray: {
    kicker: "Fresnel",
    title: "A silhouette, not an X-ray machine",
    body: "Same angle test as a shield. The middle is discarded by alpha so the far side reads through.",
  },
  iridescent: {
    kicker: "Thin film",
    title: "Angle picks the hue",
    body: "A cosine palette slides with the view angle. No rainbow texture is stored on the sticker.",
  },
  lava: {
    kicker: "Emissive",
    title: "Brighter than the lamp",
    body: "The crack color is stored above normal white. Bloom finds those pixels and smears them. The net is not glowing by itself.",
  },
  matcap: {
    kicker: "MatCap",
    title: "A photo of a ball",
    body: "View-space normal picks a pixel on a painted sphere. Reflections are fake and do not match the room.",
  },
  pixel: {
    kicker: "UV snap",
    title: "The sticker is pixelated, not the mesh",
    body: "Coordinates are floored before the texture is read. The triangles stay curved.",
  },
  rim: {
    kicker: "Edge glow",
    title: "Just the rim, on top of the lamp",
    body: "This is not a second model. The middle stays painted. Pixels whose normal turns away from the camera get an extra bright band. Energy shield is the version where the middle is empty.",
  },
  dissolve: {
    kicker: "Discard",
    title: "Erosion, not transparency",
    body: "A noise value is compared to a moving threshold. Below it, the pixel is thrown away and does not write depth. The orange band is the pixels just above the cut.",
  },
  wipe: {
    kicker: "World height",
    title: "A scan, not a texture wipe",
    body: "The test uses the pixel's height in the room, plus a little noise so the edge is ragged. Orbiting does not move the scan. Spinning the shape does.",
  },
  dither: {
    kicker: "Screen door",
    title: "A Bayer pattern instead of glass",
    body: "Every 4×4 block of pixels keeps a fixed set of holes. Games use this so foliage and fades do not need sorted transparency.",
  },
  contact: {
    kicker: "Soft intersection",
    title: "The feet fade out",
    body: "Real games compare this pixel's depth to the depth already in the buffer. Here the floor is implied by height, so the bottom of the shape thins out instead of cutting a hard line.",
  },
  shield: {
    kicker: "Fresnel",
    title: "A shell of light",
    body: "Facing pixels are almost clear. Edge pixels carry a high color so bloom can halo them. The mesh is still one solid shape.",
  },
  gradient: {
    kicker: "Ramp",
    title: "Gray in, palette out",
    body: "The sticker is reduced to brightness, then that number samples a color ramp. Swap the idea of the ramp and the same mask becomes poison, plasma, or fire.",
  },
  pulse: {
    kicker: "HDR flicker",
    title: "Built for bloom",
    body: "The shader multiplies a mask by a wave that goes well past 1. Turn bloom on and the sign breathes. The lamp did not get brighter.",
  },
  oil: {
    kicker: "Thin film",
    title: "Thickness plus angle",
    body: "Soap film used only the view angle. Oil adds a noise field so neighboring pixels pick different bands, like a real slick.",
  },
  heat: {
    kicker: "UV warp",
    title: "The paint moves, the cage does not",
    body: "Noise offsets the texture coordinates before the sticker is read. That is the same trick as a heat haze, just on the surface instead of the whole screen.",
  },
  flow: {
    kicker: "Flow map",
    title: "A direction in the noise",
    body: "Two noise channels act like a red-green vector. They push the sticker a little further each moment, then the phase repeats.",
  },
  cracks: {
    kicker: "Parallax",
    title: "Fake depth from the camera",
    body: "The view direction, in the surface's tangent space, shifts the sticker. Cracks slide when you move the camera and stay still when you only move the lamp.",
  },
  glitch: {
    kicker: "Channel split",
    title: "Three reads, one pixel",
    body: "Red, green, and blue come from different coordinates. A noise band occasionally tears a row. Nothing was added to the mesh.",
  },
  windows: {
    kicker: "Interior map",
    title: "Rooms on a flat shell",
    body: "Each tile subtracts the view angle, so the inside picture slides like a box seen through a window. There is no room geometry.",
  },
  triplanar: {
    kicker: "Projection",
    title: "Three stickers, blended by facing",
    body: "The color is sampled on the world YZ, XZ, and XY planes and mixed by which way the normal points. Useful when a mesh has no clean unwrap.",
  },
  wet: {
    kicker: "Wetness",
    title: "Darker and sharper",
    body: "Puddle noise darkens the paint and raises the shine mask. The lamp's hotspot gets tight there. The triangles did not fill with water.",
  },
  scorch: {
    kicker: "Decal",
    title: "Stamped in the room",
    body: "The soot uses world position, so it sits in space. Spin the shape and the mark slides across the surface, the way a projected decal would.",
  },
  lightning: {
    kicker: "Pixel arcs",
    title: "Lines without ribbons",
    body: "Each bolt is a distance test against a waving path, with noise to kink it. Bright pixels are the whole effect.",
  },
  fire: {
    kicker: "Scrolling noise",
    title: "Flames from a ramp",
    body: "Layered noise moves up the surface. A threshold picks ember, flame, or white-hot. Pair it with the ember sprites if you want cards in the air too.",
  },
  smoke: {
    kicker: "Alpha shell",
    title: "Not a fluid sim",
    body: "Opacity comes from noise and a fresnel rim. It reads as a volume because the edge is thicker. A real gas sim would move a density field.",
  },
  runes: {
    kicker: "Emissive mask",
    title: "Cells that switch on",
    body: "A grid of noise is quantized in time, so symbols pop instead of sliding. The trace is a second scrolling mask added on top.",
  },
  bloomglow: {
    kicker: "Bloom texture",
    title: "The mask, shown as the surface",
    body: "This shader throws away the lamp and the sticker and draws the bloom texture, tinted by the color bar. The texture itself stays black and white. Bloom mask is the pass that smears it.",
  },
  sand: {
    kicker: "Grains",
    title: "Sparkle, not a simulation",
    body: "Dunes are low-frequency noise. Individual grains are a threshold on a much finer noise, flipped every few frames. A real sand sim would move particles. This only paints them.",
  },
  water: {
    kicker: "Waves",
    title: "The normal is the water",
    body: "Scrolling noise is added to the surface normal, then that bent direction looks up the cube map. Caustics are a bright noise patch, not bent light from a pool.",
  },
  jelly: {
    kicker: "Wrap light",
    title: "Light goes around the back",
    body: "A hard lamp stops at the silhouette. Jelly adds a bias so the dark side still gets some color, then a fresnel rim. That is the cheap stand-in for subsurface scatter.",
  },
  snow: {
    kicker: "Scatter",
    title: "Blue in the shade",
    body: "Snow is a pile of tiny mirrors. Light bounces inside, so the shadow side picks up sky blue instead of going black. Glints are single pixels that pass a noise test near the edge.",
  },
  velvet: {
    kicker: "Sheen",
    title: "Dull in front, bright at the edge",
    body: "Cloth fibers scatter at a grazing angle. The facing pixels stay dark on purpose. A shiny highlight in the middle would be metal, not velvet.",
  },
  enhance: {
    kicker: "Enhance",
    title: "Sharper pixels, same net",
    body: "A small blur is subtracted from the sticker. What is left is the edge. Adding that edge back is an unsharp mask. A wider blur adds local contrast, the way a photo enhance pass does. No new triangles are made.",
  },
};

export function lessonsFor(settings: Settings, triangles: number): Lesson[] {
  const shapeName =
    settings.shape === "torus"
      ? "torus (a donut)"
      : settings.shape === "cube"
        ? "rounded cube"
        : settings.shape === "plane"
          ? "plane (a flat sheet)"
          : "sphere";
  const cards: Lesson[] = [
    {
      kicker: "The net",
      title: `${triangles.toLocaleString()} triangles`,
      body:
        settings.shape === "plane"
          ? "This plane is a flat sheet on purpose. The outline stays square. Bumps live only in the normal map. They do not bend the sheet."
          : `This ${shapeName} is a dense net on purpose. More triangles keep the outline smooth and give the bump map a curve to follow. Wireframe throws the paint away so only the net remains.`,
    },
  ];

  const fx = EFFECT_LESSON[settings.shader];
  if (fx) cards.push(fx);

  if (settings.wireframe) {
    cards.push({
      kicker: "Wireframe",
      title: "Just the cage",
      body: "Each line is the edge of a triangle. The sticker is not on the model right now. Turn wireframe off and the paint comes back.",
    });
  }

  cards.push({
    kicker: "Maps",
    title: "Paint, bumps, shine, reflect",
    body: "The color map is a sticker. The normal map does not move the net. It tells the lamp which way each tiny bit pretends to face. The specular map decides where the lamp is allowed to sparkle. The reflection map decides where the cube map is allowed to show up.",
  });

  cards.push({
    kicker: "Cube map",
    title: "Six photos from the middle",
    body: "A camera at the center shoots the sky and the lamp in six directions and stores a box. A reflection ray picks one direction on that box. Drag the lamp and it slides across gold. Hide the sky shell and the photos are still there.",
  });

  if (!settings.showColor || !settings.showNormal || !settings.showSpecular || !settings.showReflect) {
    const off = [
      !settings.showColor ? "paint" : null,
      !settings.showNormal ? "bumps" : null,
      !settings.showSpecular ? "shine" : null,
      !settings.showReflect ? "reflect" : null,
    ].filter(Boolean);
    cards.push({
      kicker: "Layers",
      title: `${off.join(" and ")} off`,
      body: "The picture is still in the tray. The shape is just ignoring it. Clay means no sticker, smooth means no fake hills, and a dull lamp means the shine map is not in use.",
    });
  }

  cards.push({
    kicker: "Two lights",
    title: settings.ambient <= 0.001 ? "Room light is off" : "Room light and one lamp",
    body:
      settings.ambient <= 0.001
        ? "Only the bulb is working. The side it cannot see falls to black. That dark is the shadow side, not a missing texture."
        : "Room light comes from everywhere, so it cannot make a hard shadow. The lamp is one point. Drag in Lamp mode to orbit it. Farther away, the hot spot gets softer.",
  });

  if (settings.dragMode === "camera") {
    cards.push({
      kicker: "Camera",
      title: "Only your eyes move",
      body: "This drag is slower on purpose. The shape and the lamp stay put. Zoom in until you can see the bumps the normal map is faking.",
    });
  } else if (settings.dragMode === "object") {
    cards.push({
      kicker: "Spin",
      title: "The model turns, the lamp does not",
      body: "You are rotating the net. If a highlight slides across the surface, that is the lamp staying still while the shine map moves under it.",
    });
  } else {
    cards.push({
      kicker: "Lamp",
      title: "The bulb rides a sphere",
      body: "The faint cage is the path. The shape does not turn, and the camera stays. Close lamps make a small bright pool. The line shows how far the bulb is from the middle.",
    });
  }

  if (usesBlend(settings)) {
    cards.push({
      kicker: "Two-pass glass",
      title: "Back faces, then front faces",
      body: "See-through shapes draw twice. First the inside, with front faces thrown away. Then the outside, with back faces thrown away. One pass mixes the near and far sides into a mess, especially on a donut.",
    });
  }

  if (settings.shader === "glass") {
    cards.push({
      kicker: "Refraction",
      title: `Index ${settings.ior.toFixed(2)}`,
      body: "Air is 1. Water is about 1.33. Window glass is about 1.5. Diamond is about 2.4. Hide the sky shell and the glass still bends the cube map, because those six photos are stored separately from the background.",
    });
  }

  if (settings.bloom) {
    cards.push({
      kicker: "Full scene bloom",
      title: "A pass after the picture",
      body: "This smears every bright pixel in the finished picture. The lamp, the sky, and a hot shader all count. The bloom texture is not consulted.",
    });
  }

  if (settings.bloomMask) {
    cards.push({
      kicker: "Bloom mask",
      title: "Only the bloom texture",
      body: "The bloom picture is black and white, tinted by the color bar. The pixel effect runs on that pass too: holes are thrown away, warps move the map, and glow effects add their own light before the smear.",
    });
  }

  if (settings.aura !== "off") {
    const aura = auraById(settings.aura);
    cards.push({
      kicker: "Sprites",
      title: aura.name,
      body: aura.blurb,
    });
  }

  cards.push({
    kicker: "Sky box",
    title: settings.skybox ? "A picture on a giant shell" : "Sky box is hidden",
    body: settings.skybox
      ? "The sunset and stars are a backdrop, not a light. Turn room light off and the dark side of the shape stays dark even though the sky looks bright."
      : "The room is a flat color now. Turn the sky box back on and the backdrop returns. It still will not light the model.",
  });

  if (settings.shape === "torus") {
    cards.push({
      kicker: "Wrapping",
      title: "The sticker has to meet itself",
      body: "A torus needs the picture to tile both ways around the donut. Where the edges do not match, you see a seam. That seam is the sticker, not a crack in the net.",
    });
  }

  return cards.slice(0, 5);
}
