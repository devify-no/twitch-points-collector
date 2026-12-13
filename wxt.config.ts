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
              id: "{2F154DD5-5B08-4197-B3D9-6F59E0D90944}",
              data_collection_permissions: { required: ["none"] },
            },
          },
        }
      : {}),
  }),
  zip: { zipSources: false },
});
