"use client";

import React from "react";
import Link from "next/link";
import Image from "next/image";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { ArrowRight } from "lucide-react";
import { COMPANY_INFO } from "@/lib/data/company";
import { SOLUTION_CATEGORIES } from "@/lib/data/solutions";

export function AboutSplit() {
  return (
    <section className="pt-10 sm:pt-14 pb-16 sm:pb-20 bg-white relative overflow-hidden border-y border-slate-200/80">
      {/* Subtle background glow */}
      <div className="absolute -top-32 right-10 w-96 h-96 bg-blue-50 rounded-full blur-3xl pointer-events-none -z-0" />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 lg:gap-16 items-center">
          {/* Left Column: Heading, Copy, Pill CTA (order-2 on mobile, order-1 on desktop) */}
          <div className="lg:col-span-6 space-y-6 order-2 lg:order-1">
            <div className="inline-flex items-center gap-2">
              <Badge variant="blue">Our Heritage &amp; Vision</Badge>
              <span className="text-xs font-semibold text-slate-400">Est. 2021 &bull; Pune, India</span>
            </div>

            <h2 className="text-3xl sm:text-4xl lg:text-5xl font-extrabold font-heading text-[#0d2b4e] tracking-tight leading-[1.15]">
              Powering Progress with Intelligent Solutions
            </h2>

            <div className="space-y-4 text-slate-600 text-base sm:text-lg leading-relaxed">
              <p>
                Founded in 2021 in Pune&apos;s industrial hub, <strong>FLUX</strong> was built to solve the challenges of component fragmentation, extended lead times, and uncoordinated procurement faced by panel builders and automation engineers all over the world.
              </p>
              <p>
                We bridge the gap between world-class OEM manufacturers and modern production facilities. By pairing multi-brand component aggregation with dedicated electrical application engineering, we provide customized, type-tested power distribution and intelligent automation architectures that drive efficiency and zero-downtime reliability.
              </p>
            </div>

            {/* Key Value Highlights */}
            <div className="grid grid-cols-2 gap-4 pt-2">
              <div className="p-4 rounded-2xl bg-blue-50/60 border border-blue-100">
                <div className="font-extrabold text-2xl font-heading text-[#0d2b4e]">
                  650+
                </div>
                <div className="text-xs font-semibold text-slate-500 mt-0.5">
                  Industrial Projects Empowered
                </div>
              </div>
              <div className="p-4 rounded-2xl bg-blue-50/60 border border-blue-100">
                <div className="font-extrabold text-2xl font-heading text-[#0d2b4e]">
                  100%
                </div>
                <div className="text-xs font-semibold text-slate-500 mt-0.5">
                  Genuine Factory OEM Warranted
                </div>
              </div>
            </div>

            {/* Learn More Pill Button */}
            <div className="pt-4 flex items-center gap-4">
              <Button
                href="/about"
                variant="primary"
                size="lg"
                rightIcon={<ArrowRight className="w-4 h-4" />}
                className="px-8"
              >
                Learn More
              </Button>
              <Link
                href="/contact"
                className="text-sm font-semibold text-[#1a56b0] hover:text-[#0d2b4e] hover:underline"
              >
                Connect with our Engineers →
              </Link>
            </div>
          </div>

          {/* Right Column: 4 Solutions Cards Grid (order-1 on mobile, order-2 on desktop) */}
          <div className="lg:col-span-6 w-full order-1 lg:order-2">
            <div className="grid grid-cols-2 gap-3.5 sm:gap-4">
              {SOLUTION_CATEGORIES.map((solution) => (
                <Link
                  key={solution.id}
                  href={solution.href}
                  className="group relative bg-[#f8fbfe] hover:bg-white rounded-2xl border border-[#d6e8fa] hover:border-[#bcdbf7] p-3.5 sm:p-4 shadow-sm hover:shadow-hover hover:-translate-y-1 transition-all duration-300 flex flex-col justify-between overflow-hidden"
                >
                  {/* Category Image Area */}
                  <div className="relative w-full aspect-4/3 rounded-xl overflow-hidden bg-slate-100 border border-[#e2edf8] mb-3">
                    {solution.image && (
                      <Image
                        src={solution.image}
                        alt={solution.title}
                        fill
                        sizes="(max-width: 640px) 45vw, 220px"
                        className="object-cover transition-transform duration-500 group-hover:scale-105"
                      />
                    )}
                  </div>

                  {/* Title & Arrow */}
                  <div>
                    <h4 className="text-xs sm:text-sm font-bold font-heading text-[#0d2b4e] group-hover:text-[#1a56b0] transition-colors leading-tight line-clamp-2">
                      {solution.title}
                    </h4>
                    <div className="mt-2 flex items-center justify-between text-[11px] font-semibold text-[#1a56b0]">
                      <span className="text-[10px] text-slate-400 font-medium">Explore</span>
                      <ArrowRight className="w-3.5 h-3.5 transition-transform group-hover:translate-x-1" />
                    </div>
                  </div>
                </Link>
              ))}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
