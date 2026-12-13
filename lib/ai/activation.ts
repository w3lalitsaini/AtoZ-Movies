import connectDB from "@/lib/db";
import AgentConfig, { IAgentConfig } from "@/models/AgentConfig";

export class AgentDisabledError extends Error {
  status = 409;
  constructor(message: string) {
    super(message);
    this.name = "AgentDisabledError";
  }
}

export async function getAgentConfig(): Promise<IAgentConfig> {
  await connectDB();
  const existing = await AgentConfig.findOne();
  if (existing) return existing;
  return await AgentConfig.create({});
}

export function isAgentEnabledInConfig(
  config: Pick<IAgentConfig, "systemEnabled" | "activeAgents">,
  agentName: string
): boolean {
  if (!config.systemEnabled) return false;
  return (config.activeAgents || []).includes(agentName);
}

export async function assertAgentEnabled(
  agentName: string
): Promise<IAgentConfig> {
  const config = await getAgentConfig();
  if (!config.systemEnabled) {
    throw new AgentDisabledError(
      "AI Agent system is disabled in AgentConfig (systemEnabled: false)."
    );
  }
  if (!(config.activeAgents || []).includes(agentName)) {
    throw new AgentDisabledError(
      `Agent "${agentName}" is currently disabled in AgentConfig.`
    );
  }
  return config;
}
