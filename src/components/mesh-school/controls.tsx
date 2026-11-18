import { useEffect, useRef, useState, type ReactNode } from "react";
import {
  AURAS,
  SHADER_GROUPS,
  SHADERS,
  STYLES,
  auraById,
  lessonsFor,
  shaderById,
  styleById,
  usesBlend,
} from "@/lib/mesh-school/catalog";
import type { AuraId, MapSet, MeshStats, Settings, ShaderId, TextureStyle } from "@/lib/mesh-school/types";

type Tab = "maps" | "light" | "effects" | "why";

type Props = {
  settings: Settings;
  setSettings: (patch: Partial<Settings> | ((current: Settings) => Settings)) => void;
  maps: MapSet | null;
  cubeFaces: HTMLCanvasElement[] | null;
  stats: MeshStats;
};

function cx(...parts: Array<string | false | undefined>) {
  return parts.filter(Boolean).join(" ");
}

function Thumb({ source }: { source: HTMLCanvasElement | null }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    const ctx = canvas.getContext("2d");
    if (!ctx) return;
    ctx.fillStyle = "#243041";
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    if (source) ctx.drawImage(source, 0, 0, canvas.width, canvas.height);
  }, [source]);
  return <canvas ref={ref} width={144} height={144} className="h-16 w-16 shrink-0 rounded-lg" />;
}

const CUBE_LABELS = ["+X", "−X", "+Y", "−Y", "+Z", "−Z"];

function CubeFaces({ faces }: { faces: HTMLCanvasElement[] | null }) {
  const refs = useRef<Array<HTMLCanvasElement | null>>([]);
  useEffect(() => {
    if (!faces) return;
    let alive = true;
    const draw = () => {
      if (!alive) return;
      faces.forEach((source, index) => {
        const canvas = refs.current[index];
        const ctx = canvas?.getContext("2d");
        if (!canvas || !ctx) return;
        ctx.drawImage(source, 0, 0, canvas.width, canvas.height);
      });
    };
    draw();
    const id = window.setInterval(draw, 200);
    return () => {
      alive = false;
      window.clearInterval(id);
    };
  }, [faces]);
  return (
    <div>
      <p className="mb-2 text-sm text-fg">Cube map</p>
      <div className="grid grid-cols-6 gap-1">
        {CUBE_LABELS.map((label, index) => (
          <div key={label} className="flex flex-col items-center gap-1">
            <canvas
              ref={(node) => {
                refs.current[index] = node;
              }}
              width={64}
              height={64}
              className="aspect-square w-full rounded-md bg-bg"
            />
            <span className="text-[10px] text-muted">{label}</span>
          </div>
        ))}
      </div>
      <p className="mt-2 text-sm text-muted">
        Six photos from the middle of the room. A reflection picks a direction on this box. The lamp is in the photos.
      </p>
    </div>
  );
}

function Slider({
  label,
  value,
  min,
  max,
  step,
  display,
  onChange,
}: {
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  display: string;
  onChange: (value: number) => void;
}) {
  return (
    <label className="flex flex-col gap-1">
      <span className="flex items-baseline justify-between gap-3 text-sm">
        <span>{label}</span>
        <span className="font-display text-base text-fg">{display}</span>
      </span>
      <input
        className="lab-slider"
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(event) => onChange(Number(event.target.value))}
      />
    </label>
  );
}

function SwitchRow({
  label,
  detail,
  on,
  onClick,
}: {
  label: string;
  detail: string;
  on: boolean;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      role="switch"
      aria-checked={on}
      onClick={onClick}
      className="flex min-h-11 w-full items-center justify-between gap-3 rounded-xl border border-border bg-bg px-3 py-2 text-left"
    >
      <span>
        <span className="block text-sm text-fg">{label}</span>
        <span className="block text-sm text-muted">{detail}</span>
      </span>
      <span
        className={cx(
          "rounded-full px-3 py-1 text-sm",
          on ? "bg-primary text-primary-fg" : "bg-surface-2 text-muted",
        )}
      >
        {on ? "On" : "Off"}
      </span>
    </button>
  );
}

function LabSelect({
  label,
  value,
  onChange,
  children,
}: {
  label: string;
  value: string;
  onChange: (value: string) => void;
  children: ReactNode;
}) {
  return (
    <label className="flex flex-col gap-1">
      <span className="text-sm text-fg">{label}</span>
      <select className="lab-select" value={value} onChange={(event) => onChange(event.target.value)}>
        {children}
      </select>
    </label>
  );
}

