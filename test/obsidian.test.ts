import { describe, it, expect, vi } from "vitest";
import { ok, run } from "../src/obsidian.js";

const execFileMock = vi.hoisted(() => vi.fn());

vi.mock("node:child_process", () => ({
  execFile: Object.assign(execFileMock, {
    [Symbol.for("nodejs.util.promisify.custom")]: function (...args: any[]) {
      const { promise, resolve, reject } = Promise.withResolvers();
      const cb = (err: Error | null, stdout: string, stderr: string) => {
        if (err) {
          (err as any).stdout = stdout;
          (err as any).stderr = stderr;
          reject(err);
        } else {
          resolve({ stdout, stderr });
        }
      };
      execFileMock(...args, cb);
      return promise;
    },
  }),
}));

// Helper to simulate promisified execFile behavior
function mockExecFile(
  stdout: string | Buffer = "",
  stderr: string | Buffer = "",
  error?: Error | null
) {
  execFileMock.mockImplementation(
    (_cmd: string, _args: string[], _opts: object, callback: Function) => {
      if (callback) {
        process.nextTick(() => callback(error ?? null, stdout, stderr));
      }
      return { pid: 1 };
    }
  );
}

describe("ok()", () => {
  it("returns text wrapped in MCP content format", () => {
    const result = ok("hello world");
    expect(result).toEqual({
      content: [{ type: "text", text: "hello world" }],
    });
  });

  it("strips trailing whitespace but preserves leading whitespace", () => {
    const result = ok("  hello world  ");
    expect(result).toEqual({
      content: [{ type: "text", text: "  hello world" }],
    });
  });

  it("returns '(no output)' for empty strings", () => {
    const result = ok("");
    expect(result).toEqual({
      content: [{ type: "text", text: "(no output)" }],
    });
  });

  it("returns '(no output)' for whitespace-only strings", () => {
    const result = ok("   \n\t  ");
    expect(result).toEqual({
      content: [{ type: "text", text: "(no output)" }],
    });
  });
});

describe("run()", () => {
  it("resolves with stdout when there is no stderr", async () => {
    mockExecFile("success output", "");
    const result = await run(["search", "query=test"]);
    expect(result).toBe("success output");
  });

  it("resolves with [stderr] format when stderr is present", async () => {
    mockExecFile("some output", "error details");
    const result = await run(["search", "query=test"]);
    expect(result).toBe("some output\n[stderr]\nerror details");
  });

  it("resolves with [stderr] only when stdout is empty but stderr exists", async () => {
    mockExecFile("", "error details");
    const result = await run(["search", "query=test"]);
    expect(result).toBe("[stderr]\nerror details");
  });

  it("throws helpful ENOENT message when binary is not found", async () => {
    const enoentError = Object.assign(new Error("spawn obsidian ENOENT"), {
      code: "ENOENT",
    });
    mockExecFile("", "", enoentError);
    await expect(run(["search", "query=test"])).rejects.toThrow(
      "Could not find the 'obsidian' binary"
    );
  });

  it("throws 'obsidian CLI failed' with stderr detail for other errors", async () => {
    const cliError = Object.assign(new Error("exit code 1"), { code: 1 });
    mockExecFile("", "bad argument", cliError);
    await expect(run(["search", "query=test"])).rejects.toThrow(
      "obsidian CLI failed: bad argument"
    );
  });

  it("throws 'obsidian CLI failed' with stdout detail when stderr is empty", async () => {
    const cliError = Object.assign(new Error("exit code 1"), { code: 1 });
    mockExecFile("some stdout", "", cliError);
    await expect(run(["search", "query=test"])).rejects.toThrow(
      "obsidian CLI failed: some stdout"
    );
  });

  it("throws 'obsidian CLI failed' with error message when no stdout/stderr", async () => {
    const cliError = new Error("something went wrong");
    mockExecFile("", "", cliError);
    await expect(run(["search", "query=test"])).rejects.toThrow(
      "obsidian CLI failed: something went wrong"
    );
  });
});
