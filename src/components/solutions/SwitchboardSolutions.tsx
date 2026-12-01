"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import Image from "next/image";
import { Button } from "@/components/ui/Button";
import { Modal } from "@/components/ui/Modal";
import {
  SWITCHBOARD_GROUPS,
  SwitchboardGroup,
  SwitchboardProduct,
} from "@/lib/data/switchboard";
import {
  Wrench,
  Cable,
  Gauge,
  Zap,
  FileSpreadsheet,
  ArrowRight,
  ShieldCheck,
  ArrowLeft,
  Lightbulb,
  Cpu,
  Sliders,
  CheckCircle2,
  ChevronRight,
  X,
  Download,
  FileText,
} from "lucide-react";
import { trackBOMStart } from "@/lib/analytics";
import { CableTiesDetailSplitView } from "@/components/solutions/CableTiesDetailSplitView";
import { DistributionBoxesDetailSplitView } from "@/components/solutions/DistributionBoxesDetailSplitView";
import { JunctionBoxesDetailSplitView } from "@/components/solutions/JunctionBoxesDetailSplitView";
import { LugsTerminalsDetailSplitView } from "@/components/solutions/LugsTerminalsDetailSplitView";
import { SocketBoxDetailSplitView } from "@/components/solutions/SocketBoxDetailSplitView";
import { AirVentsDetailSplitView } from "@/components/solutions/AirVentsDetailSplitView";
import { FlexibleConduitDetailSplitView } from "@/components/solutions/FlexibleConduitDetailSplitView";
import { SupportInsulatorDetailSplitView } from "@/components/solutions/SupportInsulatorDetailSplitView";
import { BOMUploadForm } from "@/components/forms/BOMUploadForm";
import PDFCanvasViewer from "@/components/ui/PDFCanvasViewer";

interface SwitchboardSolutionsProps {
  onRequestQuote: (groupTitle?: string) => void;
  showBreadcrumb?: boolean;
}

