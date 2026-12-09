import { createInterface, type Interface } from "node:readline/promises";
import { stdin as input, stdout as output } from "node:process";
import { styleText } from "node:util";
import boxen from "boxen";
import { DictionaryService } from "./service.js";
import { PonyCategory, VALID_CATEGORIES, DomainError } from "./model.js";

const ui = {
  bold: (text: string | number) => styleText("bold", String(text)),
  dim: (text: string | number) => styleText("dim", String(text)),
  cyan: (text: string | number) => styleText("cyan", String(text)),
  magenta: (text: string | number) => styleText("magenta", String(text)),
  yellow: (text: string | number) => styleText("yellow", String(text)),
  green: (text: string | number) => styleText("green", String(text)),
  red: (text: string | number) => styleText("red", String(text)),
  boldCyan: (text: string | number) => styleText(["cyan", "bold"], String(text)),
  boldYellow: (text: string | number) => styleText(["yellow", "bold"], String(text)),
};

export class CLI {
  readonly #service: DictionaryService;

  constructor(service: DictionaryService) {
    this.#service = service;
  }

  public banner(): string {
    const title = ui.boldCyan("🦄  PONYDICT: СЛОВНИК ЕКВЕСТРІЇ  🦄");

    return boxen(title, {
      padding: { top: 0, bottom: 0, left: 3, right: 3 },
      margin: { top: 1, bottom: 1 },
      borderStyle: "double",
      borderColor: "magenta",
      textAlignment: "center",
    });
  }

  public async runInteractive(): Promise<void> {
    const rl = createInterface({ input, output });
    console.log(this.banner());
    console.log(`Введіть ${ui.cyan("help")} для списку команд або ${ui.cyan("list")} для перегляду слів.\n`);

    const prompt = `${ui.magenta("🦄 pony-dict > ")}`;
    rl.setPrompt(prompt);
    rl.prompt();

    try {
      for await (const line of rl) {
        const trimmed = line.trim();
        if (trimmed === "exit" || trimmed === "quit") {
          console.log(`\n${ui.yellow("До побачення! Хай магія дружби буде з вами!")}\n`);
          break;
        }

        if (trimmed) {
          await this.executeCommand(trimmed, rl);
        }
        rl.prompt();
      }
    } finally {
      rl.close();
    }
  }

  public async executeCommand(
    commandLine: string,
    rl?: Interface
  ): Promise<void> {
    const [cmd, ...args] = commandLine.trim().split(/\s+/);

    try {
      switch (cmd.toLowerCase()) {
        case "list":
        case "ls":
          await this.#handleList(args[0] as PonyCategory);
          break;
        case "add":
          await this.#handleAdd(args);
          break;
        case "find":
        case "search":
          await this.#handleFind(args.join(" "));
          break;
        case "quiz":
        case "test":
          await this.#handleQuiz(rl);
          break;
        case "stats":
          await this.#handleStats();
          break;
        case "help":
        case "h":
        case "?":
          this.#handleHelp();
          break;
        default:
          process.stderr.write(`${ui.yellow(`Невідома команда: '${cmd}'. Введіть 'help'.`)}\n`);
          break;
      }
    } catch (err) {
      if (err instanceof DomainError) {
        process.stderr.write(`${ui.red(err.message)}\n`);
      } else {
        process.stderr.write(`${ui.red(`Несподівана помилка: ${(err as Error).message}`)}\n`);
      }
    }
  }

  async #handleList(category?: PonyCategory): Promise<void> {
    const words = await this.#service.getAllWords(category);
    console.log(`\n${ui.bold(`СЛОВА В СЛОВНИКУ ${category ? `[Категорія: ${category}]` : ""}:`)}`);
    console.log("─".repeat(65));

