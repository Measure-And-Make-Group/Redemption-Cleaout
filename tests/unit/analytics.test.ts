import { describe, expect, it, vi, beforeEach } from "vitest";
import { trackEvent } from "@/lib/analytics";
import { googleAdsConversionLabels, googleAdsId } from "@/content/business";

describe("trackEvent", () => {
  beforeEach(() => {
    delete window.gtag;
    delete window.dataLayer;
    window.localStorage.clear();
  });

  it("does nothing when gtag is unavailable", () => {
    expect(() => trackEvent({ name: "click_call", params: { location: "test" } })).not.toThrow();
  });

  it("forwards the event name and params to gtag when available", () => {
    const gtag = vi.fn();
    window.gtag = gtag;
    trackEvent({ name: "view_service", params: { service: "estate-cleanouts" } });
    expect(gtag).toHaveBeenCalledWith("event", "view_service", { service: "estate-cleanouts" });
  });

  it("does not fire a Google Ads conversion for non-conversion events", () => {
    const gtag = vi.fn();
    window.gtag = gtag;
    trackEvent({ name: "estimate_form_start" });
    expect(gtag).not.toHaveBeenCalledWith("event", "conversion", expect.anything());
  });

  it.each([
    ["generate_lead", { service: "Demolition", source: "Google Ads" }],
    ["click_call", { location: "header" }],
    ["click_text", { location: "mobile_bar" }],
  ] as const)("fires the %s Google Ads conversion", (name, params) => {
    const gtag = vi.fn();
    window.gtag = gtag;
    trackEvent({ name, params } as Parameters<typeof trackEvent>[0]);
    expect(gtag).toHaveBeenCalledWith("event", "conversion", {
      send_to: `${googleAdsId}/${googleAdsConversionLabels[name]}`,
    });
  });
});

describe("trackEvent with Google Tag Manager", () => {
  beforeEach(() => {
    delete window.gtag;
    window.localStorage.clear();
  });

  it("pushes to the dataLayer once the visitor has accepted", () => {
    window.localStorage.setItem("redemption-consent", "granted");
    window.dataLayer = [];
    trackEvent({ name: "generate_lead", params: { service: "Demolition", source: "Google Ads" } });
    expect(window.dataLayer).toContainEqual({
      event: "generate_lead",
      service: "Demolition",
      source: "Google Ads",
    });
  });

  it("does not push to the dataLayer before consent", () => {
    window.dataLayer = [];
    trackEvent({ name: "generate_lead", params: { service: "Demolition", source: "Google Ads" } });
    expect(window.dataLayer).toEqual([]);
  });
});
