const MAX_ARG_LENGTH = 10_000;

export function validateArg(value: string, key: string): string {
  if (typeof value !== "string") {
    throw new TypeError(`Expected string for ${key}, got ${typeof value}`);
  }
  if (value.includes("\0")) {
    throw new Error(`Invalid ${key}: contains null bytes`);
  }
  if (value.length > MAX_ARG_LENGTH) {
    throw new Error(`Invalid ${key}: exceeds maximum length of ${MAX_ARG_LENGTH}`);
  }
  return value;
}
