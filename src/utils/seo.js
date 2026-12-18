import { useEffect } from "react";

function upsertMeta(selector, attrName, attrVal, content) {
  let el = document.head.querySelector(selector);
  if (!el) {
    el = document.createElement("meta");
    el.setAttribute(attrName, attrVal);
    document.head.appendChild(el);
  }
  el.setAttribute("content", content);
}

export function useDocumentMeta({
  title,
  description,
  canonicalPath,
  ogImage,
  ogType = "website",
  noIndex = false,
  jsonLd = null,
}) {
  useEffect(() => {
    const siteUrl = (
      import.meta.env.VITE_SITE_URL || window.location.origin
    ).replace(/\/+$/, "");

    const resolvedTitle =
      title || "AtoZ Movies — Discover Movies, Trailers & Reviews";
    const resolvedDesc =
      description ||
      "Discover Bollywood, Hollywood, South Hindi Dubbed movies and web series with official trailers, ratings, and verified streaming availability.";
    const resolvedUrl = canonicalPath
      ? `${siteUrl}${canonicalPath}`
      : window.location.href;
    const resolvedImage = ogImage || `${siteUrl}/favicon.png`;

    document.title = resolvedTitle;

    upsertMeta('meta[name="description"]', "name", "description", resolvedDesc);
    upsertMeta(
      'meta[name="robots"]',
      "name",
      "robots",
      noIndex ? "noindex, nofollow" : "index, follow"
    );

    // Open Graph
    upsertMeta('meta[property="og:site_name"]', "property", "og:site_name", "AtoZ Movies");
    upsertMeta('meta[property="og:type"]', "property", "og:type", ogType);
    upsertMeta('meta[property="og:title"]', "property", "og:title", resolvedTitle);
    upsertMeta('meta[property="og:description"]', "property", "og:description", resolvedDesc);
    upsertMeta('meta[property="og:url"]', "property", "og:url", resolvedUrl);
    upsertMeta('meta[property="og:image"]', "property", "og:image", resolvedImage);

    // Twitter Cards
    upsertMeta('meta[name="twitter:card"]', "name", "twitter:card", "summary_large_image");
    upsertMeta('meta[name="twitter:title"]', "name", "twitter:title", resolvedTitle);
    upsertMeta('meta[name="twitter:description"]', "name", "twitter:description", resolvedDesc);
    upsertMeta('meta[name="twitter:image"]', "name", "twitter:image", resolvedImage);

    // Canonical
    let canonical = document.head.querySelector('link[rel="canonical"]');
    if (!canonical) {
      canonical = document.createElement("link");
      canonical.setAttribute("rel", "canonical");
      document.head.appendChild(canonical);
    }
    canonical.setAttribute("href", resolvedUrl);

    // JSON-LD Structured Data
    const scriptId = "atoz-json-ld";
    const existingScript = document.getElementById(scriptId);
    if (jsonLd) {
      const script = existingScript || document.createElement("script");
      script.id = scriptId;
      script.type = "application/ld+json";
      script.textContent = JSON.stringify(jsonLd);
      if (!existingScript) document.head.appendChild(script);
    } else if (existingScript) {
      existingScript.remove();
    }
  }, [title, description, canonicalPath, ogImage, ogType, noIndex, jsonLd]);
}
