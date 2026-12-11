# roots

A React web app built with Vite and TypeScript.

## Requirements

- Node.js 24 (see `.nvmrc`; run `nvm use`)
- npm

## Getting started

```bash
npm install
npm run dev
```

The app runs at http://localhost:5173/roots/ (the `/roots/` base path matches
GitHub Pages).

## Scripts

| Command                | Description                        |
| ---------------------- | ---------------------------------- |
| `npm run dev`          | Start the dev server               |
| `npm run build`        | Typecheck and build for production |
| `npm run preview`      | Preview the production build       |
| `npm run lint`         | Lint with Oxlint                   |
| `npm run typecheck`    | Typecheck with TypeScript          |
| `npm test`             | Run tests once (Vitest)            |
| `npm run test:watch`   | Run tests in watch mode            |
| `npm run format`       | Format all files with Prettier     |
| `npm run format:check` | Check formatting without writing   |

## Project structure

```
src/
├── main.tsx          # entry point
├── App.tsx           # mounts the router
├── router.tsx        # route definitions
├── index.css         # Tailwind entry + theme tokens
├── components/       # reusable UI
│   ├── Button.tsx    # link or button, primary / secondary
│   ├── Header.tsx, Logo.tsx, Hero.tsx, Eyebrow.tsx, Starfield.tsx
│   ├── Layout.tsx    # app shell (header + page outlet)
│   ├── canvas/       # tree screen: top bar, side rail, toolbar, center figure
│   ├── forms/        # text, file, radio-card and color-picker fields
│   ├── new-tree/     # the "Plant a new tree" form
│   └── mind-map/     # SVG mind map (wide + compact layouts)
├── data/             # static content (mind-map topics, form options)
├── models/           # tree types, pure functions to change a tree, JSON export/import
├── store/            # in-memory trees with undo/redo (reducer + provider)
├── pages/            # one component per route (home, new tree, trees list, tree canvas)
├── hooks/            # custom hooks (useMediaQuery)
├── utils/            # small helpers (cn, createId, history)
└── test/             # test setup
```

Use the `@/` alias for imports from `src`, e.g. `import Layout from '@/components/Layout'`.

## Stack

- **Routing:** React Router (`src/router.tsx`)
- **Styling:** Tailwind CSS v4 (utility classes, no config file)
- **Fonts:** self-hosted via Fontsource (Inter, Fraunces), no third-party requests
- **Icons:** `lucide-react` for UI icons; the logo and mind map are custom SVG
- **State:** React state and context first; add a library only when needed
- **Testing:** Vitest and React Testing Library

Not added yet, by design: TanStack Query (add it when there is an API) and
React Hook Form with Zod (add them when there are real forms).

## Deployment

The site is deployed to GitHub Pages by `.github/workflows/ci.yml`: every push
to `main` runs lint, format check, typecheck, tests and build, then publishes
`dist`. It is served at https://diasraphael.github.io/roots/.

- `vite.config.ts` sets `base: '/roots/'` and `src/router.tsx` uses it as the
  router `basename`.
- The workflow copies `index.html` to `404.html` so deep links and refreshes
  work with client-side routing.
