import type {
  OrderPaymentStatus,
  PaymentConfigMode,
  PaymentProviderCode,
  ShippingMethodType,
  StoreOrderStatus,
} from "@/shared/db/schema";
import { DomainError } from "@/shared/domain/errors";
import { CURRENCY_CATALOG, type CurrencyCode } from "@/shared/domain/money";

export type SandboxPaymentOutcome =
  | "INSTANT_APPROVED"
  | "ASYNC_PENDING"
  | "DECLINED";

export interface PaymentExecutionInput {
  readonly orderNumber: string;
  readonly storeName: string;
  readonly totalMinor: number;
  readonly currencyCode: CurrencyCode;
  readonly buyerEmail: string;
  readonly mode: PaymentConfigMode;
  readonly merchantInstructions: string;
  readonly sandboxOutcome?: SandboxPaymentOutcome;
}

export interface PaymentExecutionResult {
  readonly provider: PaymentProviderCode;
  readonly orderStatus: StoreOrderStatus;
  readonly paymentStatus: OrderPaymentStatus;
  readonly paymentReference: string;
  readonly instructions: string;
  readonly paidNow: boolean;
}

export interface PaymentProviderAdapter {
  readonly provider: PaymentProviderCode;
  executePayment(input: PaymentExecutionInput): PaymentExecutionResult;
}

function buildReferencePrefix(prefix: string, orderNumber: string): string {
  const clean = orderNumber.replace(/[^A-Z0-9]/gi, "").slice(-8).toUpperCase();
  return `${prefix}-${clean}`;
}

/**
 * Stripe Global Card Adapter (`STRIPE`):
 * Supports instant tokenized approval or simulated card decline in Sandbox.
 */
export class StripePaymentAdapter implements PaymentProviderAdapter {
  readonly provider: PaymentProviderCode = "STRIPE";

  executePayment(input: PaymentExecutionInput): PaymentExecutionResult {
    if (input.sandboxOutcome === "DECLINED") {
      throw new DomainError(
        "PAYMENT_DECLINED",
        "La tarjeta fue rechazada por el banco emisor. Intenta con otro medio de pago.",
        402,
      );
    }

    return {
      provider: "STRIPE",
      orderStatus: "PAID",
      paymentStatus: "PAID",
      paymentReference: buildReferencePrefix("STRP-PI", input.orderNumber),
      instructions:
        "Pago acreditado de inmediato mediante tarjeta internacional (Stripe).",
      paidNow: true,
    };
  }
}

/**
 * Mercado Pago LATAM Adapter (`MERCADO_PAGO`):
 * Supports both instant card/QR approval (`INSTANT_APPROVED`) and asynchronous
 * cash/voucher tickets (`ASYNC_PENDING` — e.g. OXXO, Efecty, PagoEfectivo, PSE / `CB-02`).
 */
export class MercadoPagoPaymentAdapter implements PaymentProviderAdapter {
  readonly provider: PaymentProviderCode = "MERCADO_PAGO";

  executePayment(input: PaymentExecutionInput): PaymentExecutionResult {
    if (input.sandboxOutcome === "DECLINED") {
      throw new DomainError(
        "PAYMENT_DECLINED",
        "Mercado Pago rechazó la autorización del cobro. Verifica tus datos o elige efectivo/transferencia.",
        402,
      );
    }

    if (input.sandboxOutcome === "ASYNC_PENDING") {
      const voucherRef = buildReferencePrefix("MP-VOUCHER", input.orderNumber);
      return {
        provider: "MERCADO_PAGO",
        orderStatus: "AWAITING_PAYMENT",
        paymentStatus: "PENDING",
        paymentReference: voucherRef,
        instructions:
          input.merchantInstructions.trim() ||
          `Cupón de pago en efectivo / transferencia generado (${voucherRef}). Tu stock quedó reservado y el pedido se acreditará al recibir la confirmación.`,
        paidNow: false,
      };
    }

    return {
      provider: "MERCADO_PAGO",
      orderStatus: "PAID",
      paymentStatus: "PAID",
      paymentReference: buildReferencePrefix("MP-APR", input.orderNumber),
      instructions:
        "Cobro aprobado al instante vía Mercado Pago.",
      paidNow: true,
    };
  }
}

/**
 * Verifiable Manual Transfer / Cash-on-Delivery Adapter (`MANUAL_TRANSFER`):
 * Places order in `AWAITING_PAYMENT` with custom merchant instructions (`CB-02`)
 * so the store owner can verify and confirm receipt in `#040`.
 */
export class ManualTransferPaymentAdapter implements PaymentProviderAdapter {
  readonly provider: PaymentProviderCode = "MANUAL_TRANSFER";

