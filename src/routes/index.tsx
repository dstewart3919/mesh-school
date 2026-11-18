import { useEffect, useRef, useState, type ReactNode } from "react";
import { createFileRoute } from "@tanstack/react-router";
import { Box, Camera, Circle, Lightbulb, Rotate3d, Square } from "lucide-react";
import { Controls } from "@/components/mesh-school/controls";
import { Viewport } from "@/components/mesh-school/viewport";
import { SHAPES } from "@/lib/mesh-school/catalog";
import { generateMaps } from "@/lib/mesh-school/textures";
import type { DragMode, Live, MapSet, MeshStats, Settings, ShapeId } from "@/lib/mesh-school/types";
import { DEFAULT_SETTINGS, INITIAL_LIVE } from "@/lib/mesh-school/types";

export const Route = createFileRoute("/")({ component: Home });

function cx(...parts: Array<string | false | undefined>) {
  return parts.filter(Boolean).join(" ");
}

const HINT: Record<DragMode, string> = {
  light: "Drag swings the lamp around the shape. The model and your seat stay put.",
  object: "Drag turns the shape in your hands. The lamp stays where it is.",
  camera: "Drag looks around slowly. Pinch or use the buttons to zoom. The lamp does not move.",
};

function Home() {
  const [settings, setSettingsState] = useState<Settings>(DEFAULT_SETTINGS);
  const [maps, setMaps] = useState<MapSet | null>(null);
  const [stats, setStats] = useState<MeshStats>({ triangles: 0, vertices: 0, detail: "" });
  const [cubeFaces, setCubeFaces] = useState<HTMLCanvasElement[] | null>(null);
  const settingsRef = useRef(settings);
  const liveRef = useRef<Live>({ ...INITIAL_LIVE });
  const mapsRef = useRef<MapSet | null>(null);
  settingsRef.current = settings;

  useEffect(() => {
    const next = generateMaps(settings.style, settings.seed);
    mapsRef.current = next;
    setMaps(next);
  }, [settings.style, settings.seed]);

  const setSettings = (patch: Partial<Settings> | ((current: Settings) => Settings)) => {
    setSettingsState((current) => {
      const next = typeof patch === "function" ? patch(current) : { ...current, ...patch };
      return next;
    });
  };

  return (
    <main className="app-shell bg-bg text-fg">
      <section className="stage">
        <header className="flex items-end justify-between gap-3 px-4 pt-3 pb-2">
          <div>
            <p className="font-display text-2xl leading-none text-fg">Mesh School</p>
            <p className="mt-1 text-sm text-muted">How a 3D picture is built</p>
          </div>
          <p className="text-right text-sm text-muted">
            <span className="font-display text-lg text-fg">
              {stats.triangles ? stats.triangles.toLocaleString() : "…"}
            </span>
            <span className="block">{stats.detail || "triangles"}</span>
          </p>
        </header>
        <div className="grid grid-cols-4 gap-1.5 px-3 pb-3">
          {SHAPES.map((shape) => (
            <button
              key={shape.id}
              type="button"
              className={cx(
                "flex h-12 items-center justify-center gap-1.5 rounded-xl border text-sm",
                settings.shape === shape.id
                  ? "border-primary bg-primary text-primary-fg"
                  : "border-border bg-surface text-fg",
              )}
              aria-label={`${shape.name}, ${shape.note}`}
              onClick={() => setSettings({ shape: shape.id })}
            >
              <ShapeMark id={shape.id} />
              {shape.name}
            </button>
          ))}
        </div>
        <div className="min-h-0 flex-1 px-3">
          <div className="h-full overflow-hidden rounded-2xl border border-border bg-bg">
            <Viewport
              settingsRef={settingsRef}
              liveRef={liveRef}
              mapsRef={mapsRef}
              onStats={setStats}
              onCubeFaces={setCubeFaces}
              dragMode={settings.dragMode}
            />
          </div>
        </div>
        <div className="px-3 pt-3 pb-3">
          <div className="grid grid-cols-3 gap-2">
            <ModeButton
              label="Lamp"
              active={settings.dragMode === "light"}
              onClick={() => setSettings({ dragMode: "light" })}
              icon={<Lightbulb className="h-4 w-4" />}
            />
            <ModeButton
              label="Spin"
              active={settings.dragMode === "object"}
              onClick={() => setSettings({ dragMode: "object" })}
              icon={<Rotate3d className="h-4 w-4" />}
            />
            <ModeButton
              label="Camera"
              active={settings.dragMode === "camera"}
              onClick={() => setSettings({ dragMode: "camera" })}
              icon={<Camera className="h-4 w-4" />}
            />
          </div>
          <p className="px-1 pt-2 text-sm text-muted">{HINT[settings.dragMode]}</p>
        </div>
      </section>
      <section className="dock" aria-label="Studio controls">
        <Controls settings={settings} setSettings={setSettings} maps={maps} cubeFaces={cubeFaces} stats={stats} />
      </section>
    </main>
  );
}

function ModeButton({
  label,
  active,
  onClick,
  icon,
}: {
  label: string;
  active: boolean;
  onClick: () => void;
  icon: ReactNode;
}) {
  return (
    <button
      type="button"
      className={cx(
        "flex h-12 items-center justify-center gap-2 rounded-xl border text-sm",
        active ? "border-primary bg-primary text-primary-fg" : "border-border bg-surface text-fg",
      )}
      aria-pressed={active}
      onClick={onClick}
    >
      {icon}
      {label}
    </button>
  );
}

function ShapeMark({ id }: { id: ShapeId }) {
  if (id === "cube") return <Box className="h-4 w-4 shrink-0" />;
  if (id === "plane") return <Square className="h-4 w-4 shrink-0" />;
  if (id === "torus") {
    return <span className="inline-block h-3.5 w-3.5 shrink-0 rounded-full border-2 border-current" aria-hidden />;
  }
  return <Circle className="h-4 w-4 shrink-0" />;
}
