import { Transform } from "class-transformer";
import {
  IsBoolean,
  IsIn,
  IsInt,
  IsISO8601,
  IsNotEmpty,
  IsOptional,
  IsString,
  Matches,
  Max,
  MaxLength,
  Min
} from "class-validator";
import { COUPON_PATTERN, SLUG_PATTERN } from "../shop/checkout.dto";
import { couponKinds, MIN_CHARGE, type CouponKind } from "../shop/coupons.store";
import { billingPeriods, productStatuses, type BillingPeriod, type ProductStatus } from "../shop/products.store";

const trim = ({ value }: { value: unknown }) => (typeof value === "string" ? value.trim() : value);

export class ProductDto {
  @Transform(trim)
  @IsString()
  @IsNotEmpty()
  @MaxLength(80)
  name!: string;

  @Transform(trim)
  @IsString()
  @MaxLength(200)
  summary!: string;

  @IsString()
  @MaxLength(5000)
  description!: string;

  @IsInt()
  @Min(MIN_CHARGE)
  @Max(1_000_000_000)
  price!: number;

  @IsIn(billingPeriods)
  period!: BillingPeriod;

  @Transform(trim)
  @IsString()
  @MaxLength(120)
  license!: string;

  @IsIn(productStatuses)
  status!: ProductStatus;

  @IsBoolean()
  published!: boolean;
}

export class CreateProductDto extends ProductDto {
  @Matches(SLUG_PATTERN, { message: "Slug may only contain lowercase letters, numbers and single dashes." })
  @MaxLength(60)
  slug!: string;
}

export class CreateCouponDto {
  @Matches(COUPON_PATTERN, { message: "Coupon codes are 3–32 letters, numbers, - or _." })
  code!: string;

  @IsOptional()
  @Matches(SLUG_PATTERN)
  productSlug?: string | null;

  @IsIn(couponKinds)
  kind!: CouponKind;

  /** Percent (checked to be at most 100 in the controller) or Rupiah. */
  @IsInt()
  @Min(1)
  @Max(1_000_000_000)
  value!: number;

  @IsOptional()
  @IsISO8601()
  expiresAt?: string | null;

  @IsOptional()
  @IsInt()
  @Min(1)
  maxUses?: number | null;
}

export class CouponActiveDto {
  @IsBoolean()
  active!: boolean;
}

export class GoalDto {
  @Transform(trim)
  @IsString()
  @IsNotEmpty()
  @MaxLength(80)
  title!: string;

  @Transform(trim)
  @IsString()
  @MaxLength(1000)
  description!: string;

  @IsInt()
  @Min(MIN_CHARGE)
  @Max(1_000_000_000)
  target!: number;

  @IsBoolean()
  active!: boolean;
}
