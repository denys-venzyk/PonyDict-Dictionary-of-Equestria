import { z } from "zod";
import * as fs from "node:fs/promises";
import * as path from "node:path";

import {
  DictionaryEntry,
  WordText,
  PonyCategory,
  EntrySnapshot,
  ValidationError,
  NotFoundError,
  DuplicateWordError,
  VALID_CATEGORIES
} from "./model.js";

export const EntrySchema = z.object({
  word: z.string().min(2).max(40),
  translation: z.string().min(1),
  category: z.enum(["ponies", "magic", "elements", "places", "daily"]),
  example: z.string().default(""),
  reviewCount: z.number().int().nonnegative().default(0),
  correctCount: z.number().int().nonnegative().default(0)
});

export const DictionaryFileSchema = z.array(EntrySchema);

export interface IDictionaryStorage {
  load(): Promise<DictionaryEntry[]>;
  save(entries: DictionaryEntry[]): Promise<void>;
}

const INITIAL_PONY_WORDS: EntrySnapshot[] = [
  {
    word: "friendship",
    translation: "дружба",
    category: "elements",
    example: "Friendship is the greatest magic of Equestria.",
    reviewCount: 0,
    correctCount: 0
  },
  {
    word: "alicorn",
    translation: "алікорн",
    category: "magic",
    example: "Princess Celestia is a wise alicorn who raises the sun.",
    reviewCount: 0,
    correctCount: 0
  },
  {
    word: "pegasus",
    translation: "пегас",
    category: "ponies",
    example: "Rainbow Dash is a brave pegasus in Cloudsdale.",
    reviewCount: 0,
    correctCount: 0
  },
  {
    word: "canterlot",
    translation: "Кантерлот",
    category: "places",
    example: "The Royal Canterlot Castle shines upon the mountain.",
    reviewCount: 0,
    correctCount: 0
  },
  {
    word: "apple-bucking",
    translation: "збивання яблук",
    category: "daily",
    example: "Applejack spends her morning apple-bucking at Sweet Apple Acres.",
    reviewCount: 0,
    correctCount: 0
  },
  {
    word: "sonic-rainboom",
    translation: "звуковий райдужний удар",
    category: "magic",
    example: "Only the fastest flyer can perform a sonic-rainboom.",
    reviewCount: 0,
    correctCount: 0
  },
  {
    word: "loyalty",
    translation: "вірність",
    category: "elements",
    example: "Loyalty is the element represented by Rainbow Dash.",
    reviewCount: 0,
    correctCount: 0
  }
];
export class JsonFileStorage implements IDictionaryStorage {
  readonly #filePath: string;

  constructor(filePath: string = "./data/dictionary.json") {
    this.#filePath = filePath;
  }

