# ui-m3e-sdk

Independent Material 3 Expressive UI library for the web. Unaffiliated with Google.

**Work in progress.** Button and Icon Button are available in the local preview for Svelte, React, and web components. The packages are unpublished, and their APIs can change.

I'm building ui-m3e-sdk so teams can use one design system across frameworks. It builds on ui-sdk's accessible behavior and adds Material 3 Expressive theming, typography, shape, and motion. My goal is to make every released component operable by software agents and ship documentation that coding assistants can read from installed packages. See the [project vision](.constitution/product/vision.md).

The libraries use the `@ui-m3e-sdk` package scope. The private `ui-m3e-sdk-workspace` package manages development in this repository.

## Install

### Dependencies

Install [devenv](https://devenv.sh/getting-started/) to load the project's pinned Node.js and pnpm toolchain.

```sh
git clone https://github.com/SkrOYC/ui-m3e-sdk.git
cd ui-m3e-sdk
devenv shell -- pnpm install --frozen-lockfile
```

## Usage

Build the workspace and start the local preview.

```sh
devenv shell -- pnpm build
devenv shell -- pnpm --filter @ui-m3e-sdk/conformance exec vite
```

Open the [Button preview](http://127.0.0.1:4173/fixtures/buttons-mixed) to compare the three adapters. In a Svelte component in the workspace, import Button and its styles.

```svelte
<script>
  import "@ui-m3e-sdk/core/css/base.css";
  import "@ui-m3e-sdk/core/css/components/button.css";
  import { Button } from "@ui-m3e-sdk/svelte/button";
</script>

<Button>Save draft</Button>
```

## Contributing

I'm handling code changes during the preview. If you have a question, find a bug, or want to suggest a change, please open a [GitHub issue](https://github.com/SkrOYC/ui-m3e-sdk/issues). Start there before opening a pull request.

## License

[Apache License 2.0](LICENSE) © 2026 the ui-m3e-sdk contributors. See the [core package notices](packages/core/NOTICE) for third-party attributions.
