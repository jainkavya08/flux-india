"use client";

import React, { useState } from "react";
import { FluxLogo } from "@/components/ui/FluxLogo";
import { WaveMotif } from "@/components/ui/WaveMotif";
import { Modal } from "@/components/ui/Modal";
import { BOMUploadForm } from "@/components/forms/BOMUploadForm";

export function Hero() {
  const [isBOMModalOpen, setIsBOMModalOpen] = useState(false);

  return (
    <section className="relative overflow-hidden bg-white pt-12 sm:pt-16 pb-8 sm:pb-12 border-b border-slate-200/60 bg-grid-subtle">
      {/* Decorative Brand Arc / Wave Line Motif in Top-Right Corner */}
      <WaveMotif className="w-[380px] sm:w-[500px] lg:w-[640px]" />

      {/* Subtle bottom-left energy gradient */}
      <div className="pointer-events-none absolute -bottom-20 -left-20 w-80 h-80 rounded-full bg-blue-100/50 blur-3xl -z-0" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10 text-center">


        {/* Centered FLUX Logo + Wordmark */}
        <div className="flex flex-col items-center justify-center my-2 sm:my-4">
          <FluxLogo size="xl" showTagline={false} showIndiaBadge={true} className="my-2" />



          <h1 className="mt-4 text-3xl sm:text-5xl lg:text-6xl font-extrabold font-heading text-[#0d2b4e] tracking-tight max-w-4xl mx-auto leading-[1.15]">
            One Partner.{" "}
            <span className="text-[#1a56b0]">
              Infinite Solutions.
            </span>
          </h1>

          <p className="mt-5 text-base sm:text-lg text-slate-700 max-w-2xl mx-auto leading-relaxed">
            Consolidate your multi-vendor electrical and automation BOM. We source 100% genuine OEM components, provide deep technical review, and deliver solutions for all over the world.
          </p>
        </div>
      </div>

      {/* Modal for Quick BOM Submission */}
      <Modal
        isOpen={isBOMModalOpen}
        onClose={() => setIsBOMModalOpen(false)}
        title="Instant BOM Sourcing & Quotation"
        subtitle="Share your part list for multi-vendor consolidation and technical verification."
        maxWidth="lg"
      >
        <BOMUploadForm onSuccess={() => setIsBOMModalOpen(false)} />
      </Modal>
    </section>
  );
}
