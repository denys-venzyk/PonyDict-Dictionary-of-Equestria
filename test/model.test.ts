import { describe, it, expect } from "vitest";
import { WordText, DictionaryEntry, ValidationError } from "../src/model.js";

describe("Model", () => {
  it("створює валідне слово через WordText.parse", () => {
    const word = WordText.parse("Twilight Sparkle");
    expect(word.value).toBe("Twilight Sparkle");
  });

  it("обрізає зайві пробіли при парсингу", () => {
    const word = WordText.parse("   Rainbow Dash   ");
    expect(word.value).toBe("Rainbow Dash");
  });

  it("викидає ValidationError, якщо слово занадто коротке або містить сміття", () => {
    expect(() => WordText.parse("A")).toThrowError(ValidationError);
    expect(() => WordText.parse("Pony$$$")).toThrowError(ValidationError);
  });

  it("порівнює слова без урахування регістру", () => {
    const w1 = WordText.parse("Alicorn");
    const w2 = WordText.parse("alicorn");
    const w3 = WordText.parse("Pegasus");

    expect(w1.equals(w2)).toBe(true);
    expect(w1.equals(w3)).toBe(false);
  });

  it("створює DictionaryEntry та коректно веде статистику повторень", () => {
    const entry = new DictionaryEntry(
      WordText.parse("apple"),
      "яблуко",
      "daily",
      "Applejack loves sweet apples."
    );

    expect(entry.reviewCount).toBe(0);
    expect(entry.correctCount).toBe(0);
    expect(entry.isMastered()).toBe(false);

    entry.recordAnswer(true);
    entry.recordAnswer(true);
    entry.recordAnswer(true);

    expect(entry.reviewCount).toBe(3);
    expect(entry.correctCount).toBe(3);
    expect(entry.getSuccessRate()).toBe(100);
    expect(entry.isMastered()).toBe(true);
  });
});
