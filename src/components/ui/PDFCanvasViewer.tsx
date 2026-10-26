"use client";

import React, { useEffect, useRef, useState } from "react";
import { ZoomIn, ZoomOut, RotateCcw } from "lucide-react";

interface PDFCanvasViewerProps {
  url: string;
  title?: string;
  className?: string;
}

// Ensure script is loaded once
let pdfjsScriptPromise: Promise<any> | null = null;
function loadPdfJsScript(): Promise<any> {
  if (typeof window === "undefined") return Promise.reject("SSR");
  if ((window as any).pdfjsLib) {
    return Promise.resolve((window as any).pdfjsLib);
  }
  if (!pdfjsScriptPromise) {
    pdfjsScriptPromise = new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = "/pdfjs/pdf.min.js";
      script.async = true;
      script.onload = () => {
        const lib = (window as any).pdfjsLib;
        if (lib) {
          lib.GlobalWorkerOptions.workerSrc = "/pdfjs/pdf.worker.min.js";
          resolve(lib);
        } else {
          reject(new Error("PDF.js library failed to initialize"));
        }
      };
      script.onerror = () => reject(new Error("Failed to load PDF script"));
      document.head.appendChild(script);
    });
  }
  return pdfjsScriptPromise;
}

interface PageCanvasProps {
  pdfDoc: any;
  pageNum: number;
  zoomScale: number;
  containerWidth: number;
}

function PageCanvas({ pdfDoc, pageNum, zoomScale, containerWidth }: PageCanvasProps) {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const renderTaskRef = useRef<any>(null);
  const [pageDimensions, setPageDimensions] = useState<{ width: number; height: number }>({
    width: 0,
    height: 0,
  });

  useEffect(() => {
    let isCancelled = false;

    async function renderPage() {
      try {
        if (renderTaskRef.current) {
          try {
            renderTaskRef.current.cancel();
          } catch {
            // ignore
          }
        }

        const page = await pdfDoc.getPage(pageNum);
        if (isCancelled || !canvasRef.current) return;

        const unscaledViewport = page.getViewport({ scale: 1.0 });
        
        // Calculate base target width according to container and zoom
        // On desktop, default zoom is 0.5 (50%), on mobile it fills width cleanly
        const availableWidth = Math.max(containerWidth - 32, 280);
        const baseScale = availableWidth / unscaledViewport.width;
        const finalScale = baseScale * zoomScale;

        const viewport = page.getViewport({ scale: finalScale });
        const canvas = canvasRef.current;
        const context = canvas.getContext("2d");

        if (!context) return;

        const dpr = Math.min(window.devicePixelRatio || 1, 2.0);
        canvas.width = Math.floor(viewport.width * dpr);
        canvas.height = Math.floor(viewport.height * dpr);
        canvas.style.width = `${Math.floor(viewport.width)}px`;
        canvas.style.height = `${Math.floor(viewport.height)}px`;

        setPageDimensions({
          width: Math.floor(viewport.width),
          height: Math.floor(viewport.height),
        });

        const renderContext = {
          canvasContext: context,
          viewport: viewport,
          transform: [dpr, 0, 0, dpr, 0, 0],
        };

        const renderTask = page.render(renderContext);
        renderTaskRef.current = renderTask;
        await renderTask.promise;
      } catch (err: any) {
        if (err?.name !== "RenderingCancelledException") {
          console.error(`Render error for page ${pageNum}:`, err);
        }
      }
    }

    renderPage();

    return () => {
      isCancelled = true;
      if (renderTaskRef.current) {
        try {
          renderTaskRef.current.cancel();
        } catch {
          // ignore
        }
      }
    };
  }, [pdfDoc, pageNum, zoomScale, containerWidth]);

  return (
    <div className="flex flex-col items-center my-3 relative">
      <canvas
        ref={canvasRef}
        className="shadow-2xl rounded-sm bg-white max-w-none transition-transform duration-150"
      />
      <span className="text-[10px] text-slate-400 mt-1 font-mono tracking-wider">
        Page {pageNum}
      </span>
    </div>
  );
}

