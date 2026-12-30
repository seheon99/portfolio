import { spawnSync } from "node:child_process";
import {
  cpSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  rmSync,
  symlinkSync,
  writeFileSync,
} from "node:fs";
import path from "node:path";

import { expect, test } from "@playwright/test";

import { firstWork } from "./support/content";

/*
 * Each check builds a copy of the site with a broken copy of the vault, in a folder of its own, so the build the
 * browser tests serve from `out/` is never touched. The folder is inside this checkout, so its node_modules link
 * points inside the project, which Turbopack requires.
 */
const root = process.cwd();

/** Builds a copy of the site whose vault `change` has edited, and returns the exit code and the output. */
function buildCopyWith(
  change: (vault: string) => void,
  env: Record<string, string>
) {
  const dir = mkdtempSync(path.join(root, ".site-check-"));
  for (const item of [
    "package.json",
    "next.config.mjs",
    "tsconfig.json",
    "next-env.d.ts",
    "postcss.config.mjs",
    "public",
    "src",
  ])
    cpSync(path.join(root, item), path.join(dir, item), { recursive: true });
  symlinkSync(path.join(root, "node_modules"), path.join(dir, "node_modules"));
  const vault = path.join(dir, "vault");
  cpSync(path.resolve(root, process.env.VAULT_DIR ?? "vault"), vault, {
    recursive: true,
  });
  change(vault);

  const build = spawnSync(
    path.join(root, "node_modules/.bin/next"),
    ["build"],
    {
      cwd: dir,
      env: { ...process.env, VAULT_DIR: vault, ...env },
      encoding: "utf8",
      timeout: 540_000,
    }
  );
  rmSync(dir, { recursive: true, force: true });
  return { status: build.status, output: `${build.stdout}${build.stderr}` };
}

/** Rewrites one line of a Work's file in the copy. */
function editLine(vault: string, file: string, from: RegExp, to: string) {
  const full = path.join(vault, file);
  writeFileSync(full, readFileSync(full, "utf8").replace(from, to));
}

/** A Work's file in the copy, and the change that breaks it, each with the message the build must give. */
const broken = [
  {
    name: "a file whose properties are not valid stops the build and names the file and the reason",
    env: {} as Record<string, string>,
    change: (vault: string) =>
      editLine(vault, `${firstWork.id}.md`, /^title: (.*)$/m, "title: [$1"),
    message: `${firstWork.id}.md: the properties are not valid YAML`,
  },
  {
    name: "a publishing build stops while a sample is marked, and names the file and the reason",
    env: { PUBLISH: "1" } as Record<string, string>,
    change: (vault: string) =>
      editLine(vault, `${firstWork.id}.md`, /^sample: false$/m, "sample: true"),
    message: `${firstWork.id}.md: it is marked \`sample: true\`, so the site cannot be published`,
  },
  {
    name: "a summary or key figure too wide for its room stops the build and names the file and the reason",
    env: {} as Record<string, string>,
    change: (vault: string) =>
      editLine(
        vault,
        `${firstWork.id}.md`,
        /^summary: (.*)$/m,
        `summary: ${"가나다라마바사 ".repeat(40)}`
      ),
    message: `${firstWork.id}.md: its summary or key figure is too wide for its room: shorten it`,
  },
  {
    name: "a Main Work that is not a sample without its key figure stops the build",
    env: {} as Record<string, string>,
    change: (vault: string) =>
      editLine(vault, `${firstWork.id}.md`, /^keyFigureValue: .*\n/m, ""),
    message: `${firstWork.id}.md: a Main Work that is not a sample needs \`keyFigureValue\` and \`mainDrawing\` in its properties`,
  },
  {
    name: "text before the first heading of the exhibition stops the build",
    env: {} as Record<string, string>,
    change: (vault: string) =>
      editLine(vault, "exhibition.md", /^## /m, "앞부분 글\n\n## "),
    message: "exhibition.md: the text starts before the first heading",
  },
  {
    name: "a drawing with a script or an event attribute stops the build",
    env: {} as Record<string, string>,
    change: (vault: string) => {
      for (const name of readdirSync(path.join(vault, "drawings")))
        if (name.endsWith(".svg"))
          editLine(vault, `drawings/${name}`, /<svg\b/, '<svg onload="x()"');
    },
    message:
      "the drawing has a script, an event attribute or an external reference; a drawing is only shapes and text",
  },
];

test.describe("a vault that cannot be built", () => {
  for (const { name, env, change, message } of broken) {
    test(name, async () => {
      test.setTimeout(600_000);
      const { status, output } = buildCopyWith(change, env);
      expect(status).not.toBe(0);
      expect(output).toContain(message);
    });
  }
});
