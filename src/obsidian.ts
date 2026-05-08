import { execFile } from "node:child_process";
import { promisify } from "node:util";

const execFileP = promisify(execFile);

const OBSIDIAN_BIN = process.env.OBSIDIAN_BIN || "obsidian";
const MAX_BUFFER = 10 * 1024 * 1024;

export async function run(args: string[]): Promise<string> {
  try {
    const { stdout, stderr } = await execFileP(OBSIDIAN_BIN, args, {
      maxBuffer: MAX_BUFFER,
      windowsHide: true,
    });
    const out = stdout?.toString() ?? "";
    const err = stderr?.toString() ?? "";
    return err ? `${out}${out ? "\n" : ""}[stderr]\n${err}` : out;
  } catch (e) {
    if (e instanceof Error && "code" in e && e.code === "ENOENT") {
      throw new Error(
        `Could not find the '${OBSIDIAN_BIN}' binary on PATH. ` +
          `Install Obsidian, enable "Command line interface" in Settings → General, ` +
          `then click "Register" to add it to PATH. Set OBSIDIAN_BIN env var to override.`
      );
    }
    const nodeErr = e instanceof Error ? (e as Error & { stdout?: Buffer; stderr?: Buffer }) : undefined;
    const stderr = nodeErr?.stderr?.toString() ?? "";
    const stdout = nodeErr?.stdout?.toString() ?? "";
    const detail = stderr || stdout || (e instanceof Error ? e.message : String(e));
    throw new Error(`obsidian CLI failed: ${detail.trim()}`);
  }
}

export function ok(text: string) {
  return {
    content: [{ type: "text" as const, text: text.trimEnd() || "(no output)" }],
  };
}
