import {
  CurrencyMismatchError,
  InvalidMoneyAmountError,
} from "@/shared/domain/errors";

export interface CurrencyDefinition {
  readonly code: CurrencyCode;
  readonly name: string;
  readonly symbol: string;
  readonly minorUnits: 0 | 2;
}

export const CURRENCY_CATALOG = {
  USD: { code: "USD", name: "Dólar estadounidense", symbol: "$", minorUnits: 2 },
  MXN: { code: "MXN", name: "Peso mexicano", symbol: "$", minorUnits: 2 },
  COP: { code: "COP", name: "Peso colombiano", symbol: "$", minorUnits: 2 },
  PEN: { code: "PEN", name: "Sol peruano", symbol: "S/", minorUnits: 2 },
  CLP: { code: "CLP", name: "Peso chileno", symbol: "$", minorUnits: 0 },
  ARS: { code: "ARS", name: "Peso argentino", symbol: "$", minorUnits: 2 },
  BRL: { code: "BRL", name: "Real brasileño", symbol: "R$", minorUnits: 2 },
  DOP: { code: "DOP", name: "Peso dominicano", symbol: "RD$", minorUnits: 2 },
  EUR: { code: "EUR", name: "Euro", symbol: "€", minorUnits: 2 },
} as const;

export type CurrencyCode = keyof typeof CURRENCY_CATALOG;

export interface TaxBreakdown {
  readonly net: Money;
  readonly tax: Money;
  readonly gross: Money;
}

/**
 * Immutable monetary value object storing exact integer minor units (e.g. cents or whole pesos for CLP).
 * Eliminates IEEE-754 floating-point drift across all LATAM and global currencies.
 */
export class Money {
  public readonly amountMinor: number;
  public readonly currency: CurrencyCode;

  private constructor(amountMinor: number, currency: CurrencyCode) {
    if (!CURRENCY_CATALOG[currency]) {
      throw new InvalidMoneyAmountError(`Moneda no soportada: ${String(currency)}`);
    }
    if (!Number.isSafeInteger(amountMinor)) {
      throw new InvalidMoneyAmountError(
        `El importe en unidad mínima debe ser un entero seguro, recibido: ${amountMinor}`,
      );
    }
    this.amountMinor = amountMinor;
    this.currency = currency;
  }

  /**
   * Creates a zero-valued Money instance for the given currency.
   */
  public static zero(currency: CurrencyCode): Money {
    return new Money(0, currency);
  }

  /**
   * Creates a Money instance directly from integer minor units (e.g. `1999` for `19.99 USD`).
   */
  public static fromMinor(amountMinor: number, currency: CurrencyCode): Money {
    return new Money(amountMinor, currency);
  }

  /**
   * Parses an exact decimal string (e.g. `"19.99"` or `"15990"`) without float multiplication drift.
   */
  public static fromMajor(majorInput: string, currency: CurrencyCode): Money {
    const def = CURRENCY_CATALOG[currency];
    if (!def) {
      throw new InvalidMoneyAmountError(`Moneda no soportada: ${String(currency)}`);
    }

    const trimmed = majorInput.trim();
    const match = /^(-?)(\d+)(?:\.(\d+))?$/.exec(trimmed);
    if (!match) {
      throw new InvalidMoneyAmountError(
        `Formato monetario inválido "${majorInput}" para ${currency}.`,
      );
    }

    const [, signStr, wholePart, fracPart = ""] = match;
    if (fracPart.length > def.minorUnits) {
      throw new InvalidMoneyAmountError(
        `La moneda ${currency} admite máximo ${def.minorUnits} decimales (recibido "${majorInput}").`,
      );
    }

    const paddedFraction = fracPart.padEnd(def.minorUnits, "0");
    const combinedDigits = `${wholePart}${paddedFraction}`;
    const parsedAbs = Number(combinedDigits);

    if (!Number.isSafeInteger(parsedAbs)) {
      throw new InvalidMoneyAmountError(
        `El importe "${majorInput}" excede el rango entero seguro.`,
      );
    }

    const signedMinor = signStr === "-" && parsedAbs !== 0 ? -parsedAbs : parsedAbs;
    return new Money(signedMinor, currency);
  }

