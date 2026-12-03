import { loadAdminConfig, type AdminConfig } from "../lib/auth";
import { openStore, type Store } from "../lib/db";
import { withEmployers } from "../lib/employers";
import { copyLocalUploads, databaseBackup, localFiles, restoreDatabase, s3Client, s3Files, s3SettingsFromEnv, type FileStore } from "../lib/files";

let store: Store | undefined;
let files: FileStore | undefined;
let adminConfig: AdminConfig | undefined;
let flushBackup: () => Promise<void> = async () => {};

let markReady!: () => void;
/** Settles once the database is open (with S3, after it has been restored from the bucket). */
export const serverReady = new Promise<void>((resolve) => (markReady = resolve));

export async function initServerState(): Promise<void> {
  adminConfig = await loadAdminConfig(process.env);
  const dataDir = process.env.DATA_DIR || "./.data";
  const s3 = s3SettingsFromEnv(process.env);

  if (!s3) {
    store = openStore(dataDir);
    files = localFiles(dataDir);
    markReady();
    return;
  }

  const client = s3Client(s3);
  const restored = await restoreDatabase(client, dataDir);
  let backup: ReturnType<typeof databaseBackup> | undefined;
  store = openStore(dataDir, { onWrite: () => backup?.schedule() });
  backup = databaseBackup(client, store.snapshot);
  flushBackup = backup.flush;
  files = s3Files(client, dataDir);
  // The first time, the bucket gets the local database; after that, any startup changes (migrations) are kept too.
  backup.schedule();
  if (!restored) await backup.flush();
  const copied = await copyLocalUploads(client, dataDir);
  console.log(`[s3] bucket ${s3.bucket}: database ${restored ? "restored" : "uploaded"}${copied ? `, ${copied} local upload(s) copied` : ""}`);
  markReady();
}

/** Uploads any database changes still waiting (on shutdown). */
export const flushStorage = () => flushBackup();

export function useStore(): Store {
  if (!store) throw new Error("Store not initialised");
  return store;
}

export function useFiles(): FileStore {
  if (!files) throw new Error("Store not initialised");
  return files;
}

export function useAdminConfig(): AdminConfig {
  if (!adminConfig) throw new Error("Admin config not initialised");
  return adminConfig;
}

/** The content as the public site shows it: experience entries filled in from their employers. */
export const usePublicContent = () => withEmployers(useStore().getContent());
