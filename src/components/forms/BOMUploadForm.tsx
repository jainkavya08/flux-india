"use client";

import React, { useState, useEffect, useRef, useMemo } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button } from "@/components/ui/Button";
import {
  FileSpreadsheet,
  UploadCloud,
  CheckCircle2,
  AlertCircle,
  Phone,
  Mail,
  Building,
  User,
  Camera,
  ShieldCheck,
  KeyRound,
  Clock,
  RefreshCw,
  ArrowLeft,
  Globe2,
  MapPin,
  Layers,
  Box,
  FileText,
} from "lucide-react";
import confetti from "canvas-confetti";
import { trackBOMStart, trackBOMSubmission } from "@/lib/analytics";
import clsx from "clsx";
import {
  getAllCountries,
  getStatesForCountry,
  getTimezonesForLocation,
  getLocalTimeDetails,
  TimezoneOption,
} from "@/lib/geo";
import { getSolutionSegments, SolutionOption } from "@/lib/data/solution-products";
import { SearchableSelect } from "./SearchableSelect";
import { MultiSelect } from "./MultiSelect";

const bomFormSchema = z.object({
  name: z.string().min(2, "Full Name is required"),
  email: z.string().email("Valid business email is required"),
  phone: z.string().min(6, "Valid phone/mobile number is required"),
  company: z.string().min(2, "Company or Panel Shop name is required"),
  country: z.string().min(1, "Please select a country"),
  state: z.string().optional(),
  timezone: z.string().min(1, "Please select a timezone"),
  segment: z.string().min(1, "Please select a solution segment"),
  products: z.array(z.string()).min(1, "Please select at least one product"),
  specialInstructions: z.string().optional(),
});

type BOMFormData = z.infer<typeof bomFormSchema>;

interface BOMUploadFormProps {
  onSuccess?: () => void;
  defaultProjectType?: string;
  hideFileUpload?: boolean;
  submitButtonText?: string;
}

