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