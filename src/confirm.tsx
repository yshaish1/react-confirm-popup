import { useLayoutEffect, useRef, useSyncExternalStore } from "react";
import { createRoot } from "react-dom/client";
import { Popup } from "./Popup";
import type { ConfirmDefaults, ConfirmOptions } from "./types";

interface Request {
  id: number;
  options: ConfirmOptions;
  resolve: (confirmed: boolean) => void;
}

interface Host {
  defaults: ConfirmDefaults;
}

let nextId = 0;
let queue: Request[] = [];
/** The last host shows the popups. */
let hosts: Host[] = [];
let hasOwnRoot = false;
const listeners = new Set<() => void>();

const emit = () => {
  for (const listener of listeners) listener();
};
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => listeners.delete(listener);
};

/** Later options win, but `undefined` never hides a default. */
export function withDefaults<T extends object>(
  options: T,
  defaults: object = hosts.at(-1)?.defaults ?? {},
): T {
  const set = Object.entries(options).filter(([, value]) => value !== undefined);
  return { ...defaults, ...Object.fromEntries(set) } as T;
}

function ensureHost() {
  if (hosts.length || hasOwnRoot) return;
  hasOwnRoot = true;
  createRoot(document.body.appendChild(document.createElement("div"))).render(<ConfirmHost own />);
}

/**
 * Optional. Sets defaults for every popup and lets `confirm()` content use your React context.
 * Render it once, near the root of your app.
 */
export function ConfirmHost({ own, ...defaults }: ConfirmDefaults & { /** @internal */ own?: boolean }) {
  const host = useRef<Host>({ defaults }).current;
  const request = useSyncExternalStore(
    subscribe,
    () => (hosts.at(-1) === host ? queue[0] : undefined),
    () => undefined,
  );

  useLayoutEffect(() => {
    host.defaults = defaults;
  });

  useLayoutEffect(() => {
    // The automatic host goes first, so any host in the app takes over from it.
    hosts = own ? [host, ...hosts] : [...hosts, host];
    emit();
    return () => {
      hosts = hosts.filter((other) => other !== host);
      emit();
      // Someone may still be awaiting an answer.
      queueMicrotask(() => queue.length && ensureHost());
    };
  }, [host, own]);

  if (!request) return null;
  return (
    <Popup
      key={request.id}
      {...withDefaults(request.options, defaults)}
      onSettle={request.resolve}
      onExited={() => {
        queue = queue.filter((other) => other !== request);
        emit();
      }}
    />
  );
}

/** Asks the user to confirm. Resolves to `true` or `false`; several calls wait for each other. */
export async function confirm(options: ConfirmOptions | string = {}): Promise<boolean> {
  if (typeof document === "undefined") {
    throw new Error(
      "react-confirm-popup: confirm() needs a browser. Call it from an event handler or an effect.",
    );
  }
  return new Promise((resolve) => {
    const request = {
      id: nextId++,
      options: typeof options === "string" ? { title: options } : options,
      resolve,
    };
    queue = [...queue, request];
    ensureHost();
    emit();
  });
}
