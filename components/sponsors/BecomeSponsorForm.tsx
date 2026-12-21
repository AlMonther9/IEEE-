"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import Link from "next/link";
import {
  AlertCircle,
  ArrowRight,
  Building2,
  Check,
  FileText,
  Mail,
  Upload,
  X,
} from "lucide-react";
import { submitSponsorApplication } from "@/services/sponsors.service";
import {
  uploadSponsorApplicationGuidelines,
  uploadSponsorApplicationLogo,
} from "@/services/storage.service";
import { useToast } from "@/hooks/useToast";

const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10 MB
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

interface FormValues {
  companyName: string;
  headquartersAddress: string;
  companyDescription: string;
  sponsorshipOffer: string;
  expectedBenefits: string;
  contactPhone: string;
  contactEmail: string;
}

type FieldKey = keyof FormValues | "logo" | "guidelines";
type FieldErrors = Partial<Record<FieldKey, string>>;

function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
}

function isValidLogoFile(file: File): boolean {
  const lower = file.name.toLowerCase();
  return (
    file.type === "image/png" ||
    file.type === "image/svg+xml" ||
    lower.endsWith(".png") ||
    lower.endsWith(".svg")
  );
}

function isValidGuidelinesFile(file: File): boolean {
  const lower = file.name.toLowerCase();
  return file.type === "application/pdf" || lower.endsWith(".pdf");
}

