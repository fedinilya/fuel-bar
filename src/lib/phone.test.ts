import IMask from "imask";
import { describe, expect, it } from "vitest";
import { isCompletePhone, PHONE_MASK } from "@/lib/phone";

describe("phone mask", () => {
  it.each(["0671234567", "671234567", "380671234567", "+380671234567", "+38 (067) 123-45-67"])(
    "accepts %s pasted or typed",
    (input) => {
      const pasted = IMask.createMask({ mask: PHONE_MASK });
      pasted.resolve(input, { input: true });
      expect(pasted.value).toBe("+38 (067) 123 45 67");
      expect(isCompletePhone(pasted.value)).toBe(true);

      const typed = IMask.createMask({ mask: PHONE_MASK });
      for (const character of input) {
        typed.splice(typed.value.length, 0, character, "NONE", { input: true, raw: true });
      }
      expect(typed.value).toBe("+38 (067) 123 45 67");
    },
  );

  it("does not treat a partial number as complete", () => {
    expect(isCompletePhone("+38 (067) 123")).toBe(false);
  });
});
