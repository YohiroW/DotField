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
    ["Dash", 4],
    ["Arch", 34],
    ["Chevron", 6],
    ["Leaf", 26],
    ["Crescent", 38],
  ] as const) {
    const before = await image();
    const option = page.getByRole("radio", { name, exact: true });
    await option.click();
    await expect.poll(image).not.toBe(before);
    await expect(page.locator(".local-label")).toHaveText(
      "Saved on this device",
    );
    await page.reload();
    await expect(option).toBeChecked();
    await expect(page.locator(".section-summary")).toHaveText(name);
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

test("imports from the collapsed library and reuses a project pattern on another layer", async ({
  page,
}) => {
  await page.goto("/");
  const star = page.getByRole("radio", { name: "Star", exact: true });
  const library = page.getByRole("button", { name: /^Pattern library \(/ });
  const summary = page.locator(".section-summary");
  const importButton = page.getByRole("button", { name: "Import pattern…" });
  const chooser = async () => {
    const pending = page.waitForEvent("filechooser");
    await importButton.click();
    return await pending;
  };
  await star.click();
  await expect(library).toHaveAttribute("aria-expanded", "false");
  await (await chooser()).setFiles([]);
  await expect(star).toBeChecked();
  await (
    await chooser()
  ).setFiles({
    name: "leaf.svg",
    mimeType: "image/svg+xml",
    buffer: Buffer.from(
      '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 20 10"><ellipse cx="10" cy="5" rx="9" ry="4"/></svg>',
    ),
  });
  await expect(summary).toHaveText("leaf.svg");
  await expect(library).toHaveText("Pattern library (1)");
  await expect(
    page
      .getByRole("radiogroup", { name: "Basic patterns" })
      .getByRole("radio", { checked: true }),
  ).toHaveCount(0);
  await library.click();
  const leaf = page.getByRole("radio", { name: "leaf.svg" });
  await expect(leaf).toBeChecked();
  await expect(leaf.locator("canvas")).toBeVisible();
  await star.click();
  await expect(leaf).not.toBeChecked();
  await leaf.click();
  await expect(summary).toHaveText("leaf.svg");

  const original = await page.getByLabel("Layer name").inputValue();
  await page.getByLabel("Add layer", { exact: true }).selectOption("dots");
  await expect(summary).toHaveText("Circle");
  if ((await library.getAttribute("aria-expanded")) === "false")
    await library.click();
  await leaf.click();
  await expect(summary).toHaveText("leaf.svg");
  await star.click();
  await page
    .getByRole("radio", { name: "Select layer " + original, exact: true })
    .click();
  await expect(summary).toHaveText("leaf.svg");
  await expect(library).toHaveText("Pattern library (1)");
});
