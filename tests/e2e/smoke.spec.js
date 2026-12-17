import { test, expect } from "@playwright/test";

test.describe("AtoZ Movies E2E Smoke", () => {
  test("homepage, movies filter, auth pages, and 404 render in light mode", async ({
    page,
  }) => {
    await page.goto("/");
    await expect(page.locator("header")).toBeVisible();

    await page.goto("/movies");
    await expect(page.getByText(/Explore Movies/i)).toBeVisible();

    await page.goto("/auth/login");
    await expect(page.getByRole("heading", { name: /Sign In/i })).toBeVisible();

    await page.goto("/auth/register");
    await expect(
      page.getByRole("heading", { name: /Create Account/i })
    ).toBeVisible();

    await page.goto("/auth/verify");
    await expect(
      page.getByRole("heading", { name: /Verify Account/i })
    ).toBeVisible();

    await page.goto("/non-existent-route");
    await expect(page.getByText(/404/i)).toBeVisible();
  });
});
