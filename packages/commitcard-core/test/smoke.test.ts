import { describe, it, expect } from "vitest";
import { placeholder } from "../src/index.js";
describe("core scaffold", () => {
  it("exports placeholder", () => {
    expect(placeholder()).toBe("commitcard-core");
  });
});
