import { Worker, Job, UnrecoverableError, ConnectionOptions } from "bullmq";
import connectDB from "@/lib/db";
import AIJob from "@/models/AIJob";
import {
  AGENT_QUEUE_NAME,
  agentJobPayloadSchema,
  closeAgentQueue,
  getRedisConnection,
} from "./queue";
import { AgentDisabledError, assertAgentEnabled } from "./activation";
import { researchMovie } from "./agents/researcher";
import { generateContent } from "./agents/writer";
import { optimizeForSEO } from "./agents/optimizer";
import { monetizeContent } from "./agents/monetizer";
import { publishContent } from "./agents/publisher";
import { validateContent } from "./guardrails";
import { logAgentActivity } from "./logger";

const DEFAULT_JOB_TIMEOUT_MS = 90_000;
const DEFAULT_CONCURRENCY = 2;

export async function processAgentJob(
  job: Pick<Job, "id" | "name" | "data" | "attemptsMade">
) {
  const parsed = agentJobPayloadSchema.safeParse(job.data);
  if (!parsed.success) {
    throw new UnrecoverableError(
      parsed.error.issues[0]?.message || "Invalid agent job payload"
    );
  }

  const { title, jobId: customJobId } = parsed.data;
  const trackingId = customJobId || String(job.id || job.name);

  await connectDB();

  try {
    await assertAgentEnabled("manager");
    await assertAgentEnabled("researcher");
    await assertAgentEnabled("writer");
  } catch (err) {
    if (err instanceof AgentDisabledError) {
      await logAgentActivity({
        agent: "worker",
        level: "warning",
        action: "job_rejected_disabled",
        details: err.message,
        metadata: { jobId: trackingId, title },
      });
      throw new UnrecoverableError(err.message);
    }
    throw err;
  }

  if (customJobId) {
    await AIJob.findOneAndUpdate(
      { jobId: customJobId },
      { $set: { status: "running" } }
    );
  }

  const metadata = await researchMovie(title);
  if (!metadata) {
    throw new Error(`Researcher failed to find movie metadata for "${title}".`);
  }

  const rawContent = await generateContent({
    topic: title,
    type: "review",
    context: JSON.stringify(metadata),
  });

  const seoData = await optimizeForSEO({
    title,
    content: rawContent,
    description: metadata.overview || "",
    keywords: metadata.genres || [],
  });

  const finalContent = await monetizeContent({
    content: rawContent,
    type: "movie",
  });

  const guardrail = await validateContent("movie", {
    title,
    content: finalContent,
    action: "create",
  });
  if (!guardrail.valid) {
    throw new UnrecoverableError(
      guardrail.reason || "Content failed guardrail validation"
    );
  }

  const movie = await publishContent({
    title,
    content: finalContent,
    metadata,
    seo: seoData,
    type: "movie",
  });

  if (customJobId) {
    await AIJob.findOneAndUpdate(
      { jobId: customJobId },
      {
        $set: {
          status: "completed",
          approvalStatus: "pending",
          targetId: movie._id.toString(),
          output: { movieId: movie._id.toString(), slug: movie.slug },
        },
      }
    );
  }

  await logAgentActivity({
    agent: "worker",
    level: "success",
    action: "job_completed",
    details: `Draft generated for ${title} (awaiting human approval).`,
    metadata: { jobId: trackingId, movieId: movie._id.toString(), slug: movie.slug },
  });

  return { movieId: movie._id.toString(), slug: movie.slug };
}

export function createAgentWorker(options?: {
  concurrency?: number;
  timeoutMs?: number;
}): Worker {
  const concurrency = options?.concurrency ?? DEFAULT_CONCURRENCY;
  const timeoutMs = options?.timeoutMs ?? DEFAULT_JOB_TIMEOUT_MS;

  const worker = new Worker(
    AGENT_QUEUE_NAME,
    async (job) => {
      let timer: NodeJS.Timeout | undefined;
      try {
        return await Promise.race([
          processAgentJob(job),
          new Promise<never>((_, reject) => {
            timer = setTimeout(() => {
              reject(new Error(`Agent job ${job.id} timed out after ${timeoutMs}ms`));
            }, timeoutMs);
          }),
        ]);
      } finally {
        if (timer) clearTimeout(timer);
      }
    },
    {
      connection: getRedisConnection() as unknown as ConnectionOptions,
      concurrency,
      lockDuration: Math.max(timeoutMs + 30_000, 120_000),
    }
  );

  worker.on("completed", async (job) => {
    await logAgentActivity({
      agent: "worker",
      level: "info",
      action: "worker_completed",
      details: `BullMQ job ${job.id} (${job.name}) completed.`,
    }).catch(() => {});
  });

  worker.on("failed", async (job, err) => {
    const customJobId =
      job?.data && typeof job.data.jobId === "string" ? job.data.jobId : "";
    if (customJobId) {
      await connectDB().catch(() => {});
      await AIJob.findOneAndUpdate(
        { jobId: customJobId },
        { $set: { status: "failed", errorDetails: err.message } }
      ).catch(() => {});
    }
    await logAgentActivity({
      agent: "worker",
      level: "error",
      action: "worker_failed",
      details: `BullMQ job ${job?.id || "unknown"} failed: ${err.message}`,
    }).catch(() => {});
  });

  worker.on("stalled", async (jobId) => {
    await logAgentActivity({
      agent: "worker",
      level: "warning",
      action: "worker_stalled",
      details: `BullMQ job ${jobId} stalled and will be recovered.`,
    }).catch(() => {});
  });

  worker.on("error", () => {
    // Prevent unhandled Redis/Worker error events from crashing the host process
  });

  return worker;
}

export async function shutdownAgentWorker(worker: Worker): Promise<void> {
  await worker.close().catch(() => {});
  await closeAgentQueue();
}
