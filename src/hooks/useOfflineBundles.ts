import { useCallback, useEffect, useState } from "react";
import {
  clearOfflineBundles,
  downloadAllOfflineBundles,
  getOfflineBundleStatusSnapshot,
  OFFLINE_BUNDLES_EVENT,
  refreshOfflineBundleStatus,
} from "../lib/offline-bundle-store";
import type { OfflineBundleStatus } from "../lib/offline-helpers";

export function useOfflineBundles() {
  const [status, setStatus] = useState<OfflineBundleStatus>(() =>
    getOfflineBundleStatusSnapshot()
  );

  useEffect(() => {
    let active = true;
    void refreshOfflineBundleStatus().then((next) => {
      if (active) setStatus(next);
    });

    const onUpdate = (e: Event) => {
      const detail = (e as CustomEvent<OfflineBundleStatus>).detail;
      if (detail && active) {
        setStatus(detail);
      }
    };
    window.addEventListener(OFFLINE_BUNDLES_EVENT, onUpdate);
    return () => {
      active = false;
      window.removeEventListener(OFFLINE_BUNDLES_EVENT, onUpdate);
    };
  }, []);

  const downloadAll = useCallback(async (force = false) => {
    const next = await downloadAllOfflineBundles({ force });
    setStatus(next);
    return next;
  }, []);

  const clearAll = useCallback(async () => {
    const next = await clearOfflineBundles();
    setStatus(next);
    return next;
  }, []);

  return { status, downloadAll, clearAll };
}
