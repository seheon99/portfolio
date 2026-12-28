import { expect, test } from "@playwright/test";

/** The 스톡스푼 page: problem and result first, then the Drawing Scales, reflection and links. */
test.describe("the 스톡스푼 page", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/works/stockspoon");
  });

  test("is not marked as a sample", async ({ page }) => {
    await expect(page.getByText("견본", { exact: false })).toHaveCount(0);
  });

  test("reads the problem and the result first, then the Drawing Scales", async ({
    page,
  }) => {
    const headings = page.getByRole("heading", { level: 2 });
    await expect(headings).toHaveText([
      "문제",
      "결과",
      "1:1000 배치도 · 책임을 나눈 서비스",
      "1:200 아키텍처 · 정보에서 판단까지",
      "1:50 모듈 상세",
      "1:5 구현 상세 · 문제를 푼 기록",
      "돌아보기",
      "링크",
    ]);
  });

  test("shows a drawing for every entry of the Drawing Scales", async ({
    page,
  }) => {
    // One for 1:1000, one for 1:200, three for 1:50 and three for 1:5.
    const drawings = page.getByRole("img", { name: /도면/ });
    await expect(drawings).toHaveCount(8);
    for (const name of [
      "1:1000 배치도 · 책임을 나눈 서비스 도면",
      "1:200 아키텍처 · 정보에서 판단까지 도면",
      "추론은 LLM, 계산은 코드 도면",
      "기사에서 지식 그래프까지 도면",
      "미래를 볼 수 없는 평가 환경 도면",
      "시세 DB의 CPU 과부하 도면",
      "서비스 흐름에 맞춘 구독 연결 도면",
      "12시간마다 끊기던 시세 연결 도면",
    ]) {
      await expect(page.getByRole("img", { name })).toHaveCount(1);
    }
  });

  test("keeps the scale names in English beside the Korean", async ({
    page,
  }) => {
    for (const name of [
      "Site plan",
      "Architecture",
      "Module detail",
      "Implementation detail",
    ]) {
      await expect(
        page.locator(`[lang="en"]`, { hasText: name }).first()
      ).toBeVisible();
    }
  });

  test("ends with reflection and links that open in the same tab", async ({
    page,
  }) => {
    await expect(page.getByRole("blockquote")).toContainText("정보 환경이");
    const link = page.getByRole("link", { name: "https://stock-spoon.com" });
    await expect(link).toHaveAttribute("href", "https://stock-spoon.com");
    await expect(link).not.toHaveAttribute("target", "_blank");
  });
});
