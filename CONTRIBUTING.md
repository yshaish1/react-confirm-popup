# Contributing

Needs Node 24.

```bash
npm install
npm install --prefix tests/react18
npx playwright install
npm run dev
```

| Command | |
| --- | --- |
| `npm run dev` | Playground with every option |
| `npm test` | Tests in Chromium, Firefox and WebKit |
| `BROWSER=firefox npm test` | One browser |
| `npm run test:react18` | The same tests on React 18 |
| `npm run format` | Format and lint |
| `npm run build` | Build the package |
| `npm run size` | Check the 6 kB limit |

`tests/compat.test.tsx` is the 1.x contract. If a change breaks it, the change needs a major version.

Please open an issue before starting on a large feature. The package stays small and without dependencies on purpose.
