import { z } from "zod";

export const AI_AGENT_REQUESTED_EVENT = "ai/agent.requested" as const;

export const aiAgentRequestedSchema = z.object({
  jobId: z.string().trim().min(1, "jobId is required").max(120),
});

export type AIAgentRequestedData = z.infer<typeof aiAgentRequestedSchema>;

export type AppEvents = {
  "ai/agent.requested": {
    data: AIAgentRequestedData;
  };
};
