// Usage: npm run ask -- "your question here" [--k 5]
// Prints the model's answer, then the retrieved sources it was given.
import "dotenv/config";
import { answerQuestion } from "./answer.js";

function parseArgs(argv: string[]): { question: string; k: number } {
  let k = 5;
  const words: string[] = [];
  for (let i = 0; i < argv.length; i++) {
    if (argv[i] === "--k") {
      k = Number(argv[++i]);
    } else {
      words.push(argv[i]);
    }
  }
  const question = words.join(" ").trim();
  if (!question) throw new Error('Usage: npm run ask -- "your question" [--k 5]');
  if (!Number.isInteger(k) || k < 1) throw new Error("--k must be a positive integer");
  return { question, k };
}

async function main(): Promise<void> {
  const { question, k } = parseArgs(process.argv.slice(2));
  const { answer, sources } = await answerQuestion(question, k);

  console.log(`\nQuestion: ${question}\n`);
  console.log(`Answer:\n${answer}\n`);
  console.log("Sources given to the model:");
  for (const s of sources) {
    const location = s.page === null ? "" : `, page ${s.page}`;
    console.log(`  [${s.number}] ${s.title}${location}, chunk ${s.chunkIndex}, similarity ${s.similarity.toFixed(3)}`);
  }
}

main().catch((error: unknown) => {
  console.error(error);
  process.exitCode = 1;
});
