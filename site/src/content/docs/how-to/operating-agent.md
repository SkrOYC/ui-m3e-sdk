---
title: Connect an Operating Agent
description: Discover and operate controls through the Foundation Library’s browser bridge.
---

## Create the bridge

Use the `createAgent` function from the Foundation Library adapter that matches your app:

| App framework  | Import from            |
| -------------- | ---------------------- |
| React          | `@ui-sdk/react/agent`  |
| Svelte         | `@ui-sdk/svelte/agent` |
| Web Components | `@ui-sdk/web/agent`    |

Create the bridge once in browser code. After your controls mount, call `agent.snapshot()` to discover their names, references, state, and available actions. Give each control a distinct accessible name using a visible label or an ARIA label.

## Run and verify a UI action

This Web Components example turns on a switch named **Notifications**. Use the appropriate import from the preceding table for React or Svelte.

```ts
import { createAgent } from "@ui-sdk/web/agent";

const agent = createAgent();

const result = await agent.act({
  steps: [{ ref: "Notifications", action: "setChecked", args: [true] }],
});

if (!result.ok) {
  throw new Error(result.error?.message ?? "The agent action failed.");
}
```

Read the switch state in a new snapshot to confirm the change. In your integration test, verify the visible result and any application veto. See the [Switch reference](../../reference/components/switch/#operating-agent-actions) for its action arguments.

## Require approval for sensitive actions

Set `data-agent-confirm` on the control that performs the action, with a prompt that describes its effect. Pass an `allow` callback to `createAgent` and return the person’s decision for steps that carry `step.confirm`. To protect data, use `data-agent-secret` for values an agent can enter and `data-agent-hidden` for content it can’t access.

When connecting your own model, use the adapter’s `agentTools` schemas and route tool calls to the corresponding bridge methods. When connecting a browser agent through WebMCP, use the adapter’s `registerTools` with an approval policy and unregister the tools when the integration ends. [Foundation Library agent documentation](https://ui-sdk.dev/docs/agents/connect-an-agent)