    if (words.length === 0) {
      console.log(ui.dim("Слів не знайдено."));
    } else {
      words.forEach((entry, idx) => {
        const status = entry.isMastered() ? ui.green("[Вивчено ⭐]") : ui.dim("[В процесі]");
        console.log(
          `${idx + 1}. ${ui.boldCyan(entry.word.value.padEnd(16))} ─ ${entry.translation.padEnd(20)} (${entry.category}) ${status}`
        );
        console.log(`   ${ui.dim("Приклад:")} "${entry.example}"`);
      });
    }
    console.log("─".repeat(65));
  }

  async #handleAdd(args: string[]): Promise<void> {
    if (args.length < 3) {
      console.log(ui.yellow("Використання: add <слово> <переклад> <категорія> [приклад...]"));
      console.log(`Доступні категорії: ${VALID_CATEGORIES.join(", ")}`);
      return;
    }

    const [word, translation, category, ...rest] = args;
    const example = rest.join(" ");

    const entry = await this.#service.addWord(word, translation, category as PonyCategory, example);
    console.log(`\n${ui.green(`✨ Успішно додано слово '${entry.word.value}' [${entry.translation}]!`)}`);
  }

  async #handleFind(query: string): Promise<void> {
    if (!query) {
      console.log(ui.yellow("Вкажіть рядок для пошуку: find <текст>"));
      return;
    }

    const results = await this.#service.findWords(query);
    console.log(`\n${ui.bold(`РЕЗУЛЬТАТИ ПОШУКУ ДЛЯ '${query}':`)} (${results.length} знайдено)`);
    console.log("─".repeat(65));
    results.forEach((entry) => {
      console.log(`• ${ui.cyan(entry.word.value)} ─ ${entry.translation} (${ui.yellow(entry.category)})`);
      console.log(`  "${entry.example}"`);
    });
    console.log("─".repeat(65));
  }

  async #handleQuiz(rl?: Interface): Promise<void> {
    if (!rl) {
      console.log(ui.yellow("Квіз доступний в інтерактивному режимі (запустіть без аргументів)."));
      return;
    }

    const q = await this.#service.getQuizQuestion();
    console.log(`\n${ui.boldYellow("🎯 ТРЕНАЖЕР: Який правильний переклад слова?")}`);
    console.log(`Слово: ${ui.boldCyan(q.word.word.value)} (Категорія: ${q.word.category})`);
    console.log(`Приклад: "${ui.dim(q.word.example)}"\n`);

    q.options.forEach((opt, i) => {
      console.log(`  ${ui.bold(i + 1)}. ${opt}`);
    });

    const answerStr = await rl.question("\nВаша відповідь (введіть номер 1..4): ");
    const chosenIndex = parseInt(answerStr.trim(), 10) - 1;

    const isCorrect = chosenIndex === q.correctIndex;
    await this.#service.submitQuizAnswer(q.word.word.value, isCorrect);

    if (isCorrect) {
      console.log(`${ui.green("🎉 Правильно! Магія дружби міцнішає!")}\n`);
    } else {
      console.log(`${ui.red(`❌ Неправильно. Правильна відповідь: ${q.options[q.correctIndex]}.`)}\n`);
    }
  }

  async #handleStats(): Promise<void> {
    const stats = await this.#service.getStats();
    console.log(`\n${ui.bold("📊 СТАТИСТИКА СЛОВНИКА ЕКВЕСТРІЇ:")}`);
    console.log("─".repeat(40));
    console.log(`Загальна кількість слів: ${ui.cyan(stats.total)}`);
    console.log(`Вивчених слів (майстер):  ${ui.green(stats.mastered)}`);
    console.log("\nРозподіл за категоріями:");
    for (const [cat, count] of Object.entries(stats.byCategory)) {
      console.log(`  • ${cat.padEnd(12)}: ${count}`);
    }
    console.log("─".repeat(40));
  }

  #handleHelp(): void {
    console.log(`\n${ui.bold("СПИСОК КОМАНД СЛОВНИКА:")}`);
    console.log("─".repeat(65));
    console.log(`  ${ui.cyan("list [категорія]")}      Показати слова (фільтр: ponies, magic...)`);
    console.log(`  ${ui.cyan("add <w> <tr > <cat>")}   Додати нове слово до словника`);
    console.log(`  ${ui.cyan("find <запит>")}          Пошук слова або перекладу`);
    console.log(`  ${ui.cyan("quiz")}                  Пройти інтерактивний тест-вікторину`);
    console.log(`  ${ui.cyan("stats")}                 Показати статистику вивчених слів`);
    console.log(`  ${ui.cyan("help")}                  Показати цю довідку`);
    console.log(`  ${ui.cyan("exit")}                  Вийти з програми`);
    console.log("─".repeat(65));
  }
}
