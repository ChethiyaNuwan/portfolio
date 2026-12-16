// Downloads an image from an address given to the MCP server. Only public https addresses, redirects included, so it
// cannot be used to read the server's own network.
import { lookup as dnsLookup } from "node:dns/promises";
import { BlockList, isIP } from "node:net";
import { MAX_IMAGE_BYTES, UploadError } from "./uploads";

const privateV4 = new BlockList();
for (const [net, bits] of [
  ["0.0.0.0", 8], ["10.0.0.0", 8], ["100.64.0.0", 10], ["127.0.0.0", 8], ["169.254.0.0", 16], ["172.16.0.0", 12],
  ["192.0.0.0", 24], ["192.168.0.0", 16], ["198.18.0.0", 15], ["224.0.0.0", 3],
] as const) privateV4.addSubnet(net, bits);

// for IPv6 only ordinary global addresses count, less the ranges that carry an IPv4 address inside
const globalV6 = new BlockList();
globalV6.addSubnet("2000::", 3, "ipv6");
const tunnelV6 = new BlockList();
tunnelV6.addSubnet("2002::", 16, "ipv6");
tunnelV6.addSubnet("2001::", 32, "ipv6");

export function isPublicAddress(ip: string): boolean {
  if (isIP(ip) === 4) return !privateV4.check(ip);
  return isIP(ip) === 6 && globalV6.check(ip, "ipv6") && !tunnelV6.check(ip, "ipv6");
}

interface Deps {
  fetch: (url: string, init: RequestInit) => Promise<Response>;
  lookup: (host: string) => Promise<string[]>;
}

const real: Deps = {
  fetch: (url, init) => fetch(url, init),
  lookup: async (host) => (await dnsLookup(host, { all: true })).map((a) => a.address),
};

export async function fetchImage(address: string, deps: Deps = real): Promise<Uint8Array> {
  const signal = AbortSignal.timeout(10_000);
  let url = new URL(address);
  for (let hop = 0; hop <= 3; hop++) {
    if (url.protocol !== "https:") throw new UploadError("The image address must start with https://", 400);
    const host = url.hostname.replace(/^\[|\]$/g, "");
    const ips = isIP(host) ? [host] : await deps.lookup(host);
    if (!ips.length || !ips.every(isPublicAddress)) throw new UploadError("The image address is not a public one", 400);

    const res = await deps.fetch(url.href, { redirect: "manual", signal });
    const location = res.headers.get("location");
    if (res.status >= 300 && res.status < 400 && location) {
      url = new URL(location, url);
      continue;
    }
    if (!res.ok || !res.body) throw new UploadError(`The image could not be downloaded (${res.status})`, 400);

    const chunks: Uint8Array[] = [];
    let size = 0;
    for await (const chunk of res.body as unknown as AsyncIterable<Uint8Array>) {
      size += chunk.byteLength;
      if (size > MAX_IMAGE_BYTES) throw new UploadError(`File too large (max ${MAX_IMAGE_BYTES / 1024 / 1024} MB)`, 413);
      chunks.push(chunk);
    }
    return new Uint8Array(Buffer.concat(chunks));
  }
  throw new UploadError("Too many redirects", 400);
}