export function SwitchboardSolutions({
  onRequestQuote,
  showBreadcrumb = true,
}: SwitchboardSolutionsProps) {
  const [selectedGroup, setSelectedGroup] = useState<SwitchboardGroup | null>(null);
  const [selectedProduct, setSelectedProduct] = useState<SwitchboardProduct | null>(null);
  const [highlightedProductId, setHighlightedProductId] = useState<string | null>(null);

  useEffect(() => {
    const applyDeepLink = (groupId: string | null, itemId: string | null) => {
      if (!groupId) return;
      const grp = SWITCHBOARD_GROUPS.find((g) => g.id === groupId);
      if (!grp) return;
      setSelectedGroup(grp);
      setHighlightedProductId(itemId);
      if (itemId) {
        const prod = grp.products.find((p) => p.id === itemId);
        if (prod) {
          const name = prod.name.toLowerCase();
          const hasSpecs =
            prod.id === "wire-1" ||
            prod.id === "wire-4" ||
            prod.id === "wire-6" ||
            name.includes("cable tie") ||
            name.includes("lugs") ||
            name.includes("terminals") ||
            name.includes("insulator") ||
            name.includes("distribution") ||
            name.includes("junction") ||
            name.includes("socket") ||
            name.includes("air vent") ||
            name.includes("conduit");
          if (hasSpecs) {
            setSelectedProduct(prod);
          }
        }
      }
    };

    const params = new URLSearchParams(window.location.search);
    applyDeepLink(params.get("group"), params.get("item"));

    const onSelect = (e: Event) => {
      const detail = (e as CustomEvent<{ group?: string; item?: string }>).detail;
      if (detail?.group) applyDeepLink(detail.group, detail.item || null);
    };
    window.addEventListener("flux-select-solution", onSelect);
    return () => window.removeEventListener("flux-select-solution", onSelect);
  }, []);
  const [activeCatalog, setActiveCatalog] = useState<{
    url: string;
    fileName: string;
    title: string;
  } | null>(null);
  const [isCatalogBOMOpen, setIsCatalogBOMOpen] = useState(false);

  const getGroupIcon = (letter: string) => {
    switch (letter) {
      case "A":
        return <Wrench className="w-8 h-8 text-[#1a56b0]" />;
      case "B":
        return <Cable className="w-8 h-8 text-[#1a56b0]" />;
      case "C":
        return <Gauge className="w-8 h-8 text-[#1a56b0]" />;
      case "D":
        return <Zap className="w-8 h-8 text-[#1a56b0]" />;
      case "E":
        return <Lightbulb className="w-8 h-8 text-[#1a56b0]" />;
      case "F":
        return <Cpu className="w-8 h-8 text-[#1a56b0]" />;
      default:
        return <ShieldCheck className="w-8 h-8 text-[#1a56b0]" />;
    }
  };

  return (
    <section className="py-10 sm:py-16 bg-[#f4f7fa] relative overflow-hidden" id="switchboard-solutions">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">

        {/* Section Header */}
        <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 mb-8 sm:mb-10">
          <div>
            <h2 className="text-xl sm:text-2xl md:text-3xl font-bold font-heading text-[#0d2b4e] tracking-tight">
              Switchboard Solutions
            </h2>
            <p className="text-xs sm:text-sm text-slate-500 mt-1">
              Select any solution group to view all included components and request consolidated pricing.
            </p>
          </div>

          <div className="shrink-0">
            <Button
              variant="primary"
              size="sm"
              onClick={() => {
                onRequestQuote("Complete Switchboard Solutions");
                trackBOMStart();
              }}
              leftIcon={<FileSpreadsheet className="w-4 h-4" />}
            >
              Request Switchboard BOM Quotation
            </Button>
          </div>
        </div>

        {/* Desktop & Tablet: Gallery View */}
        <div className="hidden md:flex md:flex-wrap gap-4 sm:gap-6">
          {SWITCHBOARD_GROUPS.map((group: SwitchboardGroup) => {
            return (
              <button
                key={group.id}
                type="button"
                onClick={() => setSelectedGroup(group)}
                className="group relative bg-white rounded-2xl border border-[#d6e8fa] shadow-card hover:shadow-hover hover:-translate-y-1 hover:border-[#bcdbf7] transition-all duration-300 flex flex-col w-[220px] max-w-[240px] aspect-square shrink-0 overflow-hidden text-left cursor-pointer outline-none focus:ring-2 focus:ring-[#1a56b0]"
              >
                {/* Top accent highlight bar on hover */}
                <div className="absolute top-0 left-0 right-0 h-1 bg-[#1a56b0] opacity-0 group-hover:opacity-100 transition-opacity duration-300 z-10" />

                {/* 1. Large consistent image area at the top */}
                <div className="relative w-full flex-1 min-h-0 bg-[#f8fbfe] border-b border-[#eaf2fa] flex items-center justify-center p-3 overflow-hidden">
                  {/* Item count badge in image area */}
                  <div className="absolute top-2.5 right-2.5 z-10">
                    <span className="text-[10px] font-bold text-[#1a56b0] bg-white/95 backdrop-blur-xs border border-[#bcdbf7] px-2 py-0.5 rounded-full shadow-xs">
                      {group.products.length} Items
                    </span>
                  </div>

                  {group.image ? (
                    <div className="relative w-full h-full transition-transform duration-300 group-hover:scale-105">
                      <Image
                        src={group.image}
                        alt={group.title}
                        fill
                        sizes="(max-width: 640px) 100vw, (max-width: 1024px) 33vw, 240px"
                        className="object-contain object-center"
                      />
                    </div>
                  ) : (
                    <div className="w-full h-full flex flex-col items-center justify-center bg-gradient-to-b from-[#f8fbfe] to-[#edf4fc] transition-transform duration-300 group-hover:scale-105">
                      <div className="w-14 h-14 rounded-2xl bg-white/80 border border-[#d6e8fa] flex items-center justify-center shadow-xs">
                        {getGroupIcon(group.letter)}
                      </div>
                    </div>
                  )}
                </div>

                {/* 2. Solution Group name & Show Items button below image */}
                <div className="p-3 shrink-0 flex flex-col justify-between items-center text-center bg-white w-full gap-2">
                  <h3 className="text-xs sm:text-sm font-bold font-heading text-[#0d2b4e] group-hover:text-[#1a56b0] transition-colors leading-tight line-clamp-1">
                    {group.title}
                  </h3>

                  <div className="w-full pt-1.5 border-t border-slate-100 flex items-center justify-center">
                    <span className="inline-flex items-center gap-1.5 text-[11px] font-bold text-[#1a56b0] bg-[#f0f7fd] group-hover:bg-[#1a56b0] group-hover:text-white px-2.5 py-1 rounded-lg border border-[#d6e8fa] group-hover:border-[#1a56b0] transition-all duration-200 w-full justify-center">
                      <span>Show Items</span>
                      <ArrowRight className="w-3 h-3 group-hover:translate-x-0.5 transition-transform" />
                    </span>
                  </div>
                </div>
              </button>
            );
          })}
        </div>

        {/* Mobile View: List View */}
        <div className="space-y-3 md:hidden">
          {SWITCHBOARD_GROUPS.map((group: SwitchboardGroup) => {
            return (
              <button
                key={group.id}
                type="button"
                onClick={() => setSelectedGroup(group)}
                className="w-full text-left bg-white rounded-2xl p-3 border border-[#d6e8fa] shadow-card active:scale-[0.99] transition-all flex items-center justify-between gap-3 cursor-pointer outline-none focus:ring-2 focus:ring-[#1a56b0]"
              >
                <div className="flex items-center gap-3.5 min-w-0">
                  {/* Thumbnail */}
                  <div className="w-14 h-14 rounded-xl bg-[#f4f8fd] border border-[#d6e8fa] flex items-center justify-center shrink-0 overflow-hidden relative p-1">
                    {group.image ? (
                      <Image
                        src={group.image}
                        alt={group.title}
                        fill
                        sizes="56px"
                        className="object-contain"
                      />
                    ) : (
                      <div className="w-full h-full flex items-center justify-center text-[#1a56b0]">
                        {getGroupIcon(group.letter)}
                      </div>
                    )}
                  </div>

                  {/* Title & Items badge */}
                  <div className="min-w-0">
                    <div className="flex items-center gap-2 mb-0.5">
                      <span className="text-xs font-semibold text-slate-500">
                        {group.products.length} Items
                      </span>
                    </div>
                    <h3 className="text-sm font-bold font-heading text-[#0d2b4e] truncate">
                      {group.title}
                    </h3>
                  </div>
                </div>

                {/* Right Action */}
                <div className="flex items-center gap-1 text-xs font-bold text-[#1a56b0] shrink-0">
                  <span className="text-[11px]">Items</span>
                  <div className="w-7 h-7 rounded-full bg-[#f0f7fd] border border-[#d6e8fa] flex items-center justify-center">
                    <ChevronRight className="w-3.5 h-3.5" />
                  </div>
                </div>
              </button>
            );
          })}
        </div>
      </div>

      {/* Pop-up Modal View for Selected Group Products: Clean Header with Breadcrumb Navigation */}
      <Modal
        isOpen={!!selectedGroup}
        onClose={() => setSelectedGroup(null)}
        title={selectedGroup ? selectedGroup.title : "Solution Group Products"}
        maxWidth="xl"
        hideCloseButton={true}
        customHeader={
          selectedGroup ? (
            <div className="px-5 py-4 pr-12 flex items-center justify-between gap-2">
              {/* Breadcrumb Navigation on top of popup */}
              <div className="flex items-center gap-1.5 sm:gap-2 text-xs sm:text-sm text-slate-500 font-medium min-w-0 flex-wrap sm:flex-nowrap">
                <button
                  type="button"
                  onClick={() => setSelectedGroup(null)}
                  className="inline-flex items-center gap-1 text-slate-600 hover:text-[#1a56b0] transition-colors py-1 px-1.5 rounded-lg hover:bg-[#f0f7fd] shrink-0"
                >
                  <ArrowLeft className="w-3.5 h-3.5" />
                  <span>Solutions</span>
                </button>
                <span className="text-slate-300">/</span>
                <span className="text-[#0d2b4e] font-bold px-2 py-0.5 sm:px-2.5 sm:py-1 bg-white border border-[#d6e8fa] rounded-lg shadow-xs truncate max-w-[170px] sm:max-w-none">
                  {selectedGroup.title}
                </span>
              </div>
            </div>
          ) : undefined
        }
      >
        {selectedGroup && (
          <div className="space-y-6">
            {/* Products Gallery Grid: Squircle on top, Product name below */}
            <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-3.5 max-h-[60vh] overflow-y-auto p-1">
              {selectedGroup.products.map((product: SwitchboardProduct) => {
                const hasDetails =
                  product.id === "wire-1" ||
                  product.id === "wire-4" ||
                  product.id === "wire-6" ||
                  product.name.toLowerCase().includes("cable tie") ||
                  product.name.toLowerCase().includes("lugs") ||
                  product.name.toLowerCase().includes("terminals") ||
                  product.name.toLowerCase().includes("insulator") ||
                  product.name.toLowerCase().includes("distribution") ||
                  product.name.toLowerCase().includes("junction") ||
                  product.name.toLowerCase().includes("socket") ||
                  product.name.toLowerCase().includes("air vent") ||
                  product.name.toLowerCase().includes("conduit");

                return (
                  <button
                    key={product.id}
                    type="button"
                    onClick={() => {
                      if (hasDetails) {
                        setSelectedProduct(product);
                      }
                    }}
                    className={`bg-white hover:bg-[#f8fbfe] transition-all duration-200 rounded-2xl p-3.5 border border-[#d6e8fa] hover:border-[#bcdbf7] hover:shadow-hover flex flex-col items-center justify-between text-center gap-2.5 shadow-xs group outline-none focus:ring-2 focus:ring-[#1a56b0] ${
                      highlightedProductId === product.id
                        ? "ring-2 ring-[#1a56b0] bg-[#eaf3fc] border-[#1a56b0]"
                        : hasDetails
                        ? "cursor-pointer ring-1 ring-[#1a56b0]/20 hover:ring-[#1a56b0]"
                        : ""
                    }`}
                  >
                    {/* Top Image / Icon */}
                    <div className="w-14 h-14 sm:w-16 sm:h-16 flex items-center justify-center shrink-0 overflow-hidden relative transition-transform duration-200 group-hover:scale-105">
                      {product.image ? (
                        <Image
                          src={product.image}
                          alt={product.name}
                          fill
                          sizes="64px"
                          className="object-contain"
                        />
                      ) : (
                        <div className="w-full h-full flex items-center justify-center text-[#1a56b0]">
                          <ShieldCheck className="w-8 h-8 text-[#1a56b0]" />
                        </div>
                      )}
                    </div>

                    {/* Product Name Centered Below */}
                    <div className="w-full">
                      <span className="text-xs sm:text-sm font-bold text-[#0d2b4e] group-hover:text-[#1a56b0] transition-colors block leading-tight line-clamp-2">
                        {product.name}
                      </span>
                      {hasDetails && (
                        <span className="mt-1 inline-flex items-center gap-1 text-[10px] font-semibold text-[#1a56b0] bg-[#eaf3fc] px-1.5 py-0.5 rounded">
                          View Specs
                        </span>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>

            {/* Bottom Modal Actions */}
            <div className="pt-4 border-t border-slate-100 flex items-center justify-end gap-2">
              <Button
                variant="outline"
                size="sm"
                onClick={() => setSelectedGroup(null)}
              >
                Close
              </Button>
              <Button
                variant="primary"
                size="sm"
                onClick={() => {
                  const title = selectedGroup.title;
                  setSelectedGroup(null);
                  onRequestQuote(`Switchboard Solutions — ${title}`);
                  trackBOMStart();
                }}
                rightIcon={<ArrowRight className="w-4 h-4" />}
              >
                Quote Here
              </Button>
            </div>
          </div>
        )}
      </Modal>

      {/* ========================================================= */}
      {/* CABLE TIES TECHNICAL SUMMARY MODAL                       */}
      {/* ========================================================= */}
      <Modal
        isOpen={
          !!selectedProduct &&
          (selectedProduct.id === "wire-1" ||
            selectedProduct.name.toLowerCase().includes("cable tie"))
        }
        onClose={() => setSelectedProduct(null)}
        title="Cable Ties & Wiring Accessories"
        maxWidth="lg"
        transparentVariant={true}
        hideCloseButton={true}
      >
        <div className="w-full">
          <CableTiesDetailSplitView
            catalogUrl="/catalog/cableties_catalog_flux.pdf"
            onClose={() => setSelectedProduct(null)}
            onRequestQuote={() => {
              setSelectedProduct(null);
              setSelectedGroup(null);
              onRequestQuote("Cable Ties & Wiring Accessories");
              trackBOMStart();
            }}
            onViewCatalog={() => {
              setActiveCatalog({
                url: "/catalog/cableties_catalog_flux.pdf",
                fileName: "cableties_catalog_flux.pdf",
                title: "Cable Ties & Wiring Accessories Catalog",
              });
            }}
          />
        </div>
      </Modal>

      {/* ========================================================= */}
      {/* SUPPORT INSULATOR TECHNICAL SUMMARY MODAL                */}
      {/* ========================================================= */}
      <Modal
        isOpen={
          !!selectedProduct &&
          (selectedProduct.id === "wire-6" ||
            selectedProduct.name.toLowerCase().includes("insulator"))
        }
        onClose={() => setSelectedProduct(null)}
        title="Support Insulators (Hexagonal)"
        maxWidth="lg"
        transparentVariant={true}
        hideCloseButton={true}
      >
        <div className="w-full">
          <SupportInsulatorDetailSplitView
            catalogUrl="/catalog/Hexagonal_insulator_flux_261129_080954.pdf"
            onClose={() => setSelectedProduct(null)}
            onRequestQuote={() => {
              setSelectedProduct(null);
              setSelectedGroup(null);
              onRequestQuote("Support Insulators (Hexagonal)");
              trackBOMStart();
            }}
            onViewCatalog={() => {
              setActiveCatalog({
                url: "/catalog/Hexagonal_insulator_flux_261129_080954.pdf",
                fileName: "Hexagonal_insulator_flux_261129_080954.pdf",
                title: "Hexagonal Support Insulators Catalog",
              });
            }}
          />
        </div>
      </Modal>

      {/* ========================================================= */}
      {/* FLEXIBLE CONDUIT TECHNICAL SUMMARY MODAL                 */}
      {/* ========================================================= */}
      <Modal
        isOpen={
          !!selectedProduct &&
          (selectedProduct.id === "wire-7" ||
            selectedProduct.name.toLowerCase().includes("conduit"))
        }
        onClose={() => setSelectedProduct(null)}
        title="Flexible Conduit"
        maxWidth="lg"
        transparentVariant={true}
        hideCloseButton={true}
      >
        <div className="w-full">
          <FlexibleConduitDetailSplitView
            catalogUrl="/catalog/flexibleconduit_catalog_flux.pdf"
            onClose={() => setSelectedProduct(null)}
            onRequestQuote={() => {
              setSelectedProduct(null);
              setSelectedGroup(null);
              onRequestQuote("Flexible Conduit");
              trackBOMStart();
            }}
            onViewCatalog={() => {
              setActiveCatalog({
                url: "/catalog/flexibleconduit_catalog_flux.pdf",
                fileName: "flexibleconduit_catalog_flux.pdf",
                title: "Flexible Conduit Catalog",
              });
            }}
          />
        </div>
      </Modal>

      {/* ========================================================= */}
      {/* AIR VENTS TECHNICAL SUMMARY MODAL                        */}
      {/* ========================================================= */}
      <Modal
        isOpen={
          !!selectedProduct &&
          (selectedProduct.id === "temp-3" ||
            selectedProduct.name.toLowerCase().includes("air vent"))
        }
        onClose={() => setSelectedProduct(null)}
        title="Air Vents & Ventilation Filters"
        maxWidth="lg"
        transparentVariant={true}
        hideCloseButton={true}
      >
        <div className="w-full">
          <AirVentsDetailSplitView
            catalogUrl="/catalog/Airvents_Flux_Catalog.pdf"
            onClose={() => setSelectedProduct(null)}
            onRequestQuote={() => {
              setSelectedProduct(null);
              setSelectedGroup(null);
              onRequestQuote("Air Vents & Ventilation Filters");
              trackBOMStart();
            }}
            onViewCatalog={() => {
              setActiveCatalog({
                url: "/catalog/Airvents_Flux_Catalog.pdf",
                fileName: "Airvents_Flux_Catalog.pdf",
                title: "Air Vents & Ventilation Filters Catalog",
              });
            }}
          />
        </div>
      </Modal>

      {/* ========================================================= */}
      {/* SOCKET BOX TECHNICAL SUMMARY MODAL                       */}
      {/* ========================================================= */}
      <Modal
        isOpen={
          !!selectedProduct &&
          (selectedProduct.id === "solar-1" ||
            selectedProduct.name.toLowerCase().includes("socket"))
        }
        onClose={() => setSelectedProduct(null)}
        title="Socket Box"
        maxWidth="lg"
        transparentVariant={true}
        hideCloseButton={true}
      >
        <div className="w-full">
          <SocketBoxDetailSplitView
            catalogUrl="/catalog/socketbox_flux_catalog.pdf"
            onClose={() => setSelectedProduct(null)}
            onRequestQuote={() => {
              setSelectedProduct(null);
              setSelectedGroup(null);
              onRequestQuote("Socket Box / Socket Board");
              trackBOMStart();
            }}
            onViewCatalog={() => {
              setActiveCatalog({
                url: "/catalog/socketbox_flux_catalog.pdf",
                fileName: "socketbox_flux_catalog.pdf",
                title: "Socket Box Catalog",
              });
            }}
          />
        </div>
      </Modal>

      {/* ========================================================= */}
      {/* DISTRIBUTION BOXES TECHNICAL SUMMARY MODAL               */}
      {/* ========================================================= */}
      <Modal
        isOpen={
          !!selectedProduct &&
          (selectedProduct.id === "solar-2" ||
            selectedProduct.name.toLowerCase().includes("distribution"))
        }
        onClose={() => setSelectedProduct(null)}
        title="ABS/PC Distribution Boxes"
        maxWidth="lg"
        transparentVariant={true}
        hideCloseButton={true}
      >
        <div className="w-full">
          <DistributionBoxesDetailSplitView
            catalogUrl="/catalog/Distributionbox_catalog_flux.pdf"
            onClose={() => setSelectedProduct(null)}
            onRequestQuote={() => {
              setSelectedProduct(null);
              setSelectedGroup(null);
              onRequestQuote("ABS/PC Distribution Boxes");
              trackBOMStart();
            }}
            onViewCatalog={() => {
              setActiveCatalog({
                url: "/catalog/Distributionbox_catalog_flux.pdf",
                fileName: "Distributionbox_catalog_flux.pdf",
                title: "Distribution Boxes Catalog",
              });
            }}
          />
        </div>
      </Modal>

      {/* ========================================================= */}
      {/* JUNCTION BOXES TECHNICAL SUMMARY MODAL                   */}
      {/* ========================================================= */}
      <Modal
        isOpen={
          !!selectedProduct &&
          (selectedProduct.id === "solar-3" ||
            selectedProduct.name.toLowerCase().includes("junction"))
        }
        onClose={() => setSelectedProduct(null)}
        title="Junction Boxes"
        maxWidth="lg"
        transparentVariant={true}
        hideCloseButton={true}
      >
        <div className="w-full">
          <JunctionBoxesDetailSplitView
            catalogUrl="/catalog/Junctionbox_catalog_flux.pdf"
            onClose={() => setSelectedProduct(null)}
            onRequestQuote={() => {
              setSelectedProduct(null);
              setSelectedGroup(null);
              onRequestQuote("Junction Boxes");
              trackBOMStart();
            }}
            onViewCatalog={() => {
              setActiveCatalog({
                url: "/catalog/Junctionbox_catalog_flux.pdf",
                fileName: "Junctionbox_catalog_flux.pdf",
                title: "Junction Boxes Catalog",
              });
            }}
          />
        </div>
      </Modal>

      {/* ========================================================= */}
      {/* LUGS & TERMINALS TECHNICAL SUMMARY MODAL                 */}
      {/* ========================================================= */}
      <Modal
        isOpen={
          !!selectedProduct &&
          (selectedProduct.id === "wire-4" ||
            selectedProduct.name.toLowerCase().includes("lugs") ||
            selectedProduct.name.toLowerCase().includes("terminals"))
        }
        onClose={() => setSelectedProduct(null)}
        title="Lugs & Terminals"
        maxWidth="lg"
        transparentVariant={true}
        hideCloseButton={true}
      >
        <div className="w-full">
          <LugsTerminalsDetailSplitView
            catalogUrl="/catalog/flux_catalog_lugs&terminals.pdf"
            onClose={() => setSelectedProduct(null)}
            onRequestQuote={() => {
              setSelectedProduct(null);
              setSelectedGroup(null);
              onRequestQuote("Lugs & Terminals");
              trackBOMStart();
            }}
            onViewCatalog={() => {
              setActiveCatalog({
                url: "/catalog/flux_catalog_lugs&terminals.pdf",
                fileName: "flux_catalog_lugs&terminals.pdf",
                title: "Lugs & Terminals Catalog",
              });
            }}
          />
        </div>
      </Modal>

      {/* ========================================================= */}
      {/* FULL-SCREEN INTERACTIVE CATALOG VIEWER POPUP             */}
      {/* ========================================================= */}
      <Modal
        isOpen={!!activeCatalog}
        onClose={() => setActiveCatalog(null)}
        title={activeCatalog ? activeCatalog.title : "Technical Catalog Viewer"}
        maxWidth="5xl"
        transparentVariant={true}
        hideCloseButton={true}
      >
        <div className="w-full bg-white rounded-3xl border border-[#d6e8fa] shadow-2xl overflow-hidden flex flex-col h-[85vh]">
          {/* Top Header: Bar with Download Catalog button & Close */}
          <div className="px-4 sm:px-6 py-3 bg-gradient-to-r from-[#0d2b4e] to-[#1a56b0] text-white flex items-center justify-between gap-3 shrink-0">
            <div className="flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-cyan-400 animate-pulse" />
              <span className="text-xs sm:text-sm font-bold tracking-wide text-white">
                Catalog Preview
              </span>
            </div>

            <div className="flex items-center gap-2 shrink-0">
              <button
                type="button"
                onClick={() => setIsCatalogBOMOpen(true)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 sm:px-3.5 sm:py-2 rounded-xl text-xs font-bold bg-white text-[#1a56b0] hover:bg-slate-100 transition-all shadow-xs cursor-pointer active:scale-95 group"
                title={`Download ${activeCatalog?.title || "Catalog"}`}
              >
                <Download className="w-3.5 h-3.5 text-[#1a56b0] transition-transform group-hover:-translate-y-0.5" />
                <span>Download Catalog</span>
              </button>

              <button
                type="button"
                onClick={() => setActiveCatalog(null)}
                className="p-1.5 sm:p-2 rounded-xl bg-white/10 hover:bg-white/20 text-white transition-colors cursor-pointer"
                aria-label="Close Viewer"
                title="Close Viewer"
              >
                <X className="w-4 h-4 sm:w-5 sm:h-5" />
              </button>
            </div>
          </div>

          {/* Embedded Interactive PDF Viewer */}
          <div className="relative flex-1 w-full bg-slate-900 overflow-hidden min-h-[420px]">
            {activeCatalog && (
              <PDFCanvasViewer
                key={activeCatalog.url}
                url={activeCatalog.url}
                title={activeCatalog.title}
              />
            )}
          </div>

          {/* Clean Protected Footer Bar */}
          <div className="px-4 py-2 bg-[#f8fbfe] border-t border-slate-200/80 flex items-center justify-between text-xs text-slate-500 shrink-0">
            <span className="flex items-center gap-2 font-medium text-slate-700">
              <FileText className="w-3.5 h-3.5 text-[#1a56b0]" />
              <span>{activeCatalog?.fileName}</span>
            </span>
          </div>
        </div>
      </Modal>

      {/* ========================================================= */}
      {/* CATALOG DOWNLOAD BOM POPUP MODAL (NO FILE ATTACH FIELD)  */}
      {/* ========================================================= */}
      <Modal
        isOpen={isCatalogBOMOpen}
        onClose={() => setIsCatalogBOMOpen(false)}
        title="Download Technical Catalog"
        subtitle={
          activeCatalog
            ? activeCatalog.title
            : "Direct Engineering Catalog Access"
        }
        maxWidth="lg"
      >
        <div className="space-y-3">
          <p className="text-xs text-slate-600 leading-relaxed">
            Please share your contact details to instantly access and download
            the high-resolution technical catalog.
          </p>
          <BOMUploadForm
            hideFileUpload={true}
            submitButtonText="Submit & Download Catalog"
            defaultProjectType={
              activeCatalog?.title || "Catalog Download Request"
            }
            onSuccess={() => {
              if (activeCatalog) {
                const link = document.createElement("a");
                link.href = activeCatalog.url;
                link.download = activeCatalog.fileName;
                document.body.appendChild(link);
                link.click();
                document.body.removeChild(link);
              }
              setIsCatalogBOMOpen(false);
            }}
          />
        </div>
      </Modal>
    </section>
  );
}

