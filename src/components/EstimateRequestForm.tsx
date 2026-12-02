"use client";

import { useId, useRef, useState, type FormEvent } from "react";
import {
  business,
  formatPhoneSmsHref,
  formatPhoneTelHref,
  leadFormEndpoint,
} from "@/content/business";
import { trackEvent } from "@/lib/analytics";
import { describeSource, readAttribution } from "@/lib/attribution";
import { estimateRequestSchema, type EstimateRequest } from "@/lib/validation";

type Status = "idle" | "sending" | "sent" | "error";

const SERVICE_OPTIONS = [
  "Full property cleanout",
  "Estate cleanout",
  "Junk removal",
  "Demolition",
  "Not sure yet",
] as const;

const TIMELINE_OPTIONS = [
  "As soon as possible",
  "Within 2 weeks",
  "Within a month",
  "Just getting a price",
] as const;

const inputClass =
  "mt-2 block w-full border border-heritage-black/25 bg-clean-white px-4 py-3 text-body-base text-heritage-black placeholder:text-steel-gray/70 focus:border-heritage-black focus:outline-none focus-visible:ring-2 focus-visible:ring-redemption-red";
const labelClass =
  "block font-condensed text-sm font-bold uppercase tracking-wide text-heritage-black";

/**
 * The estimate request form. Delivered by email to Dante (see
 * leadFormEndpoint in content/business.ts and LEADS_SETUP.md). Nothing is
 * stored on this site's server. Call and text stay visible at every step, and
 * the form never claims success unless the delivery service confirmed it.
 */
