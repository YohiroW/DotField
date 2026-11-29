import { expect, test, type Page } from "@playwright/test";
import { blank, layer, type Project } from "../src/model";

async function saved(page: Page): Promise<Project> {
  await expect(page.locator(".local-label")).toHaveText("Saved on this device");
  return page.evaluate(async () =>
    (await import("/src/storage.ts" as string)).loadLocal(),
  );
}

test("dice adds one layer, rerolls in place and restores each roll through history", async ({
  page,
}) => {
  await page.goto("/");
  const original = await saved(page);
  const add = page.getByRole("button", { name: "Add random pattern layer" });
  const roll = page.getByRole("button", { name: /^Reroll pattern in/ });
  const canvas = page.getByLabel("Live artwork preview");
  const pixels = () => canvas.evaluate((c: HTMLCanvasElement) => c.toDataURL());
  await add.click();
  await expect(page.locator(".artboard-meta")).toContainText(
    "Added random layer",
  );
  await expect(page.locator(".toast")).toHaveCount(0);
  const first = await saved(page);
  const firstFrame = await pixels();
  expect(first.layers).toHaveLength(original.layers.length + 1);
  expect(first.layers.slice(0, -1)).toEqual(original.layers);
  expect(first.layers.at(-1)).toMatchObject({ randomLayer: true });
  await roll.click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  const second = await saved(page);
  expect(second.layers).toHaveLength(first.layers.length);
  expect(second.layers.at(-1)!.id).toBe(first.layers.at(-1)!.id);
  expect(second.layers.at(-1)!.name).not.toBe(first.layers.at(-1)!.name);
  expect((await pixels()) === firstFrame).toBe(false);
  await page.getByRole("button", { name: "Undo", exact: true }).click();
  expect(await saved(page)).toEqual(first);
  expect((await pixels()) === firstFrame).toBe(true);
  await page.getByRole("button", { name: "Undo", exact: true }).click();
  expect(await saved(page)).toEqual(original);
  await page.getByRole("button", { name: "Redo", exact: true }).click();
  expect(await saved(page)).toEqual(first);
});

