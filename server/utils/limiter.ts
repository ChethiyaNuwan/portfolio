import { createLimiter } from "../lib/rateLimit";

export const loginLimiter = createLimiter({ max: 5, windowMs: 15 * 60_000, lockMs: 15 * 60_000 });

/** wrong access keys on /mcp, counted apart from logins so that one cannot lock out the other */
export const mcpLimiter = createLimiter({ max: 5, windowMs: 15 * 60_000, lockMs: 15 * 60_000 });
