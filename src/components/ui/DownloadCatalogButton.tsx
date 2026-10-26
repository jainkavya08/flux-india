"use client";

import React, { useState } from "react";
import { Download, Check } from "lucide-react";
import { trackCatalogDownload } from "@/lib/analytics";

interface DownloadCatalogButtonProps {
  catalogUrl?: string;
  catalogTitle?: string;
  categoryName?: string;
  className?: string;
  variant?: "pill" | "button";
  onDownloadClick?: (e: React.MouseEvent) => void;
}

export function DownloadCatalogButton({
  catalogUrl = "/catalog/airvents_catalog_flux.pdf",
  catalogTitle = "Product Catalog",
  categoryName = "Solutions",
  className = "",
  onDownloadClick,
}: DownloadCatalogButtonProps) {
  const [downloading, setDownloading] = useState(false);
  const [downloaded, setDownloaded] = useState(false);

  const handleDownload = (e: React.MouseEvent<HTMLAnchorElement>) => {
    trackCatalogDownload(
      catalogUrl.split("/").pop() || "catalog.pdf",
      categoryName,
      catalogTitle
    );

    if (onDownloadClick) {
      e.preventDefault();
      onDownloadClick(e);
      return;
    }

    setDownloading(true);

    setTimeout(() => {
      setDownloading(false);
      setDownloaded(true);
      setTimeout(() => setDownloaded(false), 2400);
    }, 600);
  };

  return (
    <a
      href={catalogUrl}
      download
      onClick={handleDownload}
      title={`Download ${catalogTitle}`}
      className={`group inline-flex items-center gap-2 px-3.5 py-1.5 rounded-xl text-xs font-semibold select-none cursor-pointer border border-[#d6e8fa] bg-[#f0f7fd] hover:bg-[#e4f1fc] text-[#1a56b0] hover:text-[#0d2b4e] hover:border-[#bcdbf7] transition-all duration-200 shadow-xs ${className}`}
    >
      {/* Animated Download Icon (continuous subtle bounce/nudge on hover, animate-bounce while downloading) */}
      <span className="relative flex items-center justify-center shrink-0">
        {downloaded ? (
          <Check className="w-3.5 h-3.5 text-emerald-600 transition-transform duration-200 scale-110" />
        ) : (
          <Download
            className={`w-3.5 h-3.5 text-[#1a56b0] transition-colors duration-200 ${
              downloading
                ? "animate-bounce"
                : "group-hover:animate-bounce"
            }`}
          />
        )}
      </span>

      {/* Label */}
      <span className="font-semibold tracking-tight whitespace-nowrap">
        {downloaded ? "Catalog Downloaded!" : "Download Catalog"}
      </span>

      {/* Minimal PDF badge */}
      <span className="text-[10px] font-bold text-[#1a56b0]/70 group-hover:text-[#1a56b0] px-1.5 py-0.5 rounded-md bg-white/80 border border-[#d6e8fa] transition-colors">
        PDF
      </span>
    </a>
  );
}
