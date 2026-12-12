import { describe, expect, it } from "vitest";
import {
  CurrencyMismatchError,
  InvalidMoneyAmountError,
} from "@/shared/domain/errors";
import { CURRENCY_CATALOG, Money } from "@/shared/domain/money";
import { formatInStoreTimezone, toUtcIsoString } from "@/shared/domain/utc-date";

describe("Money value object & UTC primitives", () => {
  it("exposes all 9 approved LATAM and global ISO 4217 currencies", () => {
    expect(Object.keys(CURRENCY_CATALOG)).toEqual([
      "USD",
      "MXN",
      "COP",
      "PEN",
      "CLP",
      "ARS",
      "BRL",
      "DOP",
      "EUR",
    ]);
  });

  it("eliminates floating-point drift on 0.1 + 0.2 and tricky 19.99 parsing", () => {
    const a = Money.fromMajor("0.10", "USD");
    const b = Money.fromMajor("0.20", "USD");
    const sum = a.add(b);

    expect(sum.amountMinor).toBe(30);
    expect(sum.toMajorString()).toBe("0.30");

    const tricky = Money.fromMajor("19.99", "MXN");
    expect(tricky.amountMinor).toBe(1999);
    expect(tricky.multiplyByQuantity(3).toMajorString()).toBe("59.97");
  });

  it("enforces zero decimals for CLP and rejects fractional CLP strings", () => {
    const clp = Money.fromMajor("15990", "CLP");
    expect(clp.amountMinor).toBe(15990);
    expect(clp.toMajorString()).toBe("15990");

    expect(() => Money.fromMajor("15990.50", "CLP")).toThrowError(
      InvalidMoneyAmountError,
    );
    expect(() => Money.fromMinor(12.5, "USD")).toThrowError(InvalidMoneyAmountError);
  });

  it("throws CurrencyMismatchError when adding two different currencies", () => {
    const usd = Money.fromMajor("50.00", "USD");
    const cop = Money.fromMajor("200000.00", "COP");

    expect(() => usd.add(cop)).toThrowError(CurrencyMismatchError);
    expect(() => cop.subtract(usd)).toThrowError(CurrencyMismatchError);
  });

  it("guarantees net + tax === gross for both inclusive and exclusive LATAM IVA/IGV taxes", () => {
    const price = Money.fromMajor("100.00", "COP");
    const exclusive = price.calculateTax({ ratePercent: 19, inclusive: false });
    expect(exclusive.net.toMajorString()).toBe("100.00");
    expect(exclusive.tax.toMajorString()).toBe("19.00");
    expect(exclusive.gross.toMajorString()).toBe("119.00");

    const grossItem = Money.fromMajor("100.00", "PEN");
    const inclusive = grossItem.calculateTax({ ratePercent: 18, inclusive: true });
    expect(inclusive.net.add(inclusive.tax).equals(inclusive.gross)).toBe(true);

    const discounted = price.applyPercentageDiscount(15);
    expect(discounted.toMajorString()).toBe("85.00");
  });

  it("serializes UTC timestamps and formats store-localized IANA timezones", () => {
    const sample = new Date("2026-12-11T20:00:00.000Z");
    expect(toUtcIsoString(sample)).toBe("2026-12-11T20:00:00.000Z");
    expect(formatInStoreTimezone(sample, "America/Bogota")).toContain("15:00");
  });
});
