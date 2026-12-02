---
title: Set up the library
description: Install your framework adapter, import styles, and set the region attributes.
---

## Install for React

In a React 19 or later app, install the adapter and its shared dependencies:

```sh
pnpm add @ui-m3e-sdk/core @ui-m3e-sdk/react @ui-sdk/core @ui-sdk/react
```

Import components from their family entry. For example, import `Button` from `@ui-m3e-sdk/react/button`.

## Install for Svelte

In a Svelte 5.33 or later app, install the adapter and its shared dependencies:

```sh
pnpm add @ui-m3e-sdk/core @ui-m3e-sdk/svelte @ui-sdk/core @ui-sdk/svelte
```

For example, import `Button` from `@ui-m3e-sdk/svelte/button`.

## Install for Web Components

Install the adapter and its shared dependencies:

```sh
pnpm add @ui-m3e-sdk/core @ui-m3e-sdk/web @ui-sdk/core @ui-sdk/web
```

In browser code, import a family entry to register its custom elements. For example, import `@ui-m3e-sdk/web/button` for `<ui-m3e-button>`. To render initial markup on a server, use the functions from `@ui-m3e-sdk/web/server`. For an example, see the Web specimen in the [Button reference](../../reference/components/button/).

## Load styles and choose a region

1. Import `@ui-m3e-sdk/core/css/index.css` at the app entry. With family-by-family styles, import `@ui-m3e-sdk/core/css/base.css` first, followed by the styles under `@ui-m3e-sdk/core/css/components/` that your app uses.
2. For Web Components, also import `@ui-m3e-sdk/web/css/buttons.css` for the element wrapper rules.
3. On an ancestor of your controls, set `data-ui-m3e-scheme="auto"` and `data-ui-m3e-motion="auto"` to follow the user’s scheme and motion preferences.

To opt into brand colors or typography, [apply a brand theme](../theming/).

## Configure your package manager and bundler

- Yarn doesn’t install peer dependencies. Install the shared dependencies listed for your framework.
- A Vite development build needs `NODE_ENV=development` for development reports.
- Bun’s bundler includes development reports unless you pass `--production`.
