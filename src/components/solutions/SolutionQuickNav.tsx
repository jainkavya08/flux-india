"use client";

import React, { useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { SOLUTION_CATEGORIES, SolutionCategory } from "@/lib/data/solutions";
import {
  Boxes,
  Fan,
  Sun,
  Droplets,
  ShieldCheck,
  Cpu,
  Layers,
  Zap,
} from "lucide-react";

interface SolutionQuickNavProps {
  currentSlug: string;
}

export function SolutionQuickNav({ currentSlug }: SolutionQuickNavProps) {
  const [imageErrors, setImageErrors] = useState<Record<string, boolean>>({});

  const getCategoryFallbackIcon = (iconName: string) => {
    const iconClass = "w-4 h-4";
    switch (iconName) {
      case "Boxes":
        return <Boxes className={iconClass} />;
      case "Fan":
        return <Fan className={iconClass} />;
      case "Sun":
        return <Sun className={iconClass} />;
      case "Droplets":
        return <Droplets className={iconClass} />;
      case "Cpu":
        return <Cpu className={iconClass} />;
      case "Layers":
        return <Layers className={iconClass} />;
      case "Zap":
        return <Zap className={iconClass} />;
      default:
        return <ShieldCheck className={iconClass} />;
    }
  };

  // Normalize slug matching (handling optional singular redirects)
  const isMatch = (cat: SolutionCategory) => {
    return (
      cat.slug === currentSlug ||
      (currentSlug === "hvac-solution" && cat.slug === "hvac-solutions") ||
      (currentSlug === "solar-solution" && cat.slug === "solar-solutions") ||
      (currentSlug === "water-purification-solution" &&
        cat.slug === "water-purification-solutions")
    );
  };

  return (
    <div className="mb-6 sm:mb-8">
      {/* Mobile: 2x2 Grid so all 4 solutions are immediately visible & tap-friendly without scrolling */}
      <div className="sm:hidden">
        <div className="flex items-center justify-between mb-2">
          <span className="text-[11px] font-bold uppercase tracking-wider text-slate-500">
            Solutions
          </span>
          <span className="text-[10px] text-slate-400 font-medium">
            Tap to change
          </span>
        </div>
        <div className="grid grid-cols-2 gap-2">
          {SOLUTION_CATEGORIES.map((cat) => {
            const isActive = isMatch(cat);
            const hasImage = !!cat.image && !imageErrors[cat.id];

            return (
              <Link
                key={cat.id}
                href={cat.href}
                title={`Switch to ${cat.title}`}
                className={`group flex items-center gap-2 p-2 rounded-xl transition-all duration-200 text-left border ${
                  isActive
                    ? "bg-[#0d2b4e] text-white border-[#0d2b4e] shadow-sm ring-2 ring-[#0d2b4e]/20"
                    : "bg-white text-slate-700 border-slate-200 hover:border-[#1a56b0] hover:text-[#1a56b0] shadow-xs active:bg-slate-50"
                }`}
              >
                <div
                  className={`w-7 h-7 rounded-lg overflow-hidden shrink-0 flex items-center justify-center relative border ${
                    isActive
                      ? "bg-white/15 border-white/30 text-white"
                      : "bg-[#f4f7fa] border-slate-200 text-[#1a56b0]"
                  }`}
                >
                  {hasImage ? (
                    <Image
                      src={cat.image!}
                      alt={cat.title}
                      width={28}
                      height={28}
                      className="w-full h-full object-cover object-center"
                      onError={() =>
                        setImageErrors((prev) => ({ ...prev, [cat.id]: true }))
                      }
                    />
                  ) : (
                    getCategoryFallbackIcon(cat.iconName)
                  )}
                </div>

                <div className="min-w-0 flex-1">
                  <div className="text-[11px] font-bold leading-tight truncate">
                    {cat.title.replace(" Solutions", "")}
                  </div>
                  <div
                    className={`text-[9px] truncate font-medium ${
                      isActive ? "text-cyan-200" : "text-slate-400"
                    }`}
                  >
                    {isActive ? "Active" : "View"}
                  </div>
                </div>

                {isActive && (
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0 mr-1" />
                )}
              </Link>
            );
          })}
        </div>
      </div>

      {/* Tablet & Desktop: Clean pill row */}
      <div className="hidden sm:flex sm:items-center sm:gap-2 sm:flex-wrap">
        <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400 shrink-0 mr-2">
          Solutions:
        </span>
        {SOLUTION_CATEGORIES.map((cat) => {
          const isActive = isMatch(cat);
          const hasImage = !!cat.image && !imageErrors[cat.id];

          return (
            <Link
              key={cat.id}
              href={cat.href}
              title={`Switch to ${cat.title}`}
              className={`group flex items-center gap-2.5 px-3 py-1.5 rounded-full transition-all duration-200 text-xs font-semibold shrink-0 border ${
                isActive
                  ? "bg-[#0d2b4e] text-white border-[#0d2b4e] shadow-sm ring-2 ring-[#0d2b4e]/20"
                  : "bg-white text-slate-700 border-slate-200 hover:border-[#1a56b0] hover:text-[#1a56b0] hover:bg-slate-50/80 shadow-xs"
              }`}
            >
              {/* Circle Image Thumbnail / Fallback Icon */}
              <div
                className={`w-7 h-7 rounded-full overflow-hidden shrink-0 flex items-center justify-center relative transition-transform duration-200 group-hover:scale-105 border ${
                  isActive
                    ? "bg-white/15 border-white/30 text-white"
                    : "bg-[#f4f7fa] border-slate-200 group-hover:border-[#1a56b0]/30 text-[#1a56b0]"
                }`}
              >
                {hasImage ? (
                  <Image
                    src={cat.image!}
                    alt={cat.title}
                    width={28}
                    height={28}
                    className="w-full h-full object-cover object-center"
                    onError={() =>
                      setImageErrors((prev) => ({ ...prev, [cat.id]: true }))
                    }
                  />
                ) : (
                  getCategoryFallbackIcon(cat.iconName)
                )}
              </div>

              {/* Title */}
              <span className="whitespace-nowrap pr-0.5">{cat.title}</span>

              {/* Active Indicator dot */}
              {isActive && (
                <span className="w-1.5 h-1.5 rounded-full bg-emerald-400 shrink-0 mr-0.5" />
              )}
            </Link>
          );
        })}
      </div>
    </div>
  );
}