export default function PDFCanvasViewer({
  url,
  title = "PDF Catalog",
  className = "",
}: PDFCanvasViewerProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  const [pdfDoc, setPdfDoc] = useState<any>(null);
  const [numPages, setNumPages] = useState<number>(0);
  // Default to 50% on desktop (>=768px), and 100% on mobile
  const [zoomScale, setZoomScale] = useState<number>(() => {
    if (typeof window !== "undefined" && window.innerWidth >= 768) {
      return 0.5;
    }
    return 1.0;
  });
  const [containerWidth, setContainerWidth] = useState<number>(800);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [loadError, setLoadError] = useState<string | null>(null);

  // Measure container width on mount and resize
  useEffect(() => {
    function updateWidth() {
      if (containerRef.current) {
        setContainerWidth(containerRef.current.clientWidth || window.innerWidth);
      }
    }
    updateWidth();
    window.addEventListener("resize", updateWidth);
    return () => window.removeEventListener("resize", updateWidth);
  }, []);

  // Set default 50% zoom on desktop
  useEffect(() => {
    if (typeof window !== "undefined") {
      const isDesktop = window.innerWidth >= 768;
      setZoomScale(isDesktop ? 0.5 : 1.0);
    }
  }, [url]);

  // Load PDF Document via PDF.js v3
  useEffect(() => {
    let isCancelled = false;
    setIsLoading(true);
    setLoadError(null);

    async function loadPdf() {
      try {
        const pdfjsLib = await loadPdfJsScript();

        const loadingTask = pdfjsLib.getDocument({
          url,
          cMapUrl: "https://unpkg.com/pdfjs-dist@3.11.174/cmaps/",
          cMapPacked: true,
        });

        const loadedDoc = await loadingTask.promise;
        if (!isCancelled) {
          setPdfDoc(loadedDoc);
          setNumPages(loadedDoc.numPages);
          setIsLoading(false);
        }
      } catch (err: any) {
        console.error("Error loading PDF document:", err);
        if (!isCancelled) {
          setLoadError("Could not load the catalog viewer. Please try again.");
          setIsLoading(false);
        }
      }
    }

    loadPdf();

    return () => {
      isCancelled = true;
    };
  }, [url]);

  const handleZoomIn = () => {
    setZoomScale((prev) => Math.min(prev + 0.1, 2.5));
  };

  const handleZoomOut = () => {
    setZoomScale((prev) => Math.max(prev - 0.1, 0.25));
  };

  const handleResetZoom = () => {
    const isDesktop = typeof window !== "undefined" && window.innerWidth >= 768;
    setZoomScale(isDesktop ? 0.5 : 1.0);
  };

  return (
    <div
      className={`relative flex flex-col w-full h-full bg-slate-900 select-none overflow-hidden ${className}`}
      onContextMenu={(e) => e.preventDefault()}
    >
      {/* Floating Interactive Controls Bar */}
      <div className="shrink-0 bg-slate-950/85 backdrop-blur-md border-b border-white/10 px-3 py-2 flex items-center justify-between text-xs text-slate-300 z-10 shadow-sm">
        {/* Total pages info */}
        <div className="flex items-center gap-1.5 sm:gap-2">
          <span className="font-semibold text-[11px] sm:text-xs text-slate-200">
            {numPages > 0 ? `${numPages} Pages • Vertical Scroll` : "Loading Pages..."}
          </span>
        </div>

        {/* Zoom Controls */}
        <div className="flex items-center gap-1 sm:gap-2">
          <button
            onClick={handleZoomOut}
            disabled={zoomScale <= 0.25 || isLoading}
            className="p-1 sm:p-1.5 rounded-lg bg-white/10 hover:bg-white/20 disabled:opacity-30 disabled:pointer-events-none transition-colors cursor-pointer"
            title="Zoom Out"
            aria-label="Zoom Out"
          >
            <ZoomOut className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-white" />
          </button>
          <span className="font-mono text-[10px] sm:text-xs text-slate-400 w-12 text-center">
            {Math.round(zoomScale * 100)}%
          </span>
          <button
            onClick={handleZoomIn}
            disabled={zoomScale >= 2.5 || isLoading}
            className="p-1 sm:p-1.5 rounded-lg bg-white/10 hover:bg-white/20 disabled:opacity-30 disabled:pointer-events-none transition-colors cursor-pointer"
            title="Zoom In"
            aria-label="Zoom In"
          >
            <ZoomIn className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-white" />
          </button>
          <button
            onClick={handleResetZoom}
            className="p-1 sm:p-1.5 rounded-lg bg-white/10 hover:bg-white/20 transition-colors ml-1 cursor-pointer"
            title="Reset to Default Zoom"
            aria-label="Reset to Default Zoom"
          >
            <RotateCcw className="w-3 h-3 text-white" />
          </button>
        </div>
      </div>

      {/* Main Continuous Vertical Scroll Area */}
      <div
        ref={containerRef}
        className="flex-1 w-full overflow-y-auto overflow-x-auto flex flex-col items-center p-3 sm:p-6 bg-slate-900/95 scroll-smooth"
      >
        {isLoading && (
          <div className="flex flex-col items-center justify-center my-auto py-12 text-center">
            <div className="w-10 h-10 border-3 border-blue-400/20 border-t-blue-400 rounded-full animate-spin mb-3" />
            <p className="text-xs sm:text-sm font-semibold text-white">Loading Catalog Pages...</p>
            <p className="text-[11px] text-slate-400 mt-1">Preparing high-resolution view</p>
          </div>
        )}

        {loadError && (
          <div className="flex flex-col items-center justify-center my-auto py-12 text-center text-rose-400 px-4">
            <p className="text-xs sm:text-sm font-semibold">{loadError}</p>
          </div>
        )}

        {/* All Pages rendered continuously for vertical scrolling */}
        {!isLoading &&
          !loadError &&
          pdfDoc &&
          Array.from({ length: numPages }, (_, idx) => idx + 1).map((pageNum) => (
            <PageCanvas
              key={`${url}-page-${pageNum}`}
              pdfDoc={pdfDoc}
              pageNum={pageNum}
              zoomScale={zoomScale}
              containerWidth={containerWidth}
            />
          ))}
      </div>
    </div>
  );
}
