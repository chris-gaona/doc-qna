// Reads required settings from the environment.
// Values come from .env (loaded by the entry point) or the shell.

export function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Missing required environment variable: ${name}`);
  }
  return value;
}
