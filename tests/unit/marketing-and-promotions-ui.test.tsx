import React from "react";
import { act, fireEvent, render, screen } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { MarketingWorkspacePayload } from "@/modules/marketing/marketing.service";
import {
  evaluateAutomaticPromotions,
  evaluateStoreCoupon,
} from "@/modules/marketing/promotion-evaluator";
import {
  MarketingHubView,
  StoreCouponsView,
} from "@/modules/marketing/ui/merchant-marketing-suite";
import { StorefrontWishlistView } from "@/modules/marketing/ui/storefront-retention-views";
import { SuperadminSaasCouponsView } from "@/modules/marketing/ui/superadmin-saas-coupons-view";
import {
  clearStoreWishlist,
  readStoreWishlist,
  toggleStoreWishlistItem,
} from "@/modules/marketing/wishlist-store";
import { buildDefaultThemeConfig } from "@/modules/storefront/theme-config";

vi.mock("next/navigation", () => ({
  useRouter: () => ({
    refresh: vi.fn(),
    push: vi.fn(),
  }),
}));

const MOCK_MARKETING: MarketingWorkspacePayload = {
  store: {
    id: "st-010",
    slug: "atelier-sur",
    name: "Atelier Sur",
    currencyCode: "USD",
  },
  role: "OWNER",
  summary: {
    activeCouponsCount: 1,
    totalCouponRedemptions: 4,
    activePromotionsCount: 1,
    openAbandonedCartsCount: 2,
    recoverableCartValueFormatted: "US$ 297.00",
    sentCampaignsCount: 1,
    totalLoyaltyPointsIssued: 650,
    pendingReviewsCount: 1,
    openReturnsCount: 0,
  },
  coupons: [
    {
      id: "cp-1",
      code: "ATELIER15",
      description: "Lanzamiento",
      discountType: "PERCENTAGE",
      discountValue: 1500,
      discountLabel: "15% dto.",
      minOrderMinor: 5000,
      minOrderFormatted: "US$ 50.00",
      maxUses: 100,
      usedCount: 4,
      isActive: true,
      expiresAt: null,
      createdAt: "2026-12-14T10:00:00.000Z",
    },
  ],
  promotions: [],
  abandonedCarts: [],
  campaigns: [],
  loyalty: {
    isEnabled: true,
    pointsPerUnit: 1,
    unitAmountMinor: 100,
    unitAmountFormatted: "US$ 1.00",
    redemptionPointsStep: 100,
    redemptionDiscountMinor: 500,
    redemptionDiscountFormatted: "US$ 5.00",
    topMembers: [],
  },
  segments: [],
  reviews: [],
  returns: [],
  recentOrdersForReturns: [],
};

describe("Epic 010 — Integer Promotion Evaluator, Isolated Wishlist (`#099`), Marketing Suite & SaaS Coupons UI", () => {
  beforeEach(() => {
    window.localStorage.clear();
  });

  it("caps fixed coupon discounts at cart subtotal (`CB-01`) and computes basis-point percentage discounts accurately (`RF-01`)", () => {
    // Fixed $100 coupon applied to $40 cart MUST cap at $40 (finalSubtotalMinor = 0, never negative)
    const capped = evaluateStoreCoupon({
      coupon: {
        code: "BONO100",
        discountType: "FIXED_AMOUNT",
        discountValue: 10000,
        minOrderMinor: 0,
        maxUses: null,
        usedCount: 0,
        isActive: true,
        expiresAt: null,
      },
      subtotalMinor: 4000,
    });
    expect(capped.valid).toBe(true);
    expect(capped.discountMinor).toBe(4000);
    expect(capped.finalSubtotalMinor).toBe(0);

    // 15% (1500 bps) on $200.00 (20000 minor) = $30.00 (3000 minor)
    const pct = evaluateStoreCoupon({
      coupon: {
        code: "VIP15",
        discountType: "PERCENTAGE",
        discountValue: 1500,
        minOrderMinor: 10000,
        maxUses: 10,
        usedCount: 2,
        isActive: true,
        expiresAt: null,
      },
      subtotalMinor: 20000,
    });
    expect(pct.valid).toBe(true);
    expect(pct.discountMinor).toBe(3000);
    expect(pct.finalSubtotalMinor).toBe(17000);

    // Automatic volume + free shipping rules
    const auto = evaluateAutomaticPromotions({
      promotions: [
        {
          name: "10% desde 3 piezas",
          ruleType: "VOLUME_QUANTITY_PERCENT",
          thresholdValue: 3,
          rewardValue: 1000,
          isActive: true,
        },
        {
          name: "Envío gratis desde $150",
          ruleType: "FREE_SHIPPING_THRESHOLD",
          thresholdValue: 15000,
          rewardValue: 0,
          isActive: true,
        },
      ],
      subtotalMinor: 18000,
      totalQuantity: 3,
    });
    expect(auto.discountMinor).toBe(1800);
    expect(auto.freeShippingUnlocked).toBe(true);
  });

  it("isolates `#099` buyer wishlists strictly per `storeSlug` (`RF-04`) and renders StorefrontWishlistView", () => {
    toggleStoreWishlistItem("tienda-a", {
      productId: "prod-1",
      productSlug: "lampara-akari",
      variantId: "var-1",
      title: "Lámpara Akari 04",
      variantTitle: "Aluminio",
      priceFormatted: "US$ 240.00",
      priceMinor: 24000,
      imageUrl: "/demo-catalog/piece-01.png",
    });

    expect(readStoreWishlist("tienda-a")).toHaveLength(1);
    expect(readStoreWishlist("tienda-b")).toHaveLength(0);

    const theme = buildDefaultThemeConfig({ storeName: "Tienda A" });
    render(
      <StorefrontWishlistView
        storeSlug="tienda-a"
        storeName="Tienda A"
        theme={theme}
      />,
    );

    expect(screen.getByText("Lámpara Akari 04")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: /Vaciar favoritos/i }));
    expect(readStoreWishlist("tienda-a")).toHaveLength(0);
    act(() => {
      clearStoreWishlist("tienda-a");
    });
  });

  it("renders `#050` MarketingHubView, `#051` StoreCouponsView, and `#124` SuperadminSaasCouponsView", () => {
    const { unmount } = render(
      <MarketingHubView initialData={MOCK_MARKETING} />,
    );
    expect(
      screen.getByText(/Centro de marketing y retención/i),
    ).toBeInTheDocument();
    expect(screen.getByText("US$ 297.00")).toBeInTheDocument();
    unmount();

    const u2 = render(<StoreCouponsView initialData={MOCK_MARKETING} />);
    expect(screen.getByText("ATELIER15")).toBeInTheDocument();
    u2.unmount();

    render(
      <SuperadminSaasCouponsView
        initialCoupons={[
          {
            id: "sc-1",
            code: "LATAM25",
            description: "Alianza regional",
            discountType: "PERCENTAGE",
            discountValue: 2500,
            discountLabel: "25% dto.",
            applicableTiers: ["STARTER", "PROFESSIONAL"],
            maxRedemptions: 50,
            redeemedCount: 3,
            isActive: true,
            createdAt: "2026-12-14T10:00:00.000Z",
          },
        ]}
      />,
    );
    expect(screen.getByText("LATAM25")).toBeInTheDocument();
  });
});
