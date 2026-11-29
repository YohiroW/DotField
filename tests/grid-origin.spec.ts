import { test, expect, type Locator } from "@playwright/test";

async function center(handle: Locator) {
  await expect(handle).toBeVisible();
  const box = (await handle.boundingBox())!;
  return { x: box.x + box.width / 2, y: box.y + box.height / 2 };
}

test("dragging the rotated grid origin updates the inspector at canvas zoom", async ({
  page,
}) => {
  await page.goto("/");
  const handle = page.getByRole("button", { name: "Move grid origin" });
  const x = page.getByLabel("Position offset X", { exact: true });
  const y = page.getByLabel("Position offset Y", { exact: true });
  await page.getByLabel("Grid angle", { exact: true }).fill("90");
  await x.fill("12");
  await y.fill("-8");
  await page.getByRole("button", { name: "Zoom out" }).click();
  const board = (await page.locator(".artboard").boundingBox())!;
  const scale = board.width / 1200;
  const origin = await center(handle);
  expect(origin.x).toBeCloseTo(board.x + board.width / 2 + 8 * scale, 0);
  expect(origin.y).toBeCloseTo(board.y + board.height / 2 + 12 * scale, 0);

  // Start off-center to catch snapping the handle to the pointer on press.
  const startX = Math.round(origin.x + 5),
    startY = Math.round(origin.y);
  await page.mouse.move(startX, startY);
  await page.mouse.down();
  await page.mouse.move(startX + 32, startY, { steps: 5 });
  await expect(x).toHaveValue("12");
  expect(
    Math.abs(Number(await y.inputValue()) - (-8 - 32 / scale)),
  ).toBeLessThan(1);
  expect((await center(handle)).x).toBeCloseTo(origin.x + 32, 0);
  await page.mouse.up();
  await page.getByRole("button", { name: "Undo", exact: true }).click();
  await expect(y).toHaveValue("-8");
  await page.mouse.move(startX, startY);
  await page.mouse.down();
  await page.mouse.move(startX + 20, startY + 20);
  await expect(x).not.toHaveValue("12");
  await page.keyboard.press("Escape");
  await page.mouse.up();
  await expect(x).toHaveValue("12");
  await expect(y).toHaveValue("-8");

  await page.getByLabel("Add field").selectOption("radial");
  await expect(handle).toHaveCount(0);
  await page.mouse.click(board.x + board.width / 4, board.y + board.height / 2);
  expect(
    Number(await page.getByLabel("Center X", { exact: true }).inputValue()),
  ).toBeCloseTo(0.25, 2);
  await page.getByRole("button", { name: "Back to layer" }).click();
  await expect(handle).toBeVisible();
  await expect(x).toHaveValue("12");
  await expect(y).toHaveValue("-8");
});

test("radial layouts move their grid origin in artboard axes and respect pan mode", async ({
  page,
}) => {
  await page.goto("/");
  const handle = page.getByRole("button", { name: "Move grid origin" });
  const x = page.getByLabel("Position offset X", { exact: true });
  const y = page.getByLabel("Position offset Y", { exact: true });
  for (const grid of ["Spiral", "Concentric grid", "Sunflower grid"]) {
    await page.getByRole("radio", { name: grid, exact: true }).click();
    await page.getByLabel("Start angle", { exact: true }).fill("90");
    await x.fill("10");
    await y.fill("20");
    await handle.focus();
    await page.keyboard.press("Shift+ArrowRight");
    await expect(x).toHaveValue("20");
    await expect(y).toHaveValue("20");
  }

  const board = (await page.locator(".artboard").boundingBox())!;
  const awayX = board.x + board.width / 4,
    awayY = board.y + board.height / 4;
  await page.mouse.move(awayX, awayY);
  await page.mouse.down();
  await page.mouse.move(awayX + 30, awayY + 15);
  await page.mouse.up();
  await expect(x).toHaveValue("20");
  await expect(y).toHaveValue("20");
  await page.getByRole("button", { name: "Pan canvas" }).click();
  await expect(handle).toHaveCount(0);
});
