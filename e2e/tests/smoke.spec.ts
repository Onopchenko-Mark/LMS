// Read-only smoke tests: they sign in to the shared demo accounts (server/scripts/demo.js) and
// look around, but never change anything, so they are safe against production while others use it.
import { test, expect, type Page } from "@playwright/test";
import { API_URL } from "../env";

const COURSE = "Intro to Programming (Demo)";
// The dashboard's course link holds the exact title; a deadline card names the course mid-text.
// Exact, so a course a visitor makes with the shared instructor ("... (Demo) 2") never matches
const courseLink = (page: Page) => page.getByRole("link").filter({ has: page.getByText(COURSE, { exact: true }) });

// The "Try the demo" buttons on /login exist only in a frontend built with NEXT_PUBLIC_DEMO=true
async function signInAsDemo(page: Page, role: "Student" | "Instructor") {
  await page.goto("/login");
  await expect(page.getByRole("heading", { name: "Welcome Back!" })).toBeVisible();
  const demo = page.getByRole("region", { name: "Try the demo" });
  test.skip(!(await demo.isVisible()), "No demo buttons on /login: this frontend was built with NEXT_PUBLIC_DEMO=false");
  await demo.getByRole("button", { name: role, exact: true }).click();
  await expect(page).toHaveURL(/\/dashboard$/);
}

test("the API is healthy", async ({ request }) => {
  expect((await request.get(`${API_URL}/api/health`)).status()).toBe(200);
});

test("the landing page loads", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveTitle(/CourseNest/);
  await expect(page.getByRole("heading", { level: 1, name: "CourseNest" })).toBeVisible();
});

test("the demo student sees their course and deadlines", async ({ page }) => {
  await signInAsDemo(page, "Student");
  await expect(page.getByRole("link", { name: `${COURSE} - ` }).first()).toBeVisible();
  await courseLink(page).click();
  await expect(page).toHaveURL(/\/currentCourses\/[^/]+\/modules$/);
  await expect(page.getByRole("heading", { level: 2, name: COURSE })).toBeVisible();
  await expect(page.getByRole("navigation", { name: "Course" })).toBeVisible();
});

test("the demo instructor sees the gradebook", async ({ page }) => {
  await signInAsDemo(page, "Instructor");
  await courseLink(page).click();
  await expect(page).toHaveURL(/\/manageCourses\/[^/]+\/modules$/);
  await page.getByRole("navigation", { name: "Course" }).getByRole("link", { name: "Grades" }).click();
  const table = page.getByRole("table");
  await expect(table.getByRole("columnheader", { name: "Current grade" })).toBeVisible();
  await expect(table.getByRole("row").nth(1)).toBeVisible();
});
