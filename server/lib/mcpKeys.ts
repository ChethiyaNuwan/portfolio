// Access keys for the MCP server. A key is shown once, when it is made; only its SHA-256 is stored, which is enough
// for a long random secret.
import { createHash, randomBytes, randomUUID } from "node:crypto";
import type { Store } from "./db";

const hashOf = (key: string) => createHash("sha256").update(key).digest("hex");

export function createKey(store: Store, name: string): { id: string; key: string } {
  const id = randomUUID();
  const key = `pf_${randomBytes(32).toString("base64url")}`;
  store.addKey({ id, name, hash: hashOf(key) });
  return { id, key };
}

/** Whether an Authorization header carries a key that is still valid. */
export function verifyKey(store: Store, header: string | undefined): boolean {
  const key = header?.match(/^Bearer\s+(\S+)$/i)?.[1];
  return !!key && store.useKey(hashOf(key));
}
