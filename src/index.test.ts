import { expect, test } from "bun:test";
import { Resources } from "@jive-sh/workflow-platform";
import { Effect } from "effect";
import { skillFilesClient } from "../client";

test("the step client sends its library id and preserves a conditional write conflict", async () => {
  const hash = "a".repeat(64);
  const client = skillFilesClient({ resource: "skills", id: "synced" });
  const call: Resources.IResources["call"] = (request) => Effect.sync(() => {
    expect(request).toEqual({
      resource: "skills",
      module: "libraries",
      function: "writeFile",
      args: { id: "synced", path: "jive/SKILL.md", text: "new", ifHash: null },
    });
    return { status: "conflict", currentHash: hash };
  });

  const answer = await Effect.runPromise(Effect.provideService(
    client.writeFile({ path: "jive/SKILL.md", text: "new", ifHash: null }),
    Resources.Resources,
    { call },
  ));
  expect(answer).toEqual({ status: "conflict", currentHash: hash });
});
