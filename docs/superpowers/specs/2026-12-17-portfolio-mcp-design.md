# Portfolio MCP server — design

## Intent
The owner's project and client work lives in GitHub. Claude can already read it, so Claude should do the bulk
work of writing it up and putting it on the portfolio, without the owner filling in the admin by hand.

## Goals
- Claude (claude.ai, phone, Claude Code, scheduled runs) can read, add, change and delete any site content.
- Review happens in the chat: Claude shows what it will change, the owner says yes, Claude saves.
- Any recent change, including a delete, can be undone from the same chat or a new one.

## Non-goals
- No draft state or review screen in `/admin`.
- No GitHub integration in the site. Claude reads GitHub with its own connection.
- Access keys, passkeys and the password are not content: MCP cannot read or change them.

## Anti-goals
- An AI edit that drops or rewrites entries it was not asked to touch.
- A change that cannot be taken back.
- A way into the site that cannot be switched off.

## Approaches
1. **MCP server inside the site (chosen).** Works from anywhere, including with the laptop off.
2. Script on the laptop using the admin password. Little server change, but only works while the laptop is on.
3. GitHub Action per repo. Automatic, but set up in every repo and needs a paid AI API key.

## Design

### Endpoint and access
- `/mcp` on the live site, MCP over Streamable HTTP, stateless.
- Access by a key sent as `Authorization: Bearer <key>`. In claude.ai it goes in the connector's request headers.
- The admin **Security** tab creates a key (shown once), lists keys with last use, and revokes them.
  Only a hash is stored, in the same database as passkeys.
- No valid key: 401. Repeated failures are rate limited like login.

### Tools
| Tool | Does |
| --- | --- |
| `get_content` | Reads any or all sections |
| `save_entry` | In a list section (projects, experience and so on), adds an entry or changes only the fields given |
| `delete_entry` | Removes one entry from a list section |
| `update_section` | Changes only the fields given in a single-record section (profile, appearance and so on) |
| `reorder` | Changes the order of a list section |
| `add_image` | Takes an image address, optimises and stores it like an admin upload, returns its address |
| `list_history` | Lists recent MCP changes: when, which section, what changed |
| `restore` | Puts a section back to how it was before a chosen change |

- Saves go through the existing section schemas, so invalid data is rejected and nothing changes.
- Each save or delete touches only what it names. Everything else is left exactly as it is.
- The server keeps the previous version of a section for the last 50 MCP changes, so undo does not depend
  on the chat remembering. Deleting an entry keeps its images, so a restore brings them back.
- Saves are public immediately.

### Review in chat
The server's instructions tell Claude to show the proposed change and wait for a yes before saving or deleting,
and to leave
out anything from a private repository that looks confidential (client names, unreleased features, secrets)
unless the owner says otherwise.

This is an instruction, not a lock: the server cannot tell whether the owner approved. A scheduled run with no
one watching should report proposed changes and not save them.

## Calls made while writing this (correct any)
- `add_image` only fetches public `https` addresses, so it cannot be used to reach the server's own network.
  Screenshots from private repos are still uploaded in `/admin`.
- Projects link to stack items that already exist. Other technologies go in the project's tags.
- Restore refuses if the section was edited in `/admin` since that change, and says so. Restoring past later
  MCP changes to the same section also undoes those, and Claude says which before doing it.
- An `/admin` tab opened before an MCP save can overwrite it when saved. Reload the tab first. Not solved here.

## Left to the builder
Library choice, file layout, exact tool parameters, tests.
