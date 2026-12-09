import {
  BadRequestException,
  Body,
  Controller,
  Get,
  Headers,
  HttpCode,
  HttpStatus,
  Logger,
  NotFoundException,
  Param,
  Post,
  Req,
  Res,
  ServiceUnavailableException,
  UnauthorizedException,
  type RawBodyRequest
} from "@nestjs/common";
import { RateLimiter } from "../rate-limiter";
import { CheckoutDto, PreorderDto, QuoteDto } from "./checkout.dto";
import { couponProblemMessages, couponsStore, normalizeCode, priceWith, type Coupon } from "./coupons.store";
import { donationsStore } from "./donations.store";
import { createPayment } from "./kqris.client";
import { ordersStore } from "./orders.store";
import { preorderApps, preordersStore } from "./preorders.store";
import { productsStore, type Product } from "./products.store";
import { isValidSignature } from "./signature";

const MAX_REMEMBERED_DELIVERIES = 1000;
const IMAGE_ID_PATTERN = /^[a-f0-9]{32}$/;

// The parts of the Express request used here; avoids a dependency on @types/express.
interface IncomingRequest {
  ip?: string;
  body: unknown;
}

interface ImageResponse {
  setHeader(name: string, value: string): void;
  end(data: Uint8Array): void;
}

interface PaymentSuccess {
  token?: string;
  total_amount?: number;
  description?: string | null;
  issuer?: string | null;
  paid_at?: string;
}

/** Public fields only: drafts stay hidden and nothing internal leaks to buyers. */
function publicProduct(product: Product) {
  const { published: _published, createdAt: _createdAt, updatedAt: _updatedAt, ...rest } = product;
  return rest;
}

@Controller()
export class ShopController {
  private readonly logger = new Logger(ShopController.name);
  private readonly checkoutLimiter = new RateLimiter(5, 10 * 60 * 1000, "Too many checkout attempts. Try again in a few minutes.");
  // Caps coupon guessing.
  private readonly quoteLimiter = new RateLimiter(20, 10 * 60 * 1000, "Too many coupon checks. Try again in a few minutes.");
  private readonly preorderLimiter = new RateLimiter(5, 10 * 60 * 1000, "Too many sign-ups. Try again in a few minutes.");
  // shortcut: in-memory, so seen deliveries reset on restart and are per instance; move to Redis if the API scales out.
  private readonly seenDeliveries = new Set<string>();

  @Get("shop/products")
  listProducts() {
    return productsStore().list({ publishedOnly: true }).map(publicProduct);
  }

  @Get("shop/products/:slug")
  getProduct(@Param("slug") slug: string) {
    const product = productsStore().find(slug, { publishedOnly: true });
    if (!product) throw new NotFoundException("App not found");
    return publicProduct(product);
  }

  @Get("shop/images/:id")
  getImage(@Param("id") id: string, @Res() response: ImageResponse) {
    const image = IMAGE_ID_PATTERN.test(id) ? productsStore().image(id) : undefined;
    if (!image) throw new NotFoundException();
    response.setHeader("Content-Type", image.mime);
    // Ids are random and an image's bytes never change, so caches can keep it forever.
    response.setHeader("Cache-Control", "public, max-age=31536000, immutable");
    response.setHeader("X-Content-Type-Options", "nosniff");
    response.end(image.data);
  }

  @Post("shop/quote")
  @HttpCode(HttpStatus.OK)
  quote(@Body() request: QuoteDto, @Req() incoming: IncomingRequest) {
    this.quoteLimiter.consume(incoming.ip ?? "unknown");
    const product = this.purchasable(request.slug);
    const coupon = this.usableCoupon(request.coupon, product.slug);
    return { ...priceWith(product.price, coupon), coupon: coupon.code };
  }

  @Post("shop/preorders")
  @HttpCode(HttpStatus.OK)
  preorder(@Body() signup: PreorderDto, @Req() request: IncomingRequest) {
    this.preorderLimiter.consume(request.ip ?? "unknown");
    if (!Object.hasOwn(preorderApps, signup.slug)) throw new NotFoundException("This app does not take pre-orders.");
    preordersStore().add(signup.slug, { name: signup.name?.trim() ?? "", email: signup.email.trim() });
    // Same answer for a repeat sign-up, so the form never reveals who is already on a list.
    return { ok: true };
  }

