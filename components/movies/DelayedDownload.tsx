"use client";
import { FiExternalLink, FiCheckCircle } from "react-icons/fi";
import { isSafeExternalUrl } from "@/lib/security/url";

export interface StreamingLink {
  provider?: string;
  quality?: string;
  size?: string;
  territory?: string;
  availabilityType?: string;
  url: string;
  isActive?: boolean;
}

export default function DelayedDownload({ links }: { links: StreamingLink[] }) {
  const validLinks = (links || []).filter(
    (link) => link.isActive !== false && isSafeExternalUrl(link.url)
  );

  if (validLinks.length === 0) return null;

  return (
    <div className="bg-[#111] border border-[#222] rounded-sm p-6">
      <div className="flex items-center gap-2 mb-4">
        <FiCheckCircle size={18} className="text-[#4ade80]" />
        <h3 className="text-white font-bold text-base">
          Verified Official Streaming Availability
        </h3>
      </div>
      <div className="space-y-3">
        {validLinks.map((link, idx) => (
          <div
            key={`${link.provider || link.quality || "stream"}-${idx}`}
            className="flex items-center justify-between bg-[#1a1a1a] border border-[#333] hover:border-[#444] rounded-sm p-4 transition-colors"
          >
            <div className="flex flex-col items-start px-2">
              <span className="text-white font-semibold text-sm">
                {link.provider || link.quality || "Official Provider"}
              </span>
              <span className="text-[#888] text-xs uppercase">
                {[link.availabilityType, link.territory, link.size]
                  .filter(Boolean)
                  .join(" • ") || "Authorized External Stream"}
              </span>
            </div>
            <a
              href={link.url}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-red flex items-center gap-2 text-white text-xs font-bold px-5 py-2.5 rounded-sm"
            >
              <FiExternalLink size={14} /> Watch Officially
            </a>
          </div>
        ))}
      </div>
    </div>
  );
}
