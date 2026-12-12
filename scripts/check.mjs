import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
const json = (path) => JSON.parse(readFileSync(path, "utf8"));
for (const target of ["chrome", "edge", "firefox"]) {
  const m = json(".output/" + target + "-mv3/manifest.json");
  assert.equal(m.manifest_version, 3);
  assert.equal(m.version, json("package.json").version);
  assert.deepEqual(m.permissions, ["storage"]);
  for (const key of [
    "host_permissions",
    "optional_permissions",
    "optional_host_permissions",
    "externally_connectable",
    "web_accessible_resources",
  ])
    assert.equal(m[key], undefined);
  assert.deepEqual(m.content_scripts, [
    {
      matches: ["https://www.twitch.tv/*"],
      js: ["content-scripts/twitch.js"],
    },
  ]);
  if (target === "firefox")
    assert.deepEqual(
      m.browser_specific_settings.gecko.data_collection_permissions.required,
      ["none"],
    );
  console.log(target, m.version, "manifest verified");
}
