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
