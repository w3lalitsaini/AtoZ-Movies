import { test, expect } from "@playwright/test";

test.describe("AtoZ Movies E2E Smoke", () => {
  test("homepage, movies filters, auth pages, protected redirects, dark mode, and 404", async ({
    page,
  }) => {
    await page.goto("/");
    await expect(page.locator("header")).toBeVisible();

    // Dark mode toggle
    const themeBtn = page.getByRole("button", { name: /Switch to dark mode/i });
    await themeBtn.click();
    await expect(page.locator("html")).toHaveClass(/dark/);

    // Movies listing & search filter
    await page.goto("/movies");
    await expect(page.getByText(/Explore Movies/i)).toBeVisible();
    await expect(page.getByLabel("Filter by language")).toBeVisible();

    // Auth routes
    await page.goto("/auth/login");
    await expect(page.getByRole("heading", { name: /Sign In/i })).toBeVisible();

    await page.goto("/auth/register");
    await expect(page.getByRole("heading", { name: /Create Account/i })).toBeVisible();

    await page.goto("/auth/verify");
    await expect(page.getByRole("heading", { name: /Verify Account/i })).toBeVisible();

    await page.goto("/auth/reset-password");
    await expect(page.getByRole("heading", { name: /Reset Password/i })).toBeVisible();

    // Protected route redirects
    await page.goto("/profile");
    await expect(page).toHaveURL(/\/auth\/login/);

    await page.goto("/admin");
    await expect(page).toHaveURL(/\/auth\/login/);

    // 404
    await page.goto("/non-existent-route");
    await expect(page.getByText(/404/i)).toBeVisible();
  });

  test("mobile viewport navigation drawer opens and closes without horizontal overflow", async ({
    page,
  }) => {
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto("/");
    const hasOverflow = await page.evaluate(
      () => document.documentElement.scrollWidth > window.innerWidth
    );
    expect(hasOverflow).toBe(false);

    const menuBtn = page.getByRole("button", { name: /Toggle menu/i });
    await menuBtn.click();
    await expect(page.getByRole("link", { name: /All Movies/i })).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.getByRole("link", { name: /All Movies/i })).toBeHidden();
  });
});
