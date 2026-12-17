import { useEffect } from "react";

export function useDocumentMeta({ title, description, canonicalPath }) {
  useEffect(() => {
    if (title) {
      document.title = title;
    }
    if (description) {
      let meta = document.querySelector('meta[name="description"]');
      if (!meta) {
        meta = document.createElement("meta");
        meta.setAttribute("name", "description");
        document.head.appendChild(meta);
      }
      meta.setAttribute("content", description);
    }
    if (canonicalPath) {
      const siteUrl = (
        import.meta.env.VITE_SITE_URL || window.location.origin
      ).replace(/\/+$/, "");
      let link = document.querySelector('link[rel="canonical"]');
      if (!link) {
        link = document.createElement("link");
        link.setAttribute("rel", "canonical");
        document.head.appendChild(link);
      }
      link.setAttribute("href", `${siteUrl}${canonicalPath}`);
    }
  }, [title, description, canonicalPath]);
}
