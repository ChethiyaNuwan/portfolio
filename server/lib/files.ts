import { S3Client } from "bun";
import { existsSync, readdirSync } from "node:fs";
import { mkdir, readFile, rename, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";

/** Where uploaded files live: the data folder on disk, or an S3 bucket. Names are the generated upload names. */
export interface FileStore {
  readonly kind: "local" | "s3";
  put(name: string, data: Uint8Array, contentType: string): Promise<void>;
  /** The file's bytes, or null when there is no such file. */
  get(name: string): Promise<Uint8Array | null>;
  has(name: string): Promise<boolean>;
}

export function localFiles(dataDir: string): FileStore {
  const path = (name: string) => join(dataDir, "uploads", name);
  return {
    kind: "local",
    put: (name, data) => writeFile(path(name), data, { flag: "wx" }),
    get: (name) => readFile(path(name)).then((b) => new Uint8Array(b)).catch(() => null),
    has: async (name) => existsSync(path(name)),
  };
}

export interface S3Settings {
  endpoint: string;
  bucket: string;
  accessKeyId: string;
  secretAccessKey: string;
  region: string;
}

/** S3 settings from the environment, or null when S3 is not configured (then everything stays on disk). */
export function s3SettingsFromEnv(env: Record<string, string | undefined>): S3Settings | null {
  const { S3_ENDPOINT, S3_BUCKET, S3_ACCESS_KEY, S3_SECRET_KEY } = env;
  const given = [S3_ENDPOINT, S3_BUCKET, S3_ACCESS_KEY, S3_SECRET_KEY].filter(Boolean).length;
  if (given === 0) return null;
  if (given < 4) throw new Error("S3 storage needs S3_ENDPOINT, S3_BUCKET, S3_ACCESS_KEY and S3_SECRET_KEY (or none of them)");
  return { endpoint: S3_ENDPOINT!, bucket: S3_BUCKET!, accessKeyId: S3_ACCESS_KEY!, secretAccessKey: S3_SECRET_KEY!, region: env.S3_REGION || "us-east-1" };
}

export const s3Client = (s: S3Settings) => new S3Client(s);

const UPLOADS = "uploads/";
const DB_KEY = "db/portfolio.db";

/** Uploads in the bucket. Files only on disk (from before S3 was turned on) are still found until they are copied. */
export function s3Files(client: S3Client, dataDir: string): FileStore {
  const local = localFiles(dataDir);
  return {
    kind: "s3",
    put: async (name, data, contentType) => {
      await client.write(UPLOADS + name, data, { type: contentType });
    },
    get: async (name) => {
      const remote = await client.file(UPLOADS + name).bytes().catch(() => null);
      return remote ?? local.get(name);
    },
    has: async (name) => (await client.exists(UPLOADS + name)) || local.has(name),
  };
}

/** Copies uploads that exist only on disk into the bucket. Returns how many were copied. */
export async function copyLocalUploads(client: S3Client, dataDir: string): Promise<number> {
  const dir = join(dataDir, "uploads");
  if (!existsSync(dir)) return 0;
  let copied = 0;
  for (const name of readdirSync(dir)) {
    if (await client.exists(UPLOADS + name)) continue;
    await client.write(UPLOADS + name, await readFile(join(dir, name)), { type: contentTypeFor(name) });
    copied++;
  }
  return copied;
}

/**
 * Before the database is opened: replaces the local copy with the bucket's, if the bucket has one.
 * Returns whether a copy was restored (when not, the local database should be uploaded once it is open).
 */
export async function restoreDatabase(client: S3Client, dataDir: string): Promise<boolean> {
  const remote = client.file(DB_KEY);
  if (!(await remote.exists())) return false;
  await mkdir(dataDir, { recursive: true });
  const target = join(dataDir, "portfolio.db");
  const tmp = `${target}.download`;
  await writeFile(tmp, await remote.bytes());
  // The WAL files belong to the copy being replaced.
  await Promise.all(["-wal", "-shm"].map((s) => rm(target + s, { force: true })));
  await rename(tmp, target);
  return true;
}

/** Uploads database snapshots: `schedule()` after each write (debounced), `flush()` to upload now. */
export function databaseBackup(client: S3Client, snapshot: () => Uint8Array, delayMs = 2000) {
  let timer: ReturnType<typeof setTimeout> | undefined;
  let dirty = false;
  let chain: Promise<void> = Promise.resolve();

  const upload = () => {
    clearTimeout(timer);
    timer = undefined;
    if (!dirty) return chain;
    dirty = false;
    chain = chain
      .then(() => client.write(DB_KEY, snapshot(), { type: "application/vnd.sqlite3" }))
      .then(() => undefined)
      .catch((err) => {
        dirty = true; // try again with the next write or flush
        console.error(`[s3] database upload failed: ${(err as Error).message}`);
      });
    return chain;
  };

  return {
    schedule() {
      dirty = true;
      if (!timer) timer = setTimeout(upload, delayMs);
    },
    flush: () => upload(),
  };
}

const TYPES: Record<string, string> = {
  png: "image/png",
  jpg: "image/jpeg",
  webp: "image/webp",
  avif: "image/avif",
  gif: "image/gif",
  pdf: "application/pdf",
};

export const contentTypeFor = (name: string) => TYPES[name.split(".").pop() ?? ""] ?? "application/octet-stream";