export function BOMUploadForm({
  onSuccess,
  defaultProjectType,
  hideFileUpload = false,
  submitButtonText,
}: BOMUploadFormProps) {
  const [step, setStep] = useState<"form" | "otp">("form");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [isVerifyingOtp, setIsVerifyingOtp] = useState(false);
  const [isResending, setIsResending] = useState(false);
  const [submittedRef, setSubmittedRef] = useState<string | null>(null);
  const [serverError, setServerError] = useState<string | null>(null);

  // Geographic & Dynamic Product State
  const [selectedCountry, setSelectedCountry] = useState<string>("IN");
  const [selectedState, setSelectedState] = useState<string>("MH");
  const [selectedTimezone, setSelectedTimezone] = useState<string>("Asia/Kolkata");
  const [selectedSegment, setSelectedSegment] = useState<string>("");
  const [selectedProducts, setSelectedProducts] = useState<string[]>([]);
  const [currentTimeStr, setCurrentTimeStr] = useState<string>("");

  // OTP State
  const [challengeToken, setChallengeToken] = useState<string | null>(null);
  const [pendingEmail, setPendingEmail] = useState<string>("");
  const [otpDigits, setOtpDigits] = useState<string[]>(["", "", "", "", "", ""]);
  const [cooldownSeconds, setCooldownSeconds] = useState<number>(0);
  const [expirySeconds, setExpirySeconds] = useState<number>(600);
  const [otpError, setOtpError] = useState<string | null>(null);
  const [otpSuccess, setOtpSuccess] = useState<string | null>(null);

  const inputRefs = useRef<(HTMLInputElement | null)[]>([]);

  // File Upload State
  const [selectedFileName, setSelectedFileName] = useState<string | null>(null);
  const [selectedFile, setSelectedFile] = useState<File | null>(null);

  // Available data lists
  const allCountries = useMemo(() => getAllCountries(), []);
  const availableSegments = useMemo(() => getSolutionSegments(), []);

  const countryOptions = useMemo(() => {
    return allCountries.map((c) => ({
      value: c.isoCode,
      label: c.name,
      sublabel: `+${c.phonecode}`,
      icon: c.flag,
    }));
  }, [allCountries]);

  const stateOptions = useMemo(() => {
    if (!selectedCountry) return [];
    const states = getStatesForCountry(selectedCountry);
    if (states.length === 0) {
      return [{ value: "N/A", label: "Not Applicable / Other" }];
    }
    return states.map((s) => ({
      value: s.name,
      label: s.name,
      sublabel: s.isoCode,
    }));
  }, [selectedCountry]);

  const timezoneOptions = useMemo(() => {
    if (!selectedCountry) return [];
    const stateObj = getStatesForCountry(selectedCountry).find((s) => s.name === selectedState);
    const tzList = getTimezonesForLocation(selectedCountry, stateObj?.isoCode);
    return tzList.map((tz) => ({
      value: tz.zoneName,
      label: tz.displayName,
      sublabel: tz.abbreviation,
    }));
  }, [selectedCountry, selectedState]);

  const segmentOptions = useMemo(() => {
    return availableSegments.map((s) => ({
      value: s.id,
      label: s.title,
    }));
  }, [availableSegments]);

  const productOptions = useMemo(() => {
    if (!selectedSegment) return [];
    const activeSeg = availableSegments.find((s) => s.id === selectedSegment);
    if (!activeSeg) return [];
    return activeSeg.products.map((p) => ({
      value: p.name,
      label: p.name,
    }));
  }, [selectedSegment, availableSegments]);

  const {
    register,
    handleSubmit,
    setValue,
    getValues,
    formState: { errors },
    reset,
  } = useForm<BOMFormData>({
    resolver: zodResolver(bomFormSchema),
    defaultValues: {
      country: "IN",
      state: "Maharashtra",
      timezone: "Asia/Kolkata",
      segment: "",
      products: [],
      specialInstructions: "",
    },
  });

  // Keep live local time updated every second based on selected timezone
  useEffect(() => {
    if (!selectedTimezone) return;
    const updateTime = () => {
      const details = getLocalTimeDetails(selectedTimezone);
      setCurrentTimeStr(`${details.formattedTime} (${details.offsetStr}) • ${details.formattedDate}`);
    };
    updateTime();
    const interval = setInterval(updateTime, 1000);
    return () => clearInterval(interval);
  }, [selectedTimezone]);

  // Handle Country selection change
  const handleCountryChange = (isoCode: string) => {
    setSelectedCountry(isoCode);
    setValue("country", isoCode, { shouldValidate: true });

    // Auto-update calling code in phone if empty or default
    const countryData = allCountries.find((c) => c.isoCode === isoCode);
    if (countryData?.phonecode) {
      const currentPhone = getValues("phone") || "";
      if (!currentPhone || currentPhone.startsWith("+")) {
        setValue("phone", `+${countryData.phonecode} `);
      }
    }

    // Reset State
    const states = getStatesForCountry(isoCode);
    if (states.length > 0) {
      const firstState = states.find((s) => s.isoCode === "MH") || states[0];
      setSelectedState(firstState.name);
      setValue("state", firstState.name, { shouldValidate: true });
    } else {
      setSelectedState("N/A");
      setValue("state", "N/A", { shouldValidate: true });
    }

    // Update Timezone
    const stateObj = states[0];
    const tzs = getTimezonesForLocation(isoCode, stateObj?.isoCode);
    if (tzs.length > 0) {
      setSelectedTimezone(tzs[0].zoneName);
      setValue("timezone", tzs[0].zoneName, { shouldValidate: true });
    }
  };

  // Handle State change
  const handleStateChange = (stateName: string) => {
    setSelectedState(stateName);
    setValue("state", stateName, { shouldValidate: true });

    const stateObj = getStatesForCountry(selectedCountry).find((s) => s.name === stateName);
    const tzs = getTimezonesForLocation(selectedCountry, stateObj?.isoCode);
    if (tzs.length > 0) {
      setSelectedTimezone(tzs[0].zoneName);
      setValue("timezone", tzs[0].zoneName, { shouldValidate: true });
    }
  };

  // Handle Segment change
  const handleSegmentChange = (segId: string) => {
    setSelectedSegment(segId);
    setValue("segment", segId, { shouldValidate: true });
    // Clear product selection when segment changes
    setSelectedProducts([]);
    setValue("products", [], { shouldValidate: true });
  };

  // Handle Products change
  const handleProductsChange = (prods: string[]) => {
    setSelectedProducts(prods);
    setValue("products", prods, { shouldValidate: true });
  };

  // Countdown timer for resend cooldown and OTP expiry
  useEffect(() => {
    if (step !== "otp") return;

    const timer = setInterval(() => {
      setCooldownSeconds((prev) => (prev > 0 ? prev - 1 : 0));
      setExpirySeconds((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);

    return () => clearInterval(timer);
  }, [step]);

  // Auto-focus first OTP input when transitioning to OTP step
  useEffect(() => {
    if (step === "otp") {
      setTimeout(() => {
        inputRefs.current[0]?.focus();
      }, 100);
    }
  }, [step]);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      setSelectedFile(file);
      setSelectedFileName(file.name);
    } else {
      setSelectedFile(null);
      setSelectedFileName(null);
    }
  };

  // Step 1: Validate form, upload file to challenge, and request 6-digit OTP
  const onSubmit = async (data: BOMFormData) => {
    setIsSubmitting(true);
    setServerError(null);

    try {
      const countryObj = allCountries.find((c) => c.isoCode === data.country);
      const countryName = countryObj ? countryObj.name : data.country;
      const segmentObj = availableSegments.find((s) => s.id === data.segment);
      const segmentTitle = segmentObj ? segmentObj.title : data.segment;
      const productListStr = data.products.join(", ");

      const formData = new FormData();
      formData.append("contact_name", data.name);
      formData.append("company_name", data.company);
      formData.append("business_email", data.email);
      formData.append("phone", data.phone);
      formData.append("country", countryName);
      formData.append("state", data.state || "");
      formData.append("timezone", data.timezone);
      formData.append("segment", segmentTitle);
      formData.append("product", productListStr);

      // Consolidate requirements text
      let reqText = `Segment: ${segmentTitle}\nProducts: ${productListStr}\n`;
      if (data.specialInstructions && data.specialInstructions.trim()) {
        reqText += `\nAdditional Requirements / Message:\n${data.specialInstructions.trim()}\n`;
      }
      if (selectedFileName) {
        reqText += `\nAttached BOM File: ${selectedFileName}`;
      }
      formData.append("requirements", reqText);

      if (selectedFile) {
        formData.append("bom_file", selectedFile);
      }

      const response = await fetch("/api/request-bom-otp.php", {
        method: "POST",
        body: formData,
      });

      const result = await response.json();

      if (response.ok && result.success) {
        setChallengeToken(result.challengeToken);
        setPendingEmail(data.email);
        setCooldownSeconds(result.resendCooldownSeconds || 60);
        setExpirySeconds(result.expiresInSeconds || 600);
        setOtpError(null);
        setOtpSuccess(null);
        setOtpDigits(["", "", "", "", "", ""]);
        setStep("otp");
      } else {
        setServerError(result.message || "Failed to initiate verification. Please check your fields.");
      }
    } catch (err) {
      console.error("OTP request error:", err);
      setServerError("Network connection issue. Please retry or contact us directly on WhatsApp.");
    } finally {
      setIsSubmitting(false);
    }
  };

  // Handle single digit input, auto-advancing, and backspace
  const handleOtpChange = (index: number, val: string) => {
    const char = val.replace(/\D/g, "").slice(-1);
    const newDigits = [...otpDigits];
    newDigits[index] = char;
    setOtpDigits(newDigits);
    setOtpError(null);

    // Auto-advance to next input if digit entered
    if (char && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  const handleOtpKeyDown = (index: number, e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Backspace") {
      if (!otpDigits[index] && index > 0) {
        const newDigits = [...otpDigits];
        newDigits[index - 1] = "";
        setOtpDigits(newDigits);
        inputRefs.current[index - 1]?.focus();
      }
    } else if (e.key === "ArrowLeft" && index > 0) {
      inputRefs.current[index - 1]?.focus();
    } else if (e.key === "ArrowRight" && index < 5) {
      inputRefs.current[index + 1]?.focus();
    }
  };

  // Handle pasting full 6-digit code
  const handleOtpPaste = (e: React.ClipboardEvent<HTMLInputElement>) => {
    e.preventDefault();
    const pasted = e.clipboardData.getData("text").replace(/\D/g, "").slice(0, 6);
    if (!pasted) return;

    const newDigits = ["", "", "", "", "", ""];
    for (let i = 0; i < pasted.length; i++) {
      newDigits[i] = pasted[i];
    }
    setOtpDigits(newDigits);
    setOtpError(null);

    const nextIdx = Math.min(pasted.length, 5);
    inputRefs.current[nextIdx]?.focus();
  };

  // Step 2: Verify OTP and finalize BOM submission
  const handleVerifyOtp = async () => {
    const fullOtp = otpDigits.join("");
    if (fullOtp.length !== 6) {
      setOtpError("Please enter the complete 6-digit verification code.");
      return;
    }

    if (!challengeToken) {
      setOtpError("Verification session expired. Please return and submit the form again.");
      return;
    }

    setIsVerifyingOtp(true);
    setOtpError(null);
    setOtpSuccess(null);

    try {
      const verifyRes = await fetch("/api/verify-bom-otp.php", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          challenge_token: challengeToken,
          otp: fullOtp,
        }),
      });

      const verifyData = await verifyRes.json();

      if (!verifyRes.ok || !verifyData.success) {
        setOtpError(verifyData.message || "Invalid verification code.");
        setIsVerifyingOtp(false);
        return;
      }

      const verificationToken = verifyData.verificationToken;

      const submitRes = await fetch("/api/submit-bom.php", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          challenge_token: challengeToken,
          verification_token: verificationToken,
        }),
      });

      const submitData = await submitRes.json();

      if (submitRes.ok && submitData.success) {
        setSubmittedRef(submitData.referenceNumber || (submitData.id ? `BOM-${submitData.id}` : "BOM-ACK"));
        trackBOMSubmission();
        try {
          confetti({
            particleCount: 80,
            spread: 60,
            origin: { y: 0.6 },
          });
        } catch {
          // ignore confetti issues
        }
        reset();
        setSelectedFile(null);
        setSelectedFileName(null);
        setChallengeToken(null);
        setOtpDigits(["", "", "", "", "", ""]);
        setStep("form");
      } else {
        setOtpError(submitData.message || "Failed to finalize submission. Please retry.");
      }
    } catch (err) {
      console.error("Verification error:", err);
      setOtpError("Network connection issue. Please retry or contact us directly on WhatsApp.");
    } finally {
      setIsVerifyingOtp(false);
    }
  };

  // Step 3: Resend 6-digit OTP
  const handleResendOtp = async () => {
    if (cooldownSeconds > 0 || isResending || !challengeToken) return;

    setIsResending(true);
    setOtpError(null);
    setOtpSuccess(null);

    try {
      const res = await fetch("/api/resend-bom-otp.php", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ challenge_token: challengeToken }),
      });

      const data = await res.json();

      if (res.ok && data.success) {
        setOtpSuccess(data.message || "A new 6-digit verification code has been sent.");
        setCooldownSeconds(data.resendCooldownSeconds || 60);
        setExpirySeconds(data.expiresInSeconds || 600);
        setOtpDigits(["", "", "", "", "", ""]);
      } else {
        setOtpError(data.message || "Failed to resend code. Please try again.");
      }
    } catch (err) {
      setOtpError("Network error while requesting code resend.");
    } finally {
      setIsResending(false);
    }
  };

  const handleChangeEmail = () => {
    setStep("form");
    setChallengeToken(null);
    setOtpDigits(["", "", "", "", "", ""]);
    setOtpError(null);
    setOtpSuccess(null);
  };

  // SUCCESS CONFIRMATION VIEW
  if (submittedRef) {
    return (
      <div className="bg-[#eaf3fc] border border-emerald-400/50 rounded-2xl p-6 text-center animate-in fade-in zoom-in duration-300">
        <div className="w-14 h-14 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto mb-3 shadow-xs">
          <CheckCircle2 className="w-8 h-8" />
        </div>
        <h3 className="text-xl font-bold font-heading text-[#0d2b4e]">
          BOM Received &amp; Verified!
        </h3>
        <p className="text-xs sm:text-sm text-slate-600 mt-2 max-w-md mx-auto leading-relaxed">
          Your request has been verified and registered with reference ID:
        </p>

        <div className="my-4 py-2.5 px-4 bg-white border border-[#bcdbf7] rounded-xl inline-block shadow-xs">
          <span className="text-xs uppercase font-bold text-slate-400 tracking-wider block">
            Your Tracking Reference
          </span>
          <span className="text-xl sm:text-2xl font-mono font-bold text-[#1a56b0] tracking-wider">
            {submittedRef}
          </span>
        </div>

        <p className="text-xs text-slate-600 max-w-sm mx-auto leading-relaxed">
          An electrical engineer is cross-referencing your items. A consolidated
          quotation with line-item pricing and dispatch lead time will be delivered to your business email.
        </p>

        <div className="mt-5 pt-4 border-t border-[#bcdbf7]/60 flex items-center justify-center gap-3">
          <Button
            variant="outline"
            size="sm"
            onClick={() => {
              setSubmittedRef(null);
              if (onSuccess) onSuccess();
            }}
          >
            Submit Another BOM
          </Button>
        </div>
      </div>
    );
  }

  // STEP 2: OTP Verification Interface
  if (step === "otp") {
    return (
      <div className="space-y-4 text-left animate-in fade-in zoom-in-95 duration-200">
        <button
          type="button"
          onClick={handleChangeEmail}
          className="text-xs font-semibold text-slate-500 hover:text-[#1a56b0] inline-flex items-center gap-1 transition-colors group cursor-pointer"
        >
          <ArrowLeft className="w-3.5 h-3.5 transition-transform group-hover:-translate-x-0.5" />
          <span>Change details / Back</span>
        </button>

        <div className="p-4 rounded-2xl bg-blue-50/60 border border-blue-100/80">
          <div className="flex items-start gap-3">
            <div className="w-10 h-10 rounded-xl bg-white text-[#1a56b0] shadow-xs flex items-center justify-center shrink-0 border border-blue-100">
              <KeyRound className="w-5 h-5" />
            </div>
            <div>
              <h3 className="text-sm font-bold text-[#0d2b4e]">
                Verify Your Business Email
              </h3>
              <p className="text-xs text-slate-600 mt-0.5 leading-relaxed">
                We sent a 6-digit verification code to{" "}
                <span className="font-bold text-[#0d2b4e]">{pendingEmail}</span>.
                <button
                  type="button"
                  onClick={handleChangeEmail}
                  className="text-[#1a56b0] hover:underline font-bold ml-1.5 cursor-pointer"
                >
                  Change
                </button>
              </p>
            </div>
          </div>
        </div>

        {otpError && (
          <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0 text-red-600" />
            <span>{otpError}</span>
          </div>
        )}

        {otpSuccess && (
          <div className="p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
            <span>{otpSuccess}</span>
          </div>
        )}

        {/* 6-Digit OTP Input Grid */}
        <div className="py-2">
          <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-2 text-center">
            Enter 6-Digit Code
          </label>
          <div className="flex justify-center items-center gap-2 sm:gap-3">
            {otpDigits.map((digit, idx) => (
              <input
                key={idx}
                ref={(el) => {
                  inputRefs.current[idx] = el;
                }}
                type="text"
                inputMode="numeric"
                pattern="[0-9]*"
                maxLength={1}
                value={digit}
                onChange={(e) => handleOtpChange(idx, e.target.value)}
                onKeyDown={(e) => handleOtpKeyDown(idx, e)}
                onPaste={handleOtpPaste}
                className={clsx(
                  "w-11 h-13 sm:w-12 sm:h-14 text-center text-xl sm:text-2xl font-bold font-mono rounded-xl border transition-all shadow-xs outline-none",
                  digit
                    ? "border-[#1a56b0] bg-white text-[#0d2b4e] ring-2 ring-[#1a56b0]/20"
                    : "border-slate-300 bg-slate-50 text-slate-800 focus:border-[#1a56b0] focus:bg-white focus:ring-2 focus:ring-[#1a56b0]/20"
                )}
                autoComplete="one-time-code"
              />
            ))}
          </div>

          <div className="mt-3 flex items-center justify-between text-xs text-slate-500 px-2">
            <div className="flex items-center gap-1.5">
              <Clock className="w-3.5 h-3.5 text-slate-400" />
              <span>
                Expires in:{" "}
                <strong className="text-slate-700 font-mono">
                  {Math.floor(expirySeconds / 60)}:
                  {String(expirySeconds % 60).padStart(2, "0")}
                </strong>
              </span>
            </div>

            <div>
              {cooldownSeconds > 0 ? (
                <span className="text-slate-400">
                  Resend in <strong className="font-mono">{cooldownSeconds}s</strong>
                </span>
              ) : (
                <button
                  type="button"
                  onClick={handleResendOtp}
                  disabled={isResending}
                  className="text-[#1a56b0] hover:underline font-bold inline-flex items-center gap-1 cursor-pointer"
                >
                  <RefreshCw className={clsx("w-3 h-3", isResending && "animate-spin")} />
                  <span>Resend Code</span>
                </button>
              )}
            </div>
          </div>
        </div>

        {/* Verify and Submit Button */}
        <div className="pt-2">
          <Button
            type="button"
            variant="primary"
            size="md"
            onClick={handleVerifyOtp}
            isLoading={isVerifyingOtp}
            leftIcon={<ShieldCheck className="w-4 h-4" />}
            className="w-full shadow-md"
          >
            Verify &amp; Confirm BOM
          </Button>
        </div>

        <div className="p-3 rounded-xl bg-slate-50 border border-slate-200/60 text-[11px] text-slate-500 flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-emerald-600 shrink-0" />
          <span>Single-use verification token ensures your request cannot be forged.</span>
        </div>
      </div>
    );
  }

  // STEP 1: Upgraded BOM Form View
  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 text-left">
      {serverError && (
        <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 text-red-600" />
          <span>{serverError}</span>
        </div>
      )}

      {/* 1. Country & Province/State Selection */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        <div>
          <SearchableSelect
            id="bom-country-select"
            label="Country / Territory"
            required
            options={countryOptions}
            value={selectedCountry}
            onChange={handleCountryChange}
            placeholder="Select country..."
            searchPlaceholder="Search country..."
            error={errors.country?.message}
          />
        </div>

        <div>
          <SearchableSelect
            id="bom-state-select"
            label="Province / State / Region"
            options={stateOptions}
            value={selectedState}
            onChange={handleStateChange}
            placeholder="Select province or state..."
            searchPlaceholder="Search state or region..."
            error={errors.state?.message}
          />
        </div>
      </div>

      {/* 2. Automatic Timezone & Local Time Display */}
      <div className="bg-[#f0f7fd] border border-[#bcdbf7] rounded-2xl p-3.5 sm:p-4 shadow-xs">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2.5">
          <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#0d2b4e]">
            <Clock className="w-4 h-4 text-[#1a56b0]" />
            <span>Timezone &amp; Local Time</span>
          </div>
          {currentTimeStr && (
            <span className="text-xs font-semibold text-[#1a56b0] bg-white px-2.5 py-1 rounded-full border border-[#bcdbf7] shadow-xs">
              {currentTimeStr}
            </span>
          )}
        </div>

        <div className="mt-2.5">
          {timezoneOptions.length > 1 ? (
            <select
              value={selectedTimezone}
              onChange={(e) => {
                setSelectedTimezone(e.target.value);
                setValue("timezone", e.target.value, { shouldValidate: true });
              }}
              className="w-full bg-white text-xs sm:text-sm px-3 py-2 rounded-xl border border-[#bcdbf7] focus:outline-none focus:ring-1 focus:ring-[#1a56b0] text-[#0d2b4e] font-medium"
            >
              {timezoneOptions.map((tz) => (
                <option key={tz.value} value={tz.value}>
                  {tz.label}
                </option>
              ))}
            </select>
          ) : (
            <p className="text-xs text-slate-600">
              Assigned Timezone:{" "}
              <strong className="text-[#0d2b4e] font-mono">
                {selectedTimezone || "UTC"}
              </strong>
            </p>
          )}
        </div>
      </div>

      {/* 3. Company Name & Contact Person */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        <div>
          <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
            Company / Organization Name *
          </label>
          <div className="relative">
            <Building className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
            <input
              {...register("company")}
              placeholder="e.g. Apex Automation Pvt Ltd"
              className="w-full pl-9 pr-3 py-2 text-xs sm:text-sm rounded-xl border border-slate-200 focus:border-[#1a56b0] focus:ring-1 focus:ring-[#1a56b0] outline-none"
            />
          </div>
          {errors.company && (
            <p className="text-[11px] text-red-600 mt-1">{errors.company.message}</p>
          )}
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
            Contact Person *
          </label>
          <div className="relative">
            <User className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
            <input
              {...register("name")}
              placeholder="e.g. Rahul Sharma"
              className="w-full pl-9 pr-3 py-2 text-xs sm:text-sm rounded-xl border border-slate-200 focus:border-[#1a56b0] focus:ring-1 focus:ring-[#1a56b0] outline-none"
            />
          </div>
          {errors.name && (
            <p className="text-[11px] text-red-600 mt-1">{errors.name.message}</p>
          )}
        </div>
      </div>

      {/* 4. Business Email & Phone */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        <div>
          <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
            Business Email *
          </label>
          <div className="relative">
            <Mail className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
            <input
              type="email"
              {...register("email")}
              placeholder="rahul@company.com"
              className="w-full pl-9 pr-3 py-2 text-xs sm:text-sm rounded-xl border border-slate-200 focus:border-[#1a56b0] focus:ring-1 focus:ring-[#1a56b0] outline-none"
            />
          </div>
          {errors.email && (
            <p className="text-[11px] text-red-600 mt-1">{errors.email.message}</p>
          )}
        </div>

        <div>
          <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
            Phone / Mobile *
          </label>
          <div className="relative">
            <Phone className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
            <input
              {...register("phone")}
              placeholder="+91 9665587346"
              className="w-full pl-9 pr-3 py-2 text-xs sm:text-sm rounded-xl border border-slate-200 focus:border-[#1a56b0] focus:ring-1 focus:ring-[#1a56b0] outline-none"
            />
          </div>
          {errors.phone && (
            <p className="text-[11px] text-red-600 mt-1">{errors.phone.message}</p>
          )}
        </div>
      </div>

      {/* 5. Solution Segment & Dependent Product Dropdowns */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        <div>
          <SearchableSelect
            id="bom-segment-select"
            label="Solution Segment"
            required
            options={segmentOptions}
            value={selectedSegment}
            onChange={handleSegmentChange}
            placeholder="Select solution segment..."
            searchPlaceholder="Search solution..."
            error={errors.segment?.message}
          />
        </div>

        <div>
          <MultiSelect
            id="bom-products-select"
            label="Product(s)"
            required
            disabled={!selectedSegment}
            options={productOptions}
            values={selectedProducts}
            onChange={handleProductsChange}
            placeholder={selectedSegment ? "Select product(s)..." : "Select a segment first"}
            searchPlaceholder="Search product name..."
            error={errors.products?.message}
          />
        </div>
      </div>

      {/* 6. BOM File Attachment */}
      {!hideFileUpload && (
        <div>
          <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
            BOM File Upload (Optional)
          </label>
          <div className="relative border-2 border-dashed border-blue-200 hover:border-[#1a56b0] bg-blue-50/40 hover:bg-blue-50/70 rounded-2xl p-4 sm:p-5 text-center transition-all">
            <input
              type="file"
              id="bomFileInput"
              accept=".xlsx,.xls,.csv,.pdf,.txt,image/*"
              onChange={handleFileChange}
              className="absolute inset-0 w-full h-full opacity-0 cursor-pointer"
            />
            <div className="flex flex-col items-center justify-center pointer-events-none">
              <div className="flex gap-2 mb-2">
                <div className="w-10 h-10 rounded-full bg-white text-[#1a56b0] shadow-sm flex items-center justify-center">
                  <UploadCloud className="w-5 h-5" />
                </div>
                <div className="w-10 h-10 rounded-full bg-white text-[#1a56b0] shadow-sm flex items-center justify-center sm:hidden">
                  <Camera className="w-5 h-5" />
                </div>
              </div>
              <p className="text-xs sm:text-sm font-bold text-[#0d2b4e]">
                {selectedFileName ? (
                  <span className="text-emerald-700">Attached: {selectedFileName}</span>
                ) : (
                  <>
                    <span className="hidden sm:inline">Click to upload BOM file (Excel, CSV, PDF, Image)</span>
                    <span className="sm:hidden">Tap to upload file or take a photo</span>
                  </>
                )}
              </p>
              <p className="text-[11px] text-slate-500 mt-0.5">
                Supported: .xlsx, .xls, .csv, .pdf, .txt, .png, .jpg (Max 10MB)
              </p>
            </div>
          </div>
        </div>
      )}

      {/* 7. Additional Requirements / Message (Optional) */}
      <div>
        <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
          Requirements / Additional Message (Optional)
        </label>
        <textarea
          {...register("specialInstructions")}
          rows={3}
          placeholder="Enter specific part numbers, brand preferences (e.g. Siemens, Schneider, ABB), required quantities, or delivery constraints..."
          className="w-full px-3.5 py-2.5 text-xs sm:text-sm rounded-xl border border-slate-200 focus:border-[#1a56b0] focus:ring-1 focus:ring-[#1a56b0] outline-none"
        />
      </div>

      {/* Submit Button */}
      <div className="pt-2 flex flex-col sm:flex-row items-center justify-between gap-4">
        <span className="text-[11px] text-slate-500 hidden sm:inline-block">
          &bull; 100% Genuine OEM with Test Certificates &bull; 24h Review
        </span>
        <Button
          type="submit"
          variant="primary"
          size="md"
          isLoading={isSubmitting}
          leftIcon={<FileSpreadsheet className="w-4 h-4" />}
          className="w-full sm:w-auto shadow-sm"
        >
          {submitButtonText || "Verify & Submit BOM"}
        </Button>
      </div>
    </form>
  );
}
