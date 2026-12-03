import { describe, expect, it } from "vitest";
import { compact, direction, money, signedMoney, signedPct } from "./format";

describe("format", () => {
  it("money", () => {
    expect(money(1234.5)).toBe("$1,234.50");
    expect(money(0)).toBe("$0.00");
  });

  it("signedPct", () => {
    expect(signedPct(1.234)).toBe("+1.23%");
    expect(signedPct(-0.5)).toBe("-0.50%");
    expect(signedPct(0)).toBe("0.00%");
  });

  it("signedMoney", () => {
    expect(signedMoney(3.1)).toBe("+$3.10");
    expect(signedMoney(-1234.5)).toBe("-$1,234.50");
  });

  it("compact", () => {
    expect(compact(17_800_000)).toBe("17.8M");
    expect(compact(2.1e12)).toBe("2.10T");
    expect(compact(3.4e9)).toBe("3.4B");
    expect(compact(950)).toBe("950");
  });

  it("direction", () => {
    expect(direction(2)).toBe("up");
    expect(direction(-2)).toBe("down");
    expect(direction(0)).toBe("flat");
    expect(direction(null)).toBe("flat");
  });

  it.each([money, signedPct, signedMoney, compact])("%o never prints undefined/NaN", (fn) => {
    for (const bad of [undefined, null, NaN, "12", Infinity]) expect(fn(bad)).toBe("—");
  });
});
