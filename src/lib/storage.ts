import { storage } from "wxt/utils/storage";
import { empty, enabledByDefault, type Stats } from "./state";
export const enabled = storage.defineItem<boolean>("local:enabled", {
  version: 1,
  defaultValue: enabledByDefault,
});
export const stats = storage.defineItem<Stats>("local:stats", {
  version: 1,
  defaultValue: empty,
});