export function EstimateRequestForm() {
  const formId = useId();
  const [status, setStatus] = useState<Status>("idle");
  const [errors, setErrors] = useState<Partial<Record<keyof EstimateRequest, string>>>(
    {},
  );
  const startedRef = useRef(false);
  const statusRef = useRef<HTMLDivElement>(null);

  function markStarted() {
    if (startedRef.current) return;
    startedRef.current = true;
    trackEvent({ name: "estimate_form_start" });
  }

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    const data = Object.fromEntries(new FormData(form).entries());

    // Honeypot: real people never see or fill this field.
    if (typeof data._honey === "string" && data._honey.length > 0) {
      setStatus("sent");
      return;
    }

    const parsed = estimateRequestSchema.safeParse(data);
    if (!parsed.success) {
      const fieldErrors: Partial<Record<keyof EstimateRequest, string>> = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path[0] as keyof EstimateRequest;
        if (!fieldErrors[key]) fieldErrors[key] = issue.message;
      }
      setErrors(fieldErrors);
      const firstKey = Object.keys(fieldErrors)[0];
      if (firstKey) form.querySelector<HTMLElement>(`[name="${firstKey}"]`)?.focus();
      return;
    }

    setErrors({});
    setStatus("sending");
    const attribution = readAttribution();
    const source = describeSource(attribution);
    const lead = parsed.data;

    try {
      const response = await fetch(leadFormEndpoint, {
        method: "POST",
        headers: { "Content-Type": "application/json", Accept: "application/json" },
        body: JSON.stringify({
          _subject: `New estimate request: ${lead.service} in ${lead.city}`,
          _template: "table",
          _captcha: "false",
          Name: lead.name,
          Phone: lead.phone,
          Email: lead.email || "(not given)",
          "Property city": lead.city,
          "Service needed": lead.service,
          Timeline: lead.timeline,
          Details: lead.details || "(none)",
          "How they found us": source,
          "Landing page": attribution.landing_page ?? "",
          Campaign: attribution.utm_campaign ?? "",
          "Google Ads click ID":
            attribution.gclid ?? attribution.gbraid ?? attribution.wbraid ?? "",
        }),
      });
      const result = (await response.json().catch(() => ({}))) as {
        success?: string | boolean;
      };
      if (!response.ok || String(result.success) !== "true")
        throw new Error("not delivered");

      setStatus("sent");
      trackEvent({ name: "generate_lead", params: { service: lead.service, source } });
      form.reset();
    } catch {
      setStatus("error");
      trackEvent({ name: "estimate_form_error" });
    } finally {
      // Focus the result for screen readers, and centre it so the sticky
      // header never covers the confirmation or error message.
      requestAnimationFrame(() => {
        const el = statusRef.current;
        if (!el) return;
        el.focus({ preventScroll: true });
        el.scrollIntoView({ block: "center" });
      });
    }
  }

  if (status === "sent") {
    return (
      <div id="estimate-form-anchor" className="frame-double">
        <div
          ref={statusRef}
          tabIndex={-1}
          role="status"
          className="bg-warm-concrete p-8 focus:outline-none"
        >
          <p className="eyebrow-plain text-steel-gray">Request received</p>
          <h3 className="mt-3 font-display text-xl font-semibold text-heritage-black">
            Thanks. Dante will be in touch shortly.
          </h3>
          <p className="mt-4 max-w-measure text-body-base text-steel-gray">
            To speed up your estimate, text a few photos of the rooms, items, or structure
            to {business.phoneDisplay}.
          </p>
          <div className="mt-7 flex flex-col gap-3 sm:flex-row">
            <a
              href={formatPhoneSmsHref()}
              className="btn-primary"
              onClick={() =>
                trackEvent({ name: "click_text", params: { location: "form_success" } })
              }
            >
              Text Photos
            </a>
            <a href={formatPhoneTelHref()} className="btn-secondary">
              Call {business.phoneDisplay}
            </a>
          </div>
        </div>
      </div>
    );
  }

  const fieldError = (key: keyof EstimateRequest) =>
    errors[key] ? (
      <p
        id={`${formId}-${key}-error`}
        className="mt-2 text-sm font-semibold text-redemption-red"
      >
        {errors[key]}
      </p>
    ) : null;

  const describedBy = (key: keyof EstimateRequest) =>
    errors[key] ? `${formId}-${key}-error` : undefined;

  return (
    <div id="estimate-form-anchor">
      <form
        noValidate
        onSubmit={handleSubmit}
        onFocus={markStarted}
        aria-label="Request a free estimate"
        className="frame-double"
      >
        <div className="grid gap-6 bg-warm-concrete p-6 sm:grid-cols-2 sm:p-8">
          <div>
            <label htmlFor={`${formId}-name`} className={labelClass}>
              Name
            </label>
            <input
              id={`${formId}-name`}
              name="name"
              autoComplete="name"
              required
              aria-invalid={Boolean(errors.name)}
              aria-describedby={describedBy("name")}
              className={inputClass}
            />
            {fieldError("name")}
          </div>

          <div>
            <label htmlFor={`${formId}-phone`} className={labelClass}>
              Phone
            </label>
            <input
              id={`${formId}-phone`}
              name="phone"
              type="tel"
              autoComplete="tel"
              inputMode="tel"
              required
              aria-invalid={Boolean(errors.phone)}
              aria-describedby={describedBy("phone")}
              className={inputClass}
            />
            {fieldError("phone")}
          </div>

          <div>
            <label htmlFor={`${formId}-email`} className={labelClass}>
              Email{" "}
              <span className="font-normal normal-case text-steel-gray">(optional)</span>
            </label>
            <input
              id={`${formId}-email`}
              name="email"
              type="email"
              autoComplete="email"
              aria-invalid={Boolean(errors.email)}
              aria-describedby={describedBy("email")}
              className={inputClass}
            />
            {fieldError("email")}
          </div>

          <div>
            <label htmlFor={`${formId}-city`} className={labelClass}>
              Property city
            </label>
            <input
              id={`${formId}-city`}
              name="city"
              autoComplete="address-level2"
              required
              placeholder="e.g. Troy"
              aria-invalid={Boolean(errors.city)}
              aria-describedby={describedBy("city")}
              className={inputClass}
            />
            {fieldError("city")}
          </div>

          <div>
            <label htmlFor={`${formId}-service`} className={labelClass}>
              What do you need?
            </label>
            <select
              id={`${formId}-service`}
              name="service"
              required
              defaultValue=""
              aria-invalid={Boolean(errors.service)}
              aria-describedby={describedBy("service")}
              className={inputClass}
            >
              <option value="" disabled>
                Choose one
              </option>
              {SERVICE_OPTIONS.map((option) => (
                <option key={option}>{option}</option>
              ))}
            </select>
            {fieldError("service")}
          </div>

          <div>
            <label htmlFor={`${formId}-timeline`} className={labelClass}>
              Timeline
            </label>
            <select
              id={`${formId}-timeline`}
              name="timeline"
              required
              defaultValue=""
              aria-invalid={Boolean(errors.timeline)}
              aria-describedby={describedBy("timeline")}
              className={inputClass}
            >
              <option value="" disabled>
                Choose one
              </option>
              {TIMELINE_OPTIONS.map((option) => (
                <option key={option}>{option}</option>
              ))}
            </select>
            {fieldError("timeline")}
          </div>

          <div className="sm:col-span-2">
            <label htmlFor={`${formId}-details`} className={labelClass}>
              What needs to go?{" "}
              <span className="font-normal normal-case text-steel-gray">(optional)</span>
            </label>
            <textarea
              id={`${formId}-details`}
              name="details"
              rows={4}
              placeholder="Rooms, items, or structure. Any deadline, stairs, or belongings to set aside."
              aria-invalid={Boolean(errors.details)}
              aria-describedby={describedBy("details")}
              className={inputClass}
            />
            {fieldError("details")}
          </div>

          {/* Honeypot — hidden from people and assistive tech. */}
          <div aria-hidden="true" className="hidden">
            <label>
              Leave this empty
              <input name="_honey" tabIndex={-1} autoComplete="off" />
            </label>
          </div>

          <div className="sm:col-span-2">
            {status === "error" && (
              <div
                ref={statusRef}
                tabIndex={-1}
                role="alert"
                className="mb-5 border-l-2 border-redemption-red bg-clean-white p-4 text-body-base text-heritage-black focus:outline-none"
              >
                Your request didn&apos;t go through. Please try again, or call or text{" "}
                <a href={formatPhoneTelHref()} className="font-semibold underline">
                  {business.phoneDisplay}
                </a>{" "}
                and we&apos;ll take it from there.
              </div>
            )}
            <button type="submit" className="btn-primary" disabled={status === "sending"}>
              {status === "sending" ? "Sending…" : "Get My Free Estimate"}
              <span aria-hidden="true" className="btn-arrow">
                &rarr;
              </span>
            </button>
            <p className="mt-4 text-sm text-steel-gray">
              Free, no obligation. We only use this to reply about your project. Rather
              talk now?{" "}
              <a
                href={formatPhoneTelHref()}
                className="font-semibold text-heritage-black underline underline-offset-4"
                onClick={() =>
                  trackEvent({
                    name: "click_call",
                    params: { location: "estimate_form" },
                  })
                }
              >
                Call
              </a>{" "}
              or{" "}
              <a
                href={formatPhoneSmsHref()}
                className="font-semibold text-heritage-black underline underline-offset-4"
                onClick={() =>
                  trackEvent({
                    name: "click_text",
                    params: { location: "estimate_form" },
                  })
                }
              >
                text photos
              </a>{" "}
              to {business.phoneDisplay}.
            </p>
          </div>
        </div>
      </form>
    </div>
  );
}
