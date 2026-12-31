import { useState } from "react";
import { BookmarkPlus, Layers, X } from "lucide-react";
import type { LiveSceneMacro } from "../../lib/live-scenes";

interface LiveScenesStripProps {
  isMl: boolean;
  builtInScenes: LiveSceneMacro[];
  customScenes: LiveSceneMacro[];
  activeSceneId: string | null;
  onApplyScene: (scene: LiveSceneMacro) => void;
  onSaveCurrentScene: (label: string) => void;
  onDeleteCustomScene: (id: string) => void;
}

export function LiveScenesStrip({
  isMl,
  builtInScenes,
  customScenes,
  activeSceneId,
  onApplyScene,
  onSaveCurrentScene,
  onDeleteCustomScene,
}: LiveScenesStripProps) {
  const [savingOpen, setSavingOpen] = useState(false);
  const [nameDraft, setNameDraft] = useState("");

  function handleSave(e: React.FormEvent) {
    e.preventDefault();
    const cleaned = nameDraft.trim();
    if (!cleaned) return;
    onSaveCurrentScene(cleaned);
    setNameDraft("");
    setSavingOpen(false);
  }

  return (
    <div
      data-testid="live-scenes-strip"
      className="border-t border-white/[0.08] px-3.5 py-2 space-y-1.5"
    >
      <div className="flex items-center justify-between gap-2 text-[11px]">
        <span className="inline-flex items-center gap-1 text-zinc-400 font-medium">
          <Layers className="h-3 w-3 text-[#d4b47b]" aria-hidden="true" />
          <span>{isMl ? "സീനുകൾ" : "Live Scenes"}</span>
        </span>
        <button
          type="button"
          data-testid="live-scene-save-toggle-btn"
          onClick={() => setSavingOpen((v) => !v)}
          className="inline-flex items-center gap-1 text-[10px] font-semibold text-[#d4b47b] hover:text-[#f0dec0] cursor-pointer whitespace-nowrap"
        >
          <BookmarkPlus className="h-3 w-3" aria-hidden="true" />
          <span>{isMl ? "സേവ്" : "Save Look"}</span>
        </button>
      </div>

      <div className="flex flex-wrap items-center gap-1">
        {builtInScenes.map((scene) => {
          const active = activeSceneId === scene.id;
          return (
            <button
              key={scene.id}
              type="button"
              data-testid={`live-scene-btn-${scene.id}`}
              aria-pressed={active}
              onClick={() => onApplyScene(scene)}
              className={`rounded-md border px-2 py-1 text-[11px] font-semibold whitespace-nowrap cursor-pointer transition-colors ${
                active
                  ? "border-[#d4b47b] bg-[#d4b47b] text-[#14100b]"
                  : "border-white/10 bg-[#080c12] text-zinc-200 hover:border-[#d4b47b]/55 hover:text-white"
              }`}
            >
              {isMl ? scene.labelMl : scene.label}
            </button>
          );
        })}

        {customScenes.map((scene) => {
          const active = activeSceneId === scene.id;
          return (
            <span
              key={scene.id}
              className={`inline-flex items-center rounded-md border text-[11px] font-semibold overflow-hidden ${
                active
                  ? "border-sky-400 bg-sky-500/25 text-white"
                  : "border-sky-400/30 bg-sky-500/10 text-sky-200"
              }`}
            >
              <button
                type="button"
                data-testid={`live-scene-custom-${scene.id}`}
                onClick={() => onApplyScene(scene)}
                className="px-2 py-1 whitespace-nowrap cursor-pointer hover:text-white"
              >
                {scene.label}
              </button>
              <button
                type="button"
                aria-label={`Delete saved scene ${scene.label}`}
                onClick={() => onDeleteCustomScene(scene.id)}
                className="px-1 py-1 text-zinc-400 hover:text-rose-300 border-l border-white/10 cursor-pointer"
              >
                <X className="h-2.5 w-2.5" aria-hidden="true" />
              </button>
            </span>
          );
        })}
      </div>

      {savingOpen && (
        <form onSubmit={handleSave} className="flex items-center gap-1.5 pt-1">
          <input
            type="text"
            data-testid="live-scene-name-input"
            value={nameDraft}
            onChange={(e) => setNameDraft(e.target.value)}
            placeholder="Scene name (e.g. Communion)"
            aria-label="Custom live scene name"
            maxLength={28}
            className="flex-1 min-w-0 rounded-md border border-white/15 bg-[#080c12] px-2.5 py-1 text-[11px] text-white placeholder:text-zinc-500 focus:border-[#d4b47b] focus:outline-none"
          />
          <button
            type="submit"
            data-testid="live-scene-save-confirm-btn"
            className="rounded-md bg-[#d4b47b] px-2.5 py-1 text-[11px] font-bold text-[#14100b] hover:bg-[#e5c997] cursor-pointer whitespace-nowrap"
          >
            Save
          </button>
        </form>
      )}
    </div>
  );
}
