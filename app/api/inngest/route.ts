import { serve } from "inngest/next";
import { inngest } from "@/lib/inngest/client";
import { aiAgentFunction } from "@/lib/inngest/functions/ai-agent";

export const { GET, POST, PUT } = serve({
  client: inngest,
  functions: [aiAgentFunction],
});
