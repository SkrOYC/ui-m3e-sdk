<script lang="ts">
  import { Menu } from "@ui-m3e-sdk/svelte/menu";

  const items = [
    {
      kind: "radio-group",
      value: "sort",
      label: "Project order",
      showLabel: true,
      defaultValue: "Recently edited",
      items: [
        { label: "Recently edited", value: "Recently edited" },
        { label: "Date created", value: "Date created" },
        { label: "Name", value: "Name" },
      ],
    },
  ] as const;

  let order = $state("Recently edited");
</script>

<div class="specimen-demo">
  <output class="specimen-detail">Sort order: {order}</output>
  <Menu {items} label="Sort projects" onValueChange={(value) => { order = value; }} />
</div>
