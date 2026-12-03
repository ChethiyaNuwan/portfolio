import { describe, expect, test } from "bun:test";
import { faviconSource, hostOf } from "./favicon";

describe("company icons", () => {
  test("the host is read from any form of website address", () => {
    expect(hostOf("acme.com")).toBe("acme.com");
    expect(hostOf("https://www.Acme.com/about?x=1")).toBe("acme.com");
    expect(hostOf("http://sub.acme.co.uk")).toBe("sub.acme.co.uk");
  });
  test("anything that is not a public site name gives nothing", () => {
    for (const s of ["", "/services", "#", "localhost", "javascript:alert(1)", "not a link"]) expect(hostOf(s)).toBe("");
  });
  test("the icon is asked for at 128px", () => {
    expect(faviconSource("acme.com")).toBe("https://www.google.com/s2/favicons?domain=acme.com&sz=128");
  });
});
