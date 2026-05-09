import { describe, it, expect } from "vitest";
import { validateArg } from "../src/validation.js";

describe("validateArg()", () => {
  it("returns the value for valid strings", () => {
    expect(validateArg("hello", "query")).toBe("hello");
    expect(validateArg("foo/bar.md", "file")).toBe("foo/bar.md");
  });

  it("throws for null bytes", () => {
    expect(() => validateArg("hel\0lo", "query")).toThrow("Invalid query: contains null bytes");
  });

  it("throws for extremely long strings", () => {
    const long = "a".repeat(10_001);
    expect(() => validateArg(long, "content")).toThrow("Invalid content: exceeds maximum length of 10000");
  });

  it("accepts strings at exactly the max length", () => {
    const exact = "a".repeat(10_000);
    expect(validateArg(exact, "content")).toBe(exact);
  });

  it("throws TypeError for non-string inputs", () => {
    expect(() => validateArg(123 as any, "name")).toThrow(TypeError);
    expect(() => validateArg(123 as any, "name")).toThrow("Expected string for name, got number");
  });

  it("allows empty strings", () => {
    expect(validateArg("", "query")).toBe("");
  });

  it("allows markdown and common special characters", () => {
    const md = "# Heading\n\n- list\n- **bold**\n\n`code`";
    expect(validateArg(md, "content")).toBe(md);
  });
});
