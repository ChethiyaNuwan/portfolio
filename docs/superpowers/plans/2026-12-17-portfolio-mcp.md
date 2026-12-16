# Portfolio MCP Server Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** Claude can read, edit, delete and undo all portfolio content over MCP at `/mcp`.

**Architecture:** Pure edit logic over the existing `Store` (so it is testable without Nuxt), wrapped by an MCP
server from the official SDK, served statelessly by one Nitro route behind a hashed, revocable access key.

**Tech Stack:** Nuxt 4 / Nitro on Bun, `bun:sqlite`, zod 4, `@modelcontextprotocol/sdk`.

**Spec:** `docs/superpowers/specs/2026-12-17-portfolio-mcp-design.md`

## Global Constraints
- No commits and no branches: the owner commits (overrides the skill's commit steps).
- Every save goes through `sectionSchemas`; invalid data changes nothing.
- Keys, passkeys and the password are never readable or writable through MCP.
- History keeps the last 50 MCP changes. Images are never deleted by MCP.
- Tests: `bun test server app/utils` (261 passing before this work).

## Review Focus
1. A misspelled field name (`titel`) must be an error, not a silent success (zod strips unknown keys). Task 2.
2. Restore after an `/admin` edit, including one made between two MCP changes, must refuse. Task 2.
3. A save that changes nothing must not add history. Task 2.
4. `add_image` given a private address, or a redirect to one, must refuse. Task 3.
5. An invalid value must leave content and history untouched. Task 2.

---

### Task 1: Keys and history in the store
**Files:** Modify `server/lib/db.ts`; Create `server/lib/mcpKeys.ts`; Test `server/lib/mcpKeys.test.ts`

**Interfaces (produces):**
- `McpKey { id, name, createdAt: number, lastUsedAt: number | null }`, `Change { id: number, section: SectionKey, summary: string, before: string, after: string, at: number }`
- `Store.listKeys()`, `addKey(k: {id,name,hash})`, `deleteKey(id): boolean`, `useKey(hash): boolean`
- `Store.addChange(c: {section,summary,before,after})`, `listChanges(): Change[]` (newest first)
- `createKey(store, name): {id, key}` (`pf_` + 32 random bytes base64url; only SHA-256 hex stored), `verifyKey(store, header: string | undefined): boolean` (`Bearer <key>`)

- [ ] Tests: created key verifies; wrong key, missing header and no `Bearer ` fail; deleted key fails; `listKeys()` exposes no hash; `lastUsedAt` set after use; 51 changes leave 50, newest first.
- [ ] Run, see them fail; implement (`lastUsedAt` rewritten at most once a minute, so S3 is not backed up on every request); run, pass.

### Task 2: Editing and undo
**Files:** Create `server/lib/mcpEdits.ts`; Test `server/lib/mcpEdits.test.ts`

**Interfaces (produces):** all take the `Store` first; throw `EditError` (message is shown to Claude).
- `listSections`, `recordSections: SectionKey[]` (list = array schema; record = profile, blog, theme, splash, settings)
- `saveEntry(store, section, entry: Record<string,unknown>): entry` (with a matching `id`: merge the given fields; otherwise add, generating an id)
- `deleteEntry(store, section, id)`, `updateSection(store, section, fields)`, `reorder(store, section, ids: string[])` (`ids` must be exactly the current ids)
- `history(store): {id, section, summary, at}[]`, `restore(store, changeId): {section, undone: number}`
- `fieldsOf(section): string[]`

- [ ] Tests: partial update keeps other fields and other entries byte-identical; add generates an id; `{titel}` throws naming the field; invalid value throws, no history; unchanged save adds no history; delete then restore returns the entry; restoring an older change undoes later ones in that section (`undone: 2`); restore refuses after a direct `store.saveSection`, both after the last change and between two; restore is itself undoable; `sections` cannot lose an entry; unknown id and unknown section throw.
- [ ] Run, fail; implement; run, pass. Compare snapshots after `sectionSchemas[s].parse`, so a schema upgrade does not block restore.

### Task 3: Fetching an image by address
**Files:** Create `server/lib/remoteImage.ts`; Test `server/lib/remoteImage.test.ts`

**Interfaces (produces):** `isPublicAddress(ip: string): boolean`; `fetchImage(url, deps?: {fetch, lookup}): Promise<Uint8Array>`

- [ ] Tests: `127.0.0.1`, `10.0.0.1`, `192.168.1.1`, `172.16.0.1`, `169.254.169.254`, `100.64.0.1`, `::1`, `fd00::1`, `::ffff:127.0.0.1` are not public, `8.8.8.8` is; `http:` refused; private lookup refused; redirect to a private host refused; more than `MAX_IMAGE_BYTES` refused.
- [ ] Run, fail; implement (`redirect: "manual"`, at most 3 hops each re-checked, 10 s timeout, size checked while reading); run, pass.

### Task 4: The MCP server and route
**Files:** Create `server/lib/mcpServer.ts`, `server/routes/mcp.ts`; Modify `server/utils/limiter.ts`, `package.json`; Test `server/lib/mcpServer.test.ts`

**Interfaces (produces):** `createMcpServer({store, files: Pick<FileStore,"put"|"has">, fetchImage}): McpServer`; `handleMcp(request: Request, deps): Promise<Response>`

- [ ] `bun add @modelcontextprotocol/sdk`
- [ ] Tests (JSON-RPC `Request`s into `handleMcp`): `tools/list` returns `get_content, get_schema, save_entry, delete_entry, update_section, reorder, add_image, list_history, restore`; `save_entry` changes the store; a bad value returns `isError` with the field path; `settings.cvUploadUrl` naming a missing PDF is an error; `initialize` returns the review instructions.
- [ ] Run, fail; implement with `WebStandardStreamableHTTPServerTransport` (no session id, `enableJsonResponse`). `get_schema(section)` returns `z.toJSONSchema(schema, {io: "input", unrepresentable: "any"})`. Instructions: show the change and wait for a yes before saving or deleting; leave out confidential details from private repositories unless told otherwise; with nobody watching, report and do not save; say which later changes a restore also undoes.
- [ ] Route: non-POST → 405; limiter locked → 429; bad key → count failure, 401; own limiter `mcpLimiter` (same settings as login), client from `clientKey`.
- [ ] Run, pass.

### Task 5: Keys in the admin, and docs
**Files:** Create `server/api/admin/keys/index.get.ts`, `index.post.ts`, `[id].delete.ts`, `app/components/admin/McpKeyPanel.vue`; Modify `app/pages/admin/index.vue` (under `PasskeyPanel` on the security tab), `README.md`

- [ ] Endpoints follow the passkey ones; `post` takes `{name}` and returns `{id, key}`. Already guarded by session + CSRF.
- [ ] Panel: name, create, key shown once with copy button, connector address `<origin>/mcp`, list with last use, revoke with confirm.
- [ ] README: "Connect Claude" with the claude.ai (request header `Authorization: Bearer …`) and Claude Code (`claude mcp add --transport http`) steps.
- [ ] Verify: full tests pass, `bun run build` succeeds, and against the built server: no key → 401, a key made through the admin API lists tools and saves, revoked key → 401.
