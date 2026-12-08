import { providerAbstract } from "jive-abstract-connector/tools/provider-abstract.ts";
import { runResourceCli } from "jive-abstract-connector/tools/resource-cli/public/cli.ts";
import { name, version } from "../../package.json";
import { skillFiles } from "../provider";

runResourceCli({
  abstract: providerAbstract({ packageName: name, provider: skillFiles, exportName: "skillFiles", componentApiType: "SkillFilesComponentApi" }),
  version,
});
