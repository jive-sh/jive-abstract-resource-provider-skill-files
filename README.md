# jive-abstract-resource-provider-skill-files

The Jive resource provider for skill files: libraries of synced skills and the current versions of their files. It
defines what every skill library looks like to Jive: its resource type, the permissions a grant can give on it, and the
functions a connector exposes for it. A connector for a real system, such as `jive-connector-skill-sync`, implements
it, so a workflow step reads and edits skills the same way wherever they are kept, and the Jive app shows the same name
for skill libraries on every skill files connector's page. It also ships a typed client a workflow step calls.

This package is a library with no sign-in and no CLI. Signing in, the gate that checks every call, and the
`jive-connector` CLI that builds a connector belong to
[jive-abstract-connector](https://github.com/jive-sh/jive-abstract-connector), which defines `defineProvider` and
`defineConnector`.

## Resource types

| Type | Label | Module | Is | Permissions |
| --- | --- | --- | --- | --- |
| `library` | Skill libraries | `libraries` | A library of synced skills and their files | `read` (get, list, `listSkills`, `listFiles`, `readFile`), `write` (`writeFile`) |

Grant `read` to list skills and files or read their text. Grant `write` to create or replace one file at a time,
conditionally. The outside system manages its libraries, so a connector refuses creating one.

## Workflow steps

```ts
import { Resources } from "@jive-sh/workflow-platform";
import { skillFilesClient } from "jive-abstract-resource-provider-skill-files/client/index.ts";

const resources = {
  skills: { provider: "skill-files", type: "library", permissions: ["read", "write"] },
};
// The step declares access: { services: [Resources.Resources], resources: ["skills"] }.
const skills = skillFilesClient({ resource: "skills", id: "synced" });
```

Use the library id configured in the binding. The skill-sync connector exposes its library as `synced`.

| Method | Result |
| --- | --- |
| `listSkills()` | Synced skill names, file counts, and latest edit time and author. |
| `listFiles({ cursor })` | Live file paths and SHA-256 hashes. Omit the cursor on the first call. Continue until `nextCursor` is null, even if a page has no files. |
| `readFile({ path })` | Current UTF-8 text and its SHA-256 hash, or `missing`. Paths are relative to the library, such as `jive/SKILL.md`. |
| `writeFile({ path, text, ifHash })` | `written` with the new hash, or `conflict` with the current hash. Use the hash the edit was built on, or null to require the path to be absent. |

Every call can return `refused` with a reason. A write is atomic for one file. To append history after a conflict, read
the new version and rebuild the edit before retrying. Large files and binary content need another transport.

## Implementing it

A connector lists this provider with every other provider its account offers, under one sign-in:

```ts
import { defineConnector } from "jive-abstract-connector";
import { skillFiles } from "jive-abstract-resource-provider-skill-files";

export const connector = defineConnector({ providers: [skillFiles], system });
```

Its component then exposes `SkillFilesComponentApi`, and the connector's build fails when the component's functions
differ from it.
