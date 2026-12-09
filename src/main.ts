import { JsonFileStorage, DictionaryService } from "./service.js";
import { CLI } from "./cli.js";

export async function main(): Promise<void> {
  const storage = new JsonFileStorage("./data/dictionary.json");
  const service = new DictionaryService(storage);
  const cli = new CLI(service);
  const args = process.argv.slice(2);

  if (args.length > 0) {
    const commandLine = args.join(" ");
    await cli.executeCommand(commandLine);
  } else {
    await cli.runInteractive();
  }
}

main().catch((err) => {
  process.stderr.write(`Фатальна помилка: ${err.message}\n`);
  process.exitCode = 1;
});
