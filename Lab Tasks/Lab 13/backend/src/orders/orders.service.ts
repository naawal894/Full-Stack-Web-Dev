import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { CartService } from '../cart/cart.service';
import { ProductsService } from '../products/products.service';
import { OrderStatus } from '../common/constants';
import { Order, ShippingAddress } from './entities/order.entity';
import { OrderItem } from './entities/order-item.entity';

export { Order, OrderItem, ShippingAddress };

@Injectable()
export class OrdersService {
  constructor(
    @InjectRepository(Order)
    private readonly orderRepository: Repository<Order>,
    @InjectRepository(OrderItem)
    private readonly orderItemRepository: Repository<OrderItem>,
    private readonly cartService: CartService,
    private readonly productsService: ProductsService,
  ) {}

  async createOrder(data: {
    userId: number;
    shippingAddress: ShippingAddress;
    paymentMethod: string;
  }): Promise<Order> {
    if (!data.userId) {
      throw new BadRequestException('User ID is required');
    }

    if (
      !data.shippingAddress ||
      !data.shippingAddress.fullName ||
      !data.shippingAddress.address ||
      !data.shippingAddress.city
    ) {
      throw new BadRequestException(
        'Shipping full name, address, and city are required',
      );
    }

    if (!data.paymentMethod) {
      throw new BadRequestException('Payment method is required');
    }

    const cart = await this.cartService.getCart(Number(data.userId));

    if (!cart.items || cart.items.length === 0) {
      throw new BadRequestException(
        'Shopping cart is empty. Add items before placing an order.',
      );
    }

    for (const item of cart.items) {
      await this.productsService.decreaseStock(item.productId, item.quantity);
    }

    const randomSuffix = Math.floor(10000 + Math.random() * 90000);
    const orderNumber = `ETH-${randomSuffix}`;

    const orderItems = cart.items.map((item) =>
      this.orderItemRepository.create({
        productId: item.productId,
        name: item.name,
        price: item.price,
        quantity: item.quantity,
        size: item.size,
        color: item.color,
        itemTotal: item.itemTotal,
      }),
    );

    const newOrder = this.orderRepository.create({
      orderNumber,
      userId: Number(data.userId),
      items: orderItems,
      subtotal: cart.subtotal,
      discountAmount: cart.discountAmount,
      shippingFee: cart.shippingFee,
      total: cart.total,
      shippingAddress: {
        fullName: data.shippingAddress.fullName,
        phone: data.shippingAddress.phone || '',
        address: data.shippingAddress.address,
        city: data.shippingAddress.city,
        province: data.shippingAddress.province || 'Punjab',
        postalCode: data.shippingAddress.postalCode || '44000',
      },
      paymentMethod: data.paymentMethod,
      status: OrderStatus.CONFIRMED,
    });

    const savedOrder = await this.orderRepository.save(newOrder);
    await this.cartService.clearCart(Number(data.userId));

    return savedOrder;
  }

  async findAll(): Promise<Order[]> {
    return this.orderRepository.find({
      relations: { items: true },
      order: { id: 'DESC' },
    });
  }

  async findOne(id: number): Promise<Order> {
    const order = await this.orderRepository.findOne({
      where: { id },
      relations: { items: true },
    });
    if (!order) {
      throw new NotFoundException(`Order with ID ${id} not found`);
    }
    return order;
  }

  async findByUser(userId: number): Promise<Order[]> {
    return this.orderRepository.find({
      where: { userId },
      relations: { items: true },
      order: { id: 'DESC' },
    });
  }

  async updateStatus(id: number, status: string): Promise<Order> {
    const order = await this.findOne(id);
    const validStatuses: OrderStatus[] = [
      OrderStatus.CONFIRMED,
      OrderStatus.PROCESSING,
      OrderStatus.SHIPPED,
      OrderStatus.DELIVERED,
      OrderStatus.CANCELLED,
    ];

    if (!validStatuses.includes(status as OrderStatus)) {
      throw new BadRequestException(
        `Invalid status. Allowed: ${validStatuses.join(', ')}`,
      );
    }

    if (
      status === OrderStatus.CANCELLED &&
      order.status !== OrderStatus.CANCELLED
    ) {
      for (const item of order.items) {
        if (item.productId) {
          await this.productsService.restoreStock(
            item.productId,
            item.quantity,
          );
        }
      }
    }

    order.status = status as OrderStatus;
    return this.orderRepository.save(order);
  }

  async cancelOrder(
    id: number,
  ): Promise<{ success: boolean; message: string; order: Order }> {
    const updated = await this.updateStatus(id, OrderStatus.CANCELLED);
    return {
      success: true,
      message: `Order ${updated.orderNumber} has been cancelled and inventory restored`,
      order: updated,
    };
  }
}
