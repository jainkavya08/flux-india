"use client";

import React, { useState, useEffect, useRef } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { Button } from "@/components/ui/Button";
import {
  FileSpreadsheet,
  UploadCloud,
  CheckCircle2,
  AlertCircle,
  Sparkles,
  Layers,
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
} from "lucide-react";
import confetti from "canvas-confetti";
import { trackBOMStart, trackBOMSubmission } from "@/lib/analytics";
import clsx from "clsx";

const bomFormSchema = z.object({
  name: z.string().min(2, "Full Name is required"),
  email: z.string().email("Valid business email is required"),
  phone: z.string().min(8, "Valid phone/mobile number is required"),
  company: z.string().min(2, "Company or Panel Shop name is required"),
  projectType: z.string().optional(),
  targetDate: z.string().optional(),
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
      projectType: defaultProjectType || "Panel Building Components",
    },
  });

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

    if (!selectedFile) {
      setServerError("Please upload a BOM file or take a photo of your requirements.");
      setIsSubmitting(false);
      return;
    }

    try {
      const formData = new FormData();
      formData.append("contact_name", data.name);
      formData.append("company_name", data.company);
      formData.append("business_email", data.email);
      formData.append("phone", data.phone);
      formData.append("requirements", selectedFileName ? `BOM File Attached: ${selectedFileName}` : "BOM Upload via File");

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

    // Focus last filled or next empty input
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
      // 1. Verify OTP with backend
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

      // 2. Submit BOM with the verified token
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
        setTimeout(() => {
          inputRefs.current[0]?.focus();
        }, 100);
      } else {
        setOtpError(data.message || "Could not resend verification code. Please retry.");
      }
    } catch (err) {
      console.error("Resend error:", err);
      setOtpError("Network connection error. Please try again.");
    } finally {
      setIsResending(false);
    }
  };

  // Change email: return to form with all fields preserved
  const handleChangeEmail = () => {
    setStep("form");
    setOtpError(null);
    setOtpSuccess(null);
    setOtpDigits(["", "", "", "", "", ""]);
  };

  // Format MM:SS for countdown timer
  const formatTime = (totalSeconds: number) => {
    const mins = Math.floor(totalSeconds / 60);
    const secs = totalSeconds % 60;
    return `${mins.toString().padStart(2, "0")}:${secs.toString().padStart(2, "0")}`;
  };

  if (submittedRef) {
    return (
      <div className="text-center py-6 px-4 space-y-4 animate-in fade-in zoom-in-95 duration-300">
        <div className="w-16 h-16 rounded-full bg-emerald-100 text-emerald-600 flex items-center justify-center mx-auto shadow-inner">
          <CheckCircle2 className="w-10 h-10" />
        </div>
        <div>
          <span className="text-xs font-bold uppercase tracking-widest text-emerald-600 bg-emerald-50 px-3 py-1 rounded-full border border-emerald-200">
            BOM Received • Queue ID: #{submittedRef}
          </span>
          <h4 className="text-xl font-bold font-heading text-[#0d2b4e] mt-2">
            Technical Review In Progress
          </h4>
          <p className="text-xs sm:text-sm text-slate-600 mt-2 max-w-md mx-auto leading-relaxed">
            Our Pune engineering desk is cross-referencing your line items, verifying OEM stock availability, and calculating your consolidated quotation.
          </p>
        </div>

        <div className="p-4 rounded-2xl bg-blue-50/80 border border-blue-100 text-left text-xs space-y-1.5 text-slate-700 max-w-md mx-auto">
          <p className="font-semibold text-[#0d2b4e] flex items-center gap-1.5">
            <Sparkles className="w-4 h-4 text-[#1a56b0]" />
            What happens next?
          </p>
          <p>&bull; <strong>Within 4 hours:</strong> An electrical specialist checks part compatibility &amp; lead times.</p>
          <p>&bull; <strong>Within 24 hours:</strong> Consolidated multi-vendor line-item quote delivered via email.</p>
        </div>

        <div className="pt-2 flex justify-center gap-3">
          <Button
            variant="primary"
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
                maxLength={1}
                value={digit}
                onChange={(e) => handleOtpChange(idx, e.target.value)}
                onKeyDown={(e) => handleOtpKeyDown(idx, e)}
                onPaste={handleOtpPaste}
                className={clsx(
                  "w-10 h-12 sm:w-12 sm:h-14 text-center text-lg sm:text-xl font-bold font-mono rounded-xl border outline-none transition-all shadow-xs",
                  digit
                    ? "border-[#1a56b0] bg-blue-50/30 text-[#0d2b4e]"
                    : "border-slate-200 bg-white text-slate-800 focus:border-[#1a56b0] focus:ring-2 focus:ring-[#1a56b0]/20"
                )}
              />
            ))}
          </div>
        </div>

        {/* Timers & Resend Action */}
        <div className="flex items-center justify-between text-xs text-slate-500 pt-1 pb-1">
          <div className="flex items-center gap-1.5">
            <Clock className="w-3.5 h-3.5 text-slate-400" />
            <span>
              Expires in{" "}
              <strong className={clsx("font-mono", expirySeconds < 120 ? "text-amber-600" : "text-slate-700")}>
                {formatTime(expirySeconds)}
              </strong>
            </span>
          </div>

          <div>
            {cooldownSeconds > 0 ? (
              <span className="text-slate-400 text-xs">
                Resend in <strong className="font-mono text-slate-600">{cooldownSeconds}s</strong>
              </span>
            ) : (
              <button
                type="button"
                onClick={handleResendOtp}
                disabled={isResending}
                className="text-[#1a56b0] hover:text-[#0d2b4e] font-bold flex items-center gap-1 cursor-pointer transition-colors"
              >
                <RefreshCw className={clsx("w-3.5 h-3.5", isResending && "animate-spin")} />
                <span>{isResending ? "Sending..." : "Resend Code"}</span>
              </button>
            )}
          </div>
        </div>

        {/* Verify & Submit CTA Button */}
        <div className="pt-2">
          <Button
            type="button"
            variant="primary"
            size="md"
            isLoading={isVerifyingOtp}
            onClick={handleVerifyOtp}
            className="w-full"
            leftIcon={<ShieldCheck className="w-4 h-4" />}
          >
            Verify Email &amp; Submit BOM
          </Button>
          <p className="text-[11px] text-slate-400 text-center mt-2">
            &bull; Please check your spam/junk folder if the code doesn&apos;t arrive within 1 minute.
          </p>
        </div>
      </div>
    );
  }

  return (
    <form onSubmit={handleSubmit(onSubmit)} className="space-y-4 text-left">
      {serverError && (
        <div className="p-3.5 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0 text-red-600" />
          <span>{serverError}</span>
        </div>
      )}

      {/* File Upload Drag/Drop Box (Optional) */}
      {!hideFileUpload && (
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
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
        <div>
          <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
            Contact Name *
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

        <div>
          <label className="block text-xs font-bold text-slate-700 uppercase tracking-wider mb-1">
            Company / Panel Shop *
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
      </div>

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

      <div className="pt-2 flex items-center justify-between gap-4">
        <span className="text-[11px] text-slate-500 hidden sm:inline-block">
          &bull; 100% Genuine OEM with Test Certificates
        </span>
        <Button
          type="submit"
          variant="primary"
          size="md"
          isLoading={isSubmitting}
          leftIcon={<FileSpreadsheet className="w-4 h-4" />}
          className="w-full sm:w-auto"
        >
          {submitButtonText || "Submit for 24h Review"}
        </Button>
      </div>
    </form>
  );
}
