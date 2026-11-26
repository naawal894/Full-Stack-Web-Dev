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
import { OrdersService } from './orders.service';
import { JwtAuthGuard } from '../common/guards/jwt-auth.guard';
import { RolesGuard } from '../common/guards/roles.guard';
import { Roles } from '../common/decorators/roles.decorator';
import { CurrentUser, AuthUser } from '../common/decorators/current-user.decorator';
import { Role } from '../common/constants';

@Controller('orders')
@UseGuards(JwtAuthGuard)
export class OrdersController {
  constructor(private readonly ordersService: OrdersService) {}

  @Post()
  createOrder(@Body() body: any, @CurrentUser() currentUser: AuthUser) {
    // If userId is supplied in body, verify ownership unless admin
    const targetUserId = body.userId ? Number(body.userId) : currentUser.userId;
    if (currentUser.role !== Role.ADMIN && targetUserId !== currentUser.userId) {
      throw new ForbiddenException(
        `Access denied: You cannot place an order for another user (Your ID: ${currentUser.userId}, Target ID: ${targetUserId})`,
      );
    }

    return this.ordersService.createOrder({
      ...body,
      userId: targetUserId,
    });
  }

  @Get()
  findAll(@CurrentUser() currentUser: AuthUser) {
    // Admins see all orders; customers see only their own orders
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
  findByUser(
    @Param('userId') userId: string,
    @CurrentUser() currentUser: AuthUser,
  ) {
    const targetId = Number(userId);
    if (currentUser.role !== Role.ADMIN && currentUser.userId !== targetId) {
      throw new ForbiddenException(
        'Access denied: You can only view your own order history',
      );
    }
    return this.ordersService.findByUser(targetId);
  }

  @Get(':id')
  findOne(@Param('id') id: string, @CurrentUser() currentUser: AuthUser) {
    const order = this.ordersService.findOne(Number(id));
    if (currentUser.role !== Role.ADMIN && order.userId !== currentUser.userId) {
      throw new ForbiddenException(
        'Access denied: You do not have permission to view this order',
      );
    }
    return order;
  }

  @Patch(':id/status')
  @UseGuards(RolesGuard)
  @Roles(Role.ADMIN)
  updateStatus(@Param('id') id: string, @Body('status') status: string) {
    return this.ordersService.updateStatus(Number(id), status);
  }

  @Delete(':id')
  cancelOrder(@Param('id') id: string, @CurrentUser() currentUser: AuthUser) {
    const order = this.ordersService.findOne(Number(id));
    if (currentUser.role !== Role.ADMIN && order.userId !== currentUser.userId) {
      throw new ForbiddenException(
        'Access denied: You can only cancel your own orders',
      );
    }
    return this.ordersService.cancelOrder(Number(id));
  }
}
