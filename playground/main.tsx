import { type ReactNode, StrictMode, useEffect, useState } from "react";
import ReactConfirmPopup, { type ConfirmTheme, confirm } from "react-confirm-popup";
import { createRoot } from "react-dom/client";
import { type Settings, type Style, toCode } from "./code";
import "./style.css";

const THEMES: { id: ConfirmTheme; note: string }[] = [
  { id: "clean", note: "Neutral. Fits most apps." },
  { id: "glass", note: "Translucent with bright edges." },
  { id: "brutalist", note: "Thick lines, hard shadow." },
  { id: "terminal", note: "Monospace and sharp." },
];

const API: [name: string, type: string, note: string][] = [
  ["title", "ReactNode", "Heading. Default “Are you sure?”"],
  ["text", "ReactNode", "Details under the heading."],
  ["confirmText, cancelText", "ReactNode", "Labels, or your own button elements."],
  ["tone", "“default” | “danger”", "Danger is red and focuses Cancel first."],
  ["theme", "“clean” | “glass” | “brutalist” | “terminal”", "The look."],
  ["colorScheme", "“auto” | “light” | “dark”", "Auto follows the page’s CSS color-scheme."],
  ["mode", "“dialog” | “popover”", "Popover opens next to its button, and as a sheet on phones."],
  ["anchor", "Element", "What a confirm() popover points to."],
  ["typeToConfirm", "string", "A word the user must type first."],
  ["holdToConfirm", "number", "How long to hold the button, in milliseconds."],
  ["dismissible", "boolean", "Let Escape and backdrop clicks cancel. Default true."],
  ["onConfirm", "() => unknown", "Return a promise for a loading state. Reject to show an error."],
  ["labels", "object", "Translate the helper texts: type, hold, again, error."],
  ["className", "string", "Extra class for the dialog element."],
];

const wait = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

function Choice<T extends string>(props: {
  label: string;
  value: T;
  options: readonly T[];
  onChange: (value: T) => void;
}) {
  return (
    <fieldset className="choice">
      <legend>{props.label}</legend>
      <div>
        {props.options.map((option) => (
          <label key={option}>
            <input
              type="radio"
              name={props.label}
              checked={option === props.value}
              onChange={() => props.onChange(option)}
            />
            <span>{option}</span>
          </label>
        ))}
      </div>
    </fieldset>
  );
}

function Text(props: { label: string; value: string; onChange: (value: string) => void }) {
  return (
    <label className="text">
      <span>{props.label}</span>
      <input value={props.value} onChange={(event) => props.onChange(event.target.value)} />
    </label>
  );
}

function Toggle(props: { label: string; checked: boolean; onChange: (checked: boolean) => void }) {
  return (
    <label className="toggle">
      <input
        type="checkbox"
        checked={props.checked}
        onChange={(event) => props.onChange(event.target.checked)}
      />
      <span>{props.label}</span>
    </label>
  );
}

function Copy({ text, children }: { text: string; children: ReactNode }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      className="copy"
      onClick={async () => {
        await navigator.clipboard.writeText(text);
        setCopied(true);
        setTimeout(() => setCopied(false), 1500);
      }}
    >
      <span aria-live="polite">{copied ? "Copied" : children}</span>
    </button>
  );
}

