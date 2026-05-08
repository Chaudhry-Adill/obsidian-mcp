import { describe, it, expect, beforeAll } from "vitest";
import { spawn, ChildProcessWithoutNullStreams } from "node:child_process";
import { existsSync } from "node:fs";
import { resolve } from "node:path";

const TIMEOUT_MS = 5000;

function buildInitializeRequest() {
  return {
    jsonrpc: "2.0",
    id: 1,
    method: "initialize",
    params: {
      protocolVersion: "2024-11-05",
      capabilities: {},
      clientInfo: { name: "test", version: "1.0" },
    },
  };
}

async function readLine(stream: NodeJS.ReadableStream, timeout = TIMEOUT_MS): Promise<string> {
  return new Promise((res, rej) => {
    const timer = setTimeout(() => rej(new Error("Timed out waiting for response line")), timeout);
    let buffer = "";

    const onData = (chunk: Buffer) => {
      buffer += chunk.toString("utf-8");
      const idx = buffer.indexOf("\n");
      if (idx !== -1) {
        cleanup();
        res(buffer.slice(0, idx));
      }
    };

    const onEnd = () => {
      cleanup();
      rej(new Error("Stream ended before newline"));
    };

    const cleanup = () => {
      clearTimeout(timer);
      stream.off("data", onData);
      stream.off("end", onEnd);
    };

    stream.on("data", onData);
    stream.on("end", onEnd);
  });
}

describe("MCP Server integration", () => {
  let proc: ChildProcessWithoutNullStreams;
  let serverCommand: string;
  let serverArgs: string[];

  beforeAll(() => {
    const distPath = resolve(process.cwd(), "dist", "index.js");
    if (existsSync(distPath)) {
      serverCommand = "node";
      serverArgs = [distPath];
    } else {
      serverCommand = "npx";
      serverArgs = ["tsx", resolve(process.cwd(), "src", "index.ts")];
    }
  });

  it("responds to initialize request", async () => {
    proc = spawn(serverCommand, serverArgs, {
      stdio: ["pipe", "pipe", "pipe"],
    });

    const stderrBuffer: string[] = [];
    proc.stderr.on("data", (chunk: Buffer) => {
      stderrBuffer.push(chunk.toString("utf-8"));
    });

    const request = buildInitializeRequest();
    proc.stdin.write(JSON.stringify(request) + "\n");

    const line = await readLine(proc.stdout);

    let response: unknown;
    expect(() => {
      response = JSON.parse(line);
    }).not.toThrow();

    expect(response).toMatchObject({
      jsonrpc: "2.0",
      id: 1,
      result: expect.objectContaining({
        protocolVersion: expect.any(String),
      }),
    });

    // Ensure process is still alive
    expect(proc.exitCode).toBeNull();
    expect(proc.killed).toBe(false);

    // Graceful cleanup
    proc.stdin.end();
    proc.kill("SIGTERM");

    // Give it a moment to exit, then force kill if needed
    await new Promise<void>((res) => {
      const t = setTimeout(() => {
        if (!proc.killed) proc.kill("SIGKILL");
        res();
      }, 1000);
      proc.on("exit", () => {
        clearTimeout(t);
        res();
      });
    });
  }, TIMEOUT_MS + 2000);
});
