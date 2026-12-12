import { author } from "./package.json";
import { defineConfig } from "wxt";
export default defineConfig({
  srcDir: "src",
  manifestVersion: 3,
  manifest: ({ browser }) => ({
    name: "Channel Points Collector for Twitch",
    permissions: ["storage"],
    ...(browser === "firefox"
      ? {
          author,
          browser_specific_settings: {
            gecko: {
              id: "{1BA6316C-8185-4504-B736-BAB5A9556E35}",
              data_collection_permissions: { required: ["none"] },
            },
          },
        }
      : {}),
  }),
  zip: { zipSources: false },
});