  private assertSameCurrency(other: Money): void {
    if (this.currency !== other.currency) {
      throw new CurrencyMismatchError(this.currency, other.currency);
    }
  }

  public add(other: Money): Money {
    this.assertSameCurrency(other);
    return new Money(this.amountMinor + other.amountMinor, this.currency);
  }

  public subtract(other: Money): Money {
    this.assertSameCurrency(other);
    return new Money(this.amountMinor - other.amountMinor, this.currency);
  }

  public multiplyByQuantity(quantity: number): Money {
    if (!Number.isSafeInteger(quantity) || quantity < 0) {
      throw new InvalidMoneyAmountError(
        `La cantidad debe ser un entero positivo o cero (recibido: ${quantity}).`,
      );
    }
    return new Money(this.amountMinor * quantity, this.currency);
  }

  /**
   * Applies a percentage discount (`0` to `100`) returning the discounted final price.
   */
  public applyPercentageDiscount(percent: number): Money {
    if (Number.isNaN(percent) || percent < 0 || percent > 100) {
      throw new InvalidMoneyAmountError(
        `El porcentaje de descuento debe estar entre 0 y 100 (recibido: ${percent}).`,
      );
    }
    const discountMinor = Math.round((this.amountMinor * percent) / 100);
    return new Money(Math.max(0, this.amountMinor - discountMinor), this.currency);
  }

  /**
   * Computes net, tax, and gross amounts guaranteeing `net + tax === gross` to the exact minor unit.
   */
  public calculateTax(options: { ratePercent: number; inclusive: boolean }): TaxBreakdown {
    const { ratePercent, inclusive } = options;
    if (Number.isNaN(ratePercent) || ratePercent < 0 || ratePercent > 100) {
      throw new InvalidMoneyAmountError(
        `La tasa de impuesto debe estar entre 0 y 100 (recibido: ${ratePercent}).`,
      );
    }

    if (inclusive) {
      const grossMinor = this.amountMinor;
      const netMinor = Math.round((grossMinor * 100) / (100 + ratePercent));
      const taxMinor = grossMinor - netMinor;
      return {
        net: new Money(netMinor, this.currency),
        tax: new Money(taxMinor, this.currency),
        gross: this,
      };
    }

    const netMinor = this.amountMinor;
    const taxMinor = Math.round((netMinor * ratePercent) / 100);
    const grossMinor = netMinor + taxMinor;
    return {
      net: this,
      tax: new Money(taxMinor, this.currency),
      gross: new Money(grossMinor, this.currency),
    };
  }

  /**
   * Returns a plain canonical major string (`"19.99"` for USD, `"15990"` for CLP).
   */
  public toMajorString(): string {
    const def = CURRENCY_CATALOG[this.currency];
    const sign = this.amountMinor < 0 ? "-" : "";
    const abs = Math.abs(this.amountMinor);

    if (def.minorUnits === 0) {
      return `${sign}${abs}`;
    }

    const divisor = 10 ** def.minorUnits;
    const whole = Math.floor(abs / divisor);
    const frac = String(abs % divisor).padStart(def.minorUnits, "0");
    return `${sign}${whole}.${frac}`;
  }

  /**
   * Formats the amount for UI display using standard Intl currency rules.
   */
  public format(locale = "es-419"): string {
    const def = CURRENCY_CATALOG[this.currency];
    const majorNumeric = this.amountMinor / 10 ** def.minorUnits;
    return new Intl.NumberFormat(locale, {
      style: "currency",
      currency: this.currency,
      minimumFractionDigits: def.minorUnits,
      maximumFractionDigits: def.minorUnits,
    }).format(majorNumeric);
  }

  public equals(other: Money): boolean {
    return this.currency === other.currency && this.amountMinor === other.amountMinor;
  }
}
