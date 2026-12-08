import { describe, it, expect } from "vitest";
import { DictionaryService, MemoryStorage } from "../src/service.js";
import { DuplicateWordError } from "../src/model.js";

describe("Service & Storage", () => {
  it("завантажує базовий список слів через MemoryStorage", async () => {
    const service = new DictionaryService(new MemoryStorage());

    const words = await service.getAllWords();
    expect(words.length).toBeGreaterThan(0);
    expect(words.some((w) => w.word.value === "friendship")).toBe(true);
  });

  it("фільтрує слова за категорією", async () => {
    const service = new DictionaryService(new MemoryStorage());

    const magicWords = await service.getAllWords("magic");
    expect(magicWords.every((w) => w.category === "magic")).toBe(true);
  });

  it("додає нове слово та зберігає його у сховище", async () => {
    const service = new DictionaryService(new MemoryStorage());

    const newEntry = await service.addWord("spike", "Спайк (дракончик)", "ponies", "Spike is Twilight's assistant.");
    expect(newEntry.word.value).toBe("spike");

    const all = await service.getAllWords();
    expect(all.some((w) => w.word.value === "spike")).toBe(true);
  });

  it("забороняє додавати дублікати слів", async () => {
    const service = new DictionaryService(new MemoryStorage());

    await expect(
      service.addWord("friendship", "дружба-2", "elements")
    ).rejects.toThrowError(DuplicateWordError);
  });

  it("знаходить слова за підрядком у слові або перекладі", async () => {
    const service = new DictionaryService(new MemoryStorage());

    const found = await service.findWords("дружба");
    expect(found.length).toBeGreaterThan(0);
    expect(found[0].word.value).toBe("friendship");
  });

  it("генерує валідне запитання для квізу", async () => {
    const service = new DictionaryService(new MemoryStorage());

    const q = await service.getQuizQuestion();
    expect(q.options.length).toBeGreaterThanOrEqual(2);
    expect(q.options).toContain(q.word.translation);
    expect(q.options[q.correctIndex]).toBe(q.word.translation);
  });
});