# LaunchDarkly toolbar

The LaunchDarkly toolbar is a React component that provides a developer-friendly mechanism for interacting with LaunchDarkly during development.

## Packages

This is a monorepo containing the following packages:

- **[@launchdarkly/toolbar](./packages/toolbar/)**: The LaunchDarkly Developer Toolbar - a unified package containing:
  - `src/core/` - Framework-agnostic toolbar implementation (Shadow DOM, UI components, services)
  - `src/react/` - React-specific integrations and utilities
  - `src/types/` - TypeScript type definitions
  - `dist/` - NPM package output (ES + CommonJS)
  - `cdn/` - CDN bundle output (IIFE for script tag usage)
- **[demo](./packages/demo/)**: Demo application showcasing the toolbar
- **[mock-server](./packages/mock-server/)**: Development and testing server that:
  - Serves compiled toolbar bundle with hot-reload (port 8080)
  - Provides mock authentication server for e2e tests (port 9090)

## Quickstart

For usage instructions and API documentation, read the [toolbar package README](./packages/toolbar/README.md) and the [LaunchDarkly documentation](https://launchdarkly.com/docs/home/getting-started/dev-toolbar?utm_source=github&utm_medium=sdk_readme&utm_campaign=devrel&utm_term=dev_toolbar&utm_content=launchdarkly_toolbar_readme).

## Development

### Prerequisites

Before you set up the toolbar, you must have the following prerequisites:

- Node.js 18+
- pnpm

### Set up

To set up the toolbar:

```bash
# Install dependencies
pnpm install

# Build all packages
pnpm build

# Run toolbar in watch mode
pnpm dev

# Run mock-server (for hosting compiled toolbar code locally)
pnpm dev:server

# Run demo in development mode
pnpm demo
```

### Testing

To test the toolbar:

```bash
# Run unit tests
pnpm test

# Run e2e tests (local)
pnpm test:e2e:local

# Run e2e tests (CI)
pnpm test:e2e:ci
```

### Scripts

The following scripts are available:

- `pnpm dev`: Build toolbar in watch mode
- `pnpm demo`: Run demo application
- `pnpm demo:mock`: Run demo with mock flags
- `pnpm build`: Build toolbar for production
- `pnpm test`: Run unit tests
- `pnpm test:e2e:local`; Run E2E tests (local)
- `pnpm test:e2e:ci`: Run E2E tests (CI)
- `pnpm lint`: Run linting
- `pnpm format`: Format code with Prettier
- `pnpm storybook`: Start Storybook

## Contributing

To learn about development guidelines and contribution instructions, read [CONTRIBUTING.md](./CONTRIBUTING.md).

## License

Apache-2.0