function App() {
  const [dark, setDark] = useState(() => matchMedia("(prefers-color-scheme: dark)").matches);
  const [rtl, setRtl] = useState(false);
  const [style, setStyle] = useState<Style>("function");
  const [fails, setFails] = useState(false);
  const [answer, setAnswer] = useState<string>();
  const [settings, setSettings] = useState<Settings>({
    title: "Delete this project?",
    text: "All 24 files will be removed. This cannot be undone.",
    confirmText: "Delete",
    cancelText: "Keep it",
    tone: "danger",
    theme: "clean",
    mode: "dialog",
  });
  const set = (change: Partial<Settings>) => setSettings((current) => ({ ...current, ...change }));

  useEffect(() => {
    document.documentElement.style.colorScheme = dark ? "dark" : "light";
    document.documentElement.dir = rtl ? "rtl" : "ltr";
  }, [dark, rtl]);

  const save = async () => {
    await wait(1200);
    if (fails) throw new Error("The server did not answer. Try again.");
  };
  const options = { ...settings, onConfirm: settings.onConfirm && save };
  const code = toCode(settings, style);
  const report = (ok: boolean) => setAnswer(ok ? "true" : "false");

  return (
    <>
      <header>
        <strong>react-confirm-popup</strong>
        <nav>
          <Toggle label="Dark" checked={dark} onChange={setDark} />
          <Toggle label="RTL" checked={rtl} onChange={setRtl} />
          <a href="https://github.com/yshaish1/react-confirm-popup">GitHub</a>
        </nav>
      </header>

      <main>
        <section className="hero">
          <h1>
            Ask first. <em>Then delete.</em>
          </h1>
          <p>
            Confirm dialogs for React that you can simply await. Accessible, themed, 5 kB and no dependencies.
          </p>
          <div className="install">
            <code>npm install react-confirm-popup</code>
            <Copy text="npm install react-confirm-popup">Copy</Copy>
          </div>
        </section>

        <section>
          <h2>Four looks</h2>
          <div className="themes">
            {THEMES.map(({ id, note }) => (
              <button
                key={id}
                type="button"
                className={`theme theme-${id}`}
                onClick={async () => {
                  set({ theme: id });
                  report(await confirm({ theme: id, title: `This is ${id}`, text: note }));
                }}
              >
                <b>{id}</b>
                <span>{note}</span>
              </button>
            ))}
          </div>
        </section>

        <section>
          <h2>Build yours</h2>
          <div className="builder">
            <form onSubmit={(event) => event.preventDefault()}>
              <Choice
                label="Theme"
                value={settings.theme!}
                options={THEMES.map((theme) => theme.id)}
                onChange={(theme) => set({ theme })}
              />
              <Choice
                label="Tone"
                value={settings.tone!}
                options={["default", "danger"]}
                onChange={(tone) => set({ tone })}
              />
              <Choice
                label="Opens as"
                value={settings.mode!}
                options={["dialog", "popover"]}
                onChange={(mode) => set({ mode })}
              />
              <Text label="Title" value={settings.title} onChange={(title) => set({ title })} />
              <Text label="Text" value={settings.text} onChange={(text) => set({ text })} />
              <div className="pair">
                <Text
                  label="Confirm button"
                  value={settings.confirmText}
                  onChange={(confirmText) => set({ confirmText })}
                />
                <Text
                  label="Cancel button"
                  value={settings.cancelText}
                  onChange={(cancelText) => set({ cancelText })}
                />
              </div>
              <Toggle
                label="Type a word to unlock"
                checked={!!settings.typeToConfirm}
                onChange={(on) => set({ typeToConfirm: on ? "DELETE" : undefined })}
              />
              <Toggle
                label="Hold the button to confirm"
                checked={!!settings.holdToConfirm}
                onChange={(on) => set({ holdToConfirm: on ? 1200 : undefined })}
              />
              <Toggle
                label="Escape and outside clicks cancel"
                checked={settings.dismissible !== false}
                onChange={(on) => set({ dismissible: on ? undefined : false })}
              />
              <Toggle
                label="Wait for the server"
                checked={!!settings.onConfirm}
                onChange={(on) => set({ onConfirm: on ? save : undefined })}
              />
              {settings.onConfirm && (
                <Toggle label="Make the server fail" checked={fails} onChange={setFails} />
              )}
            </form>

            <div className="result">
              <div className="stage">
                {style === "function" ? (
                  <button
                    type="button"
                    className="primary"
                    onClick={async (event) =>
                      report(await confirm({ ...options, anchor: event.currentTarget }))
                    }
                  >
                    Delete project
                  </button>
                ) : (
                  <ReactConfirmPopup
                    {...options}
                    trigger={
                      <button type="button" className="primary">
                        Delete project
                      </button>
                    }
                    onConfirmClicked={() => report(true)}
                    onCancel={() => report(false)}
                  />
                )}
                <output>{answer ? `Answer: ${answer}` : "Click to try it"}</output>
              </div>
              <div className="code">
                <Choice
                  label="Use it as a"
                  value={style}
                  options={["function", "component"]}
                  onChange={setStyle}
                />
                {/* biome-ignore lint/a11y/noNoninteractiveTabindex: lets the keyboard scroll it */}
                <pre dir="ltr" tabIndex={0}>
                  <code>{code}</code>
                </pre>
                <Copy text={code}>Copy code</Copy>
              </div>
            </div>
          </div>
        </section>

        <section>
          <h2>Every option</h2>
          <p>The same options work in confirm(), on the component, and as defaults on ConfirmHost.</p>
          <dl className="api">
            {API.map(([name, type, note]) => (
              <div key={name}>
                <dt>
                  <code>{name}</code>
                </dt>
                <dd>
                  <span>{note}</span>
                  <code dir="ltr">{type}</code>
                </dd>
              </div>
            ))}
          </dl>
        </section>
      </main>
    </>
  );
}

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <App />
  </StrictMode>,
);
