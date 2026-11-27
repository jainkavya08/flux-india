import { Metadata } from "next";
import Link from "next/link";
import { ShieldCheck, Mail, Globe, ArrowLeft, Lock, FileText, CheckCircle2 } from "lucide-react";
import { Badge } from "@/components/ui/Badge";

export const metadata: Metadata = {
  title: "Privacy Policy | FLUX",
  description: "Learn about how FLUX collects, uses, stores, and protects your information.",
};

export default function PrivacyPolicyPage() {
  return (
    <div className="min-h-screen bg-[#f4f7fa] pb-24">
      {/* Header Banner */}
      <section className="bg-[#eaf3fc] border-b border-[#bcdbf7] py-14 sm:py-18 relative overflow-hidden">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10 text-center">
          <Badge variant="blue" className="mb-4">
            Legal &amp; Compliance
          </Badge>
          <h1 className="text-3xl sm:text-5xl font-extrabold font-heading text-[#0d2b4e] tracking-tight">
            Privacy Policy
          </h1>
          <div className="mt-4 flex flex-wrap items-center justify-center gap-4 text-xs sm:text-sm text-slate-600">
            <span className="font-semibold text-[#1a56b0]">Effective Date: October 31, 2026</span>
            <span>&bull;</span>
            <a
              href="https://fluxindia.co.in/"
              target="_blank"
              rel="noopener noreferrer"
              className="hover:text-[#1a56b0] underline decoration-[#bcdbf7] underline-offset-4"
            >
              https://fluxindia.co.in/
            </a>
          </div>
        </div>
      </section>

      {/* Main Content */}
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 mt-10">
        <div className="mb-6">
          <Link
            href="/"
            className="inline-flex items-center gap-2 text-xs font-bold text-[#1a56b0] hover:text-[#0d2b4e] transition-colors"
          >
            <ArrowLeft className="w-4 h-4" />
            Back to Home
          </Link>
        </div>

        <div className="bg-white rounded-3xl p-6 sm:p-10 lg:p-12 border border-[#d6e8fa] shadow-card space-y-10 text-slate-700 leading-relaxed text-sm sm:text-base">
          {/* 1. Introduction */}
          <section className="space-y-3">
            <h2 className="text-xl sm:text-2xl font-bold font-heading text-[#0d2b4e] flex items-center gap-2">
              <span className="text-[#1a56b0]">1.</span> Introduction
            </h2>
            <p>
              At Flux, we respect your privacy and are committed to protecting the personal information you share with us through our website. This Privacy Policy explains how we collect, use, store, and protect your information when you visit our website, submit a Bill of Materials (BOM) request, contact us, or use our services.
            </p>
            <p className="font-medium text-[#0d2b4e]">
              By using our website, you acknowledge that you have read this Privacy Policy.
            </p>
          </section>

          {/* 2. Information We Collect */}
          <section className="space-y-4">
            <h2 className="text-xl sm:text-2xl font-bold font-heading text-[#0d2b4e] flex items-center gap-2">
              <span className="text-[#1a56b0]">2.</span> Information We Collect
            </h2>
            <p>
              We may collect the following categories of information depending on how you interact with our website:
            </p>

            <div className="space-y-4 pl-2 sm:pl-4 border-l-2 border-[#d6e8fa]">
              <div>
                <h3 className="font-bold text-[#0d2b4e] text-base mb-1.5">
                  2.1 Personal and Contact Information
                </h3>
                <p className="text-sm text-slate-600 mb-2">
                  When you submit a BOM request, contact form, or other inquiry, we may collect:
                </p>
                <ul className="list-disc pl-5 space-y-1 text-sm text-slate-700">
                  <li>Full name</li>
                  <li>Company or organization name</li>
                  <li>Business email address</li>
                  <li>Phone number</li>
                  <li>Requirements, messages, and inquiry details</li>
                </ul>
              </div>

              <div>
                <h3 className="font-bold text-[#0d2b4e] text-base mb-1.5">
                  2.2 BOM Files and Technical Information
                </h3>
                <p className="text-sm text-slate-700 mb-2">
                  When you submit a BOM request, you may provide files such as Excel spreadsheets, PDFs, images, or other documents containing product specifications, quantities, technical requirements, and related information.
                </p>
                <p className="text-sm text-slate-700 mb-2">
                  We use these files to understand your requirements and respond to your inquiry.
                </p>
                <div className="p-3 bg-amber-50/70 border border-amber-200 rounded-xl text-xs sm:text-sm text-amber-900">
                  <strong>Note:</strong> Please avoid uploading passwords, payment card details, or other sensitive information that is not necessary for your request.
                </div>
              </div>

              <div>
                <h3 className="font-bold text-[#0d2b4e] text-base mb-1.5">
                  2.3 Email Verification Information
                </h3>
                <p className="text-sm text-slate-700 mb-2">
                  To help protect BOM submissions against unauthorized or automated requests, we may use email-based one-time passwords (OTPs).
                </p>
                <p className="text-sm text-slate-700 mb-2">
                  During this process, we may process your email address, OTP verification status, temporary verification tokens, expiry information, and security-related attempt or request information.
                </p>
                <p className="text-sm text-slate-700">
                  OTPs and verification tokens are used for authentication and security purposes and should not be shared with others.
                </p>
              </div>

              <div>
                <h3 className="font-bold text-[#0d2b4e] text-base mb-1.5">
                  2.4 Technical and Usage Information
                </h3>
                <p className="text-sm text-slate-600 mb-2">
                  When you visit our website, certain technical information may be collected automatically, including:
                </p>
                <ul className="list-disc pl-5 space-y-1 text-sm text-slate-700">
                  <li>IP address</li>
                  <li>Browser type and version</li>
                  <li>Device and operating system information</li>
                  <li>Pages visited and interactions with website features</li>
                  <li>Approximate usage and traffic information</li>
                  <li>Cookie or similar technology information, where applicable</li>
                </ul>
              </div>
            </div>
          </section>

          {/* 3. How We Use Your Information */}
          <section className="space-y-3">
            <h2 className="text-xl sm:text-2xl font-bold font-heading text-[#0d2b4e] flex items-center gap-2">
              <span className="text-[#1a56b0]">3.</span> How We Use Your Information
            </h2>
            <p>Flux may use the information we collect to:</p>
            <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2 text-sm">
              {[
                "Respond to inquiries and business requests.",
                "Review and process BOM submissions.",
                "Verify email addresses before accepting submissions.",
                "Send OTPs, submission acknowledgements, and relevant updates.",
                "Provide BOM tracking and submission-status information.",
                "Communicate with customers about their requirements.",
                "Improve website functionality, performance, and user experience.",
                "Analyze website traffic and understand how visitors use our website.",
                "Detect spam, prevent misuse, and protect our website and systems.",
                "Comply with applicable legal obligations.",
              ].map((item, idx) => (
                <li key={idx} className="flex items-start gap-2 bg-[#f8fbfe] p-2.5 rounded-xl border border-[#e2effa]">
                  <CheckCircle2 className="w-4 h-4 text-[#1a56b0] shrink-0 mt-0.5" />
                  <span>{item}</span>
                </li>
              ))}
            </ul>
            <p className="text-sm text-slate-600 pt-1">
              We do not intend to use your submitted information for purposes unrelated to these activities without an appropriate legal basis or, where required, your consent.
            </p>
          </section>

          {/* 4. How We Share Information */}
          <section className="space-y-3">
            <h2 className="text-xl sm:text-2xl font-bold font-heading text-[#0d2b4e] flex items-center gap-2">
              <span className="text-[#1a56b0]">4.</span> How We Share Information
            </h2>
            <p className="font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 px-4 py-2 rounded-xl inline-block">
              Flux does not sell your personal information.
            </p>
            <p>We may share information in limited circumstances:</p>
            <ul className="list-disc pl-5 space-y-2 text-sm text-slate-700">
              <li>
                <strong>Service providers:</strong> With providers that support website hosting, email delivery, analytics, security, or other essential website operations.
              </li>
              <li>
                <strong>Business operations:</strong> With authorized personnel who need the information to review inquiries and process BOM requests.
              </li>
              <li>
                <strong>Legal requirements:</strong> When disclosure is required by applicable law, a lawful request, or a competent authority.
              </li>
              <li>
                <strong>Protection and security:</strong> When reasonably necessary to investigate fraud, prevent abuse, or protect our rights, users, and systems.
              </li>
            </ul>
            <p className="text-sm text-slate-600">
              We expect service providers handling information on our behalf to use it only for authorized purposes and to apply appropriate safeguards.
            </p>
          </section>

          {/* 5. Cookies and Analytics */}
          <section className="space-y-3">
            <h2 className="text-xl sm:text-2xl font-bold font-heading text-[#0d2b4e] flex items-center gap-2">
              <span className="text-[#1a56b0]">5.</span> Cookies and Analytics
            </h2>
            <p>
              Our website may use cookies or similar technologies to support website functionality and understand visitor activity.
            </p>
            <p>
              We use Google Analytics to help measure website traffic, understand page interactions, and improve the website. Google Analytics may process technical identifiers, usage information, and related data in accordance with its applicable terms and privacy practices.
            </p>
            <p>
              You can manage cookies through your browser settings and use any consent controls made available on our website. Blocking certain cookies may affect some website features.
            </p>
            <p className="text-sm">
              For more information about Google&apos;s data practices, review Google&apos;s Privacy Policy at{" "}
              <a
                href="https://policies.google.com/privacy"
                target="_blank"
                rel="noopener noreferrer"
                className="text-[#1a56b0] hover:underline font-medium"
              >
                https://policies.google.com/privacy
              </a>
              .
            </p>
          </section>

          {/* 6. BOM Submissions and Tracking */}
          <section className="space-y-3">
            <h2 className="text-xl sm:text-2xl font-bold font-heading text-[#0d2b4e] flex items-center gap-2">
              <span className="text-[#1a56b0]">6.</span> BOM Submissions and Tracking
            </h2>
            <p>
              When you submit a BOM request, Flux may assign a reference number that allows you to check the status of your request.
            </p>
            <p>
              Please keep your reference details private and share them only with people you trust. Where our tracking feature requires additional information, such as a company name, that information may be used to help retrieve the relevant submission.
            </p>
            <p>
              BOM files and associated information may contain confidential commercial or technical details. We use them to process your request and aim to restrict access to authorized purposes. Please ensure you are authorized to share any files or information you upload.
            </p>
          </section>

          {/* 7. Data Retention */}
          <section className="space-y-3">
            <h2 className="text-xl sm:text-2xl font-bold font-heading text-[#0d2b4e] flex items-center gap-2">
              <span className="text-[#1a56b0]">7.</span> Data Retention
            </h2>
            <p>
              We retain personal information and submitted files only for as long as reasonably necessary for the purposes described in this policy, including handling inquiries, maintaining relevant business records, resolving disputes, enforcing agreements, and meeting legal obligations.
            </p>
            <p>
              Retention periods may vary depending on the type of information and the circumstances of the request. When information is no longer required, we will take reasonable steps to delete it or otherwise dispose of it securely, subject to applicable legal and operational requirements.
            </p>
          </section>

          {/* 8. Data Security */}
          <section className="space-y-3">
            <h2 className="text-xl sm:text-2xl font-bold font-heading text-[#0d2b4e] flex items-center gap-2">
              <span className="text-[#1a56b0]">8.</span> Data Security
            </h2>
            <p>
              Flux uses reasonable technical and organizational measures intended to protect information against unauthorized access, disclosure, alteration, loss, or misuse.
            </p>
            <p>
              However, no website, electronic transmission, or storage system can be guaranteed to be completely secure. We cannot guarantee absolute security of information transmitted over the internet.
            </p>
            <p>
              If you believe that information submitted through our website has been compromised, please contact us using the details below.
            </p>
          </section>

          {/* 9. Your Privacy Rights */}
          <section className="space-y-3">
            <h2 className="text-xl sm:text-2xl font-bold font-heading text-[#0d2b4e] flex items-center gap-2">
              <span className="text-[#1a56b0]">9.</span> Your Privacy Rights
            </h2>
            <p>Depending on applicable law, you may have the right to:</p>
            <ul className="list-disc pl-5 space-y-1.5 text-sm text-slate-700">
              <li>Request access to personal information we hold about you.</li>
              <li>Request correction of inaccurate or incomplete information.</li>
              <li>Request deletion of personal information, subject to legal and legitimate retention requirements.</li>
              <li>Object to or request restrictions on certain processing activities, where applicable.</li>
              <li>Withdraw consent where processing relies on consent.</li>
              <li>Raise a complaint with the relevant data protection authority, where applicable.</li>
            </ul>
            <p className="text-sm text-slate-600">
              To exercise a right or ask a question about your information, contact us using the details in the Contact Us section. We may need to verify your identity before processing certain requests.
            </p>
          </section>

          {/* 10. Third-Party Services and Links */}
          <section className="space-y-3">
            <h2 className="text-xl sm:text-2xl font-bold font-heading text-[#0d2b4e] flex items-center gap-2">
              <span className="text-[#1a56b0]">10.</span> Third-Party Services and Links
            </h2>
            <p>
              Our website may use or link to third-party websites and services. Those services may have their own privacy policies and data-handling practices.
            </p>
            <p>
              Flux is not responsible for the privacy practices of third-party websites that we do not control. We encourage you to review their privacy policies before providing information.
            </p>
          </section>

          {/* 11. Children's Privacy */}
          <section className="space-y-3">
            <h2 className="text-xl sm:text-2xl font-bold font-heading text-[#0d2b4e] flex items-center gap-2">
              <span className="text-[#1a56b0]">11.</span> Children&apos;s Privacy
            </h2>
            <p>
              Our website and business services are intended for business and general audiences, not specifically for children. We do not knowingly seek to collect personal information from children in circumstances where such collection is prohibited by applicable law.
            </p>
            <p>
              If you believe a child has provided personal information to us inappropriately, please contact us so we can review the matter and take appropriate action.
            </p>
          </section>

          {/* 12. International Data Processing */}
          <section className="space-y-3">
            <h2 className="text-xl sm:text-2xl font-bold font-heading text-[#0d2b4e] flex items-center gap-2">
              <span className="text-[#1a56b0]">12.</span> International Data Processing
            </h2>
            <p>
              Our website or service providers may process or store information in locations outside your state or country. Where applicable, we will take reasonable steps to ensure that such processing is handled in accordance with relevant legal requirements and appropriate safeguards.
            </p>
          </section>

          {/* 13. Changes to This Privacy Policy */}
          <section className="space-y-3">
            <h2 className="text-xl sm:text-2xl font-bold font-heading text-[#0d2b4e] flex items-center gap-2">
              <span className="text-[#1a56b0]">13.</span> Changes to This Privacy Policy
            </h2>
            <p>
              Flux may update this Privacy Policy from time to time to reflect changes in our website, business operations, technology, or applicable legal requirements.
            </p>
            <p>
              The revised version will be published on this page with an updated effective date. We encourage you to review this page periodically.
            </p>
          </section>

          {/* 14. Contact Us */}
          <section className="space-y-4 pt-4 border-t border-[#d6e8fa]">
            <h2 className="text-xl sm:text-2xl font-bold font-heading text-[#0d2b4e] flex items-center gap-2">
              <span className="text-[#1a56b0]">14.</span> Contact Us
            </h2>
            <p>
              If you have questions about this Privacy Policy or wish to make a request concerning your personal information, contact us:
            </p>
            <div className="bg-[#f0f7fd] p-5 rounded-2xl border border-[#bcdbf7] space-y-2 text-sm">
              <p><strong>Brand:</strong> Flux</p>
              <p>
                <strong>Email:</strong>{" "}
                <a
                  href="mailto:sales@fluxindia.co.in"
                  className="text-[#1a56b0] hover:underline font-semibold"
                >
                  sales@fluxindia.co.in
                </a>
              </p>
              <p>
                <strong>Website:</strong>{" "}
                <a
                  href="https://fluxindia.co.in/"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-[#1a56b0] hover:underline font-semibold"
                >
                  https://fluxindia.co.in/
                </a>
              </p>
            </div>
            <p className="text-xs text-slate-500 italic mt-3">
              Please include sufficient details about your inquiry so that we can respond appropriately. This Privacy Policy is intended to provide general information about Flux&apos;s privacy practices. It should be reviewed against the website&apos;s actual data handling, applicable contracts, and legal obligations before publication.
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}

