import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Logger,
  Post,
  Req,
  ServiceUnavailableException,
  UnauthorizedException,
  UseGuards
} from "@nestjs/common";
import { IsEmail, IsString, MaxLength, MinLength } from "class-validator";
import { RateLimiter } from "../rate-limiter";
import { ordersStore } from "../shop/orders.store";
import { adminConfig, checkCredentials, createSessionToken } from "./admin.auth";
import { AdminGuard } from "./admin.guard";

class LoginDto {
  @IsEmail()
  @MaxLength(120)
  email!: string;

  @IsString()
  @MinLength(1)
  @MaxLength(200)
  password!: string;
}

@Controller("admin")
export class AdminController {
  private readonly logger = new Logger(AdminController.name);
  // Counts failed logins only: 5 failures lock the IP for 15 minutes.
  private readonly failedLogins = new RateLimiter(5, 15 * 60 * 1000, "Too many attempts. Try again in 15 minutes.");

  @Post("login")
  @HttpCode(HttpStatus.OK)
  login(@Body() credentials: LoginDto, @Req() request: { ip?: string }) {
    const config = adminConfig();
    if (!config) {
      this.logger.error("ADMIN_EMAIL, ADMIN_PASSWORD_HASH or ADMIN_SESSION_SECRET is missing; CMS login is disabled.");
      throw new ServiceUnavailableException("Login is not available.");
    }

    const ip = request.ip ?? "unknown";
    this.failedLogins.assertAllowed(ip);

    if (!checkCredentials(credentials.email, credentials.password, config)) {
      this.failedLogins.record(ip);
      this.logger.warn(`Failed CMS login from ${ip}`);
      throw new UnauthorizedException("Wrong email or password.");
    }

    this.failedLogins.reset(ip);
    return createSessionToken(config.email, config.sessionSecret);
  }

  @Get("dashboard")
  @UseGuards(AdminGuard)
  dashboard() {
    const store = ordersStore();
    return {
      summary: store.summary(),
      products: store.productSales(),
      orders: store.orders(),
      customers: store.customers(),
      generatedAt: new Date().toISOString()
    };
  }
}
