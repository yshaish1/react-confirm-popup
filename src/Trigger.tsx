import { cloneElement, useState } from "react";
import { withDefaults } from "./confirm";
import { Popup } from "./Popup";
import type { ReactConfirmPopupProps } from "./types";
import { unwrap } from "./unwrap";

/** Wraps a trigger element and asks for confirmation when it is clicked. */
export function ReactConfirmPopup({
  trigger: rawTrigger,
  onCancel,
  onConfirmClicked,
  onCancelClicked,
  ...options
}: ReactConfirmPopupProps) {
  const trigger = unwrap(rawTrigger);
  const [open, setOpen] = useState<{ anchor: Element | null }>();
  const [count, setCount] = useState(0);

  const element = cloneElement(trigger, {
    "aria-haspopup": "dialog",
    onClick: (event?: { currentTarget?: unknown; defaultPrevented?: boolean }) => {
      trigger.props.onClick?.(event);
      if (event?.defaultPrevented) return;
      const target = event?.currentTarget;
      setOpen({ anchor: target instanceof Element ? target : document.activeElement });
      setCount(count + 1);
    },
  });

  return (
    <>
      {element}
      {open && (
        <Popup
          key={count}
          {...withDefaults(options)}
          anchor={open.anchor}
          onSettle={(confirmed) => {
            if (confirmed) return onConfirmClicked?.();
            onCancel?.();
            onCancelClicked?.();
          }}
          onExited={() => setOpen(undefined)}
        />
      )}
    </>
  );
}
