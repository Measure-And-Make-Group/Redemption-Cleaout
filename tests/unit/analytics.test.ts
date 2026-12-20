import { afterEach, describe, expect, it, vi, beforeEach } from "vitest";
import { fireEvent } from "@testing-library/react";
import {
  OPT_IN_CONSENT_REGIONS,
  googleAdsInitScript,
  installPhoneLinkTracking,
  setEnhancedConversionData,
  trackEvent,
} from "@/lib/analytics";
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

describe("site-wide call/text link tracking", () => {
  let remove: () => void;

  beforeEach(() => {
    delete window.dataLayer;
    window.localStorage.clear();
    document.body.innerHTML = "";
    remove = installPhoneLinkTracking();
  });
  afterEach(() => remove());

  function click(html: string) {
    document.body.innerHTML = html;
    const link = document.querySelector("a")!;
    // Stop jsdom from attempting tel:/sms: navigation.
    link.addEventListener("click", (e) => e.preventDefault());
    fireEvent.click(link.querySelector("span") ?? link);
  }

  function conversions(gtag: ReturnType<typeof vi.fn>) {
    return gtag.mock.calls.filter((c) => c[0] === "event" && c[1] === "conversion");
  }

  it("fires Click to Call exactly once for a tel: link", () => {
    const gtag = vi.fn();
    window.gtag = gtag;
    click('<footer><a href="tel:+12483219609"><span>Call</span></a></footer>');
    expect(gtag).toHaveBeenCalledWith("event", "click_call", { location: "footer" });
    expect(conversions(gtag)).toEqual([
      ["event", "conversion", { send_to: "AW-18532058947/O-_LCLrsl8gdEMOO44RF" }],
    ]);
  });

  it("fires Click to Text exactly once for an sms: link, using data-track-location", () => {
    const gtag = vi.fn();
    window.gtag = gtag;
    click('<div data-track-location="form_success"><a href="sms:+12483219609">Text</a></div>');
    expect(gtag).toHaveBeenCalledWith("event", "click_text", { location: "form_success" });
    expect(conversions(gtag)).toEqual([
      ["event", "conversion", { send_to: "AW-18532058947/P4D3CL3sl8gdEMOO44RF" }],
    ]);
  });

  it("ignores ordinary links", () => {
    const gtag = vi.fn();
    window.gtag = gtag;
    click('<a href="/request-walkthrough">Estimate</a>');
    expect(gtag).not.toHaveBeenCalled();
  });

  it("stops listening once removed", () => {
    const gtag = vi.fn();
    window.gtag = gtag;
    remove();
    click('<a href="tel:+12483219609">Call</a>');
    expect(gtag).not.toHaveBeenCalled();
    remove = () => {};
  });
});

describe("Enhanced Conversions user data", () => {
  beforeEach(() => window.localStorage.clear());

  it("normalizes email and phone (E.164) for gtag user_data", () => {
    const gtag = vi.fn();
    window.gtag = gtag;
    setEnhancedConversionData({ email: " Pat@Example.com ", phone: "(248) 555-0100" });
    expect(gtag).toHaveBeenCalledWith("set", "user_data", {
      email: "pat@example.com",
      phone_number: "+12485550100",
    });
  });

  it("omits an empty email", () => {
    const gtag = vi.fn();
    window.gtag = gtag;
    setEnhancedConversionData({ email: "", phone: "1-248-555-0100" });
    expect(gtag).toHaveBeenCalledWith("set", "user_data", { phone_number: "+12485550100" });
  });

  it("sends nothing after the visitor declined", () => {
    window.localStorage.setItem("redemption-consent", "denied");
    const gtag = vi.fn();
    window.gtag = gtag;
    setEnhancedConversionData({ email: "pat@example.com", phone: "2485550100" });
    expect(gtag).not.toHaveBeenCalled();
  });
});

describe("Google Ads init script (Consent Mode v2)", () => {
  function run(saved: string | null) {
    window.localStorage.clear();
    if (saved) window.localStorage.setItem("redemption-consent", saved);
    const gtag = vi.fn();
    window.gtag = gtag;
    new Function(
      googleAdsInitScript({
        googleAdsId: "AW-18532058947",
        websiteCallLabel: "2m-XCMDsl8gdEMOO44RF",
        phoneConversionNumber: "(248) 321-9609",
      }),
    )();
    return gtag.mock.calls;
  }

  it("defaults to denied in the EEA/UK/CH and granted elsewhere when unanswered", () => {
    const calls = run(null).filter((c) => c[0] === "consent");
    expect(calls).toHaveLength(2);
    expect(calls[0]![2]).toMatchObject({ ad_storage: "denied", ad_user_data: "denied" });
    expect(calls[0]![2].region).toEqual(expect.arrayContaining(["DE", "FR", "GB", "CH", "NO"]));
    expect(calls[0]![2].region).not.toContain("US");
    expect(calls[1]![2]).toMatchObject({
      ad_storage: "granted",
      ad_user_data: "granted",
      ad_personalization: "granted",
      analytics_storage: "granted",
    });
    expect(calls[1]![2].region).toBeUndefined();
    expect(OPT_IN_CONSENT_REGIONS).toHaveLength(32);
  });

  it("honors a saved Decline everywhere", () => {
    const calls = run("denied").filter((c) => c[0] === "consent");
    expect(calls).toHaveLength(1);
    expect(calls[0]![2]).toMatchObject({ ad_storage: "denied", ad_user_data: "denied" });
    expect(calls[0]![2].region).toBeUndefined();
  });

  it("enables url_passthrough and Enhanced Conversions on the Ads tag", () => {
    const calls = run(null);
    expect(calls).toContainEqual(["set", "url_passthrough", true]);
    expect(calls).toContainEqual([
      "config",
      "AW-18532058947",
      { allow_enhanced_conversions: true },
    ]);
  });
});
