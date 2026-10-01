import type { Report } from "../lib/schema";

// smthrs 0.35's useRow documents `data` as undefined until a row arrives, but
// passes the gateway's { status: "pending", row: null } envelope through as-is.
// Only a row with findings is a report.
export const reportOf = (data: unknown): Report | undefined =>
  Array.isArray((data as Report | undefined)?.findings) ? (data as Report) : undefined;
