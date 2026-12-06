import { describe, expect, it } from "vitest";
import { LAVA } from "../src/sim/materials";
import { paintGrid } from "../src/render/paint";

describe("pintura da grade", () => {
  it("pinta lava mais vermelha do que azul, sem um sprite por célula", () => {
    const grid = new Uint8Array(4);
    grid[0] = LAVA;
    const img = { data: new Uint8ClampedArray(16), width: 2, height: 2 } as ImageData;
    paintGrid(img, grid, 2, 2, 0, new Uint8Array(4), 0);
    expect(img.data[0]).toBeGreaterThan(img.data[2]);
    expect(img.data[3]).toBe(255);
  });
});
