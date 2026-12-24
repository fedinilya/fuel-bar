import { describe, expect, it } from "vitest";
import { matchLanguage } from "@/i18n/language";

describe("matchLanguage", () => {
  it("uses the first supported tag and falls back to Ukrainian", () => {
    expect(matchLanguage([null, "ru-RU", "uk"])).toBe("ru");
    expect(matchLanguage(["en-US", "uk-UA"])).toBe("uk");
    expect(matchLanguage(["en-US"])).toBe("uk");
  });
});
