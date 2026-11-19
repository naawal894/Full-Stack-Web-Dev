import {
  Injectable,
  Inject,
  NotFoundException,
  ConflictException,
  BadRequestException,
} from '@nestjs/common';
import { FIXFLOW_STORE } from '../common/constants';
import { IFixFlowStore } from '../common/interfaces/storage.interface';
import { Category } from '../common/interfaces/entities';
import { CreateCategoryDto } from './dto/create-category.dto';
import { UpdateCategoryDto } from './dto/update-category.dto';

@Injectable()
export class CategoriesService {
  constructor(
    @Inject(FIXFLOW_STORE)
    private readonly store: IFixFlowStore,
  ) {}

  create(dto: CreateCategoryDto): Category {
    const existing = this.store
      .getCategories()
      .find((c) => c.name.toLowerCase() === dto.name.toLowerCase());

    if (existing) {
      throw new ConflictException(`Category with name "${dto.name}" already exists`);
    }

    return this.store.createCategory({
      name: dto.name,
      description: dto.description,
      active: true,
    });
  }

  update(id: number, dto: UpdateCategoryDto): Category {
    const category = this.findById(id);

    const hasValidFields =
      dto !== undefined &&
      dto !== null &&
      (dto.name !== undefined ||
        dto.description !== undefined ||
        dto.active !== undefined);

    if (!hasValidFields) {
      throw new BadRequestException('At least one field must be provided for update');
    }

    if (dto.name !== undefined) {
      const duplicate = this.store
        .getCategories()
        .find(
          (c) =>
            c.id !== id &&
            c.name.toLowerCase() === dto.name!.toLowerCase(),
        );

      if (duplicate) {
        throw new ConflictException(`Category with name "${dto.name}" already exists`);
      }
    }

    const updates: Partial<Pick<Category, 'name' | 'description' | 'active'>> = {};
    if (dto.name !== undefined) updates.name = dto.name;
    if (dto.description !== undefined) updates.description = dto.description;
    if (dto.active !== undefined) updates.active = dto.active;

    const updated = this.store.updateCategory(id, updates);
    if (!updated) {
      throw new NotFoundException(`Category with ID ${id} not found`);
    }

    return updated;
  }

  findAll(): Category[] {
    return this.store.getCategories().filter((c) => c.active);
  }

  findById(id: number): Category {
    const category = this.store.findCategoryById(id);
    if (!category) {
      throw new NotFoundException(`Category with ID ${id} not found`);
    }
    return category;
  }
}
