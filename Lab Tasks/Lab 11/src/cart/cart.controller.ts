import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Param,
  Body,
  ParseIntPipe,
  Query,
} from '@nestjs/common';
import { CartService } from './cart.service';
import { CurrentUser, AuthUser } from '../common/decorators/current-user.decorator';
import { CheckOwnership } from '../common/decorators/ownership.decorator';
import { AddCartItemDto } from './dto/add-cart-item.dto';
import { UpdateCartItemDto } from './dto/update-cart-item.dto';
import { ApplyCouponDto } from './dto/apply-coupon.dto';

@Controller('cart')
export class CartController {
  constructor(private readonly cartService: CartService) {}

  // Convenience endpoints using authenticated user's ID
  @Get()
  getMyCart(@CurrentUser() currentUser: AuthUser) {
    return this.cartService.getCart(currentUser.userId);
  }

  @Post()
  addItemToMyCart(
    @CurrentUser() currentUser: AuthUser,
    @Body() addCartItemDto: AddCartItemDto,
  ) {
    return this.cartService.addItem(currentUser.userId, addCartItemDto);
  }

  @Patch()
  updateItemInMyCart(
    @CurrentUser() currentUser: AuthUser,
    @Body() updateCartItemDto: UpdateCartItemDto,
  ) {
    return this.cartService.updateItem(currentUser.userId, updateCartItemDto);
  }

  @Delete('clear')
  clearMyCart(@CurrentUser() currentUser: AuthUser) {
    return this.cartService.clearCart(currentUser.userId);
  }

  // REST endpoints with OwnershipGuard authorization checks
  @Get(':userId')
  @CheckOwnership('userId')
  getCart(@Param('userId', ParseIntPipe) userId: number) {
    return this.cartService.getCart(userId);
  }

  @Post(':userId')
  @CheckOwnership('userId')
  addItem(
    @Param('userId', ParseIntPipe) userId: number,
    @Body() addCartItemDto: AddCartItemDto,
  ) {
    return this.cartService.addItem(userId, addCartItemDto);
  }

  @Patch(':userId')
  @CheckOwnership('userId')
  updateItem(
    @Param('userId', ParseIntPipe) userId: number,
    @Body() updateCartItemDto: UpdateCartItemDto,
  ) {
    return this.cartService.updateItem(userId, updateCartItemDto);
  }

  @Delete(':userId/item/:productId')
  @CheckOwnership('userId')
  removeItem(
    @Param('userId', ParseIntPipe) userId: number,
    @Param('productId', ParseIntPipe) productId: number,
    @Query('size') size?: string,
    @Query('color') color?: string,
  ) {
    return this.cartService.removeItem(userId, productId, size, color);
  }

  @Post(':userId/coupon')
  @CheckOwnership('userId')
  applyCoupon(
    @Param('userId', ParseIntPipe) userId: number,
    @Body() applyCouponDto: ApplyCouponDto,
  ) {
    return this.cartService.applyCoupon(userId, applyCouponDto.code);
  }

  @Delete(':userId/clear')
  @CheckOwnership('userId')
  clearCart(@Param('userId', ParseIntPipe) userId: number) {
    return this.cartService.clearCart(userId);
  }
}
