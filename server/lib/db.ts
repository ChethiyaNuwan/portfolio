import { Database } from "bun:sqlite";
import { mkdirSync } from "node:fs";
import { join } from "node:path";
import { sectionKeys, sectionSchemas, type Content, type SectionKey } from "./schemas";
import { mergePlans } from "./plans";
import { seedContent } from "./seed";

export interface PasskeyRecord {
  /** credential id, base64url */
  id: string;
  name: string;
  /** COSE public key, base64url */
  publicKey: string;
  counter: number;
  transports: string[];
  createdAt: number;
  lastUsedAt: number | null;
}

/** an access key for the MCP server; only its hash is stored */
export interface McpKey {
  id: string;
  name: string;
  createdAt: number;
  lastUsedAt: number | null;
}

/** one change made through MCP, with the whole section before and after it, so it can be undone */
export interface Change {
  id: number;
  section: SectionKey;
  summary: string;
  before: string;
  after: string;
  at: number;
}

const KEPT_CHANGES = 50;

export interface Store {
  listKeys(): McpKey[];
  addKey(k: { id: string; name: string; hash: string }): void;
  deleteKey(id: string): boolean;
  /** Whether a key with this hash exists; notes that it was used. */
  useKey(hash: string): boolean;
  addChange(c: Omit<Change, "id" | "at">): void;
  /** Newest first. */
  listChanges(): Change[];
  listPasskeys(): PasskeyRecord[];
  getPasskey(id: string): PasskeyRecord | undefined;
  addPasskey(p: Omit<PasskeyRecord, "createdAt" | "lastUsedAt">): void;
  touchPasskey(id: string, counter: number): void;
  deletePasskey(id: string): boolean;
  dataDir: string;
  getContent(): Content;
  getSection<K extends SectionKey>(key: K): Content[K];
  /** Validates against the section schema; throws ZodError and changes nothing when invalid. */
  saveSection<K extends SectionKey>(key: K, value: unknown): Content[K];
  version(): number;
  /** A file built from the content and kept as it was built (the JSON résumé); not part of the content version. */
  getDocument(key: string): { value: string; builtAt: number } | undefined;
  saveDocument(key: string, value: string): void;
  /** When content was last written, in ms since the epoch. */
  updatedAt(): number;
  /** A consistent copy of the whole database file. */
  snapshot(): Uint8Array;
  close(): void;
}

export interface StoreOptions {
  /** Called after every write (content or passkeys). */
  onWrite?: () => void;
}

