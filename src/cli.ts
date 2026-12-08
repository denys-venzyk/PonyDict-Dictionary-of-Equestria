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
  
}
