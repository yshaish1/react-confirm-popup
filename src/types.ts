import type { ReactElement, ReactNode } from "react";

export type ConfirmTheme = "clean" | "glass" | "brutalist" | "terminal";

export interface ConfirmLabels {
  /** Label above the type-to-confirm input. */
  type: (word: string) => ReactNode;
  /** Hint shown when a hold-to-confirm button is released too early. */
  hold: ReactNode;
  /** Hold-to-confirm fallback for assistive technology that can only click. */
  again: ReactNode;
  /** Shown when `onConfirm` fails without an error message. */
  error: ReactNode;
}

export interface ConfirmOptions {
  title?: ReactNode;
  text?: ReactNode;
  /** Button label, or your own button element. */
  confirmText?: ReactNode;
  /** Button label, or your own button element. */
  cancelText?: ReactNode;
  /** `danger` turns the confirm button red and focuses Cancel first. */
  tone?: "default" | "danger";
  theme?: ConfirmTheme;
  /** `auto` follows the page's CSS `color-scheme`. */
  colorScheme?: "auto" | "light" | "dark";
  /** `popover` opens next to the anchor, and as a bottom sheet on phones. */
  mode?: "dialog" | "popover";
  /** Element a popover points to. The trigger component sets it for you. */
  anchor?: Element | null;
  /** Word the user must type before confirming. */
  typeToConfirm?: string;
  /** Milliseconds the confirm button must be held. */
  holdToConfirm?: number;
  /** Allow Escape and backdrop clicks to cancel. Default `true`. */
  dismissible?: boolean;
  /** Extra class for the dialog element. */
  className?: string;
  /** Translate the built-in helper texts. */
  labels?: Partial<ConfirmLabels>;
  /** Return a promise to show a loading state. If it rejects, the popup stays open and shows the error. */
  onConfirm?: () => unknown;
}

export type ConfirmDefaults = Omit<ConfirmOptions, "anchor" | "onConfirm">;

export interface ReactConfirmPopupProps extends Omit<ConfirmOptions, "anchor"> {
  /** Element that opens the popup when clicked. */
  // biome-ignore lint/suspicious/noExplicitAny: any element that accepts onClick
  trigger: ReactElement<any>;
  onCancel?: () => unknown;
  /** 1.x handler. Runs after the popup closes; use `onConfirm` for loading and error states. */
  onConfirmClicked?: () => unknown;
  /** 1.x handler, same as `onCancel`. */
  onCancelClicked?: () => unknown;
}
