import { Module } from "@nestjs/common";
import { AdminShopController } from "./admin/admin-shop.controller";
import { AdminController } from "./admin/admin.controller";
import { AppController } from "./app.controller";
import { DonationsController } from "./shop/donations.controller";
import { ShopController } from "./shop/shop.controller";

@Module({
  controllers: [AppController, ShopController, DonationsController, AdminController, AdminShopController]
})
export class AppModule {}