export function openStore(dataDir: string, { onWrite = () => {} }: StoreOptions = {}): Store {
  mkdirSync(join(dataDir, "uploads"), { recursive: true });
  const db = new Database(join(dataDir, "portfolio.db"), { create: true });
  db.run("PRAGMA journal_mode = WAL");
  db.run("CREATE TABLE IF NOT EXISTS sections (key TEXT PRIMARY KEY, value TEXT NOT NULL, updated_at INTEGER NOT NULL)");
  db.run("CREATE TABLE IF NOT EXISTS meta (key TEXT PRIMARY KEY, value INTEGER NOT NULL)");
  db.run("CREATE TABLE IF NOT EXISTS documents (key TEXT PRIMARY KEY, value TEXT NOT NULL, built_at INTEGER NOT NULL)");
  db.run("INSERT OR IGNORE INTO meta (key, value) VALUES ('version', 0)");
  db.run(
    "CREATE TABLE IF NOT EXISTS passkeys (id TEXT PRIMARY KEY, name TEXT NOT NULL, public_key TEXT NOT NULL, counter INTEGER NOT NULL, transports TEXT NOT NULL, created_at INTEGER NOT NULL, last_used_at INTEGER)",
  );
  db.run("CREATE TABLE IF NOT EXISTS mcp_keys (id TEXT PRIMARY KEY, name TEXT NOT NULL, hash TEXT NOT NULL UNIQUE, created_at INTEGER NOT NULL, last_used_at INTEGER)");
  db.run(
    "CREATE TABLE IF NOT EXISTS mcp_history (id INTEGER PRIMARY KEY AUTOINCREMENT, section TEXT NOT NULL, summary TEXT NOT NULL, before TEXT NOT NULL, after TEXT NOT NULL, at INTEGER NOT NULL)",
  );
  const toPasskey = (r: { id: string; name: string; public_key: string; counter: number; transports: string; created_at: number; last_used_at: number | null }): PasskeyRecord => ({
    id: r.id,
    name: r.name,
    publicKey: r.public_key,
    counter: r.counter,
    transports: JSON.parse(r.transports) as string[],
    createdAt: r.created_at,
    lastUsedAt: r.last_used_at,
  });

  const insertSeed = db.prepare("INSERT OR IGNORE INTO sections (key, value, updated_at) VALUES (?, ?, ?)");
  for (const key of sectionKeys) insertSeed.run(key, JSON.stringify(seedContent[key]), Date.now());

  // The redesign, applied once to existing sites: the stock photo gains its cut-out, and untouched default colours
  // move to the new default. Anything the owner changed stays as it is.
  if (!db.prepare("SELECT 1 FROM meta WHERE key = 'ui2'").get()) {
    const read = (key: string) => JSON.parse((db.prepare("SELECT value FROM sections WHERE key = ?").get(key) as { value: string }).value) as Record<string, unknown>;
    const write = db.prepare("UPDATE sections SET value = ? WHERE key = ?");
    const profile = read("profile");
    if (profile.avatarCutout === undefined && profile.avatar === "/profile.jpg") write.run(JSON.stringify({ ...profile, avatarCutout: "/profile-cutout.webp" }), "profile");
    const theme = read("theme");
    if (theme.accentDark === "#6f8bff" && theme.accentLight === "#2447ff") write.run(JSON.stringify(seedContent.theme), "theme");
    db.run("INSERT INTO meta (key, value) VALUES ('ui2', 1)");
  }

  // Sizes and speeds that used to be saved under Profile now live under Appearance: carry the owner's values over.
  {
    const read = (key: string) => JSON.parse((db.prepare("SELECT value FROM sections WHERE key = ?").get(key) as { value: string }).value) as Record<string, unknown>;
    const profile = read("profile");
    const theme = read("theme");
    const moving = ["avatarSize", "avatarSizeMobile", "marqueeSpeed"].filter((k) => profile[k] !== undefined && theme[k] === undefined);
    if (moving.length) db.prepare("UPDATE sections SET value = ? WHERE key = 'theme'").run(JSON.stringify({ ...theme, ...Object.fromEntries(moving.map((k) => [k, profile[k]])) }));
  }

  // Service plans became part of the services: carry their figures over, once. (The old row is left in the database.)
  if (!db.prepare("SELECT 1 FROM meta WHERE key = 'plans'").get()) {
    const read = (key: string) => (db.prepare("SELECT value FROM sections WHERE key = ?").get(key) as { value: string } | null)?.value;
    const services = read("services");
    const plans = read("plans");
    if (services && plans) db.prepare("UPDATE sections SET value = ? WHERE key = 'services'").run(JSON.stringify(mergePlans(JSON.parse(services), JSON.parse(plans))));
    db.run("INSERT INTO meta (key, value) VALUES ('plans', 1)");
  }

  // Bring rows written by an older version up to date (adds defaults for new fields).
  const update = db.prepare("UPDATE sections SET value = ? WHERE key = ?");
  for (const key of sectionKeys) {
    const row = db.prepare("SELECT value FROM sections WHERE key = ?").get(key) as { value: string };
    const parsed = sectionSchemas[key].safeParse(JSON.parse(row.value));
    if (parsed.success && JSON.stringify(parsed.data) !== row.value) update.run(JSON.stringify(parsed.data), key);
  }

  const select = db.prepare("SELECT value FROM sections WHERE key = ?");
  const upsert = db.prepare(
    "INSERT INTO sections (key, value, updated_at) VALUES (?, ?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at",
  );
  const bump = db.prepare("UPDATE meta SET value = value + 1 WHERE key = 'version'");
  const selectVersion = db.prepare("SELECT value FROM meta WHERE key = 'version'");

  const selectUpdatedAt = db.prepare("SELECT MAX(updated_at) AS at FROM sections");

  const getSection = <K extends SectionKey>(key: K): Content[K] => {
    const row = select.get(key) as { value: string };
    return JSON.parse(row.value) as Content[K];
  };

  const save = db.transaction((key: SectionKey, json: string) => {
    upsert.run(key, json, Date.now());
    bump.run();
  });

  return {
    dataDir,
    listKeys: () => db.prepare("SELECT id, name, created_at AS createdAt, last_used_at AS lastUsedAt FROM mcp_keys ORDER BY created_at").all() as McpKey[],
    addKey: (k) => {
      db.prepare("INSERT INTO mcp_keys (id, name, hash, created_at) VALUES (?, ?, ?, ?)").run(k.id, k.name, k.hash, Date.now());
      onWrite();
    },
    deleteKey: (id) => {
      const deleted = db.prepare("DELETE FROM mcp_keys WHERE id = ?").run(id).changes > 0;
      if (deleted) onWrite();
      return deleted;
    },
    useKey: (hash) => {
      const row = db.prepare("SELECT id, last_used_at AS at FROM mcp_keys WHERE hash = ?").get(hash) as { id: string; at: number | null } | null;
      if (!row) return false;
      // at most once a minute, so that not every request is a database write (and a backup)
      if (Date.now() - (row.at ?? 0) > 60_000) {
        db.prepare("UPDATE mcp_keys SET last_used_at = ? WHERE id = ?").run(Date.now(), row.id);
        onWrite();
      }
      return true;
    },
    addChange: (c) => {
      db.prepare("INSERT INTO mcp_history (section, summary, before, after, at) VALUES (?, ?, ?, ?, ?)").run(c.section, c.summary, c.before, c.after, Date.now());
      db.prepare("DELETE FROM mcp_history WHERE id NOT IN (SELECT id FROM mcp_history ORDER BY id DESC LIMIT ?)").run(KEPT_CHANGES);
      onWrite();
    },
    listChanges: () => db.prepare("SELECT * FROM mcp_history ORDER BY id DESC").all() as Change[],
    listPasskeys: () => (db.prepare("SELECT * FROM passkeys ORDER BY created_at").all() as Parameters<typeof toPasskey>[0][]).map(toPasskey),
    getPasskey: (id) => {
      const r = db.prepare("SELECT * FROM passkeys WHERE id = ?").get(id) as Parameters<typeof toPasskey>[0] | null;
      return r ? toPasskey(r) : undefined;
    },
    addPasskey: (p) => {
      db.prepare("INSERT INTO passkeys (id, name, public_key, counter, transports, created_at) VALUES (?, ?, ?, ?, ?, ?)").run(p.id, p.name, p.publicKey, p.counter, JSON.stringify(p.transports), Date.now());
      onWrite();
    },
    touchPasskey: (id, counter) => {
      db.prepare("UPDATE passkeys SET counter = ?, last_used_at = ? WHERE id = ?").run(counter, Date.now(), id);
      onWrite();
    },
    deletePasskey: (id) => {
      const deleted = db.prepare("DELETE FROM passkeys WHERE id = ?").run(id).changes > 0;
      if (deleted) onWrite();
      return deleted;
    },
    getSection,
    getContent: () => Object.fromEntries(sectionKeys.map((k) => [k, getSection(k)])) as Content,
    saveSection(key, value) {
      const parsed = sectionSchemas[key].parse(value);
      save(key, JSON.stringify(parsed));
      onWrite();
      return parsed as never;
    },
    version: () => (selectVersion.get() as { value: number }).value,
    getDocument: (key) => {
      const r = db.prepare("SELECT value, built_at FROM documents WHERE key = ?").get(key) as { value: string; built_at: number } | null;
      return r ? { value: r.value, builtAt: r.built_at } : undefined;
    },
    saveDocument: (key, value) => {
      db.prepare("INSERT INTO documents (key, value, built_at) VALUES (?, ?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value, built_at = excluded.built_at").run(key, value, Date.now());
      onWrite();
    },
    updatedAt: () => (selectUpdatedAt.get() as { at: number }).at,
    snapshot: () => new Uint8Array(db.serialize()),
    close: () => db.close(),
  };
}
