/**
 * Standalone BullMQ Worker Entrypoint
 * Run in a persistent Node process: npx tsx jobs/agent-worker.ts
 */
import { createAgentWorker, shutdownAgentWorker } from "../lib/ai/worker";

const worker = createAgentWorker();
console.log("[AI Worker] Started listening on queue: agent-tasks");

async function handleSignal(signal: string) {
  console.log(`[AI Worker] Received ${signal}, shutting down gracefully...`);
  await shutdownAgentWorker(worker);
  process.exit(0);
}

process.on("SIGINT", () => void handleSignal("SIGINT"));
process.on("SIGTERM", () => void handleSignal("SIGTERM"));
