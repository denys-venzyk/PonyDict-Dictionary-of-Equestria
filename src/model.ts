export abstract class DomainError extends Error {
  constructor(message: string) {
    super(message);
    this.name = this.constructor.name;
    Object.setPrototypeOf(this, new.target.prototype);
  }
}

export class ValidationError extends DomainError {
  constructor(message: string) {
    super(`[Помилка валідації]: ${message}`);
  }
}

export class NotFoundError extends DomainError {
  constructor(word: string) {
    super(`[Не знайдено]: Слово '${word}' відсутнє в словнику.`);
  }
}

export class DuplicateWordError extends DomainError {
  constructor(word: string) {
    super(`[Дублікат]: Слово '${word}' уже існує в словнику.`);
  }
}

export type PonyCategory = "ponies" | "magic" | "elements" | "places" | "daily";

export const VALID_CATEGORIES: readonly PonyCategory[] = [
  "ponies",
  "magic",
  "elements",
  "places",
  "daily"
];

export class WordText {
  private readonly _value: string;

  private constructor(value: string) {
    this._value = value;
  }

  public static parse(input: unknown): WordText {
    if (typeof input !== "string") {
      throw new ValidationError("Слово має бути рядком.");
    }

    const trimmed = input.trim();
    if (trimmed.length < 2) {
      throw new ValidationError("Слово має містити хоча б 2 символи.");
    }
    if (trimmed.length > 40) {
      throw new ValidationError("Слово занадто довге (максимум 40 символів).");
    }

    const pattern = /^[a-zA-Zа-яА-ЯіІїЇєЄґҐ0-9' -]+$/;
    if (!pattern.test(trimmed)) {
      throw new ValidationError("Слово містить заборонені символи.");
    }

    return new WordText(trimmed);
  }

  public get value(): string {
    return this._value;
  }

  public equals(other: WordText | string | null | undefined): boolean {
    if (!other) return false;
    const str = typeof other === "string" ? other : other.value;
    return this._value.toLowerCase() === str.toLowerCase();
  }

  public toString(): string {
    return this._value;
  }
}

export interface EntrySnapshot {
  word: string;
  translation: string;
  category: PonyCategory;
  example: string;
  reviewCount: number;
  correctCount: number;
}

export class DictionaryEntry {
  readonly #word: WordText;
  readonly #translation: string;
  readonly #category: PonyCategory;
  readonly #example: string;
  #reviewCount: number;
  #correctCount: number;

  constructor(
    word: WordText,
    translation: string,
    category: PonyCategory,
    example: string = "",
    reviewCount: number = 0,
    correctCount: number = 0
  ) {
    const trimmedTranslation = translation.trim();
    if (!trimmedTranslation) {
      throw new ValidationError("Переклад не може бути порожнім.");
    }
    if (!VALID_CATEGORIES.includes(category)) {
      throw new ValidationError(`Невідома категорія: '${category}'. Дозволені: ${VALID_CATEGORIES.join(", ")}`);
    }

    this.#word = word;
    this.#translation = trimmedTranslation;
    this.#category = category;
    this.#example = example.trim() || `Example with ${word.value}`;
    this.#reviewCount = Math.max(0, reviewCount);
    this.#correctCount = Math.max(0, correctCount);
  }

  public get word(): WordText {
    return this.#word;
  }

  public get translation(): string {
    return this.#translation;
  }

  public get category(): PonyCategory {
    return this.#category;
  }

  public get example(): string {
    return this.#example;
  }

  public get reviewCount(): number {
    return this.#reviewCount;
  }

  public get correctCount(): number {
    return this.#correctCount;
  }

  public recordAnswer(isCorrect: boolean): void {
    this.#reviewCount += 1;
    if (isCorrect) {
      this.#correctCount += 1;
    }
  }

  public getSuccessRate(): number {
    if (this.#reviewCount === 0) return 0;
    return Math.round((this.#correctCount / this.#reviewCount) * 100);
  }

  public isMastered(): boolean {
    return this.#reviewCount >= 3 && this.getSuccessRate() >= 80;
  }

  public toSnapshot(): EntrySnapshot {
    return {
      word: this.#word.value,
      translation: this.#translation,
      category: this.#category,
      example: this.#example,
      reviewCount: this.#reviewCount,
      correctCount: this.#correctCount
    };
  }

  public static fromSnapshot(snapshot: EntrySnapshot): DictionaryEntry {
    return new DictionaryEntry(
      WordText.parse(snapshot.word),
      snapshot.translation,
      snapshot.category,
      snapshot.example,
      snapshot.reviewCount,
      snapshot.correctCount
    );
  }
}