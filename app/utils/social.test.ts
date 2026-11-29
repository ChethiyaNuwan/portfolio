import { describe, expect, test } from "bun:test";
import { socialIcons, sectionSchemas } from "../../server/lib/schemas";
import { sectionConfigs } from "./adminFields";
import { socialIconMap } from "./icons";

describe("social links", () => {
  test("WhatsApp can be saved", () => {
    expect(sectionSchemas.socials.safeParse([{ id: "1", title: "WhatsApp", icon: "whatsapp", link: "https://wa.me/94770000000" }]).success).toBe(true);
  });
  test("every allowed icon is offered in the admin and has a picture", () => {
    expect(sectionConfigs.socials!.fields.find((f) => f.key === "icon")!.options).toEqual([...socialIcons]);
    expect(Object.keys(socialIconMap).sort()).toEqual([...socialIcons].sort());
  });
});
