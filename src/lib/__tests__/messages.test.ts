import { describe, expect, it } from "vitest";
import id from "../../../messages/id.json";
import en from "../../../messages/en.json";
import zh from "../../../messages/zh-CN.json";

function keys(obj: unknown, prefix = ""): string[] {
  if (typeof obj !== "object" || obj === null) return [prefix];
  return Object.entries(obj).flatMap(([k, v]) => keys(v, prefix ? `${prefix}.${k}` : k));
}

describe("message files", () => {
  const idKeys = keys(id).sort();

  it("English has exactly the Indonesian keys", () => {
    expect(keys(en).sort()).toEqual(idKeys);
  });

  it("Simplified Chinese has exactly the Indonesian keys", () => {
    expect(keys(zh).sort()).toEqual(idKeys);
  });

  it("has no empty strings", () => {
    for (const file of [id, en, zh]) {
      const empty = keys(file).filter((k) => {
        const value = k.split(".").reduce<unknown>((o, p) => (o as Record<string, unknown>)[p], file);
        return typeof value === "string" && value.trim() === "";
      });
      expect(empty).toEqual([]);
    }
  });
});
