import {
  cpSync,
  mkdtempSync,
  readFileSync,
  rmSync,
  writeFileSync,
} from "node:fs";
import { tmpdir } from "node:os";
import path from "node:path";

import { expect, test } from "@playwright/test";

import { content, firstWork, machineRoom } from "./support/content";
import { readContentFrom, worksOf } from "../src/content/vault";

/** A copy of the vault that a test can break, in a folder of its own. */
function copyOfVault() {
  const dir = mkdtempSync(path.join(tmpdir(), "vault-check-"));
  cpSync(path.join(process.cwd(), "vault"), dir, { recursive: true });
  return dir;
}

function edit(dir: string, file: string, change: (text: string) => string) {
  const full = path.join(dir, file);
  writeFileSync(full, change(readFileSync(full, "utf8")));
}

test.describe("content that cannot be built", () => {
  let dir: string;

  test.beforeEach(() => {
    dir = copyOfVault();
  });

  test.afterEach(() => {
    rmSync(dir, { recursive: true, force: true });
  });

  test("a file whose properties are not valid stops the build and names the file", () => {
    edit(dir, `${firstWork.id}.md`, (text) =>
      text.replace(/^title: (.*)$/m, "title: [$1")
    );
    expect(() => readContentFrom(dir)).toThrow(
      new RegExp(`^${firstWork.id}\\.md: the properties are not valid YAML`)
    );
  });

  test("a listed Work without its file stops the build and names the file", () => {
    edit(dir, "exhibition.md", (text) =>
      text.replace("## Main Works\n", "## Main Works\n- [[missing-work]]\n")
    );
    expect(() => readContentFrom(dir)).toThrow(
      /^missing-work\.md: the Work is listed in exhibition\.md, but there is no file for it/
    );
  });

  test("a Sub Work with an Exhibit stops the build and names the file", () => {
    edit(
      dir,
      `${content.subWorks[0].id}.md`,
      (text) =>
        `${text}\n## 전시물\n\n### 테스트\n\ntitle: 테스트 | Test\n\n설명\n`
    );
    expect(() => readContentFrom(dir)).toThrow(
      new RegExp(
        `^${content.subWorks[0].id}\\.md: a Sub Work has no room for Exhibits`
      )
    );
  });

  test("an exhibition with no Main Work stops the build and says so", () => {
    edit(dir, "exhibition.md", (text) =>
      text.replace(/## Main Works\n(- \[\[.+\]\]\n)+/, "## Main Works\n\n")
    );
    expect(() => readContentFrom(dir)).toThrow(
      /^exhibition\.md: the exhibition has no Main Work/
    );
  });

  test("a Drawing that is not in the vault stops the build and names the file", () => {
    edit(dir, `${firstWork.id}.md`, (text) =>
      text.replace(/!\[\[([^\]]+\.svg)\]\]/, "![[no-such-plan.svg]]")
    );
    expect(() => readContentFrom(dir)).toThrow(/no drawing/);
  });
});

test.describe("the release check", () => {
  test("an ordinary build reads the content, samples and all", () => {
    expect(() =>
      readContentFrom(path.join(process.cwd(), "vault"))
    ).not.toThrow();
  });

  test("a publishing build stops while a sample is marked, and names its file", () => {
    expect(() =>
      readContentFrom(path.join(process.cwd(), "vault"), { release: true })
    ).toThrow(
      /\.md: it is marked `sample: true`, so the site cannot be published/
    );
  });

  test("a publishing build reads content with no sample", () => {
    const dir = copyOfVault();
    try {
      for (const { id } of [...worksOf(content), machineRoom])
        edit(dir, `${id}.md`, (text) =>
          text.replace(/^sample: true$/m, "sample: false")
        );
      expect(() => readContentFrom(dir, { release: true })).not.toThrow();
    } finally {
      rmSync(dir, { recursive: true, force: true });
    }
  });
});
