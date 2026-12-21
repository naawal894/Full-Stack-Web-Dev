import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Param,
  Body,
  ForbiddenException,
  ParseIntPipe,
} from '@nestjs/common';
import { OrdersService } from './orders.service';
import { Roles } from '../common/decorators/roles.decorator';
import { CheckOwnership } from '../common/decorators/ownership.decorator';
import { CurrentUser, AuthUser } from '../common/decorators/current-user.decorator';
import { Role } from '../common/constants';
import { CreateOrderDto } from './dto/create-order.dto';
import { UpdateOrderStatusDto } from './dto/update-order-status.dto';

@Controller('orders')
export class OrdersController {
  constructor(private readonly ordersService: OrdersService) {}

  @Post()
  createOrder(
    @Body() createOrderDto: CreateOrderDto,
    @CurrentUser() currentUser: AuthUser,
  ) {
    const targetUserId = createOrderDto.userId ?? currentUser.userId;
    if (currentUser.role !== Role.ADMIN && targetUserId !== currentUser.userId) {
      throw new ForbiddenException(
        `Access denied: You cannot place an order for another user (Your ID: ${currentUser.userId}, Target ID: ${targetUserId})`,
      );
    }

    return this.ordersService.createOrder({
      shippingAddress: {
        ...createOrderDto.shippingAddress,
        phone: createOrderDto.shippingAddress.phone || '',
        province: createOrderDto.shippingAddress.province || 'Federal Capital',
      },
      paymentMethod: createOrderDto.paymentMethod,
      userId: targetUserId,
    });
  }

  @Get()
  findAll(@CurrentUser() currentUser: AuthUser) {
    if (currentUser.role === Role.ADMIN) {
      return this.ordersService.findAll();
    }
    return this.ordersService.findByUser(currentUser.userId);
  }

  @Get('my-orders')
  findMyOrders(@CurrentUser() currentUser: AuthUser) {
    return this.ordersService.findByUser(currentUser.userId);
  }

  @Get('user/:userId')
  @CheckOwnership('userId')
  findByUser(@Param('userId', ParseIntPipe) userId: number) {
    return this.ordersService.findByUser(userId);
  }

  @Get(':id')
  async findOne(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() currentUser: AuthUser,
  ) {
    const order = await this.ordersService.findOne(id);
    if (currentUser.role !== Role.ADMIN && order.userId !== currentUser.userId) {
      throw new ForbiddenException(
        'Access denied: You do not have permission to view this order',
      );
    }
    return order;
  }

  @Patch(':id/status')
  @Roles(Role.ADMIN)
  updateStatus(
    @Param('id', ParseIntPipe) id: number,
    @Body() updateOrderStatusDto: UpdateOrderStatusDto,
  ) {
    return this.ordersService.updateStatus(id, updateOrderStatusDto.status);
  }

  @Delete(':id')
  async cancelOrder(
    @Param('id', ParseIntPipe) id: number,
    @CurrentUser() currentUser: AuthUser,
  ) {
    const order = await this.ordersService.findOne(id);
    if (currentUser.role !== Role.ADMIN && order.userId !== currentUser.userId) {
      throw new ForbiddenException(
        'Access denied: You can only cancel your own orders',
      );
    }
    return this.ordersService.cancelOrder(id);
  }
}
