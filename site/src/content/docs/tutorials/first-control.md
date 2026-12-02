---
title: Build a notification switch
description: Build a themed switch and operate it with the keyboard.
---

In this tutorial, you’ll add a switch to a browser app and turn its notification setting on and off with the keyboard. Start with a Vite app using the vanilla template and the Web packages from [Set up the library](../../how-to/setup/#install-for-web-components). Use a version of the library you can install in your project.

## Add the switch

Replace the contents of `index.html` with this page:

```html
<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>Notification settings</title>
  </head>
  <body>
    <main data-ui-m3e-scheme="auto" data-ui-m3e-motion="auto">
      <h1>Notification settings</h1>
      <p id="notifications-label">Email notifications</p>
      <ui-m3e-switch aria-labelledby="notifications-label"></ui-m3e-switch>
    </main>
    <script type="module" src="/main.js"></script>
  </body>
</html>
```

Create `main.js` beside `index.html` and add the component registration and styles:

```js
import "@ui-m3e-sdk/core/css/index.css";
import "@ui-m3e-sdk/web/css/buttons.css";
import "@ui-m3e-sdk/web/switch";
```

Start your app with `pnpm dev` and open the local URL printed by Vite. The switch appears below its setting label, with its thumb at the start of the track.

## Try the keyboard

1. Press Tab until the switch receives focus.
2. Press Space. The thumb moves to the other end of the track and the switch turns on.
3. Press Space again. The switch turns off.
4. Add `default-checked` to `<ui-m3e-switch>` and reload the page. The switch starts on and still responds to Space.

You’ve built a switch with a visible label, an accessible name, and keyboard behavior. Compare it with the [Switch reference](../../reference/components/switch/), which includes React and Svelte implementations.
