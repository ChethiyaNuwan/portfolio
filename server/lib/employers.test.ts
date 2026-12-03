import { describe, expect, test } from "bun:test";
import { withEmployers } from "./employers";
import { seedContent } from "./seed";

describe("employers", () => {
  const employers = [{ id: "a", name: "Acme", link: "acme.com", logo: "/acme.png" }];
  const role = { ...seedContent.experience[0]!, company: "Old name", logo: "/old.png", link: "old.com" };

  test("an entry that points at an employer takes its name, logo and link", () => {
    const [e] = withEmployers({ employers, experience: [{ ...role, employer: "a" }] }).experience;
    expect(e).toMatchObject({ company: "Acme", logo: "/acme.png", link: "acme.com" });
  });
  test("an employer without a logo or link keeps the entry's own", () => {
    const [e] = withEmployers({ employers: [{ id: "a", name: "Acme", link: "", logo: "" }], experience: [{ ...role, employer: "a" }] }).experience;
    expect(e).toMatchObject({ company: "Acme", logo: "/old.png", link: "old.com" });
  });
  test("no employer, or one that was deleted, leaves the entry as it is", () => {
    expect(withEmployers({ employers, experience: [role, { ...role, employer: "gone" }] }).experience).toEqual([role, { ...role, employer: "gone" }]);
  });
});
