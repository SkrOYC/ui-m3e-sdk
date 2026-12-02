# Choose and compose components

| Need | Family |
| --- | --- |
| Trigger an action | Button with a visible label, or Icon button with an accessible name when space is limited |
| Change a binary setting | Switch with a label that identifies the setting |
| Enter or edit text | Text field with a visible label and supporting or error text when needed |
| Group related content | Card |
| Present an interaction that needs the user’s immediate attention | Dialog with a title, body, and labeled actions |
| Offer actions from a trigger | Menu with named items |
| Show work in progress | Loading indicator with a label and a determinate value when the app knows the progress |
| Switch between primary destinations | Navigation with stable destination values and labels |

Import the family entry in the app’s framework, such as `@ui-m3e-sdk/react/button`, `@ui-m3e-sdk/svelte/button`, or `@ui-m3e-sdk/web/button`. On the Web, import the family in browser code to register its custom elements. Use `@ui-m3e-sdk/web/server` for initial server markup.

Read the selected description’s parts and options before composing the component. For example, provide Dialog’s headline, body, and actions through the adapter’s public parts API. Give distinct labels to the trigger and confirming action. With a menu or navigation list, use stable values for items and user-facing text for labels.

Start with the adapter’s default state when the app has no reason to own it. If the app owns the state, connect the public value and change APIs. Preserve cancellation when the app vetoes a change. Test both mouse and keyboard input, the accessible name, focus after dismissal, and the resulting app state.