  public async load(): Promise<DictionaryEntry[]> {
    try {
      await fs.access(this.#filePath);
    } catch {
      const initial = INITIAL_PONY_WORDS.map(DictionaryEntry.fromSnapshot);
      await this.save(initial);

      return initial;
    }

    try {
      const content = await fs.readFile(this.#filePath, "utf-8");
      const rawJson = JSON.parse(content);
      const validated = DictionaryFileSchema.parse(rawJson);
      return validated.map((item) =>
        DictionaryEntry.fromSnapshot({
          word: item.word,
          translation: item.translation,
          category: item.category,
          example: item.example,
          reviewCount: item.reviewCount,
          correctCount: item.correctCount
        })
      );
    } catch (err) {
      throw new ValidationError(`Помилка читання файлу словника: ${(err as Error).message}`);
    }
  }

  public async save(entries: DictionaryEntry[]): Promise<void> {
    const dir = path.dirname(this.#filePath);
    await fs.mkdir(dir, { recursive: true });

    const snapshots = entries.map((e) => e.toSnapshot());
    const validated = DictionaryFileSchema.parse(snapshots);
    await fs.writeFile(this.#filePath, JSON.stringify(validated, null, 2), "utf-8");
  }
}

export class MemoryStorage implements IDictionaryStorage {
  #items: EntrySnapshot[] = [];

  constructor(initial: EntrySnapshot[] = INITIAL_PONY_WORDS) {
    this.#items = JSON.parse(JSON.stringify(initial));
  }

  public async load(): Promise<DictionaryEntry[]> {
    return this.#items.map(DictionaryEntry.fromSnapshot);
  }

  public async save(entries: DictionaryEntry[]): Promise<void> {
    this.#items = entries.map((e) => e.toSnapshot());
  }
}
export class DictionaryService {
  readonly #storage: IDictionaryStorage;
  #cache: DictionaryEntry[] | null = null;

  constructor(storage: IDictionaryStorage) {
    this.#storage = storage;
  }

  async #ensureLoaded(): Promise<DictionaryEntry[]> {
    if (!this.#cache) {
      this.#cache = await this.#storage.load();
    }
    return this.#cache;
  }

  public async getAllWords(category?: PonyCategory): Promise<readonly DictionaryEntry[]> {
    const list = await this.#ensureLoaded();
    if (!category) return list;
    return list.filter((e) => e.category === category);
  }

  public async addWord(
    rawWord: string,
    translation: string,
    category: PonyCategory,
    example: string = ""
  ): Promise<DictionaryEntry> {
    const word = WordText.parse(rawWord);
    const list = await this.#ensureLoaded();

    if (list.some((e) => e.word.equals(word))) {
      throw new DuplicateWordError(word.value);
    }

    const newEntry = new DictionaryEntry(word, translation, category, example);
    list.push(newEntry);
    await this.#storage.save(list);
    return newEntry;
  }

  public async findWords(query: string): Promise<readonly DictionaryEntry[]> {
    const q = query.trim().toLowerCase();
    if (!q) return [];
    const list = await this.#ensureLoaded();

    return list.filter(
      (e) =>
        e.word.value.toLowerCase().includes(q) ||
        e.translation.toLowerCase().includes(q) ||
        e.example.toLowerCase().includes(q)
    );
  }

  public async getQuizQuestion(): Promise<{
    word: DictionaryEntry;
    options: string[];
    correctIndex: number;
  }> {
    const list = await this.#ensureLoaded();
    if (list.length < 2) {
      throw new ValidationError("Для вікторини потрібно хоча б 2 слова в словнику.");
    }

    const target = list[Math.floor(Math.random() * list.length)];

    const otherTranslations = list
      .filter((e) => !e.word.equals(target.word))
      .map((e) => e.translation);

    const shuffledOthers = [...otherTranslations].sort(() => 0.5 - Math.random()).slice(0, 3);
    const options = [target.translation, ...shuffledOthers].sort(() => 0.5 - Math.random());
    const correctIndex = options.indexOf(target.translation);

    return { word: target, options, correctIndex };
  }

  public async submitQuizAnswer(wordStr: string, isCorrect: boolean): Promise<DictionaryEntry> {
    const list = await this.#ensureLoaded();
    const entry = list.find((e) => e.word.equals(wordStr));
    if (!entry) {
      throw new NotFoundError(wordStr);
    }

    entry.recordAnswer(isCorrect);
    await this.#storage.save(list);
    return entry;
  }

  public async getStats(): Promise<{
    total: number;
    mastered: number;
    byCategory: Record<string, number>;
  }> {
    const list = await this.#ensureLoaded();
    const byCategory: Record<string, number> = {};

    for (const cat of VALID_CATEGORIES) {
      byCategory[cat] = 0;
    }

    let mastered = 0;
    for (const e of list) {
      byCategory[e.category] = (byCategory[e.category] || 0) + 1;
      if (e.isMastered()) {
        mastered += 1;
      }
    }

    return {
      total: list.length,
      mastered,
      byCategory
    };
  }
}