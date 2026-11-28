import { describe, expect, it } from "vitest";
import { blank, field, type PictureLayer } from "./model";
import { generate, layerSampler, sampler } from "./engine";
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
  it("extends past both endpoints while keeping a pixel-based falloff", () => {
    const f = field("line");
    f.scale = 0.2;
    const p = { width: 400, height: 200 };
    f.line!.infinite = true;
    const sample = sampler(f, p);
    expect(sample(0, 80)).toBeCloseTo(0.5);
    expect(sample(400, 120)).toBeCloseTo(0.5);
    expect(sample(400, 141)).toBe(0);
    f.line!.side = "left";
    expect(sample(400, 120)).toBeNull();
    expect(sample(400, 100)).toBe(1);
    f.line!.endX = f.x;
    const point = sampler(f, p);
    expect(point(0, 100)).toBe(0);
    expect(point(100, 120)).toBeCloseTo(0.5);
  });
  it("skips the inactive side when blending, even with invert enabled", () => {
    const p = blank(),
      l = p.layers[0],
      f = field("line");
    f.line!.side = "right";
    f.invert = true;
    l.fields = [{ ...field("uniform"), strength: 0.3 }, f];
    expect(layerSampler(l, p)(600, 500)).toBeCloseTo(0.3);
    expect(layerSampler(l, p)(600, 600)).toBe(0);
    l.fields.reverse();
    l.fields[1].blend = "multiply";
    expect(layerSampler(l, p)(600, 500)).toBeCloseTo(0.3);
    // Reversing a directed segment swaps its active half-plane.
    [f.x, f.line!.endX] = [f.line!.endX, f.x];
    expect(sampler(f, p)(600, 700)).toBeNull();
    expect(sampler(f, p)(600, 500)).not.toBeNull();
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
