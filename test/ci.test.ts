import { describe, it, expect } from "vitest";
import { existsSync } from "node:fs";
import { resolve } from "node:path";

describe("CI sanity checks", () => {
  it("has a CI workflow file", () => {
    const ciPath = resolve(process.cwd(), ".github", "workflows", "ci.yml");
    expect(existsSync(ciPath)).toBe(true);
  });

  it("has eslint config file", () => {
    const eslintPath = resolve(process.cwd(), "eslint.config.mjs");
    expect(existsSync(eslintPath)).toBe(true);
  });

  it("has prettier config file", () => {
    const prettierPath = resolve(process.cwd(), ".prettierrc");
    expect(existsSync(prettierPath)).toBe(true);
  });
});
