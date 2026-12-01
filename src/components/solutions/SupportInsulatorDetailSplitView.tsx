"use client";

import React from "react";
import Image from "next/image";
import { CheckCircle2, FileText, X, Layers } from "lucide-react";

const INSULATOR_SPECS = [
  { parameter: "Material", value: "Glass-reinforced Thermoset Polyester (flame-retardant & track-resistant)" },
  { parameter: "Thread & Inserts", value: "Metric (M4–M16) & UNC Threads; Male-Female & Male-Male inserts" },
  { parameter: "Height Range (H)", value: "20 mm to 76 mm (AF: 18–55 mm, ØR: 14–42 mm, TL: 5–22 mm)" },
  { parameter: "Nominal Voltage (AC/DC)", value: "800 / 1100 V up to 3000 / 4200 V (model-dependent)" },
  { parameter: "Operating Temperature", value: "-40°C to +130°C" },
  { parameter: "Glow Wire & Flammability", value: "Glow Wire Test 960°C • Self-Extinguishing UL 94 V-0" },
  { parameter: "UL Recognition", value: "UL Material E249670 • UL Product E314972" },
  { parameter: "Properties & Tolerance", value: "Non-Hygroscopic, Halogen-Free • DIN Standard 2768" },
];

const INSULATOR_FEATURES = [
  "Moulded from track-resistant glass-reinforced Thermoset Polyester",
  "UL 94 V-0 self-extinguishing, 960°C Glow Wire tested & Halogen-Free",
  "Non-hygroscopic body ideal for high-voltage and humid switchboards",
  "Full range from compact H420 (20 mm) to heavy-duty H1276E (76 mm)",
];

const INSULATOR_APPLICATIONS = [
  "Busbar Support",
  "PCC & MCC Panels",
  "Distribution Switchboards",
  "High-Voltage Isolation",
  "Solar Combiner Boxes",
  "Industrial Enclosures",
];

