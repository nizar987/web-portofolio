import { CanActivate, ExecutionContext, Injectable, UnauthorizedException } from "@nestjs/common";
import { adminConfig, verifySessionToken } from "./admin.auth";

/** Lets a request through only with `Authorization: Bearer <session token>` from POST /api/admin/login. */
@Injectable()
export class AdminGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const request = context.switchToHttp().getRequest<{ headers: Record<string, string | undefined> }>();
    const header = request.headers.authorization ?? "";
    const config = adminConfig();
    if (!config || !header.startsWith("Bearer ") || !verifySessionToken(header.slice("Bearer ".length), config)) {
      throw new UnauthorizedException();
    }
    return true;
  }
}
