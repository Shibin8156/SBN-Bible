import { useCallback, useEffect, useState } from "react";
import {
  MALAYALAM_FONT_CHANNEL,
  MALAYALAM_FONT_STORAGE_KEY,
  applyMalayalamFontToDocument,
  getMalayalamFontPreset,
  isValidMalayalamFontId,
  persistAndBroadcastMalayalamFont,
  readStoredMalayalamFontId,
  type MalayalamFontId,
  type MalayalamFontPreset,
} from "../lib/malayalam-font";

export function useMalayalamFont(): {
  fontId: MalayalamFontId;
  preset: MalayalamFontPreset;
  setMalayalamFont: (id: MalayalamFontId) => void;
} {
  const [fontId, setFontId] = useState<MalayalamFontId>(() => {
    const initial = readStoredMalayalamFontId();
    applyMalayalamFontToDocument(initial);
    return initial;
  });

  useEffect(() => {
    applyMalayalamFontToDocument(fontId);
  }, [fontId]);

  useEffect(() => {
    const syncFromExternal = (next: unknown) => {
      if (isValidMalayalamFontId(next)) {
        applyMalayalamFontToDocument(next);
        setFontId(next);
      }
    };

    const handleCustom = (event: Event) => {
      const detail = (event as CustomEvent<MalayalamFontId>).detail;
      syncFromExternal(detail);
    };

    const handleStorage = (event: StorageEvent) => {
      if (event.key === MALAYALAM_FONT_STORAGE_KEY) {
        syncFromExternal(event.newValue);
      }
    };

    window.addEventListener("sbn:malayalam-font-change", handleCustom);
    window.addEventListener("storage", handleStorage);

    let channel: BroadcastChannel | null = null;
    if ("BroadcastChannel" in window) {
      try {
        channel = new BroadcastChannel(MALAYALAM_FONT_CHANNEL);
        channel.onmessage = (msg) => syncFromExternal(msg.data);
      } catch {
        channel = null;
      }
    }

    return () => {
      window.removeEventListener("sbn:malayalam-font-change", handleCustom);
      window.removeEventListener("storage", handleStorage);
      channel?.close();
    };
  }, []);

  const setMalayalamFont = useCallback((nextId: MalayalamFontId) => {
    const applied = persistAndBroadcastMalayalamFont(nextId);
    setFontId(applied.id);
  }, []);

  return {
    fontId,
    preset: getMalayalamFontPreset(fontId),
    setMalayalamFont,
  };
}
