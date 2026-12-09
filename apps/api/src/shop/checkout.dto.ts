import { IsEmail, IsNotEmpty, IsOptional, IsString, Matches, MaxLength } from "class-validator";

export const SLUG_PATTERN = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
export const COUPON_PATTERN = /^[A-Za-z0-9_-]{3,32}$/;

export class CheckoutDto {
  @Matches(SLUG_PATTERN)
  @MaxLength(60)
  slug!: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(80)
  name!: string;

  @IsEmail()
  @MaxLength(120)
  email!: string;

  @IsOptional()
  @Matches(COUPON_PATTERN, { message: "Coupon codes are 3–32 letters, numbers, - or _." })
  coupon?: string;
}

export class PreorderDto {
  @Matches(SLUG_PATTERN)
  @MaxLength(60)
  slug!: string;

  @IsOptional()
  @IsString()
  @MaxLength(80)
  name?: string;

  @IsEmail()
  @MaxLength(120)
  email!: string;
}

export class QuoteDto {
  @Matches(SLUG_PATTERN)
  @MaxLength(60)
  slug!: string;

  @Matches(COUPON_PATTERN, { message: "Coupon codes are 3–32 letters, numbers, - or _." })
  coupon!: string;
}
