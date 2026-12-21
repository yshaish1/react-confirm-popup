<div align="center">

# react-confirm-popup

**Confirm dialogs for React that you can simply `await`.**

[![npm version](https://img.shields.io/npm/v/react-confirm-popup.svg?style=flat-square)](https://www.npmjs.com/package/react-confirm-popup)
[![npm downloads](https://img.shields.io/npm/dm/react-confirm-popup.svg?style=flat-square)](https://www.npmjs.com/package/react-confirm-popup)
[![CI](https://img.shields.io/github/actions/workflow/status/yshaish1/react-confirm-popup/ci.yml?branch=main&style=flat-square)](https://github.com/yshaish1/react-confirm-popup/actions)

<img src="https://raw.githubusercontent.com/yshaish1/react-confirm-popup/main/media/demo.gif" width="720" alt="A delete button opens a confirm dialog, shown in the clean, glass, brutalist and terminal themes" />

[**Try it on StackBlitz**](https://stackblitz.com/github/yshaish1/react-confirm-popup/tree/main/playground?file=main.tsx)

</div>

```tsx
import { confirm } from "react-confirm-popup";

if (await confirm({ title: "Delete this project?", tone: "danger" })) {
  deleteProject();
}
```

No provider, no CSS import, no state to manage.

- **Two ways to use it:** `await confirm()` from anywhere, or a component around your button.
- **Four themes** in light and dark: clean, glass, brutalist, terminal.
- **Extra safety when you need it:** type a word, or hold the button.
- **Loading and error states** when you return a promise.
- **Accessible:** native `<dialog>`, focus handling, keyboard and screen reader support, reduced motion, RTL.
- **Small:** 5 kB gzipped with styles, zero dependencies.

## Install

```bash
npm install react-confirm-popup
```

Needs React 18 or newer. Works with Next.js, Vite and any other bundler without configuration.

## Usage

### Function

```tsx
const ok = await confirm("Leave without saving?");
```

`confirm()` resolves to `true` or `false`. Cancel, Escape and clicking outside all give `false`. Call it in the browser: from an event handler or an effect.

### Component

```tsx
import ReactConfirmPopup from "react-confirm-popup";

<ReactConfirmPopup
  trigger={<button>Delete</button>}
  title="Delete this project?"
  tone="danger"
  onConfirm={deleteProject}
/>;
```

## Recipes

### Wait for the server

Return a promise from `onConfirm`. The button shows a spinner until it settles. If it rejects, the popup stays open, shows the error's message and lets the user try again.

```tsx
await confirm({
  title: "Delete account?",
  tone: "danger",
  onConfirm: async () => {
    const response = await fetch("/api/account", { method: "DELETE" });
    if (!response.ok) throw new Error("Could not delete the account. Try again.");
  },
});
```

### Type a word to unlock

```tsx
await confirm({ title: "Delete production?", tone: "danger", typeToConfirm: "production" });
```

### Hold to confirm

```tsx
await confirm({ title: "Send to 12,000 people?", confirmText: "Send", holdToConfirm: 1200 });
```

Works with a pointer, Space and Enter. Screen reader clicks, which cannot hold, confirm in two steps.

### Popover next to the button

```tsx
<ReactConfirmPopup trigger={<button>Remove</button>} title="Remove this row?" mode="popover" onConfirm={remove} />;

// or
onClick={async (event) => {
  if (await confirm({ title: "Remove this row?", mode: "popover", anchor: event.currentTarget })) remove();
}}
```

On phones it opens as a bottom sheet.

### Defaults for the whole app

`ConfirmHost` is optional. Render it once to set defaults, and to use your own React context inside `confirm()` content.

```tsx
import { ConfirmHost } from "react-confirm-popup";

<ConfirmHost theme="glass" cancelText="Go back" />;
```

### Your brand

```css
.rcp {
  --rcp-accent: #5b3bd1;
  --rcp-accent-fg: #fff;
  --rcp-radius: 12px;
}
```

Other variables: `--rcp-bg`, `--rcp-fg`, `--rcp-muted`, `--rcp-border`, `--rcp-danger`, `--rcp-danger-fg`, `--rcp-error`, `--rcp-cancel`, `--rcp-field`, `--rcp-font`, `--rcp-button-border`, `--rcp-button-radius`, `--rcp-shadow`, `--rcp-backdrop`, `--rcp-blur`.

You can also pass your own button elements as `confirmText` and `cancelText`.

### Dark mode

By default the popup follows your page's CSS [`color-scheme`](https://developer.mozilla.org/docs/Web/CSS/color-scheme). If your dark mode is only a class, add `color-scheme: dark` to it, or pass `colorScheme="dark"`.

### Other languages

```tsx
<ConfirmHost
  title="בטוח?"
  confirmText="אישור"
  cancelText="ביטול"
  labels={{ type: (word) => <>יש להקליד {word}</>, hold: "להמשיך ללחוץ", again: "ללחוץ שוב", error: "משהו השתבש" }}
/>
```

Right-to-left layout follows the page's `dir`.

### Strict Content Security Policy

If your policy blocks inline styles, import the stylesheet yourself. The automatic one is then skipped.

```tsx
import "react-confirm-popup/styles.css";
```

## Options

The same options work in `confirm()`, on the component, and (except `anchor` and `onConfirm`) on `ConfirmHost`.

| Option | Type | Default | |
| --- | --- | --- | --- |
| `title` | `ReactNode` | `"Are you sure?"` | Heading |
| `text` | `ReactNode` | | Details under the heading |
| `confirmText` | `ReactNode` | `"Confirm"` | Label, or your own button element |
| `cancelText` | `ReactNode` | `"Cancel"` | Label, or your own button element |
| `tone` | `"default" \| "danger"` | `"default"` | Danger is red and focuses Cancel first |
| `theme` | `"clean" \| "glass" \| "brutalist" \| "terminal"` | `"clean"` | The look |
| `colorScheme` | `"auto" \| "light" \| "dark"` | `"auto"` | Auto follows the page's `color-scheme` |
| `mode` | `"dialog" \| "popover"` | `"dialog"` | Centered, or next to the anchor |
| `anchor` | `Element` | | What a `confirm()` popover points to |
| `typeToConfirm` | `string` | | Word the user must type |
| `holdToConfirm` | `number` | | Milliseconds to hold the button |
| `dismissible` | `boolean` | `true` | Escape and outside clicks cancel |
| `onConfirm` | `() => unknown` | | May return a promise |
| `labels` | `object` | English | Helper texts: `type`, `hold`, `again`, `error` |
| `className` | `string` | | Extra class for the dialog |

Only on the component:

| Prop | Type | |
| --- | --- | --- |
| `trigger` | `ReactElement` | Opens the popup. Its own `onClick` still runs, and `event.preventDefault()` there keeps the popup closed |
| `onCancel` | `() => unknown` | Runs when the user cancels |

## How it compares

| | react-confirm-popup 2.0 | [react-confirm-alert](https://github.com/GA-MO/react-confirm-alert) 3.3 | [react-confirm](https://github.com/haradakunihiko/react-confirm) 0.5 | [material-ui-confirm](https://github.com/jonatanklosko/material-ui-confirm) 4.0 |
| --- | --- | --- | --- | --- |
| `await confirm()` | ✅ | ✅ | ✅ | ✅ |
| Works without a provider | ✅ | ✅ | ✅ | ❌ |
| Ready-made design | 4 themes | 1 | You build it | Material UI |
| Styles load by themselves | ✅ | CSS import | You write them | ✅ |
| Dark mode | Follows `color-scheme` | `.dark` class or `data-theme` | You build it | From your MUI theme |
| Loading state for promises | ✅ | ✅ | You build it | ❌ |
| Type a word to confirm | ✅ | ❌ | You build it | ✅ |
| Hold to confirm | ✅ | ❌ | You build it | ❌ |
| Popover next to the button | ✅ | ❌ | You build it | ❌ |
| Alert and prompt dialogs | ❌ | ✅ | You build it | ❌ |
| Size of `confirm`, gzipped | 5 kB with styles | 4 kB + 3 kB CSS | 2.5 kB without UI | 3 kB + Material UI |

**Pick another one if** you also need alert and prompt dialogs (react-confirm-alert), already have your own dialog component (react-confirm), or build with Material UI (material-ui-confirm).

<sub>Checked in December 2026 against each package's docs and types. ❌ means not built in. Sizes were measured the same way, without React. Something wrong? Please open an issue.</sub>

## Browsers

Tested in Chromium, Firefox and WebKit, on React 18 and 19. The styles use `light-dark()` and `:has()`, so you need Chrome or Edge 123, Firefox 121 or Safari 17.5, or newer.

## Upgrading from 1.x

Your existing props keep working, including `onConfirmClicked` and `onCancelClicked`. See the [changelog](CHANGELOG.md) for what changed, and delete the `next.config.js` workaround if you added it.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md). Run `npm run dev` for the playground.

## Credits

Thanks to my family and friends for the support all over the years.

## License

[MIT](LICENSE)
