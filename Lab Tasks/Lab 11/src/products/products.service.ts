import {
  Injectable,
  NotFoundException,
  BadRequestException,
} from '@nestjs/common';
import { InjectRepository } from '@nestjs/typeorm';
import { ILike, Repository } from 'typeorm';
import { Product } from './entities/product.entity';
import { Review } from './entities/review.entity';
import { CategoryImage } from './entities/category-image.entity';

export { Product, Review };

@Injectable()
export class ProductsService {
  constructor(
    @InjectRepository(Product)
    private readonly productRepository: Repository<Product>,
    @InjectRepository(Review)
    private readonly reviewRepository: Repository<Review>,
    @InjectRepository(CategoryImage)
    private readonly categoryImageRepository: Repository<CategoryImage>,
  ) {}

  async findAll(
    category?: string,
  ): Promise<Array<Product & { imagePath: string | null }>> {
    let products: Product[];
    if (category) {
      const trimmed = category.trim();
      products = await this.productRepository.find({
        where: { category: ILike(`%${trimmed}%`) },
        order: { id: 'ASC' },
      });
    } else {
      products = await this.productRepository.find({ order: { id: 'ASC' } });
    }

    const mappings = await this.categoryImageRepository.find();
    const imageByCategory = new Map(
      mappings.map((mapping) => [mapping.category.toLowerCase(), mapping.imagePath]),
    );
    return products.map((product) => ({
      ...product,
      imagePath: imageByCategory.get(product.category.toLowerCase()) ?? null,
    }));
  }

  async findOne(
    id: number,
  ): Promise<Product & { imagePath: string | null }> {
    const product = await this.productRepository.findOne({
      where: { id },
      relations: { reviews: true },
    });
    if (!product) {
      throw new NotFoundException(`Product with ID ${id} not found`);
    }
    return this.addImagePath(product);
  }

  private async addImagePath(
    product: Product,
  ): Promise<Product & { imagePath: string | null }> {
    const mapping = await this.categoryImageRepository.findOne({
      where: { category: ILike(product.category) },
    });
    return { ...product, imagePath: mapping?.imagePath ?? null };
  }

  async create(
    data: Partial<Product>,
  ): Promise<Product & { imagePath: string | null }> {
    if (!data.name || !data.price || !data.category) {
      throw new BadRequestException('Name, price, and category are required');
    }

    const newProduct = this.productRepository.create({
      name: data.name,
      description: data.description || '',
      category: data.category,
      price: Number(data.price),
      originalPrice: data.originalPrice ? Number(data.originalPrice) : null,
      discount: data.discount || null,
      stock: data.stock !== undefined ? Number(data.stock) : 10,
      sizes: Array.isArray(data.sizes) ? data.sizes : ['Standard'],
      colors: Array.isArray(data.colors) ? data.colors : ['Default'],
      reviews: [],
    });

    return this.addImagePath(await this.productRepository.save(newProduct));
  }

  async update(
    id: number,
    data: Partial<Product>,
  ): Promise<Product & { imagePath: string | null }> {
    const product = await this.findOne(id);

    if (data.name !== undefined) product.name = data.name;
    if (data.description !== undefined) product.description = data.description;
    if (data.category !== undefined) product.category = data.category;
    if (data.price !== undefined) product.price = Number(data.price);
    if (data.originalPrice !== undefined)
      product.originalPrice = Number(data.originalPrice);
    if (data.discount !== undefined) product.discount = data.discount;
    if (data.stock !== undefined) product.stock = Number(data.stock);
    if (data.sizes !== undefined) product.sizes = data.sizes;
    if (data.colors !== undefined) product.colors = data.colors;

    return this.addImagePath(await this.productRepository.save(product));
  }

  async remove(id: number): Promise<{ success: boolean; message: string }> {
    const product = await this.findOne(id);
    await this.productRepository.remove(product);
    return { success: true, message: `Product ${id} deleted successfully` };
  }

  async addReview(
    productId: number,
    reviewData: { reviewerName?: string; rating: number; comment?: string },
  ) {
    const product = await this.findOne(productId);

    if (reviewData.rating === undefined || isNaN(Number(reviewData.rating))) {
      throw new BadRequestException('A valid rating between 1 and 5 is required');
    }

    const ratingNum = Number(reviewData.rating);
    if (ratingNum < 1 || ratingNum > 5) {
      throw new BadRequestException('Rating must be between 1 and 5');
    }

    const reviewer = reviewData.reviewerName?.trim() || 'Verified Customer';

    const newReview = this.reviewRepository.create({
      reviewerName: reviewer,
      rating: ratingNum,
      comment: reviewData.comment?.trim() || '',
      productId: product.id,
    });

    const savedReview = await this.reviewRepository.save(newReview);
    const updatedProduct = await this.findOne(productId);

    return {
      success: true,
      message: 'Review submitted successfully',
      review: savedReview,
      productRatingAverage: this.calculateAverageRating(updatedProduct),
    };
  }

  async decreaseStock(productId: number, quantity: number): Promise<void> {
    const product = await this.findOne(productId);
    if (product.stock < quantity) {
      throw new BadRequestException(
        `Insufficient stock for "${product.name}". Available: ${product.stock}, Requested: ${quantity}`,
      );
    }
    product.stock -= quantity;
    await this.productRepository.save(product);
  }

  async restoreStock(productId: number, quantity: number): Promise<void> {
    const product = await this.productRepository.findOne({
      where: { id: productId },
    });
    if (product) {
      product.stock += quantity;
      await this.productRepository.save(product);
    }
  }

  private calculateAverageRating(product: Product): number {
    if (!product.reviews || !product.reviews.length) return 0;
    const total = product.reviews.reduce((acc, r) => acc + r.rating, 0);
    return Number((total / product.reviews.length).toFixed(1));
  }
}
