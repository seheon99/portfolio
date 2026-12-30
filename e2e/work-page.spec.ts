import { expect, test } from "@playwright/test";

import { content } from "./support/content";
import { Block, DrawingScale, topicPath } from "../src/entities/work";

/** The heading the page gives a level of detail, such as `1:200 Scale name · subtitle`. */
const scaleHeading = (scale: DrawingScale) =>
  `${scale.scale} ${scale.name}${scale.subtitle ? ` · ${scale.subtitle}` : ""}`;

/** What the page's second-level headings say, in order. */
const headingsOf = (body: Block[]) =>
  body.flatMap((block) =>
    block.kind === "scales"
      ? block.scales.map(scaleHeading)
      : [
          block.kind === "section" || block.kind === "links"
            ? block.heading
            : "",
        ]
  );

/** The drawings of a Work's page, one for each entry of its Drawing Scales. */
const drawingNamesOf = (body: Block[]) =>
  body.flatMap((block) =>
    block.kind === "scales"
      ? block.scales.flatMap((scale) =>
          scale.entries.map(
            (entry) => `${entry.heading ?? scaleHeading(scale)} 도면`
          )
        )
      : []
  );

test.describe("a Main Work's page", () => {
  for (const work of content.mainWorks) {
    test.describe(work.title.ko, () => {
      test.beforeEach(async ({ page }) => {
        await page.goto(topicPath(work));
      });

      test("is marked as a sample only while its content is", async ({
        page,
      }) => {
        // The notice is the site's own sentence, so the words of the content cannot match it.
        const notice = page.getByText("견본: 이 페이지의 글과 그림은 실제 내용이 아닙니다.");
        if (work.isSample) await expect(notice).toBeVisible();
        else await expect(notice).toHaveCount(0);
      });

      test("shows its title in the first heading", async ({ page }) => {
        await expect(page.getByRole("heading", { level: 1 })).toContainText(
          work.title.ko
        );
      });

      test("reads its sections in the order of the file", async ({ page }) => {
        await expect(page.getByRole("heading", { level: 2 })).toHaveText(
          headingsOf(work.body)
        );
      });

      test("shows a drawing for every entry of its Drawing Scales", async ({
        page,
      }) => {
        const names = drawingNamesOf(work.body);
        // A sample also draws its stand-in drawing, which the page names as a drawing too.
        await expect(page.getByRole("img", { name: /도면/ })).toHaveCount(
          names.length + (work.isSample ? 1 : 0)
        );
        for (const name of names)
          await expect(page.getByRole("img", { name })).toHaveCount(1);
      });

      test("keeps the scale names in English beside the Korean", async ({
        page,
      }) => {
        for (const block of work.body)
          if (block.kind === "scales")
            for (const scale of block.scales)
              await expect(
                page.locator(`[lang="en"]`, { hasText: scale.english }).first()
              ).toBeVisible();
      });

      test("ends with the quotation and links that open in the same tab", async ({
        page,
      }) => {
        const quotation = work.body
          .flatMap((block) =>
            block.kind === "section" && block.quotation ? [block.quotation] : []
          )
          .at(-1);
        if (quotation)
          await expect(page.getByRole("blockquote")).toContainText(quotation);

        for (const block of work.body)
          if (block.kind === "links")
            for (const { label, href } of block.links) {
              // The page shows each link's address, after its label.
              const link = page.getByRole("link", { name: href, exact: true });
              await expect(link).toHaveAttribute("href", href);
              await expect(
                page.getByRole("listitem").filter({ hasText: label }).first()
              ).toBeVisible();
              await expect(link).not.toHaveAttribute("target", "_blank");
            }
      });
    });
  }
});
