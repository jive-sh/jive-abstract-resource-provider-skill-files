# Skill files on Jive

A `skill-files` provider exposes libraries of synced skills. Grant `read` to list skills and files or read text. Grant `write` to create or replace an individual file conditionally.

```ts
import { Resources } from "@jive-sh/workflow-platform";
import { skillFilesClient } from "jive-abstract-connector-skill-files/client/index.ts";

const resources = {
  skills: { provider: "skill-files", type: "library", permissions: ["read", "write"] },
};
// The step declares access: { services: [Resources.Resources], resources: ["skills"] }.
const skills = skillFilesClient({ resource: "skills", id: "synced" });
```

Use the library id configured in the binding. The skill-sync connector exposes the library as `synced`.

| Method | Result |
| --- | --- |
| `listSkills()` | Synced skill names, file counts, and latest edit time and author. |
| `listFiles({ cursor })` | Live file paths and SHA-256 hashes. Omit the cursor on the first call. Continue until `nextCursor` is null, even if a page has no files. |
| `readFile({ path })` | Current UTF-8 text and its SHA-256 hash, or `missing`. Paths are relative to the library, such as `jive/SKILL.md`. |
| `writeFile({ path, text, ifHash })` | `written` with the new hash, or `conflict` with the current hash. Use the hash the edit was built on, or null to require the path to be absent. |

Every call can return `refused` with a reason. A write is atomic for one file. To append history after a conflict, read the new version and rebuild the edit before retrying. Large files and binary content need another transport.
