import { describe, expect, it } from "vitest";
import { blank, field, type PictureLayer } from "./model";
import { generate, sampler } from "./engine";
import { photoSampler } from "./photo-sampling";

describe("local line and photo fields", () => {
  it("falls off by distance to the finite line in artboard pixels", () => {
    const f = field("line");
    f.scale = 0.2;
    const sample = sampler(f, { width: 400, height: 200 });
    expect(sample(200, 100)).toBe(1);
    expect(sample(200, 120)).toBeCloseTo(0.5);
    expect(sample(200, 150)).toBe(0);
    expect(sample(80, 100)).toBeCloseTo(0.5);
    f.line!.endX = f.x;
    expect(sampler(f, { width: 400, height: 200 })(100, 100)).toBe(1);
  });
  it("can rotate only, preserving the grid, jitter and diameter", () => {
    const p = blank(),
      l = p.layers[0],
      f = field("line");
    const before = generate(p)[0].points;
    f.line!.target = "rotation";
    f.line!.rotation = -80;
    l.fields.push(f);
    const after = generate(p)[0].points;
    expect(after.map(({ rotation, ...point }) => point)).toEqual(
      before.map(({ rotation, ...point }) => point),
    );
    expect(after.some((pt) => pt.rotation === -80)).toBe(true);
    expect(after.some((pt) => pt.rotation === 0)).toBe(true);
  });
  it("samples transformed RGB and alpha independently of the source layer's visibility", () => {
    const pixels = {
      width: 2,
      height: 1,
      data: new Uint8ClampedArray([255, 0, 0, 128, 0, 0, 0, 0]),
    } as ImageData;
    const src: PictureLayer = {
      kind: "image",
      id: "i",
      assetId: "a",
      name: "a",
      visible: false,
      locked: false,
      exportEnabled: false,
      opacity: 0,
      blend: "normal",
      x: 10,
      y: 20,
      scaleX: 3,
      scaleY: 5,
      rotation: 90,
    };
    const settings = field("photo").photo!;
    const read = (x: number, y: number, invert = false) =>
      photoSampler(pixels, src, 2, 1, settings, invert)(x, y);
    expect(read(10, 18.5)).toBeCloseTo(((1 - 0.2126) * 128) / 255);
    settings.channel = "red";
    expect(read(10, 18.5)).toBe(0);
    expect(read(10, 18.5, true)).toBeCloseTo(128 / 255);
    expect(read(10, 22, true)).toBe(0);
    expect(read(12.6, 18.5, true)).toBe(0);
  });
});
