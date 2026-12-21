interface Lazy {
  $$typeof: symbol;
  _init: (payload: unknown) => unknown;
  _payload: unknown;
}

/** Elements passed from a server component can arrive as lazy references, which `cloneElement` cannot handle. */
export function unwrap<T>(node: T): T {
  const lazy = node as unknown as Lazy | null | undefined;
  return lazy?.$$typeof === Symbol.for("react.lazy") ? (lazy._init(lazy._payload) as T) : node;
}
