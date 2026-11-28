import { expect, test } from "@playwright/test";

test("theme overrides survive reload and can return to the live system appearance", async ({
  page,
}) => {
  await page.emulateMedia({ colorScheme: "light" });
  await page.goto("/");
  const theme = page.getByRole("button", { name: "Theme", exact: true });
  const option = (name: string) => page.getByRole("menuitemradio", { name });
  const background = () =>
    page
      .locator(".topbar")
      .evaluate((el) => getComputedStyle(el).backgroundColor);
  const light = await background();
  await theme.focus();
  await page.keyboard.press("Enter");
  await expect(option("Follow system")).toBeChecked();
  await option("Dark").focus();
  await page.keyboard.press("Enter");
  await expect(theme).toBeFocused();
  await expect.poll(background).not.toBe(light);
  const dark = await background();

  await page.reload();
  await expect.poll(background).toBe(dark);
  await theme.click();
  await expect(option("Dark")).toBeChecked();
  await option("Follow system").click();
  await expect.poll(background).toBe(light);
  await page.emulateMedia({ colorScheme: "dark" });
  await expect.poll(background).toBe(dark);
  await theme.click();
  await expect(option("Follow system")).toBeChecked();
  await option("Light").click();
  await expect.poll(background).toBe(light);
  await theme.click();
  await expect(option("Light")).toBeChecked();
});
