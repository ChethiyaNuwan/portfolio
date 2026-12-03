// Employers are entries of their own, which projects and experience entries point at by id. An experience entry that
// points at one takes its name, logo and link from it, so changing an employer changes it everywhere.
import type { Content } from "./schemas";

type Employers = Content["employers"];
export type Employer = Employers[number];

export const employerOf = (c: { employers: Employers }, id: string | undefined): Employer | undefined => (id ? c.employers.find((e) => e.id === id) : undefined);

export function withEmployers<T extends Pick<Content, "employers" | "experience">>(c: T): T {
  return {
    ...c,
    experience: c.experience.map((e) => {
      const em = employerOf(c, e.employer);
      return em ? { ...e, company: em.name, logo: em.logo || e.logo, link: em.link || e.link } : e;
    }),
  };
}
