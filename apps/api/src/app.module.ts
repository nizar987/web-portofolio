import { Module } from "@nestjs/common";
import { AdminShopController } from "./admin/admin-shop.controller";
import { AdminController } from "./admin/admin.controller";
import { AppController } from "./app.controller";
import { ShopController } from "./shop/shop.controller";

@Module({
  controllers: [AppController, ShopController, AdminController, AdminShopController]
})
export class AppModule {}
