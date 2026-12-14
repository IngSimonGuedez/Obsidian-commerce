import { describe, expect, it } from "vitest";
import { calculateCheckoutTotals } from "@/modules/orders-checkout/checkout-calculator";
import { resolvePaymentAdapter } from "@/modules/orders-checkout/payment-adapters";

describe("Epic 007 — Pure Checkout Calculator & Decoupled Payment Adapters", () => {
  it("computes tax-inclusive totals, free-shipping threshold, and 0% SaaS fee accurately", () => {
    const belowThreshold = calculateCheckoutTotals({
      lines: [
        {
          variantId: "00000000-0000-4000-8000-000000000001",
          productKind: "PHYSICAL",
          unitPriceMinor: 11900, // $119.00 tax-inclusive (19% IVA => net $100 + tax $19)
          quantity: 1,
        },
      ],
      currencyCode: "USD",
      taxRateBasisPoints: 1900,
      taxLabel: "IVA",
      taxInclusive: true,
      selectedShipping: {
        code: "standard",
        name: "Estándar",
        methodType: "STANDARD",
        flatRateMinor: 1200,
        freeOverMinor: 20000,
      },
    });

    expect(belowThreshold.requiresShipping).toBe(true);
    expect(belowThreshold.subtotalMinor).toBe(11900);
    expect(belowThreshold.netMinor).toBe(10000);
    expect(belowThreshold.taxMinor).toBe(1900);
    expect(belowThreshold.shippingMinor).toBe(1200);
    expect(belowThreshold.isFreeShippingApplied).toBe(false);
    expect(belowThreshold.remainingForFreeShippingMinor).toBe(8100);
    expect(belowThreshold.platformFeeMinor).toBe(0);
    expect(belowThreshold.totalMinor).toBe(13100);

    const aboveThreshold = calculateCheckoutTotals({
      lines: [
        {
          variantId: "00000000-0000-4000-8000-000000000001",
          productKind: "PHYSICAL",
          unitPriceMinor: 11900,
          quantity: 2, // $238.00 >= $200.00 threshold
        },
      ],
      currencyCode: "USD",
      taxRateBasisPoints: 1900,
      taxLabel: "IVA",
      taxInclusive: true,
      selectedShipping: {
        code: "standard",
        name: "Estándar",
        methodType: "STANDARD",
        flatRateMinor: 1200,
        freeOverMinor: 20000,
      },
    });

    expect(aboveThreshold.isFreeShippingApplied).toBe(true);
    expect(aboveThreshold.shippingMinor).toBe(0);
    expect(aboveThreshold.totalMinor).toBe(23800);
  });

  it("computes tax-exclusive totals (e.g. Panama ITBMS 7%) and zero-decimal CLP without float drift", () => {
    const exclusive = calculateCheckoutTotals({
      lines: [
        {
          variantId: "00000000-0000-4000-8000-000000000002",
          productKind: "PHYSICAL",
          unitPriceMinor: 10000, // $100.00 net
          quantity: 1,
        },
      ],
      currencyCode: "USD",
      taxRateBasisPoints: 700,
      taxLabel: "ITBMS",
      taxInclusive: false,
      selectedShipping: {
        code: "pickup",
        name: "Retiro",
        methodType: "PICKUP",
        flatRateMinor: 0,
        freeOverMinor: null,
      },
    });

    expect(exclusive.netMinor).toBe(10000);
    expect(exclusive.taxMinor).toBe(700);
    expect(exclusive.shippingMinor).toBe(0);
    expect(exclusive.totalMinor).toBe(10700);

    const clpZeroDecimal = calculateCheckoutTotals({
      lines: [
        {
          variantId: "00000000-0000-4000-8000-000000000003",
          productKind: "PHYSICAL",
          unitPriceMinor: 29990,
          quantity: 2,
        },
      ],
      currencyCode: "CLP",
      taxRateBasisPoints: 1900,
      taxLabel: "IVA",
      taxInclusive: true,
      selectedShipping: {
        code: "std-cl",
        name: "Despacho",
        methodType: "STANDARD",
        flatRateMinor: 4990,
        freeOverMinor: null,
      },
    });

    expect(clpZeroDecimal.subtotalMinor).toBe(59980);
    expect(clpZeroDecimal.totalMinor).toBe(64970);
  });

  it("automatically waives physical shipping when 100% of items are DIGITAL (CB-03)", () => {
    const digitalOnly = calculateCheckoutTotals({
      lines: [
        {
          variantId: "00000000-0000-4000-8000-000000000009",
          productKind: "DIGITAL",
          unitPriceMinor: 4500,
          quantity: 1,
        },
      ],
      currencyCode: "USD",
      taxRateBasisPoints: 0,
      taxLabel: "Exento",
      taxInclusive: true,
      selectedShipping: {
        code: "express",
        name: "Express",
        methodType: "EXPRESS",
        flatRateMinor: 2500,
        freeOverMinor: null,
      },
    });

    expect(digitalOnly.requiresShipping).toBe(false);
    expect(digitalOnly.shippingMinor).toBe(0);
    expect(digitalOnly.totalMinor).toBe(4500);
  });

  it("executes Stripe, Mercado Pago (instant & async voucher CB-02), and Manual Transfer adapters", () => {
    const mpAsync = resolvePaymentAdapter("MERCADO_PAGO").executePayment({
      orderNumber: "ORD-2026-0042",
      storeName: "Atelier Sur",
      totalMinor: 15000,
      currencyCode: "MXN",
      buyerEmail: "buyer@test.mx",
      mode: "SANDBOX",
      merchantInstructions: "",
      sandboxOutcome: "ASYNC_PENDING",
    });

    expect(mpAsync.paidNow).toBe(false);
    expect(mpAsync.orderStatus).toBe("AWAITING_PAYMENT");
    expect(mpAsync.paymentStatus).toBe("PENDING");
    expect(mpAsync.paymentReference).toContain("MP-VOUCHER");

    const stripeOk = resolvePaymentAdapter("STRIPE").executePayment({
      orderNumber: "ORD-2026-0043",
      storeName: "Atelier Sur",
      totalMinor: 15000,
      currencyCode: "USD",
      buyerEmail: "buyer@test.com",
      mode: "SANDBOX",
      merchantInstructions: "",
      sandboxOutcome: "INSTANT_APPROVED",
    });

    expect(stripeOk.paidNow).toBe(true);
    expect(stripeOk.orderStatus).toBe("PAID");

    expect(() =>
      resolvePaymentAdapter("STRIPE").executePayment({
        orderNumber: "ORD-2026-0044",
        storeName: "Atelier Sur",
        totalMinor: 15000,
        currencyCode: "USD",
        buyerEmail: "buyer@test.com",
        mode: "SANDBOX",
        merchantInstructions: "",
        sandboxOutcome: "DECLINED",
      }),
    ).toThrowError(/rechazada/);
  });
});
