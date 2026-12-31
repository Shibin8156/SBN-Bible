import { Volume2, Disc3, Play, Square } from "lucide-react";
import { ALL_PAD_KEYS, type PadKeyNote } from "../../lib/ambient-pad";

interface AmbientPadControlBarProps {
  open: boolean;
  isMl: boolean;
  playing: boolean;
  activeKey: PadKeyNote;
  followSongKey: boolean;
  volume: number;
  effectiveSongKey: string;
  onTogglePlay: () => void;
  onSelectKey: (key: PadKeyNote) => void;
  onToggleFollowSongKey: () => void;
  onChangeVolume: (next: number) => void;
}

export function AmbientPadControlBar({
  open,
  isMl,
  playing,
  activeKey,
  followSongKey,
  volume,
  effectiveSongKey,
  onTogglePlay,
  onSelectKey,
  onToggleFollowSongKey,
  onChangeVolume,
}: AmbientPadControlBarProps) {
  if (!open) return null;

  return (
    <div
      data-testid="projector-ambient-pad-bar"
      className="shrink-0 border-b border-emerald-400/25 bg-[#0b1116] px-3.5 py-2.5 space-y-2 text-xs"
    >
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            data-testid="studio-pad-play-toggle-btn"
            onClick={onTogglePlay}
            className={`inline-flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-bold whitespace-nowrap cursor-pointer transition-colors ${
              playing
                ? "bg-emerald-400 text-[#05140d] hover:bg-emerald-300"
                : "border border-emerald-400/45 bg-emerald-500/15 text-emerald-100 hover:bg-emerald-500/25"
            }`}
          >
            {playing ? (
              <Square className="h-3 w-3 fill-current" aria-hidden="true" />
            ) : (
              <Play className="h-3 w-3 fill-current" aria-hidden="true" />
            )}
            <span>
              {playing
                ? isMl
                  ? `പാഡ് നിർത്തുക (${activeKey})`
                  : `Stop Pad (${activeKey})`
                : isMl
                  ? `ആംബിയന്റ് പാഡ് (${activeKey})`
                  : `Play Warm Pad (${activeKey})`}
            </span>
          </button>

          <button
            type="button"
            data-testid="studio-pad-follow-key-btn"
            aria-pressed={followSongKey}
            onClick={onToggleFollowSongKey}
            className={`inline-flex items-center gap-1 rounded-md border px-2.5 py-1 text-[11px] font-semibold whitespace-nowrap cursor-pointer transition-colors ${
              followSongKey
                ? "border-[#d4b47b]/60 bg-[#d4b47b]/15 text-[#f0dec0]"
                : "border-white/10 bg-black/35 text-zinc-400 hover:text-zinc-200"
            }`}
          >
            <Disc3 className="h-3 w-3" aria-hidden="true" />
            <span>
              {followSongKey
                ? `Auto-Follow Key${effectiveSongKey ? ` (${effectiveSongKey})` : ""}`
                : "Manual Key"}
            </span>
          </button>
        </div>

        <label className="inline-flex items-center gap-2 text-[11px] text-zinc-300 min-w-[140px]">
          <Volume2 className="h-3.5 w-3.5 text-emerald-300 shrink-0" aria-hidden="true" />
          <span className="sr-only">Ambient worship pad volume</span>
          <input
            type="range"
            min={5}
            max={100}
            step={1}
            data-testid="studio-pad-volume-slider"
            value={Math.round(volume * 100)}
            onChange={(e) => onChangeVolume(Number(e.target.value) / 100)}
            aria-label="Ambient worship pad volume"
            className="w-24 sm:w-28 accent-emerald-400 cursor-pointer"
          />
          <span className="font-mono-tabular w-8 text-right text-zinc-400">
            {Math.round(volume * 100)}%
          </span>
        </label>
      </div>

      <div
        role="group"
        aria-label="Ambient worship pad key"
        className="flex flex-wrap items-center gap-1"
      >
        {ALL_PAD_KEYS.map((note) => {
          const selected = activeKey === note;
          return (
            <button
              key={note}
              type="button"
              data-testid={`studio-pad-key-${note}`}
              onClick={() => onSelectKey(note)}
              className={`rounded-md border px-2 py-1 text-[11px] font-mono-tabular font-bold whitespace-nowrap cursor-pointer transition-colors ${
                selected
                  ? "border-emerald-400 bg-emerald-400/25 text-emerald-100"
                  : "border-white/10 bg-[#080b0f] text-zinc-300 hover:border-emerald-400/45 hover:text-white"
              }`}
            >
              {note}
            </button>
          );
        })}
      </div>
    </div>
  );
}
