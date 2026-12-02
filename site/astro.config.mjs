import react from "@astrojs/react";
import starlight from "@astrojs/starlight";
import svelte from "@astrojs/svelte";
import { defineConfig } from "astro/config";

export default defineConfig({
  base: "/ui-m3e-sdk",
  site: "https://skroyc.github.io",
  trailingSlash: "always",
  integrations: [
    react(),
    svelte(),
    starlight({
      title: "ui-m3e-sdk",
      sidebar: [
        { label: "Tutorials", items: [{ slug: "tutorials/first-control" }] },
        {
          label: "How-to guides",
          items: [
            { slug: "how-to/setup" },
            { slug: "how-to/theming" },
            { slug: "how-to/operating-agent" },
          ],
        },
        {
          label: "Reference",
          items: [
            { slug: "reference/status" },
            { slug: "reference/deviations" },
            {
              label: "Components",
              items: [{ autogenerate: { directory: "reference/components" } }],
            },
          ],
        },
        { label: "Explanation", items: [{ slug: "explanation/design" }] },
      ],
    }),
  ],
});
