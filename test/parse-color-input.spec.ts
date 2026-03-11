import { describe, expect, it } from "vitest";

import { hexToRgb, hsvToRgb, hslToRgb, parseColorInput, rgbToHex } from "../src/index.js";

describe("parseColorInput", () => {
  it("parses hex/rgb/hsl/hsv inputs", () => {
    expect(parseColorInput("#0f8")?.rgb).toEqual({ r: 0, g: 255, b: 136 });
    expect(parseColorInput("rgb(10, 20, 30)")?.rgb).toEqual({ r: 10, g: 20, b: 30 });
    expect(parseColorInput("hsl(120,100%,50%)")?.rgb).toEqual({ r: 0, g: 255, b: 0 });
    expect(parseColorInput("hsv(240 100% 100%)")?.rgb).toEqual({ r: 0, g: 0, b: 255 });
    expect(parseColorInput("hsb(0.5turn,1,1)")?.rgb).toEqual({ r: 0, g: 255, b: 255 });
  });

  it("supports whitespace/comma/slash variants and alpha warnings", () => {
    expect(parseColorInput("10 20 30")?.rgb).toEqual({ r: 10, g: 20, b: 30 });
    expect(parseColorInput("rgb(10 20 30 / 50%)")?.warning).toMatch(/Alpha channel ignored/i);
    expect(parseColorInput("rgba(10,20,30,0.4)")?.warning).toMatch(/Alpha channel ignored/i);
    expect(parseColorInput("#ffaa3399")?.warning).toMatch(/Alpha channel ignored/i);
  });

  it("returns null for invalid inputs", () => {
    expect(parseColorInput("")).toBeNull();
    expect(parseColorInput("hello")).toBeNull();
    expect(parseColorInput("rgb(10,20)")).toBeNull();
    expect(parseColorInput("hsl(120,50%,foo)")).toBeNull();
  });
});

describe("color helpers", () => {
  it("converts between rgb and hex", () => {
    expect(rgbToHex({ r: 255, g: 127, b: 0 })).toBe("#ff7f00");
    expect(hexToRgb("#ff7f00")).toEqual({ r: 255, g: 127, b: 0 });
    expect(hexToRgb("f80")).toEqual({ r: 255, g: 136, b: 0 });
    expect(hexToRgb("nope")).toBeNull();
  });

  it("exports hsl/hsv converters", () => {
    expect(hslToRgb(0, 1, 0.5)).toEqual({ r: 255, g: 0, b: 0 });
    expect(hsvToRgb(120, 1, 1)).toEqual({ r: 0, g: 255, b: 0 });
  });
});
