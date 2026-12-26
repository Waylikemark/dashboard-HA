// Prints the top part of CHANGELOG.md: the text of the release on GitHub, which the Marketplace shows at an update.
import { readFileSync } from "node:fs";

const [, top] = readFileSync(new URL("../CHANGELOG.md", import.meta.url), "utf8").split(/^## .*$/m);
process.stdout.write(top.trim() + "\n");
