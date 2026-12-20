import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { EstimateRequestForm } from "@/components/EstimateRequestForm";
import { estimateRequestSchema } from "@/lib/validation";

function fill() {
  fireEvent.change(screen.getByLabelText(/^name/i), { target: { value: "Pat Lee" } });
  fireEvent.change(screen.getByLabelText(/^phone/i), {
    target: { value: "(248) 555-0100" },
  });
  fireEvent.change(screen.getByLabelText(/property city/i), {
    target: { value: "Troy" },
  });
  fireEvent.change(screen.getByLabelText(/what do you need/i), {
    target: { value: "Estate cleanout" },
  });
  fireEvent.change(screen.getByLabelText(/timeline/i), {
    target: { value: "Within 2 weeks" },
  });
}

describe("EstimateRequestForm", () => {
  beforeEach(() => {
    delete window.gtag;
    window.dataLayer = [];
    window.sessionStorage.clear();
    // GTM's dataLayer only receives events after the visitor accepts.
    window.localStorage.setItem("redemption-consent", "granted");
  });
  afterEach(() => vi.restoreAllMocks());

  it("shows field errors and sends nothing when required fields are empty", () => {
    const fetchSpy = vi.spyOn(global, "fetch");
    render(<EstimateRequestForm />);
    fireEvent.click(screen.getByRole("button", { name: /get my free estimate/i }));
    expect(screen.getByText(/please enter your name/i)).toBeInTheDocument();
    expect(screen.getByText(/10-digit phone number/i)).toBeInTheDocument();
    expect(fetchSpy).not.toHaveBeenCalled();
  });

  it("sends the request, confirms it, and records a lead event", async () => {
    const fetchSpy = vi
      .spyOn(global, "fetch")
      .mockResolvedValue(
        new Response(JSON.stringify({ success: "true" }), { status: 200 }),
      );
    render(<EstimateRequestForm />);
    fill();
    fireEvent.click(screen.getByRole("button", { name: /get my free estimate/i }));

    expect(await screen.findByText(/dante will be in touch/i)).toBeInTheDocument();
    const body = JSON.parse((fetchSpy.mock.calls[0]?.[1] as RequestInit).body as string);
    expect(body["Property city"]).toBe("Troy");
    expect(body["Service needed"]).toBe("Estate cleanout");
    expect(body._subject).toMatch(/Estate cleanout in Troy/);
    expect(window.dataLayer).toContainEqual(
      expect.objectContaining({ event: "generate_lead", service: "Estate cleanout" }),
    );
    expect(screen.getByRole("link", { name: "Text Photos" })).toHaveAttribute(
      "href",
      "sms:+12483219609",
    );
  });

  it("never claims success when delivery fails, and offers call/text instead", async () => {
    vi.spyOn(global, "fetch").mockResolvedValue(new Response("{}", { status: 500 }));
    render(<EstimateRequestForm />);
    fill();
    fireEvent.click(screen.getByRole("button", { name: /get my free estimate/i }));
    await waitFor(() =>
      expect(screen.getByRole("alert")).toHaveTextContent(/didn.t go through/i),
    );
    expect(screen.queryByText(/dante will be in touch/i)).not.toBeInTheDocument();
  });

  it("sends Enhanced Conversions data with the lead conversion only after confirmed delivery", async () => {
    vi.spyOn(global, "fetch").mockResolvedValue(
      new Response(JSON.stringify({ success: "true" }), { status: 200 }),
    );
    const gtag = vi.fn();
    window.gtag = gtag;
    render(<EstimateRequestForm />);
    fill();
    fireEvent.change(screen.getByLabelText(/^email/i), {
      target: { value: "Pat@Example.com" },
    });
    fireEvent.click(screen.getByRole("button", { name: /get my free estimate/i }));
    await screen.findByText(/dante will be in touch/i);

    const calls = gtag.mock.calls;
    const userDataAt = calls.findIndex((c) => c[0] === "set" && c[1] === "user_data");
    const conversionAt = calls.findIndex(
      (c) =>
        c[0] === "event" &&
        c[1] === "conversion" &&
        c[2]?.send_to === "AW-18532058947/-NKtCL_rl8gdEMOO44RF",
    );
    expect(calls[userDataAt]?.[2]).toEqual({
      email: "pat@example.com",
      phone_number: "+12485550100",
    });
    expect(conversionAt).toBeGreaterThan(userDataAt);
    // The success screen's Call/Text links no longer fire their own events;
    // the site-wide listener in Analytics.tsx handles them.
    gtag.mockClear();
    fireEvent.click(screen.getByRole("link", { name: "Text Photos" }));
    expect(gtag).not.toHaveBeenCalled();
  });

  it("sends no Enhanced Conversions data or lead conversion when delivery fails", async () => {
    vi.spyOn(global, "fetch").mockResolvedValue(
      new Response(JSON.stringify({ success: "false" }), { status: 200 }),
    );
    const gtag = vi.fn();
    window.gtag = gtag;
    render(<EstimateRequestForm />);
    fill();
    fireEvent.click(screen.getByRole("button", { name: /get my free estimate/i }));
    await screen.findByRole("alert");
    expect(gtag).not.toHaveBeenCalledWith("set", "user_data", expect.anything());
    expect(gtag).not.toHaveBeenCalledWith("event", "generate_lead", expect.anything());
    expect(gtag).not.toHaveBeenCalledWith("event", "conversion", expect.anything());
  });

  it("silently drops honeypot submissions", async () => {
    const fetchSpy = vi.spyOn(global, "fetch");
    const { container } = render(<EstimateRequestForm />);
    fill();
    fireEvent.change(container.querySelector('input[name="_honey"]')!, {
      target: { value: "bot" },
    });
    fireEvent.click(screen.getByRole("button", { name: /get my free estimate/i }));
    expect(await screen.findByText(/request received/i)).toBeInTheDocument();
    expect(fetchSpy).not.toHaveBeenCalled();
  });
});

describe("estimateRequestSchema", () => {
  const base = {
    name: "Pat",
    phone: "248-555-0100",
    city: "Troy",
    service: "Demolition",
    timeline: "Just getting a price",
  };
  it("accepts 10- and 11-digit US numbers and a blank email", () => {
    expect(estimateRequestSchema.safeParse({ ...base, email: "" }).success).toBe(true);
    expect(
      estimateRequestSchema.safeParse({ ...base, phone: "+1 248 555 0100" }).success,
    ).toBe(true);
  });
  it("rejects short phone numbers and bad emails", () => {
    expect(estimateRequestSchema.safeParse({ ...base, phone: "555-0100" }).success).toBe(
      false,
    );
    expect(estimateRequestSchema.safeParse({ ...base, email: "nope" }).success).toBe(
      false,
    );
  });
});
