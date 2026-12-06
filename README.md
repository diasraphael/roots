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

The app runs at http://localhost:5173.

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
├── main.tsx   # entry point
├── App.tsx    # root component
└── index.css  # global styles
```

Use the `@/` alias for imports from `src`, e.g. `import { x } from '@/utils/x'`.
