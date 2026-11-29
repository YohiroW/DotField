import { expect, test } from "@playwright/test";

test("built-in patterns redraw the artwork, survive reload and export as vectors", async ({
  page,
}) => {
  await page.goto("/");
  const preview = page.getByLabel("Live artwork preview");
  const image = () => preview.evaluate((c: HTMLCanvasElement) => c.toDataURL());
  await expect(page.locator(".local-label")).toHaveText("Saved on this device");
  for (const [name, vertices] of [
    ["Triangle", 3],
    ["Hexagon", 6],
    ["Cross", 12],
    ["Star", 10],
  ] as const) {
    const before = await image();
    await page.getByRole("button", { name: /^Choose pattern · / }).click();
    const option = page.getByRole("menuitemradio", { name, exact: true });
    await option.click();
    await expect.poll(image).not.toBe(before);
    await expect(page.locator(".local-label")).toHaveText(
      "Saved on this device",
    );
    await page.reload();
    const trigger = page.getByRole("button", {
      name: `Choose pattern · ${name}`,
    });
    await trigger.press("Enter");
    await expect(option).toBeChecked();
    await page.keyboard.press("Escape");
    await expect(trigger).toBeFocused();
    const vertexCount = await page.evaluate(async (shape) => {
      const { loadLocal, validateProject } = await import(
        "/src/storage.ts" as string
      );
      const { exportSvg } = await import("/src/render.ts" as string);
      const project = await validateProject(await loadLocal());
      const index = project.layers.findIndex(
        (l: { shape?: string }) => l.shape === shape,
      );
      const svg = new DOMParser().parseFromString(
        await exportSvg(project, []),
        "image/svg+xml",
      );
      return svg.querySelector<SVGPolygonElement>(`#unit-${index} polygon`)
        ?.points.length;
    }, name.toLowerCase());
    expect(vertexCount).toBe(vertices);
  }
});