export function SupportInsulatorDetailSplitView({
  onViewCatalog,
  onRequestQuote,
  onClose,
}: {
  catalogUrl?: string;
  onViewCatalog?: () => void;
  onRequestQuote?: () => void;
  onClose?: () => void;
}) {
  return (
    <div className="w-full max-w-2xl mx-auto">
      <div className="flex flex-col bg-white rounded-3xl border border-[#d6e8fa] shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="px-5 py-3.5 bg-gradient-to-b from-[#f8fbfe] to-white border-b border-[#e2edf8] flex items-center justify-between gap-3 shrink-0">
          <div>
            <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#1a56b0] bg-[#eaf3fc] px-2 py-0.5 rounded-full border border-[#bcdbf7]">
              Technical Summary
            </span>
            <h3 className="text-sm sm:text-base font-bold font-heading text-[#0d2b4e] mt-0.5">
              Support Insulators (Hexagonal)
            </h3>
          </div>
          <div className="flex items-center gap-2">
            {onViewCatalog && (
              <button
                onClick={onViewCatalog}
                title="View PDF Catalog"
                aria-label="View PDF Catalog"
                className="animate-catalog-bounce inline-flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-extrabold tracking-wide text-white bg-gradient-to-r from-[#1a56b0] to-[#0d2b4e] hover:from-[#154690] hover:to-[#091e38] shadow-md shadow-[#1a56b0]/30 transition-all cursor-pointer active:scale-95 shrink-0"
              >
                <FileText className="w-3 h-3 text-white" />
                <span>PDF</span>
              </button>
            )}
            <div className="w-7 h-7 rounded-lg bg-[#f0f7fd] border border-[#d6e8fa] flex items-center justify-center shrink-0 text-[#1a56b0]">
              <Layers className="w-3.5 h-3.5 text-[#1a56b0]" />
            </div>
            {onClose && (
              <button
                onClick={onClose}
                className="p-1 rounded-lg text-slate-400 hover:text-slate-600 hover:bg-slate-100 transition-colors cursor-pointer"
                aria-label="Close"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>
        </div>

        {/* Scrollable Content */}
        <div className="p-5 overflow-y-auto max-h-[75vh] space-y-5">
          {/* Product Overview */}
          <div>
            <h4 className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400 mb-2">
              Product Overview
            </h4>
            <div className="flex flex-col sm:flex-row items-center gap-4 bg-[#f8fbfe] p-3.5 rounded-2xl border border-[#e2edf8]">
              <div className="w-24 h-24 sm:w-28 sm:h-28 shrink-0 bg-white rounded-xl border border-[#d6e8fa] p-2 flex items-center justify-center shadow-2xs overflow-hidden">
                <Image src="/media/support_insulators.png" alt="Support Insulator" width={104} height={104} className="object-contain w-full h-full" />
              </div>
              <p className="text-xs sm:text-[13px] text-slate-600 leading-relaxed bg-[#f8fbfe] -[#e2edf8] flex-1">
              FLUX Hexagonal Standoff Insulators are available in Metric and UNC threads across multiple heights and Male-Female / Male-Male insert combinations. Moulded from flame-retardant, track-resistant glass-reinforced Thermoset Polyester compound, they are UL recognized (E249670 / E314972) for reliable current-carrying busbar isolation.
            </p>
            </div>
          </div>

          {/* Key Specifications Table */}
          <div>
            <div className="flex items-center justify-between mb-2">
              <h4 className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400">
                Key Specifications
              </h4>
              <span className="text-[10px] font-semibold text-[#1a56b0] bg-[#eaf3fc] px-2 py-0.5 rounded-md">
                Datasheet Reference
              </span>
            </div>

            <div className="border border-[#e2edf8] rounded-2xl overflow-hidden bg-white shadow-2xs">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-[#f4f8fc] border-b border-[#e2edf8] text-[#0d2b4e]">
                    <th className="py-2.5 px-3.5 font-bold w-1/3">Parameter</th>
                    <th className="py-2.5 px-3.5 font-bold">Specification</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#eff5fb] text-slate-600">
                  {INSULATOR_SPECS.map((spec) => (
                    <tr key={spec.parameter} className="hover:bg-[#fafcff] transition-colors">
                      <td className="py-2 px-3.5 font-semibold text-[#0d2b4e]">
                        {spec.parameter}
                      </td>
                      <td className="py-2 px-3.5">{spec.value}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Features & Applications Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="bg-[#f8fbfe] p-4 rounded-2xl border border-[#e2edf8]">
              <h4 className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400 mb-2.5">
                Features &amp; Engineering
              </h4>
              <ul className="space-y-2">
                {INSULATOR_FEATURES.map((feat, idx) => (
                  <li key={idx} className="flex items-start gap-2 text-xs text-slate-600">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0 mt-0.5" />
                    <span>{feat}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="bg-[#f8fbfe] p-4 rounded-2xl border border-[#e2edf8]">
              <h4 className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400 mb-2.5">
                Primary Applications
              </h4>
              <div className="flex flex-wrap gap-1.5">
                {INSULATOR_APPLICATIONS.map((app, idx) => (
                  <span
                    key={idx}
                    className="inline-flex items-center px-2.5 py-1 rounded-lg text-[11px] font-semibold bg-white text-[#0d2b4e] border border-[#d6e8fa] shadow-2xs"
                  >
                    {app}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Footer */}
        <div className="px-5 py-3 bg-[#f8fbfe] border-t border-[#e2edf8] flex items-center justify-end gap-3 shrink-0">
          <div className="flex items-center gap-2 ml-auto">
            {onClose && (
              <button
                onClick={onClose}
                className="hidden sm:inline-flex px-3 py-1.5 rounded-xl text-xs font-semibold text-slate-600 hover:bg-slate-200/60 transition-colors cursor-pointer"
              >
                Close
              </button>
            )}
            {onRequestQuote && (
              <button
                onClick={onRequestQuote}
                className="px-4 py-1.5 rounded-xl text-xs font-bold text-white bg-[#1a56b0] hover:bg-[#154690] shadow-sm transition-all cursor-pointer active:scale-95"
              >
                Request Quote
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

