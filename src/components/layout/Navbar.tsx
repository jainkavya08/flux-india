"use client";

import React, { useState, useEffect, useRef } from "react";
import Link from "next/link";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import { motion, AnimatePresence } from "framer-motion";
import { Modal } from "@/components/ui/Modal";
import { FluxLogo } from "@/components/ui/FluxLogo";
import { Button } from "@/components/ui/Button";
import { COMPANY_INFO } from "@/lib/data/company";
import { SOLUTION_CATEGORIES } from "@/lib/data/solutions";
import { SWITCHBOARD_GROUPS } from "@/lib/data/switchboard";
import { HVAC_GROUPS } from "@/lib/data/hvac";
import { SOLAR_GROUPS } from "@/lib/data/solar";
import {
  Menu,
  X,
  Phone,
  FileSpreadsheet,
  MapPin,
  ChevronDown,
  ArrowRight,
  Search,
} from "lucide-react";
import { LinkedinIcon, InstagramIcon, WhatsAppIcon } from "@/components/ui/SocialIcons";
import { cn } from "@/lib/utils";
import { trackTrackStatusStart, trackContact } from "@/lib/analytics";

export function Navbar() {
  const [isScrolled, setIsScrolled] = useState(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [hoveredPath, setHoveredPath] = useState<string | null>(null);
  const [isSolutionsHovered, setIsSolutionsHovered] = useState(false);
  const pathname = usePathname();
  const router = useRouter();

  const [isTrackModalOpen, setIsTrackModalOpen] = useState(false);
  const [isSearchOpen, setIsSearchOpen] = useState(false);
  const [searchQuery, setSearchQuery] = useState("");
  const desktopSearchRef = useRef<HTMLDivElement>(null);
  const mobileSearchRef = useRef<HTMLDivElement>(null);
  const [trackCompanyName, setTrackCompanyName] = useState("");
  const [trackBomId, setTrackBomId] = useState("");
  const [trackError, setTrackError] = useState("");
  const [isTrackLoading, setIsTrackLoading] = useState(false);

  const handleTrackSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setTrackError("");
    const company = trackCompanyName.trim();
    const bomId = trackBomId.trim();
    if (!company || !bomId) {
      setTrackError("Company Name and BOM ID are required.");
      return;
    }

    setIsTrackLoading(true);
    try {
      const res = await fetch("/api/track-bom.php", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ companyName: company, bomId })
      });

      const contentType = res.headers.get("content-type");
      if (contentType && contentType.includes("application/json")) {
        const data = await res.json();
        if (res.ok && data.success) {
          setIsTrackModalOpen(false);
          router.push(`/?trackBOM=${encodeURIComponent(bomId)}&company=${encodeURIComponent(company)}`);
        } else {
          setTrackError(data.message || "We couldn't find a BOM matching these details. Please check your company name and BOM ID.");
        }
      } else {
        const text = await res.text();
        console.error("[BOM Tracking Non-JSON Response]", res.status, text.substring(0, 200));
        setTrackError("The server returned an unexpected response. Please try again.");
      }
    } catch (err) {
      console.error("[BOM Tracking Network Error]", err);
      setTrackError("A network error occurred. Please try again.");
    } finally {
      setIsTrackLoading(false);
    }
  };

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 20);
    };
    window.addEventListener("scroll", handleScroll);
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  useEffect(() => {
    setMobileMenuOpen(false);
    setIsSearchOpen(false);
  }, [pathname]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setIsSearchOpen(true);
      } else if (e.key === "Escape") {
        setIsSearchOpen(false);
      }
    };
    const handleClickOutside = (e: MouseEvent) => {
      const target = e.target as Node;
      const inDesktop = desktopSearchRef.current && desktopSearchRef.current.contains(target);
      const inMobile = mobileSearchRef.current && mobileSearchRef.current.contains(target);
      if (!inDesktop && !inMobile) {
        setIsSearchOpen(false);
      }
    };
    window.addEventListener("keydown", handleKeyDown);
    document.addEventListener("mousedown", handleClickOutside);
    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      document.removeEventListener("mousedown", handleClickOutside);
    };
  }, []);

  const searchItems = React.useMemo(() => {
    const items: {
      title: string;
      subtitle: string;
      href: string;
      badge: string;
      image?: string;
      groupId?: string;
      itemId?: string;
    }[] = [];

    SOLUTION_CATEGORIES.forEach((cat) => {
      items.push({
        title: cat.title,
        subtitle: cat.subtitle,
        href: cat.href,
        badge: cat.badge,
        image: cat.image,
      });
    });

    SWITCHBOARD_GROUPS.forEach((g) => {
      g.products.forEach((p) => {
        items.push({
          title: p.name,
          subtitle: `Switchboard Solutions • ${g.title}`,
          href: `/solutions/switchboard-solutions?group=${encodeURIComponent(g.id)}&item=${encodeURIComponent(p.id)}`,
          badge: g.title,
          image: p.image,
          groupId: g.id,
          itemId: p.id,
        });
      });
    });

    HVAC_GROUPS.forEach((g) => {
      g.products.forEach((p) => {
        items.push({
          title: p.name,
          subtitle: `Process Automation Solution • ${g.title}`,
          href: `/solutions/hvac-solutions?group=${encodeURIComponent(g.id)}&item=${encodeURIComponent(p.id)}`,
          badge: g.title,
          image: p.image,
          groupId: g.id,
          itemId: p.id,
        });
      });
    });

    SOLAR_GROUPS.forEach((g) => {
      g.products.forEach((p) => {
        items.push({
          title: p.name,
          subtitle: `Solar Solutions • ${g.title}`,
          href: `/solutions/solar-solutions?group=${encodeURIComponent(g.id)}&item=${encodeURIComponent(p.id)}`,
          badge: g.title,
          image: p.image,
          groupId: g.id,
          itemId: p.id,
        });
      });
    });

    items.push(
      { title: "Share BOM", subtitle: "Upload your Bill of Materials for a consolidated quote", href: "/bom", badge: "Page" },
      { title: "About Us", subtitle: "Learn about Flux industrial supply & engineering", href: "/about", badge: "Page" },
      { title: "Contact", subtitle: "Get in touch with Flux sales & engineering", href: "/contact", badge: "Page" }
    );

    return items;
  }, []);

  const filteredSearchResults = React.useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    if (!q) {
      return searchItems.slice(0, 6);
    }
    return searchItems
      .filter(
        (item) =>
          item.title.toLowerCase().includes(q) ||
          item.subtitle.toLowerCase().includes(q) ||
          item.badge.toLowerCase().includes(q)
      )
      .slice(0, 10);
  }, [searchQuery, searchItems]);

  const navLinks = [
    { label: "Solutions", href: "/solutions" },
    { label: "About Us", href: "/about" },
    { label: "Contact", href: "/contact" },
  ];

  const normalizedPath = (pathname || "").replace(/\/$/, "") || "/";

  const isLinkActive = (href: string) => {
    if (href === "/") return normalizedPath === "/";
    return normalizedPath === href || normalizedPath.startsWith(href + "/");
  };


  return (
    <header
      className={cn(
        "sticky top-0 z-40 w-full transition-all duration-300",
        isScrolled
          ? "bg-white/95 backdrop-blur-md shadow-md shadow-[#0d2b4e]/5 border-b border-slate-200/80 py-2.5"
          : "bg-white/80 backdrop-blur-sm border-b border-slate-200/40 py-2.5"
      )}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between">
          {/* Brand Logo */}
          <FluxLogo showIndiaBadge={false} showTagline={false} size="md" />

          {/* Desktop Navigation */}
          <nav
            className="hidden md:flex items-center gap-1 lg:gap-2"
            onMouseLeave={() => setHoveredPath(null)}
          >

            {navLinks.map((link) => {
              const isActive = isLinkActive(link.href);
              const isHovered = hoveredPath === link.href;
              const isSolutionsLink = link.href === "/solutions";

              if (isSolutionsLink) {
                return (
                  <div
                    key={link.href}
                    className="relative"
                    onMouseEnter={() => {
                      setHoveredPath(link.href);
                      setIsSolutionsHovered(true);
                    }}
                    onMouseLeave={() => {
                      setIsSolutionsHovered(false);
                    }}
                  >
                    <Link
                      href={link.href}
                      className={cn(
                        "relative flex items-center gap-1 px-4 py-2 rounded-full text-sm font-semibold transition-colors duration-200 outline-none select-none",
                        isActive
                          ? "text-[#1a56b0] font-bold"
                          : "text-slate-700 hover:text-[#0d2b4e]"
                      )}
                    >
                      {isActive && (
                        <motion.span
                          layoutId="navbar-active-pill"
                          className="absolute inset-0 bg-[#eaf3fc] border border-[#bcdbf7] rounded-full shadow-xs"
                          transition={{
                            type: "spring",
                            stiffness: 380,
                            damping: 26,
                            mass: 0.85,
                          }}
                        />
                      )}

                      {isHovered && !isActive && (
                        <motion.span
                          layoutId="navbar-hover-bubble"
                          className="absolute inset-0 bg-slate-100/80 rounded-full"
                          transition={{
                            type: "spring",
                            stiffness: 420,
                            damping: 30,
                          }}
                        />
                      )}

                      <span className="relative z-10">{link.label}</span>
                      <ChevronDown
                        className={cn(
                          "w-3.5 h-3.5 relative z-10 transition-transform duration-200",
                          isSolutionsHovered ? "rotate-180 text-[#1a56b0]" : "text-slate-400"
                        )}
                      />
                    </Link>

                    {/* Solutions Mega Dropdown Menu */}
                    <AnimatePresence>
                      {isSolutionsHovered && (
                        <motion.div
                          initial={{ opacity: 0, y: 8, scale: 0.98 }}
                          animate={{ opacity: 1, y: 0, scale: 1 }}
                          exit={{ opacity: 0, y: 6, scale: 0.98 }}
                          transition={{ duration: 0.18, ease: "easeOut" }}
                          className="absolute top-full left-0 pt-2 z-50 w-72 sm:w-80"
                        >
                          <div className="bg-white rounded-2xl border border-slate-200/90 shadow-2xl p-2.5 backdrop-blur-md">
                            <div className="px-3 py-2 border-b border-slate-100 flex items-center justify-between">
                              <span className="text-[11px] font-bold uppercase tracking-wider text-slate-400">
                                Solution Categories
                              </span>
                              <Link
                                href="/solutions"
                                onClick={() => setIsSolutionsHovered(false)}
                                className="text-[11px] font-semibold text-[#1a56b0] hover:underline flex items-center gap-0.5"
                              >
                                <span>All</span>
                                <ArrowRight className="w-3 h-3" />
                              </Link>
                            </div>

                            <div className="py-1.5 space-y-1">
                              {SOLUTION_CATEGORIES.map((category) => (
                                <Link
                                  key={category.id}
                                  href={category.href}
                                  onClick={() => setIsSolutionsHovered(false)}
                                  className="group flex items-center gap-3 px-3 py-2.5 rounded-xl hover:bg-[#f0f7fd] border border-transparent hover:border-[#d6e8fa] transition-all"
                                >
                                  {/* Respective Category Image */}
                                  <div className="relative w-11 h-11 rounded-lg overflow-hidden shrink-0 border border-[#d6e8fa] bg-slate-100 group-hover:border-[#bcdbf7] transition-colors shadow-2xs">
                                    {category.image ? (
                                      <Image
                                        src={category.image}
                                        alt={category.title}
                                        fill
                                        sizes="44px"
                                        className="object-cover transition-transform duration-300 group-hover:scale-105"
                                      />
                                    ) : (
                                      <div className="w-full h-full bg-[#f8fbfe]" />
                                    )}
                                  </div>

                                  <div className="min-w-0 flex-1">
                                    <span className="text-xs font-bold text-[#0d2b4e] group-hover:text-[#1a56b0] transition-colors block truncate">
                                      {category.title}
                                    </span>
                                    <p className="text-[11px] text-slate-500 line-clamp-1 mt-0.5">
                                      {category.subtitle}
                                    </p>
                                  </div>
                                </Link>
                              ))}
                            </div>
                          </div>
                        </motion.div>
                      )}
                    </AnimatePresence>
                  </div>
                );
              }

              return (
                <motion.div
                  key={link.href}
                  whileTap={{ scale: 0.95 }}
                  onMouseEnter={() => setHoveredPath(link.href)}
                  className="relative"
                >
                  <Link
                    href={link.href}
                    className={cn(
                      "relative block px-4 py-2 rounded-full text-sm font-semibold transition-colors duration-200 outline-none select-none",
                      isActive
                        ? "text-[#1a56b0] font-bold"
                        : "text-slate-700 hover:text-[#0d2b4e]"
                    )}
                  >
                    {/* Active liquidy sliding indicator */}
                    {isActive && (
                      <motion.span
                        layoutId="navbar-active-pill"
                        className="absolute inset-0 bg-[#eaf3fc] border border-[#bcdbf7] rounded-full shadow-xs"
                        transition={{
                          type: "spring",
                          stiffness: 380,
                          damping: 26,
                          mass: 0.85,
                        }}
                      />
                    )}

                    {/* Hover floating bubble */}
                    {isHovered && !isActive && (
                      <motion.span
                        layoutId="navbar-hover-bubble"
                        className="absolute inset-0 bg-slate-100/80 rounded-full"
                        transition={{
                          type: "spring",
                          stiffness: 420,
                          damping: 30,
                        }}
                      />
                    )}

                    <span className="relative z-10">{link.label}</span>
                  </Link>
                </motion.div>
              );
            })}
          </nav>

          {/* Action CTAs */}
          <div className="hidden sm:flex items-center gap-2.5">
            <div ref={desktopSearchRef} className="relative flex items-center">
              {!isSearchOpen ? (
                <button
                  type="button"
                  onClick={() => {
                    setSearchQuery("");
                    setIsSearchOpen(true);
                  }}
                  className="p-2 rounded-full border border-slate-200 bg-slate-50/80 hover:bg-white hover:border-[#1a56b0]/40 text-slate-600 hover:text-[#1a56b0] transition-all cursor-pointer"
                  aria-label="Search solutions and products"
                  title="Search (⌘K)"
                >
                  <Search className="w-4 h-4" />
                </button>
              ) : (
                <div className="relative">
                  <div className="flex items-center w-56 lg:w-64 rounded-full border border-[#1a56b0]/50 bg-white shadow-sm ring-2 ring-[#1a56b0]/10 px-3 py-1.5 transition-all">
                    <Search className="w-3.5 h-3.5 text-[#1a56b0] shrink-0 mr-2" />
                    <input
                      type="text"
                      autoFocus
                      value={searchQuery}
                      onChange={(e) => setSearchQuery(e.target.value)}
                      placeholder="Search products, solutions..."
                      className="w-full bg-transparent text-base md:text-xs text-[#0d2b4e] placeholder:text-slate-400 outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => {
                        setIsSearchOpen(false);
                        setSearchQuery("");
                      }}
                      className="ml-1.5 text-slate-400 hover:text-slate-600 cursor-pointer"
                      aria-label="Close search"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>

                  {searchQuery.trim().length > 0 && (
                    <div className="absolute right-0 top-full mt-2 w-80 bg-white rounded-2xl border border-slate-200 shadow-xl overflow-hidden z-50">
                      <div className="max-h-72 overflow-y-auto divide-y divide-slate-100">
                        {filteredSearchResults.length === 0 ? (
                          <div className="py-6 px-4 text-center text-xs text-slate-500">
                            No matches found for &ldquo;{searchQuery}&rdquo;
                          </div>
                        ) : (
                          filteredSearchResults.map((item, idx) => (
                            <Link
                              key={`${item.href}-${item.title}-${idx}`}
                              href={item.href}
                              onClick={() => {
                                setIsSearchOpen(false);
                                setSearchQuery("");
                                if (item.groupId) {
                                  window.dispatchEvent(
                                    new CustomEvent("flux-select-solution", {
                                      detail: { group: item.groupId, item: item.itemId || "" },
                                    })
                                  );
                                }
                              }}
                              className="flex items-center justify-between gap-2.5 px-3.5 py-2.5 hover:bg-[#f4f8fc] transition-colors group"
                            >
                              <div className="flex items-center gap-2.5 min-w-0">
                                {item.image ? (
                                  <div className="w-8 h-8 rounded-lg border border-slate-200 bg-white flex items-center justify-center shrink-0 overflow-hidden p-0.5">
                                    <Image
                                      src={item.image}
                                      alt={item.title}
                                      width={28}
                                      height={28}
                                      className="object-contain w-full h-full"
                                    />
                                  </div>
                                ) : (
                                  <div className="w-8 h-8 rounded-lg bg-[#eaf3fc] text-[#1a56b0] flex items-center justify-center shrink-0">
                                    <Search className="w-3.5 h-3.5" />
                                  </div>
                                )}
                                <div className="min-w-0">
                                  <div className="text-xs font-semibold text-[#0d2b4e] group-hover:text-[#1a56b0] truncate">
                                    {item.title}
                                  </div>
                                  <div className="text-[11px] text-slate-500 truncate">{item.subtitle}</div>
                                </div>
                              </div>
                              <ArrowRight className="w-3.5 h-3.5 text-slate-400 group-hover:text-[#1a56b0] shrink-0" />
                            </Link>
                          ))
                        )}
                      </div>
                    </div>
                  )}
                </div>
              )}
            </div>

            <a
              href={COMPANY_INFO.contact.whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => trackContact("whatsapp")}
              className="w-8 h-8 rounded-full border border-emerald-200 bg-emerald-50 text-emerald-600 hover:bg-emerald-100 inline-flex items-center justify-center transition-colors shrink-0"
              aria-label="WhatsApp Inquiry"
              title="WhatsApp Inquiry"
            >
              <WhatsAppIcon className="w-4 h-4" />
            </a>

            <Button
              href="/bom"
              variant="outline"
              size="sm"
              leftIcon={<FileSpreadsheet className="w-3.5 h-3.5" />}
              className="font-semibold text-xs"
            >
              Share BOM
            </Button>

            <Button
              onClick={() => {
                setIsTrackModalOpen(true);
                trackTrackStatusStart();
              }}
              variant="primary"
              size="sm"
              rightIcon={<MapPin className="w-3.5 h-3.5" />}
              className="text-xs"
            >
              Track Order
            </Button>
          </div>

          {/* Mobile Menu Button */}
          <div className="flex md:hidden items-center gap-1.5">
            <button
              type="button"
              onClick={() => {
                setSearchQuery("");
                setIsSearchOpen((prev) => !prev);
              }}
              className="p-2 rounded-full text-slate-600 hover:bg-slate-100 transition-colors"
              aria-label="Search"
            >
              <Search className="w-4 h-4" />
            </button>
            <a
              href={COMPANY_INFO.contact.whatsappUrl}
              target="_blank"
              rel="noopener noreferrer"
              onClick={() => trackContact("whatsapp")}
              className="w-8 h-8 rounded-full border border-emerald-200 bg-emerald-50 text-emerald-600 hover:bg-emerald-100 inline-flex items-center justify-center transition-colors shrink-0"
              aria-label="WhatsApp Inquiry"
              title="WhatsApp Inquiry"
            >
              <WhatsAppIcon className="w-4 h-4" />
            </a>
            <Button href="/bom" variant="secondary" size="sm" className="text-xs px-3 py-1">
              BOM
            </Button>
            <motion.button
              whileTap={{ scale: 0.9 }}
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2 rounded-xl text-slate-700 hover:bg-slate-100 focus:outline-none transition-colors"
              aria-label="Toggle Navigation Menu"
            >
              <AnimatePresence mode="wait" initial={false}>
                {mobileMenuOpen ? (
                  <motion.div
                    key="close"
                    initial={{ rotate: -90, opacity: 0, scale: 0.8 }}
                    animate={{ rotate: 0, opacity: 1, scale: 1 }}
                    exit={{ rotate: 90, opacity: 0, scale: 0.8 }}
                    transition={{ duration: 0.18 }}
                  >
                    <X className="w-6 h-6 text-[#1a56b0]" />
                  </motion.div>
                ) : (
                  <motion.div
                    key="menu"
                    initial={{ rotate: 90, opacity: 0, scale: 0.8 }}
                    animate={{ rotate: 0, opacity: 1, scale: 1 }}
                    exit={{ rotate: -90, opacity: 0, scale: 0.8 }}
                    transition={{ duration: 0.18 }}
                  >
                    <Menu className="w-6 h-6" />
                  </motion.div>
                )}
              </AnimatePresence>
            </motion.button>
          </div>
        </div>

        {/* Inline Expanding Mobile Search Bar */}
        {isSearchOpen && (
          <div ref={mobileSearchRef} className="md:hidden pt-2.5 pb-1 relative">
            <div className="flex items-center w-full rounded-full border border-[#1a56b0]/50 bg-white shadow-sm ring-2 ring-[#1a56b0]/10 px-3.5 py-2">
              <Search className="w-4 h-4 text-[#1a56b0] shrink-0 mr-2" />
              <input
                type="text"
                autoFocus
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder="Search products, solutions..."
                className="w-full bg-transparent text-base text-[#0d2b4e] placeholder:text-slate-400 outline-none"
              />
              <button
                type="button"
                onClick={() => {
                  setIsSearchOpen(false);
                  setSearchQuery("");
                }}
                className="ml-2 text-slate-400 hover:text-slate-600"
                aria-label="Close search"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            {searchQuery.trim().length > 0 && (
              <div className="mt-2 bg-white rounded-2xl border border-slate-200 shadow-xl overflow-hidden max-h-64 overflow-y-auto divide-y divide-slate-100">
                {filteredSearchResults.length === 0 ? (
                  <div className="py-5 px-4 text-center text-xs text-slate-500">
                    No matches found for &ldquo;{searchQuery}&rdquo;
                  </div>
                ) : (
                  filteredSearchResults.map((item, idx) => (
                    <Link
                      key={`mob-${item.href}-${item.title}-${idx}`}
                      href={item.href}
                      onClick={() => {
                        setIsSearchOpen(false);
                        setSearchQuery("");
                        if (item.groupId) {
                          window.dispatchEvent(
                            new CustomEvent("flux-select-solution", {
                              detail: { group: item.groupId, item: item.itemId || "" },
                            })
                          );
                        }
                      }}
                      className="flex items-center justify-between gap-2.5 px-3.5 py-2.5 hover:bg-[#f4f8fc]"
                    >
                      <div className="min-w-0">
                        <div className="text-xs font-semibold text-[#0d2b4e] truncate">{item.title}</div>
                        <div className="text-[11px] text-slate-500 truncate">{item.subtitle}</div>
                      </div>
                      <ArrowRight className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                    </Link>
                  ))
                )}
              </div>
            )}
          </div>
        )}
      </div>

      {/* Animated Mobile Drawer */}
      <AnimatePresence>
        {mobileMenuOpen && (
          <motion.div
            initial={{ opacity: 0, height: 0 }}
            animate={{ opacity: 1, height: "auto" }}
            exit={{ opacity: 0, height: 0 }}
            transition={{
              type: "spring",
              stiffness: 340,
              damping: 30,
              mass: 0.9,
            }}
            className="md:hidden overflow-hidden bg-white border-b border-slate-200/90 shadow-xl"
          >
            <motion.div
              initial="hidden"
              animate="visible"
              variants={{
                hidden: { opacity: 0 },
                visible: {
                  opacity: 1,
                  transition: {
                    staggerChildren: 0.04,
                    delayChildren: 0.02,
                  },
                },
              }}
              className="px-4 pt-3 pb-6 space-y-3"
            >


              {/* Main Nav Links */}
              <motion.div
                variants={{
                  hidden: { opacity: 0 },
                  visible: {
                    opacity: 1,
                    transition: { staggerChildren: 0.04 },
                  },
                }}
                className="space-y-1"
              >
                {navLinks.map((link) => {
                  const isActive = isLinkActive(link.href);
                  const isSolutionsLink = link.href === "/solutions";

                  return (
                    <motion.div
                      key={link.href}
                      variants={{
                        hidden: { opacity: 0, x: -10 },
                        visible: { opacity: 1, x: 0, transition: { type: "spring", stiffness: 350, damping: 28 } },
                      }}
                    >
                      <Link
                        href={link.href}
                        onClick={() => setMobileMenuOpen(false)}
                        className={cn(
                          "block px-3.5 py-2.5 rounded-xl text-sm font-semibold transition-all duration-200 border",
                          isActive
                            ? "bg-blue-50/90 text-[#1a56b0] font-bold border-[#bcdbf7] shadow-xs"
                            : "text-slate-700 hover:bg-slate-50 border-transparent"
                        )}
                      >
                        {link.label}
                      </Link>

                      {/* Solutions subcategories on mobile */}
                      {isSolutionsLink && (
                        <div className="pl-4 pr-1 py-1 space-y-1">
                          {SOLUTION_CATEGORIES.map((cat) => (
                            <Link
                              key={cat.id}
                              href={cat.href}
                              onClick={() => setMobileMenuOpen(false)}
                              className="block py-1.5 px-3 rounded-lg text-xs font-medium text-slate-600 hover:text-[#1a56b0] hover:bg-slate-50 transition-colors"
                            >
                              • {cat.title}
                            </Link>
                          ))}
                        </div>
                      )}
                    </motion.div>
                  );
                })}
              </motion.div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <Modal
        isOpen={isTrackModalOpen}
        onClose={() => setIsTrackModalOpen(false)}
        title="Track Your BOM"
        subtitle="Stay updated on your BOM's technical review, quotation, procurement and delivery progress."
        maxWidth="md"
      >
        <form onSubmit={handleTrackSubmit} className="space-y-4">
          <div>
            <label className="block text-sm font-semibold text-[#0d2b4e] mb-1">Company Name</label>
            <input
              type="text"
              required
              placeholder="Enter your company name"
              value={trackCompanyName}
              onChange={(e) => setTrackCompanyName(e.target.value)}
              className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-[#1a56b0] focus:border-transparent outline-none text-sm"
            />
          </div>
          <div>
            <label className="block text-sm font-semibold text-[#0d2b4e] mb-1">BOM ID</label>
            <input
              type="text"
              required
              placeholder="e.g. BOM-00001"
              value={trackBomId}
              onChange={(e) => setTrackBomId(e.target.value)}
              className="w-full px-4 py-2 border border-slate-300 rounded-lg focus:ring-2 focus:ring-[#1a56b0] focus:border-transparent outline-none text-sm"
            />
          </div>

          {trackError && (
            <div className="p-3 bg-red-50 border border-red-200 text-red-600 text-xs rounded-lg">
              {trackError}
            </div>
          )}

          <div className="pt-2 flex justify-end gap-3">
            <Button type="button" variant="outline" onClick={() => setIsTrackModalOpen(false)}>
              Close
            </Button>
            <Button type="submit" variant="primary" isLoading={isTrackLoading}>
              Track BOM
            </Button>
          </div>
        </form>
      </Modal>
    </header>
  );
}