  executePayment(input: PaymentExecutionInput): PaymentExecutionResult {
    const ref = buildReferencePrefix("TRF", input.orderNumber);
    return {
      provider: "MANUAL_TRANSFER",
      orderStatus: "AWAITING_PAYMENT",
      paymentStatus: "PENDING",
      paymentReference: ref,
      instructions:
        input.merchantInstructions.trim() ||
        `Realiza tu transferencia indicando el concepto ${input.orderNumber} (${ref}) y conserva tu comprobante. El comercio confirmará la acreditación.`,
      paidNow: false,
    };
  }
}

const ADAPTERS: Record<PaymentProviderCode, PaymentProviderAdapter> = {
  STRIPE: new StripePaymentAdapter(),
  MERCADO_PAGO: new MercadoPagoPaymentAdapter(),
  MANUAL_TRANSFER: new ManualTransferPaymentAdapter(),
};

export function resolvePaymentAdapter(
  provider: PaymentProviderCode,
): PaymentProviderAdapter {
  return ADAPTERS[provider];
}

export interface DefaultPaymentConfigSeed {
  readonly provider: PaymentProviderCode;
  readonly isEnabled: boolean;
  readonly mode: PaymentConfigMode;
  readonly displayName: string;
  readonly instructions: string;
  readonly sortOrder: number;
}

export const DEFAULT_STORE_PAYMENT_CONFIGS: readonly DefaultPaymentConfigSeed[] = [
  {
    provider: "MERCADO_PAGO",
    isEnabled: true,
    mode: "SANDBOX",
    displayName: "Mercado Pago (Tarjetas LATAM, QR y Efectivo)",
    instructions:
      "Acepta tarjetas locales, dinero en cuenta o cupón en efectivo (OXXO / Efecty / PagoEfectivo).",
    sortOrder: 1,
  },
  {
    provider: "STRIPE",
    isEnabled: true,
    mode: "SANDBOX",
    displayName: "Tarjeta Internacional (Stripe)",
    instructions: "Procesamiento cifrado Visa, Mastercard y American Express.",
    sortOrder: 2,
  },
  {
    provider: "MANUAL_TRANSFER",
    isEnabled: true,
    mode: "SANDBOX",
    displayName: "Transferencia Bancaria / Pago Manual",
    instructions:
      "Banco Mercantil / Cuenta Corriente Comercial · Indica tu número de pedido como referencia de transferencia.",
    sortOrder: 3,
  },
];

export interface DefaultShippingMethodSeed {
  readonly code: string;
  readonly name: string;
  readonly description: string;
  readonly methodType: ShippingMethodType;
  readonly flatRateMinor: number;
  readonly freeOverMinor: number | null;
  readonly estimatedMinDays: number;
  readonly estimatedMaxDays: number;
  readonly sortOrder: number;
}

/**
 * Generates currency-calibrated initial shipping tariffs so zero-decimal currencies (CLP, PYG)
 * and 2-decimal currencies (USD, MXN, COP, PEN, ARS, BRL, EUR) start with realistic rates.
 */
export function buildDefaultShippingMethodsForCurrency(
  currencyCode: CurrencyCode,
): DefaultShippingMethodSeed[] {
  const minorUnits = CURRENCY_CATALOG[currencyCode].minorUnits;
  const factor = minorUnits === 0 ? 1 : 100;

  // Calibrate realistic minor-unit baseline by regional scale
  const unitScale =
    currencyCode === "COP"
      ? 15000
      : currencyCode === "CLP"
        ? 4990
        : currencyCode === "ARS"
          ? 6500
          : currencyCode === "MXN"
            ? 140
            : currencyCode === "PEN"
              ? 22
              : currencyCode === "BRL"
                ? 35
                : 12;

  return [
    {
      code: "standard-delivery",
      name: "Despacho Estándar Asegurado",
      description: "Entrega puerta a puerta con número de seguimiento.",
      methodType: "STANDARD",
      flatRateMinor: unitScale * factor,
      freeOverMinor: unitScale * 15 * factor,
      estimatedMinDays: 3,
      estimatedMaxDays: 5,
      sortOrder: 1,
    },
    {
      code: "express-courier",
      name: "Courier Prioritario Express",
      description: "Despacho prioritario 24–48 h hábiles.",
      methodType: "EXPRESS",
      flatRateMinor: Math.round(unitScale * 2 * factor),
      freeOverMinor: null,
      estimatedMinDays: 1,
      estimatedMaxDays: 2,
      sortOrder: 2,
    },
    {
      code: "showroom-pickup",
      name: "Retiro en Showroom / Atelier",
      description: "Sin costo de envío · Listo para retiro en 24 h.",
      methodType: "PICKUP",
      flatRateMinor: 0,
      freeOverMinor: null,
      estimatedMinDays: 1,
      estimatedMaxDays: 2,
      sortOrder: 3,
    },
  ];
}
