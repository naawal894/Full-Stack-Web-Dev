import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { Repository } from 'typeorm';
import { ProductsService } from '../products/products.service';
import { Cart } from './entities/cart.entity';
import { CartItem } from './entities/cart-item.entity';
import { Coupon } from './entities/coupon.entity';

export { Cart, CartItem, Coupon };

@Injectable()
export class CartService {
  constructor(
    @InjectRepository(Cart)
    private readonly cartRepository: Repository<Cart>,
    @InjectRepository(CartItem)
    private readonly cartItemRepository: Repository<CartItem>,
    @InjectRepository(Coupon)
    private readonly couponRepository: Repository<Coupon>,
    private readonly productsService: ProductsService,
  ) {}

  private async getOrCreateCart(userId: number): Promise<Cart> {
    let cart = await this.cartRepository.findOne({
      where: { userId },
      relations: { items: true },
    });

    if (!cart) {
      cart = this.cartRepository.create({
        userId,
        items: [],
        couponCode: null,
        discountPercentage: 0,
        subtotal: 0,
        discountAmount: 0,
        shippingFee: 0,
        total: 0,
      });
      cart = await this.cartRepository.save(cart);
      cart.items = [];
    }

    return cart;
  }

  private async recalculateAndSave(cart: Cart): Promise<Cart> {
    const items = await this.cartItemRepository.find({
      where: { cartId: cart.id },
      order: { id: 'ASC' },
    });
    cart.items = items;

    cart.subtotal = items.reduce((sum, item) => sum + item.itemTotal, 0);

    if (cart.discountPercentage > 0) {
      cart.discountAmount = Math.round(
        (cart.subtotal * cart.discountPercentage) / 100,
      );
    } else {
      cart.discountAmount = 0;
    }

    const discountedSubtotal = cart.subtotal - cart.discountAmount;

    if (discountedSubtotal >= 5000 || items.length === 0) {
      cart.shippingFee = 0;
    } else {
      cart.shippingFee = 250;
    }

    cart.total =
      items.length === 0 ? 0 : discountedSubtotal + cart.shippingFee;

    return this.cartRepository.save(cart);
  }

  async getCart(userId: number): Promise<Cart> {
    const cart = await this.getOrCreateCart(userId);
    return this.recalculateAndSave(cart);
  }

  async addItem(
    userId: number,
    data: { productId: number; quantity?: number; size?: string; color?: string },
  ): Promise<Cart> {
    if (!data.productId) {
      throw new BadRequestException('Product ID is required');
    }

    const qty =
      data.quantity && Number(data.quantity) > 0 ? Number(data.quantity) : 1;
    const product = await this.productsService.findOne(Number(data.productId));

    if (product.stock < qty) {
      throw new BadRequestException(
        `Insufficient stock for "${product.name}". Available: ${product.stock}`,
      );
    }

    const cart = await this.getOrCreateCart(userId);
    const chosenSize =
      data.size || (product.sizes.length ? product.sizes[0] : 'Standard');
    const chosenColor =
      data.color || (product.colors.length ? product.colors[0] : 'Standard');

    const existingItem = await this.cartItemRepository.findOne({
      where: {
        cartId: cart.id,
        productId: product.id,
        size: chosenSize,
        color: chosenColor,
      },
    });

    if (existingItem) {
      const newQty = existingItem.quantity + qty;
      if (product.stock < newQty) {
        throw new BadRequestException(
          `Cannot add more. Available stock: ${product.stock}, current in cart: ${existingItem.quantity}`,
        );
      }
      existingItem.quantity = newQty;
      existingItem.itemTotal = newQty * product.price;
      await this.cartItemRepository.save(existingItem);
    } else {
      const newItem = this.cartItemRepository.create({
        cartId: cart.id,
        productId: product.id,
        name: product.name,
        price: product.price,
        quantity: qty,
        size: chosenSize,
        color: chosenColor,
        itemTotal: qty * product.price,
      });
      await this.cartItemRepository.save(newItem);
    }

    return this.recalculateAndSave(cart);
  }

  async updateItem(
    userId: number,
    data: { productId: number; quantity: number; size?: string; color?: string },
  ): Promise<Cart> {
    if (!data.productId || data.quantity === undefined) {
      throw new BadRequestException('Product ID and quantity are required');
    }

    const cart = await this.getOrCreateCart(userId);
    const targetProduct = await this.productsService.findOne(
      Number(data.productId),
    );
    const newQty = Number(data.quantity);

    const existingItem = await this.cartItemRepository.findOne({
      where: {
        cartId: cart.id,
        productId: Number(data.productId),
        ...(data.size ? { size: data.size } : {}),
        ...(data.color ? { color: data.color } : {}),
      },
    });

    if (!existingItem) {
      throw new NotFoundException(
        `Product ${data.productId} not found in user's cart`,
      );
    }

    if (newQty <= 0) {
      await this.cartItemRepository.remove(existingItem);
    } else {
      if (targetProduct.stock < newQty) {
        throw new BadRequestException(
          `Only ${targetProduct.stock} units available in stock`,
        );
      }
      existingItem.quantity = newQty;
      existingItem.itemTotal = newQty * existingItem.price;
      await this.cartItemRepository.save(existingItem);
    }

    return this.recalculateAndSave(cart);
  }

  async removeItem(
    userId: number,
    productId: number,
    size?: string,
    color?: string,
  ): Promise<Cart> {
    const cart = await this.getOrCreateCart(userId);
    const existingItem = await this.cartItemRepository.findOne({
      where: {
        cartId: cart.id,
        productId,
        ...(size ? { size } : {}),
        ...(color ? { color } : {}),
      },
    });

    if (!existingItem) {
      throw new NotFoundException(`Product ${productId} not found in cart`);
    }

    await this.cartItemRepository.remove(existingItem);
    return this.recalculateAndSave(cart);
  }

  async applyCoupon(userId: number, code: string): Promise<Cart> {
    if (!code) {
      throw new BadRequestException('Coupon code is required');
    }

    const normalizedCode = code.toUpperCase().trim();
    const cart = await this.getOrCreateCart(userId);

    const coupon = await this.couponRepository.findOne({
      where: { code: normalizedCode, isActive: true },
    });

    if (!coupon) {
      throw new BadRequestException(
        `Invalid promo coupon. Try "ETHNC10" or "SALE20"`,
      );
    }

    cart.couponCode = coupon.code;
    cart.discountPercentage = coupon.discountPercentage;

    return this.recalculateAndSave(cart);
  }

  async clearCart(userId: number): Promise<Cart> {
    const cart = await this.getOrCreateCart(userId);
    await this.cartItemRepository.delete({ cartId: cart.id });

    cart.items = [];
    cart.couponCode = null;
    cart.discountPercentage = 0;
    cart.subtotal = 0;
    cart.discountAmount = 0;
    cart.shippingFee = 0;
    cart.total = 0;

    return this.cartRepository.save(cart);
  }
}
