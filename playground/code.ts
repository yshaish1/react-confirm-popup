import type { ConfirmOptions } from "react-confirm-popup";

export type Style = "function" | "component";
export type Settings = Omit<ConfirmOptions, "title" | "text" | "confirmText" | "cancelText" | "anchor"> & {
  title: string;
  text: string;
  confirmText: string;
  cancelText: string;
};

const DEFAULTS: Partial<Settings> = {
  text: "",
  confirmText: "Confirm",
  cancelText: "Cancel",
  tone: "default",
  theme: "clean",
  colorScheme: "auto",
  mode: "dialog",
  dismissible: true,
};

/** The code for the current settings, without anything that equals a default. */
export function toCode(settings: Settings, style: Style) {
  const entries = Object.entries(settings).filter(
    ([key, value]) => value !== undefined && key !== "onConfirm" && value !== DEFAULTS[key as keyof Settings],
  );
  const popover = settings.mode === "popover";
  if (style === "function") {
    const lines = entries.map(([key, value]) => `  ${key}: ${JSON.stringify(value)},`);
    if (popover) lines.push("  anchor: event.currentTarget,");
    if (settings.onConfirm) lines.push("  onConfirm: () => deleteProject(),");
    return `import { confirm } from "react-confirm-popup";\n\nconst ok = await confirm({\n${lines.join("\n")}\n});`;
  }
  const props = entries.map(([key, value]) =>
    typeof value === "string" && !/["\\]/.test(value)
      ? `  ${key}="${value}"`
      : `  ${key}={${JSON.stringify(value)}}`,
  );
  props.push(settings.onConfirm ? "  onConfirm={() => deleteProject()}" : "  onConfirm={deleteProject}");
  return `import ReactConfirmPopup from "react-confirm-popup";\n\n<ReactConfirmPopup\n  trigger={<button>Delete project</button>}\n${props.join("\n")}\n/>`;
}
