# Changelog

## 2.0.0 (2026-12-21)

A full rewrite. Existing 1.x props keep working.

### Added

- `confirm()`: ask from anywhere and `await` the answer.
- `ConfirmHost`: optional app-wide defaults and React context.
- Themes `clean`, `glass`, `brutalist` and `terminal`, in light and dark.
- `tone`, `mode="popover"`, `typeToConfirm`, `holdToConfirm`, `dismissible`, `labels`, `className`.
- `onConfirm` with loading and error states, and `onCancel`.
- Keyboard, focus and screen reader support. RTL and reduced motion.
- ESM build next to CommonJS.

### Changed

- New default look. The confirm button is no longer green; set `--rcp-accent` and `--rcp-accent-fg` to change it.
- Cancel now comes before Confirm.
- Escape and clicks outside the popup cancel it. Pass `dismissible={false}` to turn that off.
- The trigger's own `onClick` now runs too. It used to be replaced.
- React 18 or newer is a peer dependency. It used to be bundled as a dependency.
- The generated 1.x CSS class names are gone. Style `.rcp` instead.

### Fixed

- Next.js builds without extra configuration.
- The page no longer scrolls behind an open popup.
- The popup shows above everything, also inside containers with `overflow` or `transform`.

### Removed

- Internet Explorer 11.
