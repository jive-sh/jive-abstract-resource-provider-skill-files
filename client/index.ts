import { Resources } from "@jive-sh/workflow-platform";
import { Effect, Schema } from "effect";
import type { OperationArgs } from "jive-abstract-connector";
import type { skillFiles } from "../src/provider";

type Library = typeof skillFiles.resourceTypes.library;
const Refused = Schema.Struct({ status: Schema.Literal("refused"), reason: Schema.String });
const Hash = Schema.String.check(Schema.isPattern(/^[a-f0-9]{64}$/));

const answers = {
  listSkills: Schema.Struct({
    status: Schema.Literal("listed"),
    skills: Schema.Array(Schema.Struct({
      name: Schema.String,
      files: Schema.Finite,
      editedAt: Schema.NullOr(Schema.Finite),
      editedBy: Schema.NullOr(Schema.String),
    })),
  }),
  listFiles: Schema.Struct({
    status: Schema.Literal("listed"),
    files: Schema.Array(Schema.Struct({ path: Schema.String, hash: Hash })),
    nextCursor: Schema.NullOr(Schema.String),
  }),
  readFile: Schema.Union([
    Schema.Struct({ status: Schema.Literal("found"), hash: Hash, text: Schema.String }),
    Schema.Struct({ status: Schema.Literal("missing") }),
  ]),
  writeFile: Schema.Union([
    Schema.Struct({ status: Schema.Literal("written"), hash: Hash }),
    Schema.Struct({ status: Schema.Literal("conflict"), currentHash: Schema.NullOr(Hash) }),
  ]),
};

type Operations = Library["operations"];

/** A step's declared resource name and the id of the library bound to it. */
export function skillFilesClient({ resource, id }: { readonly resource: string; readonly id: string }) {
  const call = <Name extends keyof Operations, S extends Schema.Top>(name: Name, args: OperationArgs<Operations[Name]>, schema: S) =>
    Effect.gen(function* () {
      const resources = yield* Resources.Resources;
      const answer = yield* resources.call({ resource, module: "libraries" satisfies Library["module"], function: name, args: { ...args, id } });
      return yield* Schema.decodeUnknownEffect(Schema.Union([schema, Refused]))(answer);
    });

  return {
    listSkills: () => call("listSkills", {}, answers.listSkills),
    listFiles: (args: OperationArgs<Operations["listFiles"]> = {}) => call("listFiles", args, answers.listFiles),
    readFile: (args: OperationArgs<Operations["readFile"]>) => call("readFile", args, answers.readFile),
    writeFile: (args: OperationArgs<Operations["writeFile"]>) => call("writeFile", args, answers.writeFile),
  };
}
