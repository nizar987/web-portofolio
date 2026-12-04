import { BadGatewayException, Logger, ServiceUnavailableException } from "@nestjs/common";


const KQRIS_BASE_URL = "https://kqris.web.id";
const REQUEST_TIMEOUT_MS = 15_000;

interface Buyer {
  name: string;
  email: string;
}

export interface Charge {
  slug: string;
  productName: string;
  license: string;
  /** Rupiah to charge, after any coupon. */
  amount: number;
  couponCode: string | null;
}

interface TransactionResponse {
  success?: boolean;
  data?: { token?: string; payment_link?: string; amount?: number; expires_at?: string };
}

export interface CreatedPayment {
  token: string;
  paymentLink: string;
  /** Amount the buyer pays: price plus the KQRIS unique code. */
  totalAmount: number;
  expiresAt: string | null;
}

const logger = new Logger("KqrisClient");

/** Creates a KQRIS payment (POST /v1/transaction) for the hosted checkout page. */
export async function createPayment(charge: Charge, buyer: Buyer): Promise<CreatedPayment> {
  const apiKey = process.env.KQRIS_API_KEY;
  if (!apiKey) {
    logger.error("KQRIS_API_KEY is not set; checkout is disabled.");
    throw new ServiceUnavailableException("Checkout is not available right now.");
  }

  const coupon = charge.couponCode ? ` with coupon ${charge.couponCode}` : "";
  const body = {
    amount: charge.amount,
    // Shown on the KQRIS checkout and in its transaction list: this is how you know who to deliver to.
    description: `${charge.productName} (${charge.license})${coupon} for ${buyer.name} <${buyer.email}>`.slice(0, 500),
    products: [{ name: charge.productName, price: charge.amount, qty: 1 }],
    ...(process.env.KQRIS_PROVIDER ? { provider: process.env.KQRIS_PROVIDER } : {})
  };

  let response: Response;
  try {
    response = await fetch(`${KQRIS_BASE_URL}/v1/transaction`, {
      method: "POST",
      headers: { "Content-Type": "application/json", "x-api-key": apiKey },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS)
    });
  } catch (error) {
    logger.error(`KQRIS request failed: ${error instanceof Error ? error.message : String(error)}`);
    throw new BadGatewayException("The payment provider could not be reached.");
  }

  const payload = (await response.json().catch(() => null)) as TransactionResponse | null;
  const paymentLink = payload?.data?.payment_link;
  const token = payload?.data?.token;

  if (!response.ok || !payload?.success || !token || !paymentLink?.startsWith(`${KQRIS_BASE_URL}/`)) {
    // 402 means the KQRIS balance cannot cover the creation fee.
    logger.error(`KQRIS rejected the payment (${response.status}): ${JSON.stringify(payload)}`);
    throw new BadGatewayException("The payment could not be created.");
  }

  logger.log(`Payment ${token} created for ${charge.slug} (${buyer.email})`);
  return {
    token,
    paymentLink,
    totalAmount: payload.data?.amount ?? charge.amount,
    expiresAt: payload.data?.expires_at ?? null
  };
}
