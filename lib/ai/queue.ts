/**
 * BullMQ Priority Queue Setup
 * Handles asynchronous execution of agent tasks with priority, retries, and deduplication.
 */

import { Queue, ConnectionOptions } from "bullmq";
import IORedis from "ioredis";
import { z } from "zod";

export const AGENT_QUEUE_NAME = "agent-tasks";

export const agentJobPayloadSchema = z.object({
  jobId: z.string().trim().min(1).max(120).optional(),
  title: z.string().trim().min(1, "Title is required").max(200),
  type: z.enum(["movie", "blog"]).default("movie"),
  initiatedBy: z.string().trim().optional(),
  priority: z.number().int().min(1).max(10).default(3),
  action: z.enum(["create", "update", "delete", "optimize"]).default("create"),
});

export type AgentJobPayload = z.infer<typeof agentJobPayloadSchema>;

let sharedRedis: IORedis | null = null;
let sharedQueue: Queue | null = null;

export function getRedisConnection(): IORedis {
  if (!sharedRedis) {
    sharedRedis = new IORedis(
      process.env.REDIS_URL || "redis://127.0.0.1:6379",
      {
        maxRetriesPerRequest: null,
        lazyConnect: true,
        enableOfflineQueue: false,
        retryStrategy: (times) => (times > 3 ? null : Math.min(times * 200, 2000)),
      }
    );

    sharedRedis.on("error", () => {
      // Errors are surfaced on explicit queue/worker operations without crashing the process
    });
  }
  return sharedRedis;
}

export function getAgentQueue(): Queue {
  if (!sharedQueue) {
    sharedQueue = new Queue(AGENT_QUEUE_NAME, {
      connection: getRedisConnection() as unknown as ConnectionOptions,
      defaultJobOptions: {
        attempts: 3,
        backoff: {
          type: "exponential",
          delay: 2000,
        },
        removeOnComplete: { count: 200 },
        removeOnFail: { count: 200 },
      },
    });
  }
  return sharedQueue;
}

export function buildDeterministicJobId(
  name: string,
  payload: Record<string, unknown>
): string {
  if (typeof payload.jobId === "string" && payload.jobId.trim()) {
    return payload.jobId.trim();
  }
  const title =
    typeof payload.title === "string"
      ? payload.title.trim().toLowerCase().replace(/[^a-z0-9]+/g, "-")
      : "task";
  return `${name}__${title}`;
}

/**
 * Add a task to the queue with priority and duplicate-job protection.
 */
export async function addTask(
  name: string,
  data: Record<string, unknown> | object,
  priority: number = 3
) {
  const payload = data as Record<string, unknown>;
  const jobId = buildDeterministicJobId(name, payload);
  const queue = getAgentQueue();

  const existing = await queue.getJob(jobId);
  if (existing) {
    const state = await existing.getState();
    if (state === "waiting" || state === "active" || state === "delayed") {
      return existing;
    }
  }

  return await queue.add(name, data, {
    priority,
    jobId,
  });
}

export async function closeAgentQueue(): Promise<void> {
  if (sharedQueue) {
    await sharedQueue.close().catch(() => {});
    sharedQueue = null;
  }
  if (sharedRedis) {
    if (sharedRedis.status === "ready" || sharedRedis.status === "connect") {
      await sharedRedis.quit().catch(() => {
        sharedRedis?.disconnect();
      });
    } else {
      sharedRedis.disconnect();
    }
    sharedRedis = null;
  }
}
