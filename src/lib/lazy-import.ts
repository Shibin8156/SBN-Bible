import { lazy, type ComponentType, type LazyExoticComponent } from "react";

export const CHUNK_RELOAD_STORAGE_KEY = "sbn_chunk_reload_at_v1";
export const CHUNK_RELOAD_COOLDOWN_MS = 15_000;

export function isDynamicImportError(error: unknown): boolean {
  const message =
    error instanceof Error
      ? error.message
      : typeof error === "string"
        ? error
        : String(error ?? "");
  return /Failed to fetch dynamically imported module|Importing a module script failed|error loading dynamically imported module|Loading chunk|Outdated Optimize Dep|Unable to preload CSS/i.test(
    message
  );
}

export function canTriggerAutoChunkReload(
  nowMs: number,
  storage?: Pick<Storage, "getItem" | "setItem">
): boolean {
  const store =
    storage ??
    (typeof window !== "undefined" ? window.sessionStorage : undefined);
  if (!store) return false;
  try {
    const raw = store.getItem(CHUNK_RELOAD_STORAGE_KEY);
    const lastReloadAt = raw ? Number(raw) : NaN;
    if (Number.isFinite(lastReloadAt) && nowMs - lastReloadAt < CHUNK_RELOAD_COOLDOWN_MS) {
      return false;
    }
    store.setItem(CHUNK_RELOAD_STORAGE_KEY, String(nowMs));
    return true;
  } catch {
    return false;
  }
}

export function tryAutoReloadOnceForStaleChunk(): boolean {
  if (typeof window === "undefined") return false;
  if (!canTriggerAutoChunkReload(Date.now())) return false;
  try {
    window.location.reload();
    return true;
  } catch {
    return false;
  }
}

export async function retryDynamicImport<T>(
  loader: () => Promise<T>,
  options?: {
    retryDelaysMs?: ReadonlyArray<number>;
    waitFn?: (ms: number) => Promise<void>;
    onPermanentDynamicError?: (err: unknown) => boolean;
  }
): Promise<T> {
  const delays = options?.retryDelaysMs ?? [250, 650];
  const wait =
    options?.waitFn ??
    ((ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms)));

  let lastError: unknown;
  for (let attempt = 0; attempt <= delays.length; attempt++) {
    try {
      return await loader();
    } catch (err) {
      lastError = err;
      if (!isDynamicImportError(err)) {
        throw err;
      }
      if (attempt < delays.length) {
        await wait(delays[attempt]);
      }
    }
  }

  const triggeredReload = options?.onPermanentDynamicError
    ? options.onPermanentDynamicError(lastError)
    : tryAutoReloadOnceForStaleChunk();

  if (triggeredReload) {
    // Wait briefly so navigation completes before React ErrorBoundary catches
    await wait(3000);
  }

  throw lastError;
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function lazyWithRetry<TModule, TComponent extends ComponentType<any>>(
  loader: () => Promise<TModule>,
  pick: (mod: TModule) => TComponent
): LazyExoticComponent<TComponent> {
  return lazy(() =>
    retryDynamicImport(loader).then((mod) => ({
      default: pick(mod),
    }))
  );
}