  @Post("checkout")
  async checkout(@Body() order: CheckoutDto, @Req() request: IncomingRequest) {
    this.checkoutLimiter.consume(request.ip ?? "unknown");
    const product = this.purchasable(order.slug);
    const coupon = order.coupon ? this.usableCoupon(order.coupon, product.slug) : null;
    const { discount, finalPrice } = priceWith(product.price, coupon);
    const buyer = { name: order.name.trim(), email: order.email.trim() };

    const payment = await createPayment(
      { slug: product.slug, productName: product.name, license: product.license, amount: finalPrice, couponCode: coupon?.code ?? null },
      buyer
    );
    try {
      ordersStore().record({
        token: payment.token,
        slug: product.slug,
        productName: product.name,
        customerName: buyer.name,
        customerEmail: buyer.email,
        price: product.price,
        totalAmount: payment.totalAmount,
        expiresAt: payment.expiresAt,
        couponCode: coupon?.code ?? null,
        discount
      });
    } catch (error) {
      // The buyer can still pay; the order also shows in the KQRIS transaction list.
      this.logger.error(`Could not save order ${payment.token}: ${error instanceof Error ? error.message : String(error)}`);
    }
    return { paymentLink: payment.paymentLink };
  }

  @Post("webhooks/kqris")
  @HttpCode(HttpStatus.OK)
  receivePayment(
    @Req() request: RawBodyRequest<IncomingRequest>,
    @Headers("x-karuhun-signature") signature: string | undefined,
    @Headers("x-karuhun-delivery") deliveryId: string | undefined,
    @Headers("x-karuhun-event") event: string | undefined
  ) {
    const secret = process.env.KQRIS_WEBHOOK_SECRET;
    if (!secret) {
      this.logger.error("KQRIS_WEBHOOK_SECRET is not set; rejecting webhook.");
      throw new ServiceUnavailableException();
    }
    if (!request.rawBody || !isValidSignature(request.rawBody, signature, secret)) {
      throw new UnauthorizedException("Invalid signature");
    }
    if (event !== "payment.success" || !deliveryId) return { received: true };
    if (this.seenDeliveries.has(deliveryId)) return { received: true, duplicate: true };

    const payment = request.body as PaymentSuccess;
    if (payment.token) {
      // Throwing here answers non-2xx, so KQRIS retries instead of the payment being lost.
      const paid = { totalAmount: payment.total_amount ?? null, issuer: payment.issuer ?? null, paidAt: payment.paid_at ?? null };
      // A token is either a shop order or a donation.
      const known = ordersStore().markPaid(payment.token, paid) || donationsStore().markPaid(payment.token, paid);
      if (!known) this.logger.warn(`Paid token ${payment.token} has no saved order or donation (created outside this site?).`);
    }
    this.remember(deliveryId);
    // Fulfillment is manual for now: this line, and the KQRIS transaction list, say who paid for what.
    this.logger.log(
      `PAID ${payment.description ?? "(no description)"} — Rp${payment.total_amount} via ${payment.issuer ?? "?"} ` +
        `at ${payment.paid_at} (token ${payment.token})`
    );
    return { received: true };
  }

  private purchasable(slug: string): Product {
    const product = productsStore().find(slug, { publishedOnly: true });
    if (!product) throw new NotFoundException("App not found");
    return product;
  }

  private usableCoupon(code: string, slug: string): Coupon {
    const result = couponsStore().check(normalizeCode(code), slug);
    if ("problem" in result) throw new BadRequestException(couponProblemMessages[result.problem]);
    return result.coupon;
  }

  private remember(deliveryId: string): void {
    if (this.seenDeliveries.size >= MAX_REMEMBERED_DELIVERIES) {
      const oldest = this.seenDeliveries.values().next().value;
      if (oldest) this.seenDeliveries.delete(oldest);
    }
    this.seenDeliveries.add(deliveryId);
  }
}
