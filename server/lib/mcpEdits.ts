// What the MCP server may do to the content. Every change touches only what it names, goes through the section's
// schema, and is recorded so that it can be undone.
import { randomUUID } from "node:crypto";
import type { Store } from "./db";
import { sectionKeys, sectionSchemas, type SectionKey } from "./schemas";

export class EditError extends Error {}

export const recordSections = ["profile", "blog", "theme", "splash", "settings"] as const satisfies readonly SectionKey[];
export const listSections = sectionKeys.filter((k) => !(recordSections as readonly SectionKey[]).includes(k));

type Entry = Record<string, unknown> & { id: string };

function sectionOf(name: string): SectionKey {
  if (!sectionKeys.includes(name as SectionKey)) throw new EditError(`Unknown section "${name}". Sections: ${sectionKeys.join(", ")}`);
  return name as SectionKey;
}

function listOf(store: Store, name: string): { section: SectionKey; list: Entry[] } {
  const section = sectionOf(name);
  if (!listSections.includes(section)) throw new EditError(`"${section}" is not a list: use update_section`);
  return { section, list: store.getSection(section) as Entry[] };
}

const parse = (section: SectionKey, value: unknown) => sectionSchemas[section].parse(value) as unknown;

/** the form two stored values are compared in, so that fields added by an upgrade do not count as an edit */
const canon = (section: SectionKey, json: string) => JSON.stringify(parse(section, JSON.parse(json)));

/** the schemas drop fields they do not know, so a misspelled one would otherwise look like it was saved */
function checkFields(section: string, given: object, saved: object) {
  const unknown = Object.keys(given).filter((k) => !(k in saved));
  if (unknown.length) throw new EditError(`Unknown field(s) in ${section}: ${unknown.join(", ")}. Fields: ${Object.keys(saved).join(", ")}`);
}

/** saves a section and records the change; nothing happens when the value is the same */
function commit(store: Store, section: SectionKey, value: unknown, summary: string) {
  const before = JSON.stringify(store.getSection(section));
  if (JSON.stringify(parse(section, value)) === canon(section, before)) return;
  const after = JSON.stringify(store.saveSection(section, value));
  store.addChange({ section, summary, before, after });
}

const label = (e: Record<string, unknown>) => String(e.title ?? e.name ?? e.question ?? e.school ?? e.label ?? e.id);

export function saveEntry(store: Store, name: string, entry: Record<string, unknown>): Entry {
  const { section, list } = listOf(store, name);
  const at = list.findIndex((e) => e.id === entry.id);
  // a mistyped id must not quietly become a second copy of the entry
  if (entry.id !== undefined && at < 0) throw new EditError(`No entry "${String(entry.id)}" in ${section}. Leave out "id" to add a new one`);

  const id = at < 0 ? randomUUID() : list[at]!.id;
  const merged = { ...list[at], ...entry, id };
  const next = at < 0 ? [...list, merged] : list.map((e, i) => (i === at ? merged : e));
  const saved = (parse(section, next) as Entry[]).find((e) => e.id === id);
  if (!saved) throw new EditError(`Entries cannot be added to ${section}`);
  checkFields(section, entry, saved);
  commit(store, section, next, `${at < 0 ? "added" : "changed"} ${label(saved)}`);
  return saved;
}

export function deleteEntry(store: Store, name: string, id: string): void {
  const { section, list } = listOf(store, name);
  if (section === "sections") throw new EditError('Home page sections cannot be deleted: save it with "visible": false to hide it');
  const gone = list.find((e) => e.id === id);
  if (!gone) throw new EditError(`No entry "${id}" in ${section}`);
  commit(store, section, list.filter((e) => e !== gone), `deleted ${label(gone)}`);
}

export function reorder(store: Store, name: string, ids: string[]): void {
  const { section, list } = listOf(store, name);
  const byId = new Map(list.map((e) => [e.id, e]));
  if (ids.length !== list.length || new Set(ids).size !== ids.length || !ids.every((id) => byId.has(id)))
    throw new EditError(`"ids" must list every entry of ${section} exactly once: ${list.map((e) => e.id).join(", ")}`);
  commit(store, section, ids.map((id) => byId.get(id)), `reordered ${section}`);
}

export function updateSection(store: Store, name: string, fields: Record<string, unknown>): unknown {
  const section = sectionOf(name);
  if (listSections.includes(section)) throw new EditError(`"${section}" is a list: use save_entry`);
  const next = { ...(store.getSection(section) as object), ...fields };
  const saved = parse(section, next) as object;
  checkFields(section, fields, saved);
  commit(store, section, next, `changed ${section}: ${Object.keys(fields).join(", ")}`);
  return saved;
}

export const history = (store: Store) => store.listChanges().map(({ id, section, summary, at }) => ({ id, section, summary, at: new Date(at).toISOString() }));

/** Puts a section back to how it was before a change, which also undoes the later MCP changes to that section. */
export function restore(store: Store, changeId: number): { section: SectionKey; undone: number } {
  const changes = store.listChanges();
  const target = changes.find((c) => c.id === changeId);
  if (!target) throw new EditError(`No change ${changeId} in the history`);
  const { section } = target;
  const since = changes.filter((c) => c.section === section && c.id >= changeId).reverse();

  // each change must start where the one before it ended, or something else edited the section in between
  const untouched = since.every((c, i) => canon(section, c.after) === canon(section, since[i + 1]?.before ?? JSON.stringify(store.getSection(section))));
  if (!untouched) throw new EditError(`${section} was edited in the admin since that change, so restoring would lose that edit`);

  commit(store, section, JSON.parse(target.before), `restored ${section} to before "${target.summary}"`);
  return { section, undone: since.length };
}
