import { describe, expect, it } from "vitest";
import { firstAvailableTime, parseIsoDate, toIsoDate } from "@/lib/date-time";

describe("dates and times", () => {
  it("round-trips local dates and rejects impossible ones", () => {
    expect(toIsoDate(parseIsoDate("2026-12-25")!)).toBe("2026-12-25");
    expect(parseIsoDate("2026-02-31")).toBeUndefined();
  });

  it("finds the next selectable time slot", () => {
    expect(firstAvailableTime("14:56")).toBe("15:00");
    expect(firstAvailableTime("14:55")).toBe("14:55");
    expect(firstAvailableTime("23:56")).toBeUndefined();
  });
});
