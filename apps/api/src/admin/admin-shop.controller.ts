import {
  BadRequestException,
  Body,
  ConflictException,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  NotFoundException,
  Param,
  ParseIntPipe,
  Patch,
  Post,
  Put,
  UploadedFile,
  UseGuards,
  UseInterceptors
} from "@nestjs/common";
import { FileInterceptor } from "@nestjs/platform-express";
import { couponsStore } from "../shop/coupons.store";
import { donationsStore } from "../shop/donations.store";
import { preordersStore } from "../shop/preorders.store";
import { MAX_IMAGES_PER_PRODUCT, productsStore } from "../shop/products.store";
import { CouponActiveDto, CreateCouponDto, CreateProductDto, GoalDto, ProductDto } from "./admin-shop.dto";
import { AdminGuard } from "./admin.guard";
import { detectImageType } from "./image-type";

const MAX_IMAGE_BYTES = 5 * 1024 * 1024;

// The multer file fields used here; avoids a dependency on @types/multer.
interface UploadedImage {
  buffer: Buffer;
  size: number;
}

function fieldsOf(dto: ProductDto) {
  return {
    name: dto.name,
    summary: dto.summary,
    description: dto.description.trim(),
    price: dto.price,
    period: dto.period,
    license: dto.license,
    status: dto.status,
    published: dto.published
  };
}

@Controller("admin")
@UseGuards(AdminGuard)
export class AdminShopController {
  @Get("products")
  listProducts() {
    return productsStore().list({ publishedOnly: false });
  }

  @Post("products")
  createProduct(@Body() dto: CreateProductDto) {
    if (!productsStore().create(dto.slug, fieldsOf(dto))) throw new ConflictException(`The slug "${dto.slug}" is already used.`);
    return productsStore().find(dto.slug, { publishedOnly: false });
  }

  @Put("products/:slug")
  updateProduct(@Param("slug") slug: string, @Body() dto: ProductDto) {
    if (!productsStore().update(slug, fieldsOf(dto))) throw new NotFoundException("App not found");
    return productsStore().find(slug, { publishedOnly: false });
  }

  @Delete("products/:slug")
  @HttpCode(HttpStatus.NO_CONTENT)
  deleteProduct(@Param("slug") slug: string) {
    if (!productsStore().remove(slug)) throw new NotFoundException("App not found");
  }

  @Post("products/:slug/images")
  @UseInterceptors(FileInterceptor("file", { limits: { fileSize: MAX_IMAGE_BYTES, files: 1 } }))
  uploadImage(@Param("slug") slug: string, @UploadedFile() file: UploadedImage | undefined) {
    if (!productsStore().find(slug, { publishedOnly: false })) throw new NotFoundException("App not found");
    if (!file) throw new BadRequestException("Choose an image to upload.");
    const mime = detectImageType(file.buffer);
    if (!mime) throw new BadRequestException("Only JPEG, PNG or WebP images are allowed.");
    if (productsStore().imageCount(slug) >= MAX_IMAGES_PER_PRODUCT) {
      throw new BadRequestException(`An app can have at most ${MAX_IMAGES_PER_PRODUCT} photos.`);
    }
    const id = productsStore().addImage(slug, { mime, data: file.buffer });
    return { id };
  }

  @Delete("images/:id")
  @HttpCode(HttpStatus.NO_CONTENT)
  deleteImage(@Param("id") id: string) {
    if (!productsStore().removeImage(id)) throw new NotFoundException("Photo not found");
  }

  @Post("images/:id/cover")
  @HttpCode(HttpStatus.NO_CONTENT)
  makeCover(@Param("id") id: string) {
    if (!productsStore().makeCover(id)) throw new NotFoundException("Photo not found");
  }

  @Get("coupons")
  listCoupons() {
    return couponsStore().list();
  }

  @Post("coupons")
  createCoupon(@Body() dto: CreateCouponDto) {
    if (dto.kind === "percent" && dto.value > 100) throw new BadRequestException("A percent discount can be at most 100.");
    const productSlug = dto.productSlug || null;
    if (productSlug && !productsStore().find(productSlug, { publishedOnly: false })) throw new BadRequestException("That app does not exist.");
    const created = couponsStore().create(dto.code, {
      productSlug,
      kind: dto.kind,
      value: dto.value,
      expiresAt: dto.expiresAt ? new Date(dto.expiresAt).toISOString() : null,
      maxUses: dto.maxUses ?? null
    });
    if (!created) throw new ConflictException(`The code "${dto.code.toUpperCase()}" already exists.`);
    return couponsStore().find(dto.code);
  }

  @Patch("coupons/:code")
  setCouponActive(@Param("code") code: string, @Body() dto: CouponActiveDto) {
    if (!couponsStore().setActive(code, dto.active)) throw new NotFoundException("Coupon not found");
    return couponsStore().find(code);
  }

  @Delete("coupons/:code")
  @HttpCode(HttpStatus.NO_CONTENT)
  deleteCoupon(@Param("code") code: string) {
    if (!couponsStore().remove(code)) throw new NotFoundException("Coupon not found");
  }

  @Get("preorders")
  listPreorders() {
    return preordersStore().list();
  }

  @Delete("preorders/:id")
  @HttpCode(HttpStatus.NO_CONTENT)
  deletePreorder(@Param("id", ParseIntPipe) id: number) {
    if (!preordersStore().remove(id)) throw new NotFoundException("Sign-up not found");
  }

  @Get("donations")
  listDonations() {
    const store = donationsStore();
    return { goal: store.currentGoal() ?? null, totalRaised: store.totalRaised(), donations: store.list() };
  }

  /** Starts a new goal; its progress bar starts from zero. */
  @Post("donations/goal")
  startGoal(@Body() dto: GoalDto) {
    return donationsStore().startGoal(dto);
  }

  /** Edits the current goal and keeps what it has raised. */
  @Put("donations/goal")
  updateGoal(@Body() dto: GoalDto) {
    const goal = donationsStore().updateGoal(dto);
    if (!goal) throw new NotFoundException("There is no goal yet. Start one first.");
    return goal;
  }
}