export function BecomeSponsorForm() {
  const { toast } = useToast();

  const [values, setValues] = useState<FormValues>({
    companyName: "",
    headquartersAddress: "",
    companyDescription: "",
    sponsorshipOffer: "",
    expectedBenefits: "",
    contactPhone: "",
    contactEmail: "",
  });
  const [logoFile, setLogoFile] = useState<File | null>(null);
  const [guidelinesFile, setGuidelinesFile] = useState<File | null>(null);
  const [logoDragActive, setLogoDragActive] = useState(false);
  const [guidelinesDragActive, setGuidelinesDragActive] = useState(false);

  const [errors, setErrors] = useState<FieldErrors>({});
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);

  const logoInputRef = useRef<HTMLInputElement | null>(null);
  const guidelinesInputRef = useRef<HTMLInputElement | null>(null);
  const summaryRef = useRef<HTMLDivElement | null>(null);

  const updateField = <K extends keyof FormValues>(key: K, value: string) => {
    setValues((prev) => ({ ...prev, [key]: value }));
    if (errors[key]) {
      setErrors((prev) => {
        const next = { ...prev };
        delete next[key];
        return next;
      });
    }
    if (submitError) setSubmitError(null);
  };

  const handleLogoSelect = (file: File | null) => {
    if (!file) return;
    if (!isValidLogoFile(file)) {
      setLogoFile(null);
      setErrors((prev) => ({
        ...prev,
        logo: "Unsupported format. Upload an SVG or PNG logo.",
      }));
      return;
    }
    if (file.size > MAX_FILE_SIZE_BYTES) {
      setLogoFile(null);
      setErrors((prev) => ({
        ...prev,
        logo: "File is too large. Maximum size is 10 MB.",
      }));
      return;
    }
    setLogoFile(file);
    setErrors((prev) => {
      const next = { ...prev };
      delete next.logo;
      return next;
    });
    setSubmitError(null);
  };

  const handleGuidelinesSelect = (file: File | null) => {
    if (!file) return;
    if (!isValidGuidelinesFile(file)) {
      setGuidelinesFile(null);
      setErrors((prev) => ({
        ...prev,
        guidelines: "Unsupported format. Upload a PDF file.",
      }));
      return;
    }
    if (file.size > MAX_FILE_SIZE_BYTES) {
      setGuidelinesFile(null);
      setErrors((prev) => ({
        ...prev,
        guidelines: "File is too large. Maximum size is 10 MB.",
      }));
      return;
    }
    setGuidelinesFile(file);
    setErrors((prev) => {
      const next = { ...prev };
      delete next.guidelines;
      return next;
    });
    setSubmitError(null);
  };

  const validate = (): FieldErrors => {
    const next: FieldErrors = {};

    if (!values.companyName.trim()) {
      next.companyName = "Enter your company name.";
    }
    if (!values.headquartersAddress.trim()) {
      next.headquartersAddress = "Enter your headquarters or office address.";
    }
    if (!values.companyDescription.trim()) {
      next.companyDescription = "Briefly describe what your company does.";
    }
    if (!values.sponsorshipOffer.trim()) {
      next.sponsorshipOffer = "Describe what your company is offering.";
    }
    if (!values.expectedBenefits.trim()) {
      next.expectedBenefits = "Share the benefits you expect from sponsoring.";
    }
    const cleanPhone = values.contactPhone.trim();
    if (!cleanPhone || cleanPhone.replace(/\D/g, "").length < 7) {
      next.contactPhone = "Enter a valid contact phone number.";
    }
    if (!EMAIL_REGEX.test(values.contactEmail.trim())) {
      next.contactEmail = "Enter a valid email address.";
    }
    if (!logoFile) {
      next.logo =
        errors.logo || "Upload your company's official logo (SVG or PNG).";
    }
    if (guidelinesFile && !isValidGuidelinesFile(guidelinesFile)) {
      next.guidelines = "Unsupported format. Upload a PDF file.";
    }

    return next;
  };

  const handleSubmit = async (e: React.FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    if (isSubmitting) return;

    const validationErrors = validate();
    if (Object.keys(validationErrors).length > 0) {
      setErrors(validationErrors);
      setSubmitError(null);
      requestAnimationFrame(() => {
        summaryRef.current?.scrollIntoView({
          behavior: "smooth",
          block: "center",
        });
      });
      return;
    }

    setIsSubmitting(true);
    setSubmitError(null);

    try {
      const applicationId = crypto.randomUUID();

      const logoUpload = await uploadSponsorApplicationLogo(
        applicationId,
        logoFile!
      );
      if (logoUpload.error) {
        setSubmitError(logoUpload.error.message);
        return;
      }

      let brandGuidelinesPath: string | null = null;
      if (guidelinesFile) {
        const guidelinesUpload = await uploadSponsorApplicationGuidelines(
          applicationId,
          guidelinesFile
        );
        if (guidelinesUpload.error) {
          setSubmitError(guidelinesUpload.error.message);
          return;
        }
        brandGuidelinesPath = guidelinesUpload.data.path;
      }

      const submitRes = await submitSponsorApplication({
        id: applicationId,
        company_name: values.companyName,
        headquarters_address: values.headquartersAddress,
        company_description: values.companyDescription,
        sponsorship_offer: values.sponsorshipOffer,
        expected_benefits: values.expectedBenefits,
        contact_email: values.contactEmail,
        contact_phone: values.contactPhone,
        logo_path: logoUpload.data.path,
        brand_guidelines_path: brandGuidelinesPath,
      });

      if (submitRes.error) {
        setSubmitError(submitRes.error.message);
        return;
      }

      setSubmitted(true);
      toast({
        variant: "success",
        title: "Application submitted",
        description: "Thank you for applying to sponsor IEEE SVU SB.",
      });
      window.scrollTo({ top: 0, behavior: "smooth" });
    } catch {
      setSubmitError(
        "Something went wrong while submitting your application. Please try again."
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  const errorCount = Object.keys(errors).length;

  const inputSurfaceClass = (hasError: boolean) =>
    `w-full rounded-[14px] border-[1.6px] bg-white/[0.05] text-[14px] leading-[21px] text-white placeholder:text-white/60 backdrop-blur-sm transition-colors focus:outline-none ${
      hasError
        ? "border-red-400/75 focus:border-red-400 focus:ring-2 focus:ring-red-400/25"
        : "border-white/10 hover:border-white/20 focus:border-primary-blue/70 focus:ring-2 focus:ring-primary-blue/30"
    }`;

  if (submitted) {
    return (
      <div className="relative -mt-24 min-h-screen overflow-x-clip bg-[#02040a] bg-[linear-gradient(180deg,#030b22_0%,#02040a_100%)] px-5 pb-24 pt-32 text-white sm:px-8 sm:pt-36">
        <div className="pointer-events-none absolute inset-0" aria-hidden="true">
          <div className="absolute left-0 top-0 h-[520px] w-full bg-[radial-gradient(ellipse_75%_55%_at_50%_0%,rgba(28,78,216,0.22)_0%,transparent_72%)]" />
          <div className="absolute bottom-0 right-0 h-[420px] w-[520px] rounded-full bg-primary-yellow/10 blur-[110px]" />
          <Image
            src="/Frame.svg"
            alt=""
            width={173}
            height={173}
            className="absolute left-10 top-24 hidden opacity-70 lg:block"
          />
          <Image
            src="/Frame%20(1).svg"
            alt=""
            width={162}
            height={162}
            className="absolute bottom-20 right-10 hidden opacity-75 lg:block"
          />
        </div>

        <div className="relative z-10 mx-auto flex max-w-[564px] flex-col items-center">
          <Image
            src="/logo.svg"
            alt="IEEE SVU SB"
            width={80}
            height={62}
            className="mb-8 h-16 w-auto"
          />

          <div className="flex w-full flex-col items-center rounded-[16px] border border-white/10 bg-white/[0.05] px-7 py-10 text-center shadow-[0_25px_50px_-12px_rgba(0,0,0,0.45)] backdrop-blur-xl sm:px-10">
            <div className="flex h-14 w-14 items-center justify-center rounded-full border border-[#74d99a]/40 bg-[#0f592a]/45 text-[#74d99a]">
              <Check className="h-6 w-6" strokeWidth={2.5} aria-hidden="true" />
            </div>

            <h1 className="mt-5 text-3xl font-bold leading-tight text-white sm:text-4xl">
              Application submitted
            </h1>

            <p className="mt-3 max-w-[430px] text-[15px] leading-[25px] text-white/70">
              Thank you for applying to sponsor IEEE SVU SB. Our team will
              review your application and follow up using the email address you
              provided.
            </p>

            <Link
              href="/sponsors"
              className="mt-7 inline-flex items-center justify-center rounded-[14px] bg-[#fdc700] px-6 py-3.5 text-[15px] font-bold text-[#02040a] shadow-lg shadow-primary-yellow/20 transition hover:brightness-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-yellow focus-visible:ring-offset-2 focus-visible:ring-offset-[#02040a]"
            >
              Back to Sponsors
            </Link>
          </div>
        </div>
      </div>
    );
  }

  return (
    <div className="relative -mt-24 min-h-screen overflow-x-clip bg-[#02040a] bg-[linear-gradient(180deg,#030b22_0%,#02040a_100%)] px-4 pb-16 pt-32 text-white sm:px-8 sm:pt-36">
      {/* Ambient glows & circuit etch details (matching Figma 103:8970) */}
      <div className="pointer-events-none absolute inset-0" aria-hidden="true">
        <div className="absolute left-0 top-0 h-[820px] w-full bg-[radial-gradient(ellipse_75%_50%_at_50%_0%,rgba(28,78,216,0.2)_0%,transparent_72%)]" />
        <div className="absolute bottom-24 right-0 h-[560px] w-[560px] rounded-full bg-primary-yellow/10 blur-[110px]" />
        <Image
          src="/Frame.svg"
          alt=""
          width={173}
          height={173}
          className="absolute left-10 top-28 hidden opacity-70 lg:block"
        />
        <Image
          src="/Frame%20(1).svg"
          alt=""
          width={162}
          height={162}
          className="absolute bottom-28 right-10 hidden opacity-75 lg:block"
        />
      </div>

      <div className="relative z-10 mx-auto flex w-full max-w-[752px] flex-col items-center">
        {/* Page Heading */}
        <header className="mb-8 flex max-w-[560px] flex-col items-center text-center">
          <Image
            src="/logo.svg"
            alt="IEEE SVU SB"
            width={80}
            height={62}
            className="mb-3 h-16 w-auto"
          />
          <h1 className="text-3xl font-bold leading-tight text-white sm:text-4xl">
            Become a Sponsor
          </h1>
          <p className="mt-2.5 text-[15px] leading-6 text-white/60 sm:text-base">
            Partner with IEEE SVU SB to support student-led projects, events,
            and hands-on learning.
          </p>
        </header>

        {/* Application Card */}
        <form
          onSubmit={handleSubmit}
          noValidate
          className="w-full overflow-hidden rounded-[16px] border border-white/10 bg-white/[0.05] shadow-[0_25px_50px_-12px_rgba(0,0,0,0.4)] backdrop-blur-xl"
        >
          {/* Overview band */}
          <div className="px-6 pb-6 pt-7 sm:px-10">
            <h2 className="text-[22px] font-bold leading-7 text-white">
              Sponsorship application
            </h2>
            <p className="mt-1 text-[13px] font-medium leading-5 text-white/70">
              Required fields are marked with an{" "}
              <span className="text-[#fdc700]">*</span>
            </p>

            {errorCount > 0 && (
              <div
                ref={summaryRef}
                role="alert"
                className="mt-5 flex items-start gap-3 rounded-[12px] border border-red-400/45 bg-red-500/15 px-4 py-3 text-left"
              >
                <AlertCircle
                  className="mt-0.5 h-4 w-4 shrink-0 text-red-300"
                  aria-hidden="true"
                />
                <div className="text-[13px] leading-5">
                  <p className="font-semibold text-red-200">
                    Check {errorCount} {errorCount === 1 ? "field" : "fields"}{" "}
                    before submitting
                  </p>
                  <p className="mt-0.5 text-red-200/80">
                    Fix the highlighted fields below. The information you
                    entered is still here.
                  </p>
                </div>
              </div>
            )}

            {submitError && (
              <div
                role="alert"
                className="mt-5 flex items-start gap-3 rounded-[12px] border border-red-400/45 bg-red-500/15 px-4 py-3 text-[13px] leading-5 text-red-200"
              >
                <AlertCircle
                  className="mt-0.5 h-4 w-4 shrink-0 text-red-300"
                  aria-hidden="true"
                />
                <span>{submitError}</span>
              </div>
            )}
          </div>

          <div className="h-px w-full bg-white/10" />

          {/* Section 1: Company Information */}
          <fieldset className="space-y-4 px-6 py-6 sm:px-10">
            <div>
              <legend className="text-[18px] font-bold leading-[26px] text-white">
                Company Information
              </legend>
              <p className="mt-1 text-[13px] leading-5 text-white/65">
                Tell us about your company and where it operates.
              </p>
            </div>

            <div className="space-y-4 pt-1">
              {/* Company Name */}
              <div className="space-y-2">
                <label
                  htmlFor="sponsor-company-name"
                  className="block text-[14px] font-semibold leading-5 text-white"
                >
                  Company Name <span className="text-[#fdc700]">*</span>
                </label>
                <div className="relative">
                  <Building2
                    className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-white/55"
                    aria-hidden="true"
                  />
                  <input
                    id="sponsor-company-name"
                    name="companyName"
                    type="text"
                    required
                    value={values.companyName}
                    onChange={(e) => updateField("companyName", e.target.value)}
                    placeholder="e.g. Acme Technologies"
                    aria-invalid={Boolean(errors.companyName)}
                    className={`${inputSurfaceClass(Boolean(errors.companyName))} h-12 pl-11 pr-4`}
                  />
                </div>
                {errors.companyName && (
                  <p className="flex items-center gap-1.5 text-[12px] text-red-300">
                    <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    {errors.companyName}
                  </p>
                )}
              </div>

              {/* Headquarters / Office Addresses */}
              <div className="space-y-2">
                <label
                  htmlFor="sponsor-address"
                  className="block text-[14px] font-semibold leading-5 text-white"
                >
                  Company Headquarters / Office Addresses{" "}
                  <span className="text-[#fdc700]">*</span>
                </label>
                <textarea
                  id="sponsor-address"
                  name="headquartersAddress"
                  required
                  rows={3}
                  value={values.headquartersAddress}
                  onChange={(e) =>
                    updateField("headquartersAddress", e.target.value)
                  }
                  placeholder="Street address, city, and country"
                  aria-invalid={Boolean(errors.headquartersAddress)}
                  className={`${inputSurfaceClass(Boolean(errors.headquartersAddress))} min-h-[96px] resize-y px-4 py-3`}
                />
                {errors.headquartersAddress ? (
                  <p className="flex items-center gap-1.5 text-[12px] text-red-300">
                    <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    {errors.headquartersAddress}
                  </p>
                ) : (
                  <p className="text-[12px] leading-[18px] text-white/60">
                    Add other office addresses if relevant.
                  </p>
                )}
              </div>

              {/* Company Brief / Description */}
              <div className="space-y-2">
                <label
                  htmlFor="sponsor-description"
                  className="block text-[14px] font-semibold leading-5 text-white"
                >
                  Company Brief / Description{" "}
                  <span className="text-[#fdc700]">*</span>
                </label>
                <textarea
                  id="sponsor-description"
                  name="companyDescription"
                  required
                  rows={3}
                  value={values.companyDescription}
                  onChange={(e) =>
                    updateField("companyDescription", e.target.value)
                  }
                  placeholder="Briefly describe what your company does."
                  aria-invalid={Boolean(errors.companyDescription)}
                  className={`${inputSurfaceClass(Boolean(errors.companyDescription))} min-h-[96px] resize-y px-4 py-3`}
                />
                {errors.companyDescription && (
                  <p className="flex items-center gap-1.5 text-[12px] text-red-300">
                    <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    {errors.companyDescription}
                  </p>
                )}
              </div>
            </div>
          </fieldset>

          <div className="h-px w-full bg-white/10" />

          {/* Section 2: Sponsorship Details */}
          <fieldset className="space-y-4 px-6 py-6 sm:px-10">
            <div>
              <legend className="text-[18px] font-bold leading-[26px] text-white">
                Sponsorship Details
              </legend>
              <p className="mt-1 text-[13px] leading-5 text-white/65">
                Share what you can offer and what you hope to gain.
              </p>
            </div>

            <div className="space-y-4 pt-1">
              {/* Sponsorship Offer */}
              <div className="space-y-2">
                <label
                  htmlFor="sponsor-offer"
                  className="block text-[14px] font-semibold leading-5 text-white"
                >
                  Sponsorship Offer <span className="text-[#fdc700]">*</span>
                </label>
                <textarea
                  id="sponsor-offer"
                  name="sponsorshipOffer"
                  required
                  rows={3}
                  value={values.sponsorshipOffer}
                  onChange={(e) =>
                    updateField("sponsorshipOffer", e.target.value)
                  }
                  placeholder="e.g. Funding, equipment, software, or mentorship"
                  aria-invalid={Boolean(errors.sponsorshipOffer)}
                  className={`${inputSurfaceClass(Boolean(errors.sponsorshipOffer))} min-h-[96px] resize-y px-4 py-3`}
                />
                {errors.sponsorshipOffer && (
                  <p className="flex items-center gap-1.5 text-[12px] text-red-300">
                    <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    {errors.sponsorshipOffer}
                  </p>
                )}
              </div>

              {/* Expected Benefits */}
              <div className="space-y-2">
                <label
                  htmlFor="sponsor-benefits"
                  className="block text-[14px] font-semibold leading-5 text-white"
                >
                  Expected Benefits <span className="text-[#fdc700]">*</span>
                </label>
                <textarea
                  id="sponsor-benefits"
                  name="expectedBenefits"
                  required
                  rows={3}
                  value={values.expectedBenefits}
                  onChange={(e) =>
                    updateField("expectedBenefits", e.target.value)
                  }
                  placeholder="e.g. Event visibility, logo placement, or student engagement"
                  aria-invalid={Boolean(errors.expectedBenefits)}
                  className={`${inputSurfaceClass(Boolean(errors.expectedBenefits))} min-h-[96px] resize-y px-4 py-3`}
                />
                {errors.expectedBenefits && (
                  <p className="flex items-center gap-1.5 text-[12px] text-red-300">
                    <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    {errors.expectedBenefits}
                  </p>
                )}
              </div>
            </div>
          </fieldset>

          <div className="h-px w-full bg-white/10" />

          {/* Section 3: Contact Information */}
          <fieldset className="space-y-4 px-6 py-6 sm:px-10">
            <div>
              <legend className="text-[18px] font-bold leading-[26px] text-white">
                Contact Information
              </legend>
              <p className="mt-1 text-[13px] leading-5 text-white/65">
                Provide the details of the person we should follow up with.
              </p>
            </div>

            <div className="grid grid-cols-1 gap-4 pt-1 sm:grid-cols-2">
              {/* Contact Phone */}
              <div className="space-y-2">
                <label
                  htmlFor="sponsor-phone"
                  className="block text-[14px] font-semibold leading-5 text-white"
                >
                  Contact Phone Number <span className="text-[#fdc700]">*</span>
                </label>
                <input
                  id="sponsor-phone"
                  name="contactPhone"
                  type="tel"
                  required
                  autoComplete="tel"
                  value={values.contactPhone}
                  onChange={(e) => updateField("contactPhone", e.target.value)}
                  placeholder="e.g. +20 100 123 4567"
                  aria-invalid={Boolean(errors.contactPhone)}
                  className={`${inputSurfaceClass(Boolean(errors.contactPhone))} h-12 px-4`}
                />
                {errors.contactPhone ? (
                  <p className="flex items-center gap-1.5 text-[12px] text-red-300">
                    <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    {errors.contactPhone}
                  </p>
                ) : (
                  <p className="text-[12px] leading-[18px] text-white/60">
                    Include the country code.
                  </p>
                )}
              </div>

              {/* Contact Email */}
              <div className="space-y-2">
                <label
                  htmlFor="sponsor-email"
                  className="block text-[14px] font-semibold leading-5 text-white"
                >
                  Contact Email Address{" "}
                  <span className="text-[#fdc700]">*</span>
                </label>
                <div className="relative">
                  <Mail
                    className="pointer-events-none absolute left-4 top-1/2 h-5 w-5 -translate-y-1/2 text-white/55"
                    aria-hidden="true"
                  />
                  <input
                    id="sponsor-email"
                    name="contactEmail"
                    type="email"
                    required
                    autoComplete="email"
                    value={values.contactEmail}
                    onChange={(e) =>
                      updateField("contactEmail", e.target.value)
                    }
                    placeholder="e.g. contact@company.com"
                    aria-invalid={Boolean(errors.contactEmail)}
                    className={`${inputSurfaceClass(Boolean(errors.contactEmail))} h-12 pl-11 pr-4`}
                  />
                </div>
                {errors.contactEmail && (
                  <p className="flex items-center gap-1.5 text-[12px] text-red-300">
                    <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    {errors.contactEmail}
                  </p>
                )}
              </div>
            </div>
          </fieldset>

          <div className="h-px w-full bg-white/10" />

          {/* Section 4: Brand Assets */}
          <fieldset className="space-y-4 px-6 py-6 sm:px-10">
            <div>
              <legend className="text-[18px] font-bold leading-[26px] text-white">
                Brand Assets
              </legend>
              <p className="mt-1 text-[13px] leading-5 text-white/65">
                Upload the files we should use to represent your company.
              </p>
            </div>

            <div className="space-y-4 pt-1">
              {/* Company Logo Drop Zone */}
              <div className="space-y-2">
                <label
                  htmlFor="sponsor-logo-file"
                  className="block text-[14px] font-semibold leading-5 text-white"
                >
                  Company Logo <span className="text-[#fdc700]">*</span>
                </label>
                <p className="text-[12px] leading-[18px] text-[#a8b4d8]">
                  Upload your company&apos;s official logo.
                </p>

                <div
                  onDragOver={(e) => {
                    e.preventDefault();
                    setLogoDragActive(true);
                  }}
                  onDragLeave={() => setLogoDragActive(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setLogoDragActive(false);
                    handleLogoSelect(e.dataTransfer.files?.[0] ?? null);
                  }}
                  className={`flex flex-col gap-3 rounded-[14px] border border-dashed px-4 py-3 transition-colors sm:flex-row sm:items-center sm:justify-between ${
                    errors.logo
                      ? "border-red-400/75 bg-red-500/10"
                      : logoDragActive
                        ? "border-primary-blue bg-primary-blue/15"
                        : "border-white/30 bg-white/[0.05] hover:border-white/45"
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    {logoFile ? (
                      <div className="flex items-center gap-2.5">
                        <FileText
                          className="h-4 w-4 shrink-0 text-primary-yellow"
                          aria-hidden="true"
                        />
                        <div className="min-w-0">
                          <p className="truncate text-[13px] font-semibold text-white">
                            {logoFile.name}
                          </p>
                          <p className="text-[12px] text-white/60">
                            {formatBytes(logoFile.size)}
                          </p>
                        </div>
                      </div>
                    ) : (
                      <>
                        <p className="text-[13px] font-semibold leading-5 text-white">
                          Drag and drop a file here
                        </p>
                        <p className="text-[12px] leading-[18px] text-white/65">
                          SVG or PNG · Max 10 MB
                        </p>
                      </>
                    )}
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    {logoFile && (
                      <button
                        type="button"
                        onClick={() => {
                          setLogoFile(null);
                          if (logoInputRef.current) {
                            logoInputRef.current.value = "";
                          }
                        }}
                        aria-label="Remove logo file"
                        className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-[8px] border border-white/20 bg-white/[0.06] text-white/75 transition hover:bg-white/15 hover:text-white"
                      >
                        <X className="h-4 w-4" aria-hidden="true" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => logoInputRef.current?.click()}
                      className="inline-flex cursor-pointer items-center gap-2 rounded-[8px] border border-white/25 bg-white/[0.08] px-3.5 py-2 text-[13px] font-semibold text-white transition hover:bg-white/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-blue"
                    >
                      <Upload className="h-4 w-4" aria-hidden="true" />
                      {logoFile ? "Change file" : "Choose file"}
                    </button>
                  </div>

                  <input
                    ref={logoInputRef}
                    id="sponsor-logo-file"
                    type="file"
                    accept=".svg,.png,image/svg+xml,image/png"
                    className="sr-only"
                    onChange={(e) =>
                      handleLogoSelect(e.target.files?.[0] ?? null)
                    }
                  />
                </div>

                {errors.logo && (
                  <p className="flex items-center gap-1.5 text-[12px] text-red-300">
                    <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    {errors.logo}
                  </p>
                )}
              </div>

              {/* Brand Guidelines Drop Zone (Optional) */}
              <div className="space-y-2">
                <label
                  htmlFor="sponsor-guidelines-file"
                  className="block text-[14px] font-semibold leading-5 text-white"
                >
                  Brand / Visual Identity Guidelines
                </label>
                <p className="text-[12px] leading-[18px] text-[#a8b4d8]">
                  Share any rules for using your logo, colors, or typography.
                </p>

                <div
                  onDragOver={(e) => {
                    e.preventDefault();
                    setGuidelinesDragActive(true);
                  }}
                  onDragLeave={() => setGuidelinesDragActive(false)}
                  onDrop={(e) => {
                    e.preventDefault();
                    setGuidelinesDragActive(false);
                    handleGuidelinesSelect(e.dataTransfer.files?.[0] ?? null);
                  }}
                  className={`flex flex-col gap-3 rounded-[14px] border border-dashed px-4 py-3 transition-colors sm:flex-row sm:items-center sm:justify-between ${
                    errors.guidelines
                      ? "border-red-400/75 bg-red-500/10"
                      : guidelinesDragActive
                        ? "border-primary-blue bg-primary-blue/15"
                        : "border-white/30 bg-white/[0.05] hover:border-white/45"
                  }`}
                >
                  <div className="min-w-0 flex-1">
                    {guidelinesFile ? (
                      <div className="flex items-center gap-2.5">
                        <FileText
                          className="h-4 w-4 shrink-0 text-blue-300"
                          aria-hidden="true"
                        />
                        <div className="min-w-0">
                          <p className="truncate text-[13px] font-semibold text-white">
                            {guidelinesFile.name}
                          </p>
                          <p className="text-[12px] text-white/60">
                            {formatBytes(guidelinesFile.size)}
                          </p>
                        </div>
                      </div>
                    ) : (
                      <>
                        <p className="text-[13px] font-semibold leading-5 text-white">
                          Drag and drop a file here
                        </p>
                        <p className="text-[12px] leading-[18px] text-white/65">
                          Optional · PDF · Max 10 MB
                        </p>
                      </>
                    )}
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    {guidelinesFile && (
                      <button
                        type="button"
                        onClick={() => {
                          setGuidelinesFile(null);
                          if (guidelinesInputRef.current) {
                            guidelinesInputRef.current.value = "";
                          }
                        }}
                        aria-label="Remove brand guidelines file"
                        className="inline-flex h-9 w-9 cursor-pointer items-center justify-center rounded-[8px] border border-white/20 bg-white/[0.06] text-white/75 transition hover:bg-white/15 hover:text-white"
                      >
                        <X className="h-4 w-4" aria-hidden="true" />
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => guidelinesInputRef.current?.click()}
                      className="inline-flex cursor-pointer items-center gap-2 rounded-[8px] border border-white/25 bg-white/[0.08] px-3.5 py-2 text-[13px] font-semibold text-white transition hover:bg-white/15 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-blue"
                    >
                      <Upload className="h-4 w-4" aria-hidden="true" />
                      {guidelinesFile ? "Change file" : "Choose file"}
                    </button>
                  </div>

                  <input
                    ref={guidelinesInputRef}
                    id="sponsor-guidelines-file"
                    type="file"
                    accept=".pdf,application/pdf"
                    className="sr-only"
                    onChange={(e) =>
                      handleGuidelinesSelect(e.target.files?.[0] ?? null)
                    }
                  />
                </div>

                {errors.guidelines && (
                  <p className="flex items-center gap-1.5 text-[12px] text-red-300">
                    <AlertCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                    {errors.guidelines}
                  </p>
                )}
              </div>
            </div>
          </fieldset>

          <div className="h-px w-full bg-white/10" />

          {/* Form Actions */}
          <div className="flex flex-col-reverse gap-3 px-6 pb-6 pt-5 sm:flex-row sm:items-center sm:justify-end sm:px-10">
            <Link
              href="/sponsors"
              className="inline-flex items-center justify-center rounded-[14px] border border-white/25 bg-white/[0.05] px-6 py-3.5 text-[15px] font-semibold text-white transition hover:bg-white/10 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-blue"
            >
              Cancel
            </Link>
            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex cursor-pointer items-center justify-center gap-2.5 rounded-[14px] bg-[#fdc700] px-6 py-3.5 text-[15px] font-bold text-[#02040a] shadow-lg shadow-primary-yellow/20 transition hover:brightness-105 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-yellow focus-visible:ring-offset-2 focus-visible:ring-offset-[#02040a] disabled:cursor-not-allowed disabled:opacity-65"
            >
              {isSubmitting ? "Submitting..." : "Submit Application"}
              <ArrowRight className="h-[18px] w-[18px]" aria-hidden="true" />
            </button>
          </div>
        </form>

        {/* Bottom Return Link */}
        <div className="mt-5 flex justify-center">
          <Link
            href="/sponsors"
            className="inline-flex min-h-[44px] items-center text-[14px] font-bold text-[#fdc700] transition hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary-yellow"
          >
            Back to Sponsors
          </Link>
        </div>
      </div>
    </div>
  );
}

