import { EntityManager, EntityName } from '@mikro-orm/core';
import { ObjectId } from '@mikro-orm/mongodb';
import { AppError } from '../../shared/errors/AppError';
import { Newcategory } from './category.entity';
import { CreateCategoryInput, UpdateCategoryInput } from './category.schema';
import { New } from '../news/new.entity';
import { User } from '../users/user.entity';

export class CategoryService {
  constructor(private em: EntityManager) {}

  public async findAll(): Promise<Newcategory[]> {
    return this.em.find(Newcategory, {}, { populate: ['news', 'users'] });
  }

  public async findById(id: string): Promise<Newcategory> {
    const objectId = new ObjectId(id);
    const category = await this.em.findOne(
      Newcategory,
      { _id: objectId },
      { populate: ['news', 'users'] }
    );

    if (!category) {
      throw AppError.notFound('Category not found');
    }

    return category;
  }

  public async create(input: CreateCategoryInput): Promise<Newcategory> {
    const { name, news, users } = input;

    const existing = await this.em.findOne(Newcategory, { name });
    if (existing) {
      throw AppError.conflict(`Category with name "${name}" already exists`);
    }

    const newCategory = this.em.create(Newcategory, { name });

    if (news && Array.isArray(news)) {
      const newsEntities = await this.resolveEntities(New, news, 'News');
      newsEntities.forEach((newsEntity) => newCategory.news.add(newsEntity));
    }

    if (users && Array.isArray(users)) {
      const userEntities = await this.resolveEntities(User, users, 'User');
      userEntities.forEach((userEntity) => newCategory.users.add(userEntity));
    }

    await this.em.persistAndFlush(newCategory);
    return newCategory;
  }

  public async update(id: string, input: UpdateCategoryInput): Promise<Newcategory> {
    const objectId = new ObjectId(id);
    const { news, users, ...updateData } = input;
    const newCategory = await this.em.findOne(
      Newcategory,
      { _id: objectId },
      { populate: ['news', 'users'] }
    );

    if (!newCategory) {
      throw AppError.notFound('Category not found');
    }

    if (updateData.name !== undefined) {
      const existing = await this.em.findOne(Newcategory, {
        name: updateData.name,
        _id: { $ne: objectId },
      });
      if (existing) {
        throw AppError.conflict(`Category with name "${updateData.name}" already exists`);
      }
    }

    this.em.assign(newCategory, updateData);

    if (news && Array.isArray(news)) {
      const newsEntities = await this.resolveEntities(New, news, 'News');
      newsEntities.forEach((newsEntity) => newCategory.news.add(newsEntity));
    }

    if (users && Array.isArray(users)) {
      const userEntities = await this.resolveEntities(User, users, 'User');
      userEntities.forEach((userEntity) => newCategory.users.add(userEntity));
    }

    await this.em.flush();
    return newCategory;
  }

  public async delete(id: string): Promise<void> {
    const objectId = new ObjectId(id);
    const newCategory = await this.em.findOne(
      Newcategory,
      { _id: objectId },
      { populate: ['news', 'users'] }
    );

    if (!newCategory) {
      throw AppError.notFound('Category not found');
    }

    if (newCategory.news.length > 0) {
      throw AppError.conflict(
        'Cannot delete category with associated news'
      );
    }

    newCategory.users.removeAll();
    await this.em.flush();
    await this.em.removeAndFlush(newCategory);
  }

  private async resolveEntities<T extends object>(
    entityClass: EntityName<T>,
    ids: string[],
    label: string
  ): Promise<T[]> {
    const entities: T[] = [];
    for (const id of ids) {
      const objectId = new ObjectId(id);
      const entity = await this.em.findOne(entityClass, { _id: objectId } as any);
      if (!entity) {
        throw AppError.notFound(`${label} with id ${id} not found`);
      }
      entities.push(entity);
    }
    return entities;
  }
}
