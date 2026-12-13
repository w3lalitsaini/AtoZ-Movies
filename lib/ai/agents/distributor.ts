/**
 * Social Distribution Agent
 * Distinguishes configured provider integrations from unconfigured ones.
 * Never reports success when provider credentials are missing or API calls fail.
 */

import { isSafeExternalUrl } from "@/lib/security/url";

export interface DistributionParams {
  title: string;
  content: string;
  url: string;
}

export interface ProviderDistributionResult {
  provider: "twitter" | "youtube" | "instagram";
  status: "published" | "not_configured" | "failed";
  posted: boolean;
  attempts: number;
  reason?: string;
}

async function postWithRetry(
  endpoint: string,
  token: string | undefined,
  body: Record<string, unknown>,
  maxAttempts = 2
): Promise<{ ok: boolean; attempts: number; error?: string }> {
  if (!isSafeExternalUrl(endpoint)) {
    return { ok: false, attempts: 0, error: "Unsafe provider endpoint URL" };
  }

  let lastError = "Unknown error";
  for (let attempt = 1; attempt <= maxAttempts; attempt++) {
    try {
      const headers: Record<string, string> = {
        "Content-Type": "application/json",
      };
      if (token) {
        headers.Authorization = `Bearer ${token}`;
      }

      const res = await fetch(endpoint, {
        method: "POST",
        headers,
        body: JSON.stringify(body),
        redirect: "manual",
      });

      if (res.ok) {
        return { ok: true, attempts: attempt };
      }
      lastError = `HTTP ${res.status}`;
    } catch (err) {
      lastError = err instanceof Error ? err.message : "Network error";
    }
  }

  return { ok: false, attempts: maxAttempts, error: lastError };
}

export async function distributeToSocials(
  params: DistributionParams
): Promise<ProviderDistributionResult[]> {
  const results = await Promise.all([
    triggerTwitterPost(params),
    triggerYouTubeShort(params),
    triggerInstagramPost(params),
  ]);
  return results;
}

export async function triggerTwitterPost(
  params: DistributionParams
): Promise<ProviderDistributionResult> {
  const webhookUrl = process.env.TWITTER_WEBHOOK_URL;
  const bearerToken = process.env.TWITTER_BEARER_TOKEN;

  if (!webhookUrl) {
    return {
      provider: "twitter",
      status: "not_configured",
      posted: false,
      attempts: 0,
      reason: "TWITTER_WEBHOOK_URL is not configured",
    };
  }

  const res = await postWithRetry(webhookUrl, bearerToken, {
    text: `${params.title} — ${params.url}`,
    title: params.title,
    url: params.url,
  });

  return {
    provider: "twitter",
    status: res.ok ? "published" : "failed",
    posted: res.ok,
    attempts: res.attempts,
    reason: res.error,
  };
}

export async function triggerYouTubeShort(
  params: DistributionParams
): Promise<ProviderDistributionResult> {
  const webhookUrl = process.env.YOUTUBE_WEBHOOK_URL;
  const apiKey = process.env.YOUTUBE_API_KEY;

  if (!webhookUrl || !apiKey) {
    return {
      provider: "youtube",
      status: "not_configured",
      posted: false,
      attempts: 0,
      reason: "YOUTUBE_WEBHOOK_URL or YOUTUBE_API_KEY is not configured",
    };
  }

  const res = await postWithRetry(webhookUrl, apiKey, {
    title: params.title,
    description: params.content.slice(0, 500),
    url: params.url,
  });

  return {
    provider: "youtube",
    status: res.ok ? "published" : "failed",
    posted: res.ok,
    attempts: res.attempts,
    reason: res.error,
  };
}

export async function triggerInstagramPost(
  params: DistributionParams
): Promise<ProviderDistributionResult> {
  const webhookUrl = process.env.INSTAGRAM_WEBHOOK_URL;
  const accessToken = process.env.INSTAGRAM_ACCESS_TOKEN;

  if (!webhookUrl || !accessToken) {
    return {
      provider: "instagram",
      status: "not_configured",
      posted: false,
      attempts: 0,
      reason: "INSTAGRAM_WEBHOOK_URL or INSTAGRAM_ACCESS_TOKEN is not configured",
    };
  }

  const res = await postWithRetry(webhookUrl, accessToken, {
    caption: `${params.title}\n${params.url}`,
    url: params.url,
  });

  return {
    provider: "instagram",
    status: res.ok ? "published" : "failed",
    posted: res.ok,
    attempts: res.attempts,
    reason: res.error,
  };
}
