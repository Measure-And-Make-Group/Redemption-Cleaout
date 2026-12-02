import { test, expect } from "@playwright/test";

test("request-walkthrough page has a working estimate form plus call and text", async ({
  page,
}) => {
  await page.goto("/request-walkthrough");
  await expect(page.getByRole("heading", { level: 1 })).toContainText(
    /get a free estimate/i,
  );
  // Calling comes first: the first call link in the main content sits above the form.
  const call = page
    .getByRole("main")
    .getByRole("link", { name: /call \(248\) 321-9609/i })
    .first();
  await expect(call).toHaveAttribute("href", "tel:+12483219609");
  const form = page.getByRole("form", { name: /request a free estimate/i });
  await expect(form).toBeVisible();
  const callBox = await call.boundingBox();
  const formBox = await form.boundingBox();
  expect(callBox!.y).toBeLessThan(formBox!.y);
  await expect(page.locator("iframe")).toHaveCount(0);

  await page.route("https://formsubmit.co/**", (route) =>
    route.fulfill({
      status: 200,
      contentType: "application/json",
      body: '{"success":"true"}',
    }),
  );
  await page.getByLabel(/^name/i).fill("Pat Lee");
  await page.getByLabel(/^phone/i).fill("2485550100");
  await page.getByLabel(/property city/i).fill("Troy");
  await page.getByLabel(/what do you need/i).selectOption("Estate cleanout");
  await page.getByLabel(/timeline/i).selectOption("Within 2 weeks");
  await page.getByRole("button", { name: /get my free estimate/i }).click();
  await expect(page.getByText(/dante will be in touch/i)).toBeVisible();
  await expect(page.getByRole("link", { name: "Text Photos" })).toHaveAttribute(
    "href",
    "sms:+12483219609",
  );
});

test("llms.txt summarizes the business for AI assistants", async ({ request }) => {
  const res = await request.get("/llms.txt");
  expect(res.status()).toBe(200);
  const text = await res.text();
  expect(text).toContain("# Redemption Cleanout Services");
  expect(text).toContain("(248) 321-9609");
  expect(text).toContain("/request-walkthrough");
});

test("service detail page renders unique content and breadcrumbs", async ({ page }) => {
  await page.goto("/services/demolition");
  await expect(page.getByRole("heading", { level: 1 })).toContainText(/demolition/i);
  await expect(page.getByRole("navigation", { name: "Breadcrumb" })).toBeVisible();
  await expect(page.locator('link[rel="canonical"]')).toHaveAttribute(
    "href",
    "https://redemptioncleanoutservices.com/services/demolition",
  );
});

test("county service-area pages exist and unknown areas 404", async ({ page }) => {
  await page.goto("/service-areas/oakland-county-mi");
  await expect(page.getByRole("heading", { level: 1 })).toContainText(/oakland county/i);

  const response = await page.goto("/service-areas/detroit-mi");
  expect(response?.status()).toBe(404);
});

test("retired service URLs redirect to the pillar page they were folded into", async ({
  page,
}) => {
  await page.goto("/services/estate-cleanouts");
  await expect(page).toHaveURL(/\/services\/full-property-cleanouts$/);

  await page.goto("/services/light-demolition");
  await expect(page).toHaveURL(/\/services\/demolition$/);

  await page.goto("/service-areas/rochester-mi");
  await expect(page).toHaveURL(/\/service-areas\/oakland-county-mi\/rochester-mi$/);
});
