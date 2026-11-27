"use client";

import React, { useState, useRef, useEffect } from "react";
import { Check, ChevronDown, Search, X } from "lucide-react";
import clsx from "clsx";

export interface MultiOption {
  value: string;
  label: string;
}

interface MultiSelectProps {
  options: MultiOption[];
  values: string[];
  onChange: (values: string[]) => void;
  placeholder?: string;
  searchPlaceholder?: string;
  disabled?: boolean;
  error?: string;
  label?: string;
  required?: boolean;
  id?: string;
}

export function MultiSelect({
  options,
  values,
  onChange,
  placeholder = "Select products...",
  searchPlaceholder = "Search products...",
  disabled = false,
  error,
  label,
  required = false,
  id,
}: MultiSelectProps) {
  const [isOpen, setIsOpen] = useState(false);
  const [search, setSearch] = useState("");
  const containerRef = useRef<HTMLDivElement>(null);
  const searchInputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    function handleClickOutside(e: MouseEvent) {
      if (containerRef.current && !containerRef.current.contains(e.target as Node)) {
        setIsOpen(false);
      }
    }
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  useEffect(() => {
    if (isOpen) {
      setSearch("");
      setTimeout(() => searchInputRef.current?.focus(), 50);
    }
  }, [isOpen]);

  const toggleOption = (val: string) => {
    if (values.includes(val)) {
      onChange(values.filter((v) => v !== val));
    } else {
      onChange([...values, val]);
    }
  };

  const removeOption = (val: string, e: React.MouseEvent) => {
    e.stopPropagation();
    onChange(values.filter((v) => v !== val));
  };

  const filteredOptions = options.filter(
    (o) =>
      o.label.toLowerCase().includes(search.toLowerCase()) ||
      o.value.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="w-full relative" ref={containerRef}>
      {label && (
        <label
          htmlFor={id}
          className="block text-xs font-bold text-[#0d2b4e] mb-1.5 uppercase tracking-wider"
        >
          {label} {required && <span className="text-red-500">*</span>}
        </label>
      )}

      <div
        id={id}
        onClick={() => {
          if (!disabled) setIsOpen((prev) => !prev);
        }}
        className={clsx(
          "w-full min-h-[44px] flex items-center justify-between px-3.5 py-2 rounded-xl border text-left text-sm transition-all shadow-xs cursor-pointer",
          disabled
            ? "bg-slate-100 text-slate-400 border-slate-200 cursor-not-allowed"
            : "bg-white text-slate-800 hover:border-[#1a56b0] focus:ring-2 focus:ring-[#1a56b0]/20",
          error ? "border-red-400 bg-red-50/20" : "border-[#bcdbf7]"
        )}
      >
        <div className="flex flex-wrap gap-1.5 items-center max-w-[85%]">
          {values.length === 0 ? (
            <span className="text-slate-400 text-xs sm:text-sm">{placeholder}</span>
          ) : (
            values.map((val) => {
              const opt = options.find((o) => o.value === val);
              const labelText = opt ? opt.label : val;
              return (
                <span
                  key={val}
                  className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#eaf3fc] text-[#1a56b0] border border-[#bcdbf7] text-xs font-semibold"
                >
                  <span className="truncate max-w-[140px]">{labelText}</span>
                  {!disabled && (
                    <button
                      type="button"
                      onClick={(e) => removeOption(val, e)}
                      className="hover:text-red-600 focus:outline-none"
                    >
                      <X className="w-3 h-3" />
                    </button>
                  )}
                </span>
              );
            })
          )}
        </div>
        <ChevronDown
          className={clsx(
            "w-4 h-4 text-slate-400 shrink-0 transition-transform duration-200 ml-2",
            isOpen && "rotate-180 text-[#1a56b0]"
          )}
        />
      </div>

      {error && <p className="text-xs text-red-500 mt-1 font-medium">{error}</p>}

      {isOpen && !disabled && (
        <div className="absolute z-50 left-0 right-0 mt-1.5 bg-white border border-[#bcdbf7] rounded-xl shadow-xl overflow-hidden animate-in fade-in zoom-in-95 duration-150">
          <div className="p-2 border-b border-[#e2eaf4] bg-[#f8fbfe] flex items-center gap-2">
            <Search className="w-4 h-4 text-slate-400 shrink-0 ml-1" />
            <input
              ref={searchInputRef}
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={searchPlaceholder}
              className="w-full bg-transparent text-xs text-slate-800 placeholder:text-slate-400 focus:outline-none py-1"
            />
          </div>

          <div className="max-h-56 overflow-y-auto divide-y divide-slate-100 py-1">
            {filteredOptions.length === 0 ? (
              <div className="p-3 text-center text-xs text-slate-500">No products found</div>
            ) : (
              filteredOptions.map((opt) => {
                const isSelected = values.includes(opt.value);
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => toggleOption(opt.value)}
                    className={clsx(
                      "w-full flex items-center justify-between px-3.5 py-2 text-left text-xs transition-colors",
                      isSelected
                        ? "bg-[#eaf3fc] text-[#1a56b0] font-bold"
                        : "text-slate-700 hover:bg-slate-50"
                    )}
                  >
                    <span className="truncate">{opt.label}</span>
                    <div
                      className={clsx(
                        "w-4 h-4 rounded border flex items-center justify-center shrink-0 ml-2",
                        isSelected
                          ? "bg-[#1a56b0] border-[#1a56b0] text-white"
                          : "border-slate-300 bg-white"
                      )}
                    >
                      {isSelected && <Check className="w-3 h-3" />}
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </div>
      )}
    </div>
  );
}

