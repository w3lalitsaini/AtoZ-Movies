"use client";
import { useEffect, useRef } from "react";

interface AdUnitProps {
  slot?: string;
  format?: "auto" | "fluid" | "rectangle" | "vertical" | "horizontal";
  layout?: "in-article" | "display";
  responsive?: boolean;
  className?: string;
}

const AD_CLIENT = process.env.NEXT_PUBLIC_ADSENSE_CLIENT || "";
const SLOT_AUTO = process.env.NEXT_PUBLIC_AD_SLOT_AUTO || "";
const SLOT_IN_ARTICLE = process.env.NEXT_PUBLIC_AD_SLOT_IN_ARTICLE || "";
const SLOT_POSTER = process.env.NEXT_PUBLIC_AD_SLOT_POSTER || "";

export { SLOT_AUTO, SLOT_IN_ARTICLE, SLOT_POSTER };

export default function AdUnit({
  slot,
  format = "auto",
  layout,
  responsive = true,
  className = "",
}: AdUnitProps) {
  const adRef = useRef<HTMLModElement>(null);
  const pushed = useRef(false);

  const resolvedSlot = slot
    ? slot
    : layout === "in-article"
    ? SLOT_IN_ARTICLE
    : format === "rectangle"
    ? SLOT_POSTER
    : SLOT_AUTO;

  useEffect(() => {
    if (!AD_CLIENT || !resolvedSlot || pushed.current) return;
    pushed.current = true;
    try {
      // @ts-expect-error adsbygoogle injected by Google script
      (window.adsbygoogle = window.adsbygoogle || []).push({});
    } catch {
      // Ad blocker or script not loaded
    }
  }, [resolvedSlot]);

  if (!AD_CLIENT || !resolvedSlot) return null;

  return (
    <div
      key={resolvedSlot}
      className={`w-full flex justify-center my-4 overflow-hidden ${className}`}
    >
      <ins
        ref={adRef}
        className="adsbygoogle"
        style={{
          display: "block",
          textAlign: layout === "in-article" ? "center" : undefined,
          minWidth: "300px",
          width: "100%",
        }}
        data-ad-client={AD_CLIENT}
        data-ad-slot={resolvedSlot}
        data-ad-format={layout === "in-article" ? "fluid" : format}
        data-ad-layout={layout === "in-article" ? "in-article" : undefined}
        data-full-width-responsive={responsive ? "true" : "false"}
      />
    </div>
  );
}
