import { describe, expect, test } from "bun:test";
import type { S3Client } from "bun";
import { databaseBackup, s3SettingsFromEnv } from "./files";

describe("s3SettingsFromEnv", () => {
  test("off when nothing is set", () => {
    expect(s3SettingsFromEnv({})).toBeNull();
  });
  test("reads all four, region defaults to us-east-1", () => {
    expect(s3SettingsFromEnv({ S3_ENDPOINT: "https://s3.example", S3_BUCKET: "b", S3_ACCESS_KEY: "k", S3_SECRET_KEY: "s" })).toEqual({
      endpoint: "https://s3.example",
      bucket: "b",
      accessKeyId: "k",
      secretAccessKey: "s",
      region: "us-east-1",
    });
  });
  test("refuses a partial setup", () => {
    expect(() => s3SettingsFromEnv({ S3_BUCKET: "b" })).toThrow(/S3_ENDPOINT/);
  });
});

describe("databaseBackup", () => {
  const fake = (fail = 0) => {
    const writes: string[] = [];
    const client = {
      write: async (key: string, data: Uint8Array) => {
        if (fail-- > 0) throw new Error("offline");
        writes.push(`${key}:${new TextDecoder().decode(data)}`);
        return data.byteLength;
      },
    } as unknown as S3Client;
    return { client, writes };
  };

  test("several writes in a row upload one snapshot, the latest", async () => {
    const { client, writes } = fake();
    let n = 0;
    const backup = databaseBackup(client, () => new TextEncoder().encode(String(++n)), 20);
    backup.schedule();
    backup.schedule();
    backup.schedule();
    await Bun.sleep(60);
    await backup.flush();
    expect(writes).toEqual(["db/portfolio.db:1"]);
  });

  test("flush uploads straight away and does nothing when clean", async () => {
    const { client, writes } = fake();
    const backup = databaseBackup(client, () => new TextEncoder().encode("x"), 10_000);
    await backup.flush();
    expect(writes).toHaveLength(0);
    backup.schedule();
    await backup.flush();
    expect(writes).toEqual(["db/portfolio.db:x"]);
  });

  test("a failed upload is retried on the next flush", async () => {
    const { client, writes } = fake(1);
    const backup = databaseBackup(client, () => new TextEncoder().encode("x"), 10_000);
    backup.schedule();
    await backup.flush();
    expect(writes).toHaveLength(0);
    await backup.flush();
    expect(writes).toEqual(["db/portfolio.db:x"]);
  });
});
