import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Param,
  Body,
  UseGuards,
  ForbiddenException,
} from '@nestjs/common';
import { CartService } from './cart.service';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { CurrentUser, AuthUser } from '../common/decorators/current-user.decorator';
import { Role } from '../common/constants';

@Controller('cart')
@UseGuards(JwtAuthGuard)
export class CartController {
  constructor(private readonly cartService: CartService) {}

  private checkCartAccess(currentUser: AuthUser, targetUserId: number) {
    if (currentUser.role !== Role.ADMIN && currentUser.userId !== targetUserId) {
      throw new ForbiddenException(
        `Access denied: You can only manage your own cart (User ID: ${currentUser.userId}, requested cart: ${targetUserId})`,
      );
    }
  }

  // Convenience endpoints using authenticated user's ID
  @Get()
  getMyCart(@CurrentUser() currentUser: AuthUser) {
    return this.cartService.getCart(currentUser.userId);
  }

  @Post()
  addItemToMyCart(@CurrentUser() currentUser: AuthUser, @Body() body: any) {
    return this.cartService.addItem(currentUser.userId, body);
  }

  @Patch()
  updateItemInMyCart(@CurrentUser() currentUser: AuthUser, @Body() body: any) {
    return this.cartService.updateItem(currentUser.userId, body);
  }

  @Delete('clear')
  clearMyCart(@CurrentUser() currentUser: AuthUser) {
    return this.cartService.clearCart(currentUser.userId);
  }

  // Lab 8 REST endpoints with strict authorization ownership checks
  @Get(':userId')
  getCart(
    @Param('userId') userId: string,
    @CurrentUser() currentUser: AuthUser,
  ) {
    const targetId = Number(userId);
    this.checkCartAccess(currentUser, targetId);
    return this.cartService.getCart(targetId);
  }

  @Post(':userId')
  addItem(
    @Param('userId') userId: string,
    @Body() body: any,
    @CurrentUser() currentUser: AuthUser,
  ) {
    const targetId = Number(userId);
    this.checkCartAccess(currentUser, targetId);
    return this.cartService.addItem(targetId, body);
  }

  @Patch(':userId')
  updateItem(
    @Param('userId') userId: string,
    @Body() body: any,
    @CurrentUser() currentUser: AuthUser,
  ) {
    const targetId = Number(userId);
    this.checkCartAccess(currentUser, targetId);
    return this.cartService.updateItem(targetId, body);
  }

  @Delete(':userId/item/:productId')
  removeItem(
    @Param('userId') userId: string,
    @Param('productId') productId: string,
    @CurrentUser() currentUser: AuthUser,
  ) {
    const targetId = Number(userId);
    this.checkCartAccess(currentUser, targetId);
    return this.cartService.removeItem(targetId, Number(productId));
  }

  @Post(':userId/coupon')
  applyCoupon(
    @Param('userId') userId: string,
    @Body() body: any,
    @CurrentUser() currentUser: AuthUser,
  ) {
    const targetId = Number(userId);
    this.checkCartAccess(currentUser, targetId);
    return this.cartService.applyCoupon(targetId, body.code);
  }

  @Delete(':userId/clear')
  clearCart(
    @Param('userId') userId: string,
    @CurrentUser() currentUser: AuthUser,
  ) {
    const targetId = Number(userId);
    this.checkCartAccess(currentUser, targetId);
    return this.cartService.clearCart(targetId);
  }
}
