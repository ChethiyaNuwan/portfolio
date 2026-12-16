import { describe, expect, test } from "bun:test";
import { fetchImage, isPublicAddress } from "./remoteImage";
import { MAX_IMAGE_BYTES } from "./uploads";

const lookup = async (host: string) => [host === "inside.test" ? "10.0.0.5" : "93.184.216.34"];
const serve = (make: (url: string) => Response) => ({ lookup, fetch: async (url: string) => make(url) });

describe("fetching an image by address", () => {
  test("private addresses are not public", () => {
    for (const ip of ["127.0.0.1", "0.0.0.0", "10.0.0.1", "192.168.1.1", "172.16.0.1", "169.254.169.254", "100.64.0.1", "::1", "::", "fd00::1", "fe80::1", "::ffff:127.0.0.1", "::ffff:7f00:1"])
      expect([ip, isPublicAddress(ip)]).toEqual([ip, false]);
    expect(isPublicAddress("8.8.8.8")).toBe(true);
    expect(isPublicAddress("2606:4700::1111")).toBe(true);
  });

  test("downloads a public https image", async () => {
    const data = await fetchImage("https://example.com/a.png", serve(() => new Response(new Uint8Array([1, 2, 3]))));
    expect([...data]).toEqual([1, 2, 3]);
  });

  test("refuses http, private hosts and redirects into them", async () => {
    const ok = serve(() => new Response("x"));
    await expect(fetchImage("http://example.com/a.png", ok)).rejects.toThrow("https");
    await expect(fetchImage("https://inside.test/a.png", ok)).rejects.toThrow("public");
    await expect(fetchImage("https://127.0.0.1/a.png", ok)).rejects.toThrow("public");
    await expect(fetchImage("https://[::1]/a.png", ok)).rejects.toThrow("public");
    const redirect = serve(() => new Response(null, { status: 302, headers: { location: "https://inside.test/secret" } }));
    await expect(fetchImage("https://example.com/a.png", redirect)).rejects.toThrow("public");
  });

  test("refuses a file that is too large", async () => {
    const big = serve(() => new Response(new Uint8Array(MAX_IMAGE_BYTES + 1)));
    await expect(fetchImage("https://example.com/a.png", big)).rejects.toThrow("large");
  });
});