export function Controls({ settings, setSettings, maps, cubeFaces, stats }: Props) {
  const [tab, setTab] = useState<Tab>("maps");

  const shader = shaderById(settings.shader);
  const style = styleById(settings.style);
  const aura = auraById(settings.aura);

  const tabs: { id: Tab; label: string }[] = [
    { id: "maps", label: "Maps" },
    { id: "light", label: "Light" },
    { id: "effects", label: "Effects" },
    { id: "why", label: "Why" },
  ];

  return (
    <>
      <div className="grid grid-cols-4 border-b border-border">
        {tabs.map((item) => (
          <button
            key={item.id}
            type="button"
            className={cx(
              "h-11 text-sm",
              tab === item.id ? "border-b-2 border-primary text-fg" : "text-muted",
            )}
            aria-pressed={tab === item.id}
            onClick={() => setTab(item.id)}
          >
            {item.label}
          </button>
        ))}
      </div>
      <div className="dock-scroll flex flex-col gap-4 px-3 py-3">
        {tab === "maps" ? (
          <>
            <LabSelect
              label="Sticker"
              value={settings.style}
              onChange={(id) => setSettings({ style: id as TextureStyle })}
            >
              {STYLES.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
            </LabSelect>
            <button
              type="button"
              className="h-11 rounded-xl border border-border bg-surface-2 text-sm text-fg"
              onClick={() => setSettings({ seed: settings.seed + 1 })}
            >
              New variation
            </button>
            <p className="text-sm text-muted">{style.blurb}</p>
            <MapToggle
              title="Paint"
              detail="Color map. The sticker."
              on={settings.showColor}
              source={maps?.color ?? null}
              onClick={() => setSettings({ showColor: !settings.showColor })}
            />
            <MapToggle
              title="Bumps"
              detail="Normal map. Fake hills."
              on={settings.showNormal}
              source={maps?.normal ?? null}
              onClick={() => setSettings({ showNormal: !settings.showNormal })}
            />
            <MapToggle
              title="Shine"
              detail="Specular map. Where it sparkles."
              on={settings.showSpecular}
              source={maps?.specular ?? null}
              onClick={() => setSettings({ showSpecular: !settings.showSpecular })}
            />
            <MapToggle
              title="Reflect"
              detail="Where the cube map is allowed to show."
              on={settings.showReflect}
              source={maps?.reflect ?? null}
              onClick={() => setSettings({ showReflect: !settings.showReflect })}
            />
            <CubeFaces faces={cubeFaces} />
            <p className="text-sm text-muted">
              Turning one off does not delete the picture. The shape just stops using it.
            </p>
          </>
        ) : null}

        {tab === "light" ? (
          <>
            <Slider
              label="Room light"
              min={0}
              max={1}
              step={0.01}
              value={settings.ambient}
              display={settings.ambient <= 0.001 ? "Off" : `${Math.round(settings.ambient * 100)}%`}
              onChange={(ambient) => setSettings({ ambient })}
            />
            <Slider
              label="Lamp"
              min={0}
              max={2.4}
              step={0.01}
              value={settings.pointIntensity}
              display={settings.pointIntensity <= 0.001 ? "Off" : settings.pointIntensity.toFixed(1)}
              onChange={(pointIntensity) => setSettings({ pointIntensity })}
            />
            <Slider
              label="Lamp distance"
              min={2}
              max={6}
              step={0.01}
              value={settings.lightRadius}
              display={settings.lightRadius.toFixed(1)}
              onChange={(lightRadius) => setSettings({ lightRadius })}
            />
            <p className="text-sm text-muted">
              Room light has no direction. The lamp is one bulb. Use Lamp mode on the picture to orbit it.
              Distance is how far that bulb sits from the middle.
            </p>
          </>
        ) : null}

        {tab === "effects" ? (
          <>
            <LabSelect
              label="Pixel effect"
              value={settings.shader}
              onChange={(id) => setSettings({ shader: id as ShaderId })}
            >
              {SHADER_GROUPS.map((group) => (
                <optgroup key={group.id} label={group.label}>
                  {SHADERS.filter((item) => item.group === group.id).map((item) => (
                    <option key={item.id} value={item.id}>
                      {item.name}
                    </option>
                  ))}
                </optgroup>
              ))}
            </LabSelect>
            <p className="text-sm text-muted">{shader.blurb}</p>
            <LabSelect
              label="Particles"
              value={settings.aura}
              onChange={(id) => setSettings({ aura: id as AuraId })}
            >
              {AURAS.map((item) => (
                <option key={item.id} value={item.id}>
                  {item.name}
                </option>
              ))}
            </LabSelect>
            <p className="text-sm text-muted">{aura.blurb}</p>
            {settings.shader === "glass" ? (
              <Slider
                label="Index of refraction"
                min={1.05}
                max={2.4}
                step={0.01}
                value={settings.ior}
                display={settings.ior.toFixed(2)}
                onChange={(ior) => setSettings({ ior })}
              />
            ) : null}
            <SwitchRow
              label="Full scene bloom"
              detail="Smear every bright pixel in the finished picture. The lamp counts. The bloom texture does not."
              on={settings.bloom}
              onClick={() => setSettings({ bloom: !settings.bloom })}
            />
            <Slider
              label="Scene scale"
              min={0}
              max={1.5}
              step={0.01}
              value={settings.bloomStrength}
              display={settings.bloomStrength.toFixed(2)}
              onChange={(bloomStrength) => setSettings({ bloomStrength })}
            />
            <SwitchRow
              label="Bloom mask"
              detail="A second pass. The bloom texture is drawn through the current pixel effect, then smeared and added."
              on={settings.bloomMask}
              onClick={() => setSettings({ bloomMask: !settings.bloomMask })}
            />
            <div className="flex items-center gap-3">
              <Thumb source={maps?.bloom ?? null} />
              <p className="text-sm text-muted">
                Black and white picture. The color bar tints it. The effect you picked also cuts, warps, or glows this pass.
              </p>
            </div>
            <label className="flex flex-col gap-1">
              <span className="flex items-baseline justify-between gap-3 text-sm">
                <span>Mask color</span>
                <span
                  className="inline-block h-4 w-8 rounded-full border border-border"
                  style={{ background: `hsl(${Math.round(settings.bloomHue * 360)} 100% 50%)` }}
                />
              </span>
              <input
                className="hue-bar"
                type="range"
                min={0}
                max={1}
                step={0.001}
                aria-label="Mask color"
                value={settings.bloomHue}
                onChange={(event) => setSettings({ bloomHue: Number(event.target.value) })}
              />
            </label>
            <Slider
              label="Mask scale"
              min={0}
              max={4}
              step={0.01}
              value={settings.bloomMaskScale}
              display={settings.bloomMaskScale.toFixed(2)}
              onChange={(bloomMaskScale) => setSettings({ bloomMaskScale })}
            />
            <Slider
              label="See-through"
              min={0.08}
              max={1}
              step={0.01}
              value={settings.opacity}
              display={settings.opacity > 0.999 ? "Solid" : `${Math.round(settings.opacity * 100)}%`}
              onChange={(opacity) => setSettings({ opacity })}
            />
            {usesBlend(settings) ? (
              <p className="text-sm text-muted">
                Two-pass: the inside is drawn with front faces thrown away, then the outside with back faces
                thrown away.
              </p>
            ) : null}
            <SwitchRow
              label="Wireframe"
              detail="Show the triangle net and drop the sticker."
              on={settings.wireframe}
              onClick={() => setSettings({ wireframe: !settings.wireframe })}
            />
            <SwitchRow
              label="Sky box"
              detail="A picture on a shell. It does not light the shape."
              on={settings.skybox}
              onClick={() => setSettings({ skybox: !settings.skybox })}
            />
          </>
        ) : null}

        {tab === "why" ? (
          <div className="flex flex-col gap-3">
            {lessonsFor(settings, stats.triangles).map((card) => (
              <article key={card.kicker} className="rounded-xl border border-border bg-bg px-3 py-3">
                <p className="text-sm tracking-wide text-primary uppercase">{card.kicker}</p>
                <h2 className="font-display text-lg leading-tight text-fg">{card.title}</h2>
                <p className="mt-1 text-sm text-muted">{card.body}</p>
              </article>
            ))}
          </div>
        ) : null}
      </div>
    </>
  );
}

function MapToggle({
  title,
  detail,
  on,
  source,
  onClick,
}: {
  title: string;
  detail: string;
  on: boolean;
  source: HTMLCanvasElement | null;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      aria-pressed={on}
      onClick={onClick}
      className={cx(
        "flex min-h-11 items-center gap-3 rounded-xl border px-2 py-2 text-left",
        on ? "border-primary bg-bg" : "border-border bg-bg opacity-70",
      )}
    >
      <Thumb source={source} />
      <span className="min-w-0 flex-1">
        <span className="block text-sm text-fg">{title}</span>
        <span className="block text-sm text-muted">{detail}</span>
      </span>
      <span
        className={cx(
          "rounded-full px-3 py-1 text-sm",
          on ? "bg-primary text-primary-fg" : "bg-surface-2 text-muted",
        )}
      >
        {on ? "On" : "Off"}
      </span>
    </button>
  );
}
