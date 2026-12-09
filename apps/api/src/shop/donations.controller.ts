import { Body, Controller, Get, Logger, Post, Req } from "@nestjs/common";
import { Transform } from "class-transformer";
import { IsEmail, IsInt, IsOptional, IsString, Max, MaxLength, Min } from "class-validator";
import { RateLimiter } from "../rate-limiter";
import { DONATION_LIMITS, donationsStore } from "./donations.store";
import { createPayment } from "./kqris.client";

const trim = ({ value }: { value: unknown }) => (typeof value === "string" ? value.trim() : value);

export class DonateDto {
  @IsInt()
  @Min(DONATION_LIMITS.min, { message: "The smallest donation is Rp1.000." })
  @Max(DONATION_LIMITS.max, { message: "QRIS takes at most Rp10.000.000 in one payment." })
  amount!: number;

  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(80)
  name?: string;

  @Transform(trim)
  @IsEmail()
  @MaxLength(120)
  email!: string;

  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(280)
  message?: string;
}

// The parts of the Express request used here; avoids a dependency on @types/express.
interface IncomingRequest {
  ip?: string;
}

@Controller("donations")
export class DonationsController {
  private readonly logger = new Logger(DonationsController.name);
  private readonly limiter = new RateLimiter(5, 10 * 60 * 1000, "Too many attempts. Try again in a few minutes.");

  /** The active goal's progress and recent supporters; no emails or amounts per donor. */
  @Get()
  overview() {
    const goal = donationsStore().currentGoal();
    return {
      goal: goal?.active
        ? { title: goal.title, description: goal.description, target: goal.target, raised: goal.raised, donors: goal.donors }
        : null,
      supporters: donationsStore().supporters()
    };
  }

  @Post()
  async donate(@Body() donation: DonateDto, @Req() request: IncomingRequest) {
    this.limiter.consume(request.ip ?? "unknown");
    const goal = donationsStore().currentGoal();
    const goalId = goal?.active ? goal.id : null;
    const name = donation.name ?? "";

    const payment = await createPayment(
      { slug: "donation", productName: "Donation", license: goalId && goal ? goal.title : "support", amount: donation.amount, couponCode: null },
      { name: name || "Anonymous", email: donation.email }
    );
    try {
      donationsStore().record({
        token: payment.token,
        goalId,
        name,
        email: donation.email,
        message: donation.message ?? "",
        amount: donation.amount,
        totalAmount: payment.totalAmount,
        expiresAt: payment.expiresAt
      });
    } catch (error) {
      // The donor can still pay; the payment also shows in the KQRIS transaction list.
      this.logger.error(`Could not save donation ${payment.token}: ${error instanceof Error ? error.message : String(error)}`);
    }
    return { paymentLink: payment.paymentLink };
  }
}
