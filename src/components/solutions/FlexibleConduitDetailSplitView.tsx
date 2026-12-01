"use client";

import React from "react";
import Image from "next/image";
import { FileText, Cable, Check, X } from "lucide-react";

const SPECIFICATIONS = [
  {
    parameter: "Material",
    specification: "Polyamide 6",
  },
  {
    parameter: "Colour",
    specification: "Black (RAL 9005) / Grey (RAL 7035)",
  },
  {
    parameter: "Temperature Range",
    specification:
      "Up to −40°C to +120°C continuous (catalogue variant-dependent)",
  },
  {
    parameter: "Flexural Strength",
    specification: "950 kg/cm²",
  },
  {
    parameter: "Flexural Modulus",
    specification: "26,000 kg/cm²",
  },
  {
    parameter: "Tensile Strength",
    specification: "700 kg/cm²",
  },
  {
    parameter: "Impact Strength",
    specification: "25 kg/cm²",
  },
  {
    parameter: "Compliance",
    specification: "CE and RoHS",
  },
];

const KEY_HIGHLIGHTS = [
  "High mechanical strength and outstanding flexibility for dynamic wire routing",
  "High resistance to oils, petrol, acids, alkalis, and seawater",
  "Flame-retardant and halogen-free Polyamide 6 formulation",
  "Protects sensitive cabling in panels, machinery, and automation systems",
];

const APPLICATIONS = [
  "Electrical Panels",
  "Industrial Automation",
  "Machinery Routing",
  "Solar PV Arrays",
  "Outdoor Inverter Routing",
  "Rail & Transport",
];

export function FlexibleConduitDetailSplitView({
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
      {/* Self-contained Technical Summary Window */}
      <div className="flex flex-col bg-white rounded-3xl border border-[#d6e8fa] shadow-2xl overflow-hidden">
        {/* Header */}
        <div className="px-5 py-3.5 bg-gradient-to-b from-[#f8fbfe] to-white border-b border-[#e2edf8] flex items-center justify-between gap-3 shrink-0">
          <div>
            <span className="text-[10px] font-extrabold uppercase tracking-wider text-[#1a56b0] bg-[#eaf3fc] px-2 py-0.5 rounded-full border border-[#bcdbf7]">
              Technical Summary
            </span>
            <h3 className="text-sm sm:text-base font-bold font-heading text-[#0d2b4e] mt-0.5">
              Flexible Conduit (Polyamide)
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
              <Cable className="w-3.5 h-3.5 text-[#1a56b0]" />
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

        {/* Content Body - Clean Technical Summary Layout */}
        <div className="p-4 sm:p-5 space-y-4 max-h-[68vh] overflow-y-auto">
          {/* Product Description */}
          <div>
            <h4 className="text-[10px] uppercase font-bold tracking-wider text-slate-400 mb-1">
              Product Overview
            </h4>
            <div className="flex flex-col sm:flex-row items-center gap-4 bg-[#f8fbfe] p-3.5 rounded-2xl border border-[#e2edf8]">
              <div className="w-24 h-24 sm:w-28 sm:h-28 shrink-0 bg-white rounded-xl border border-[#d6e8fa] p-2 flex items-center justify-center shadow-2xs overflow-hidden">
                <Image src="/media/flexible_conduits.png" alt="Flexible Conduit" width={104} height={104} className="object-contain w-full h-full" />
              </div>
              <p className="text-xs text-slate-700 leading-relaxed bg-[#f8fbfe] -[#e2edf8] flex-1">
              Polyamide Flexible Conduit is designed for reliable cable protection and organized wire routing in electrical panels, machinery, and industrial automation systems. Manufactured from Polyamide 6, it offers flexibility, mechanical strength, and resistance to oils, petrol, acids, alkalis, and seawater.
            </p>
            </div>
          </div>

          {/* Key Specifications Table */}
          <div>
            <div className="flex items-center justify-between mb-1.5">
              <h4 className="text-[10px] uppercase font-bold tracking-wider text-slate-400">
                Key Specifications
              </h4>
              <span className="text-[9px] text-[#1a56b0] bg-[#eaf3fc] px-1.5 py-0.2 rounded font-medium">
                Datasheet Reference
              </span>
            </div>
            <div className="rounded-xl border border-slate-200 overflow-hidden text-xs">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="bg-[#f1f6fc] text-[#0d2b4e] border-b border-slate-200 text-[11px]">
                    <th className="py-1.5 px-3 font-bold w-1/3">Parameter</th>
                    <th className="py-1.5 px-3 font-bold">Specification</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-[11px]">
                  {SPECIFICATIONS.map((spec, idx) => (
                    <tr
                      key={spec.parameter}
                      className={idx % 2 === 0 ? "bg-white" : "bg-[#fafcff]"}
                    >
                      <td className="py-1.5 px-3 font-semibold text-[#0d2b4e]">
                        {spec.parameter}
                      </td>
                      <td className="py-1.5 px-3 text-slate-600">
                        {spec.specification}
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Highlights & Applications Grid */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
            {/* Highlights */}
            <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100">
              <h5 className="text-[10px] uppercase font-bold tracking-wider text-slate-400 mb-2">
                Engineering Highlights
              </h5>
              <ul className="space-y-1.5">
                {KEY_HIGHLIGHTS.map((item) => (
                  <li
                    key={item}
                    className="flex items-start gap-1.5 text-[11px] text-slate-600 leading-tight"
                  >
                    <Check className="w-3.5 h-3.5 text-emerald-600 shrink-0 mt-0.5" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            {/* Applications */}
            <div className="p-2.5 rounded-xl bg-slate-50 border border-slate-100">
              <h5 className="text-[10px] uppercase font-bold tracking-wider text-slate-400 mb-2">
                Primary Applications
              </h5>
              <div className="flex flex-wrap gap-1.5">
                {APPLICATIONS.map((app) => (
                  <span
                    key={app}
                    className="inline-block text-[10px] font-medium text-slate-700 bg-white border border-slate-200 px-2 py-0.5 rounded-md shadow-2xs"
                  >
                    {app}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Footer with Actions */}
        <div className="px-5 py-3 bg-[#f8fbfe] border-t border-[#e2edf8] flex items-center justify-between gap-3 shrink-0">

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
