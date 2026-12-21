import {
  cloneElement,
  isValidElement,
  type KeyboardEvent,
  type MouseEvent,
  type ReactElement,
  type ReactNode,
  type SyntheticEvent,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
} from "react";
import { createPortal } from "react-dom";
import { place } from "./position";
import { injectStyles } from "./styles";
import type { ConfirmLabels, ConfirmOptions } from "./types";
import { unwrap } from "./unwrap";

const EXIT_MS = 180;

const LABELS: ConfirmLabels = {
  type: (word) => (
    <>
      Type <b>{word}</b> to confirm
    </>
  ),
  hold: "Keep holding to confirm",
  again: "Press again to confirm",
  error: "Something went wrong. Please try again.",
};

interface PopupProps extends ConfirmOptions {
  /** Runs once, as soon as the popup starts closing. */
  onSettle: (confirmed: boolean) => void;
  /** Runs after the closing animation. */
  onExited: () => void;
}

const isPress = (event: KeyboardEvent) => event.key === "Enter" || event.key === " ";
const stop = (event: SyntheticEvent) => event.stopPropagation();

export function Popup({
  title = "Are you sure?",
  text,
  confirmText = "Confirm",
  cancelText = "Cancel",
  tone = "default",
  theme = "clean",
  colorScheme = "auto",
  mode = "dialog",
  anchor,
  typeToConfirm,
  holdToConfirm,
  dismissible = true,
  className,
  labels,
  onConfirm,
  onSettle,
  onExited,
}: PopupProps) {
  const id = useId();
  const dialogRef = useRef<HTMLDialogElement>(null);
  const actionsRef = useRef<HTMLDivElement>(null);
  const settled = useRef(false);
  const pressed = useRef(false);
  const holdTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const exitTimer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const [typed, setTyped] = useState("");
  const [busy, setBusy] = useState(false);
  const [holding, setHolding] = useState(false);
  const [hint, setHint] = useState<"hold" | "again">();
  const [error, setError] = useState<ReactNode>();

  const label = { ...LABELS, ...labels };
  const popover = mode === "popover" && !!anchor;
  const locked = !!typeToConfirm && typed.trim() !== typeToConfirm;

  // Opens once per mount.
  useLayoutEffect(() => {
    const dialog = dialogRef.current!;
    const root = document.documentElement;
    injectStyles();
    root.style.setProperty("--rcp-gap", `${window.innerWidth - root.clientWidth}px`);
    dialog.showModal();
    const [cancel, confirm] = actionsRef.current!.children;
    const first = dialog.querySelector(".rcp-type input") ?? (tone === "danger" ? cancel : confirm);
    (first as HTMLElement | undefined)?.focus();
    return () => dialog.close();
  }, []);

  useLayoutEffect(() => {
    if (!popover) return;
    const dialog = dialogRef.current!;
    const update = () => {
      const { x, y, side } = place(
        anchor.getBoundingClientRect(),
        dialog.offsetWidth,
        dialog.offsetHeight,
        document.documentElement.clientWidth,
        window.innerHeight,
      );
      dialog.style.setProperty("--rcp-x", `${x}px`);
      dialog.style.setProperty("--rcp-y", `${y}px`);
      dialog.dataset.side = side;
    };
    update();
    const observer = new ResizeObserver(update);
    observer.observe(dialog);
    window.addEventListener("resize", update);
    return () => {
      observer.disconnect();
      window.removeEventListener("resize", update);
    };
  }, [popover, anchor]);

  useEffect(
    () => () => {
      clearTimeout(holdTimer.current);
      clearTimeout(exitTimer.current);
    },
    [],
  );

  const settle = (confirmed: boolean) => {
    if (settled.current) return;
    settled.current = true;
    dialogRef.current?.close();
    // Safari does not focus buttons on click, so the browser cannot restore focus by itself.
    if (anchor instanceof HTMLElement) anchor.focus({ preventScroll: true });
    exitTimer.current = setTimeout(onExited, EXIT_MS);
    onSettle(confirmed);
  };

  const cancel = () => {
    if (!busy) settle(false);
  };

  const confirm = async () => {
    if (busy || locked || settled.current) return;
    setError(undefined);
    setHint(undefined);
    try {
      const result = onConfirm?.();
      if (result instanceof Promise) {
        setBusy(true);
        await result;
      }
    } catch (reason) {
      setBusy(false);
      setError((reason instanceof Error && reason.message) || label.error);
      return;
    }
    settle(true);
  };

  const startHold = () => {
    if (busy || locked || holding) return;
    setHint(undefined);
    setHolding(true);
    holdTimer.current = setTimeout(() => {
      setHolding(false);
      confirm();
    }, holdToConfirm);
  };

  const stopHold = () => {
    if (!holding) return;
    clearTimeout(holdTimer.current);
    setHolding(false);
    setHint("hold");
  };

  const holdProps = holdToConfirm && {
    onPointerDown: (event: { button: number }) => {
      pressed.current = true;
      if (event.button === 0) startHold();
    },
    onPointerUp: stopHold,
    onPointerLeave: stopHold,
    onPointerCancel: stopHold,
    onBlur: stopHold,
    onContextMenu: (event: SyntheticEvent) => event.preventDefault(),
    onKeyDown: (event: KeyboardEvent) => {
      if (!isPress(event)) return;
      event.preventDefault();
      if (!event.repeat) startHold();
    },
    onKeyUp: (event: KeyboardEvent) => {
      if (!isPress(event)) return;
      event.preventDefault();
      stopHold();
    },
    // Screen readers and voice control click without pressing, so they confirm in two steps.
    onClick: () => {
      if (pressed.current) pressed.current = false;
      else if (hint === "again") confirm();
      else setHint("again");
    },
  };

  const button = (raw: ReactNode, kind: "cancel" | "confirm") => {
    const content = unwrap(raw);
    const isConfirm = kind === "confirm";
    const onClick = isConfirm ? confirm : cancel;
    const extra = isConfirm ? holdProps : undefined;
    const disabled = busy || (isConfirm && locked);
    if (isValidElement(content)) {
      const element = content as ReactElement<{ onClick?: (event: MouseEvent) => void; disabled?: boolean }>;
      return cloneElement(element, {
        onClick: (event: MouseEvent) => {
          element.props.onClick?.(event);
          onClick();
        },
        ...(disabled && { disabled }),
        ...extra,
      });
    }
    return (
      <button
        type="button"
        className={`rcp-button rcp-${kind}`}
        disabled={disabled}
        aria-busy={(isConfirm && busy) || undefined}
        data-holding={(isConfirm && holding) || undefined}
        style={isConfirm && holdToConfirm ? ({ "--rcp-hold": `${holdToConfirm}ms` } as object) : undefined}
        onClick={onClick}
        {...extra}
      >
        <span>{content}</span>
      </button>
    );
  };

  return createPortal(
    <dialog
      ref={dialogRef}
      role="alertdialog"
      className={className ? `rcp ${className}` : "rcp"}
      aria-labelledby={`${id}t`}
      aria-describedby={text ? `${id}d` : undefined}
      dir={anchor ? getComputedStyle(anchor).direction : undefined}
      data-theme={theme}
      data-tone={tone}
      data-scheme={colorScheme}
      data-mode={popover ? "popover" : "dialog"}
      onCancel={(event) => {
        event.stopPropagation();
        if (event.target !== event.currentTarget) return;
        event.preventDefault();
        if (dismissible) cancel();
      }}
      onClose={(event) => {
        event.stopPropagation();
        // Browsers force-close on a repeated Escape, even when `cancel` was prevented.
        const dialog = event.currentTarget;
        if (event.target !== dialog || settled.current || dialog.open) return;
        if (busy || !dismissible) dialog.showModal();
        else settle(false);
      }}
      // The popup is a React child of the trigger's parent: keep its events out of clickable rows and cards.
      onClick={(event) => {
        event.stopPropagation();
        if (dismissible && event.target === event.currentTarget) cancel();
      }}
      onPointerDown={stop}
      onMouseDown={stop}
      onKeyDown={(event) => {
        event.stopPropagation();
        // A held Enter that opened the popup must not confirm it as well.
        if (event.repeat && isPress(event) && (event.target as Element).closest("button"))
          event.preventDefault();
      }}
    >
      <div className="rcp-body">
        <div className="rcp-title" id={`${id}t`}>
          {title}
        </div>
        {text && (
          <div className="rcp-text" id={`${id}d`}>
            {text}
          </div>
        )}
        {typeToConfirm && (
          <label className="rcp-type">
            <span>{label.type(typeToConfirm)}</span>
            <input
              value={typed}
              disabled={busy}
              autoComplete="off"
              autoCapitalize="off"
              spellCheck={false}
              onChange={(event) => setTyped(event.target.value)}
              onKeyDown={(event) => {
                if (event.key === "Enter" && !event.repeat && !holdToConfirm) confirm();
              }}
            />
          </label>
        )}
        {error && (
          <div className="rcp-error" role="alert">
            {error}
          </div>
        )}
        {holdToConfirm && (
          <div className="rcp-hint" role="status">
            {hint && label[hint]}
          </div>
        )}
        <div className="rcp-actions" ref={actionsRef}>
          {button(cancelText, "cancel")}
          {button(confirmText, "confirm")}
        </div>
      </div>
    </dialog>,
    document.body,
  );
}