test("protects manual edits and keeps the target's identity, stack position and duplicate", async ({
  page,
}) => {
  await page.goto("/");
  await saved(page);
  const roll = page.getByRole("button", { name: /^Reroll pattern in/ });
  await page.getByRole("button", { name: "Add random pattern layer" }).click();
  const name = page.getByLabel("Layer name", { exact: true });
  await name.fill("Proof 01");
  await name.blur();
  const edited = await saved(page);
  await roll.click();
  const dialog = page.getByRole("dialog", {
    name: "Replace the pattern in “Proof 01”?",
  });
  await expect(dialog.getByRole("button", { name: "Cancel" })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(roll).toBeFocused();
  expect(await saved(page)).toEqual(edited);
  await page.getByRole("button", { name: "Duplicate layer" }).click();
  const withCopy = await saved(page);
  expect(withCopy.layers.at(-1)).not.toHaveProperty("randomLayer");
  await roll.click();
  await dialog.getByRole("button", { name: "Replace pattern" }).click();
  const updated = await saved(page);
  expect(updated.layers.at(-2)).toMatchObject({
    id: edited.layers.at(-1)!.id,
    name: "Proof 01",
    customName: true,
    randomLayer: true,
  });
  expect(updated.layers.at(-1)).toEqual(withCopy.layers.at(-1));
  expect(updated.layers.at(-2)).not.toEqual(withCopy.layers.at(-2));
  await page
    .getByRole("radio", { name: "Select layer Proof 01 copy", exact: true })
    .click();
  await page
    .getByRole("radio", { name: "Select layer Proof 01", exact: true })
    .click();
  await roll.click();
  await expect(dialog).toBeVisible();
  await dialog.getByRole("button", { name: "Cancel" }).click();
  await page.reload();
  await roll.click();
  await expect(dialog).toBeVisible();
  await dialog.getByRole("button", { name: "Cancel" }).click();
  expect(await saved(page)).toEqual(updated);
});

test("small screens can roll from File, keep the artwork visible and return keyboard focus", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 740 });
  await page.goto("/");
  await saved(page);
  const file = page.getByRole("button", { name: "File", exact: true });
  await file.click();
  await page
    .getByRole("menuitem", { name: "Add random pattern layer" })
    .click();
  await expect(
    page.getByRole("button", { name: "Artwork", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
  await file.click();
  await page.getByRole("menuitem", { name: /Reroll pattern in/ }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await saved(page);
  await page.reload();
  await saved(page);
  await file.click();
  await page.getByRole("menuitem", { name: /Reroll pattern in/ }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByRole("button", { name: "Cancel" })).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(file).toBeFocused();
  await page.setViewportSize({ width: 1059, height: 827 });
  await expect(
    page.getByRole("button", { name: /Reroll pattern in/ }),
  ).toBeInViewport();
});

test("an eight-layer project can replace its existing random layer", async ({
  page,
}) => {
  const project = blank();
  project.layers = Array.from({ length: 8 }, () => layer());
  await page.goto("/");
  await saved(page);
  const open = () =>
    page
      .locator("input[type=file]")
      .nth(1)
      .setInputFiles({
        name: "eight.json",
        mimeType: "application/json",
        buffer: Buffer.from(JSON.stringify(project)),
      });
  await open();
  await expect(
    page.getByRole("button", { name: "Add random pattern layer" }),
  ).toBeDisabled();
  project.layers[3].randomLayer = true;
  await open();
  await page.getByRole("button", { name: /Reroll pattern in/ }).click();
  await page.getByRole("button", { name: "Replace pattern" }).click();
  const result = await saved(page);
  expect(result.layers).toHaveLength(8);
  expect(result.layers[3].id).toBe(project.layers[3].id);
});

for (const [layout, parameter, editedValue] of [
  ["Spiral", "Turns", "7"],
  ["Concentric grid", "Radius (% of short side)", "33"],
  ["Sunflower grid", "Radius (% of short side)", "38"],
]) {
  test(`edits ${layout} on a landscape canvas, reopens it and aligns SVG and PNG`, async ({
    page,
  }) => {
    await page.goto("/");
    await expect(page.locator(".local-label")).toHaveText(
      "Saved on this device",
    );
    const project = await page.evaluate(async () => {
      const m = await import("/src/model.ts" as string);
      const p = m.blank();
      p.width = 640;
      p.height = 360;
      p.assets = [
        {
          id: "dash",
          name: "Dash",
          kind: "svg",
          width: 24,
          height: 8,
          data: '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 24 8"><rect width="24" height="8"/></svg>',
        },
      ];
      Object.assign(p.layers[0], {
        shape: "custom",
        assetId: "dash",
        fields: [m.field("uniform")],
      });
      return JSON.stringify(p);
    });
    await page
      .locator("input[type=file]")
      .nth(1)
      .setInputFiles({
        name: "landscape.json",
        mimeType: "application/json",
        buffer: Buffer.from(project),
      });
    await page.getByRole("radio", { name: layout, exact: true }).click();
    const setting = page.getByLabel(parameter, { exact: true });
    const artwork = page.getByLabel("Live artwork preview");
    const image = () =>
      artwork.evaluate((c: HTMLCanvasElement) => c.toDataURL());
    await expect(page.locator(".local-label")).toHaveText(
      "Saved on this device",
    );
    const old = await image();
    await setting.fill(editedValue);
    await setting.press("Tab");
    await expect.poll(image).not.toBe(old);
    await expect(page.locator(".local-label")).toHaveText(
      "Saved on this device",
    );
    await page.reload();
    await expect(setting).toHaveValue(editedValue);
    const difference = await page.evaluate(async () => {
      const { loadLocal, validateProject } = await import(
        "/src/storage.ts" as string
      );
      const p = await validateProject(await loadLocal());
      const { generate } = await import("/src/engine.ts" as string);
      const { exportSvg, exportPng, paint } = await import(
        "/src/render.ts" as string
      );
      const g = generate(p);
      const ref = document.createElement("canvas");
      await paint(ref, p, g, p.width, p.height);
      const pixels = ref
        .getContext("2d")!
        .getImageData(0, 0, p.width, p.height).data;
      const differences = [];
      for (const blob of [
        await exportPng(p, g, 1),
        new Blob([await exportSvg(p, g)], { type: "image/svg+xml" }),
      ]) {
        const url = URL.createObjectURL(blob);
        const im = new Image();
        im.src = url;
        await im.decode();
        ref.getContext("2d")!.drawImage(im, 0, 0);
        const data = ref
          .getContext("2d")!
          .getImageData(0, 0, p.width, p.height).data;
        differences.push(
          data.reduce((sum, v, i) => sum + Math.abs(v - pixels[i]), 0) /
            data.length,
        );
        URL.revokeObjectURL(url);
      }
      return differences;
    });
    expect(difference[0]).toBe(0);
    expect(difference[1]).toBeLessThan(2);
  });
}
