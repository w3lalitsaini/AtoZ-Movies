/**
 * Advanced Error Recovery System
 */

import AgentLog from "@/models/AgentLog";

export interface ErrorContext {
  task: string;
  agent?: string;
  retryCount: number;
  payload: unknown;
}

export async function handleAgentFailure(error: unknown, context: ErrorContext) {
  const maxRetries = 3;
  const errMsg = error instanceof Error ? error.message : String(error);
  
  await AgentLog.create({
    action: context.task,
    status: "fail",
    details: `Task failed: ${errMsg}. Retry ${context.retryCount}/${maxRetries}`
  });

  if (context.retryCount < maxRetries) {
    console.log(`Retrying task: ${context.task} (Attempt ${context.retryCount + 1})`);
    // Logic to re-add to queue with delay would go here
    return true; // Indicates retry triggered
  }

  // Fallback Logic
  await AgentLog.create({
    action: context.task,
    status: "error",
    details: `Max retries hit for ${context.task}. Alerting administrator.`
  });

  return false; // Terminal failure
}
