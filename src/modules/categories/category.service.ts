import { EntityManager, EntityName } from '@mikro-orm/core';
import { ObjectId } from '@mikro-orm/mongodb';
import { Newcategory } from './category.entity';
import { New } from '../news/new.entity';
import { User } from '../users/user.entity';

export type CategoryServiceResult<T> =
  | { ok: true; data: T }
  | { ok: false; message: string };

export class CategoryService {
  constructor(private em: EntityManager) {}

  public async findAll(): Promise<Newcategory[]> {
    return this.em.find(Newcategory, {}, { populate: ['news', 'users'] });
  }

  public async findById(id: string): Promise<Newcategory | null> {
    const objectId = new ObjectId(id);
    return this.em.findOne(Newcategory, { _id: objectId }, { populate: ['news', 'users'] });
  }

  public async create(input: Record<string, any>): Promise<CategoryServiceResult<Newcategory>> {
    const { name, news, users } = input;
    const newCategory = this.em.create(Newcategory, { name });

    if (news && Array.isArray(news)) {
      const newsResult = await this.resolveEntities(New, news, 'News');
      if (!newsResult.ok) {
        return newsResult;
      }
      newsResult.data.forEach((newsEntity) => newCategory.news.add(newsEntity));
    }

    if (users && Array.isArray(users)) {
      const usersResult = await this.resolveEntities(User, users, 'User');
      if (!usersResult.ok) {
        return usersResult;
      }
      usersResult.data.forEach((userEntity) => newCategory.users.add(userEntity));
    }

    await this.em.persistAndFlush(newCategory);
    return { ok: true, data: newCategory };
  }

  public async update(
    id: string,
    input: Record<string, any>
  ): Promise<CategoryServiceResult<Newcategory>> {
    const objectId = new ObjectId(id);
    const { news, users, ...updateData } = input;
    const newCategory = await this.em.findOne(
      Newcategory,
      { _id: objectId },
      { populate: ['news', 'users'] }
    );

    if (!newCategory) {
      return { ok: false, message: 'Category not found' };
    }

    this.em.assign(newCategory, updateData);

    if (news && Array.isArray(news)) {
      const newsResult = await this.resolveEntities(New, news, 'News');
      if (!newsResult.ok) {
        return newsResult;
      }
      newsResult.data.forEach((newsEntity) => newCategory.news.add(newsEntity));
    }

    if (users && Array.isArray(users)) {
      const usersResult = await this.resolveEntities(User, users, 'User');
      if (!usersResult.ok) {
        return usersResult;
      }
      usersResult.data.forEach((userEntity) => newCategory.users.add(userEntity));
    }

    await this.em.flush();
    return { ok: true, data: newCategory };
  }

  public async delete(id: string): Promise<boolean> {
    const objectId = new ObjectId(id);
    const newCategory = await this.em.findOne(
      Newcategory,
      { _id: objectId },
      { populate: ['news', 'users'] }
    );

    if (!newCategory) {
      return false;
    }

    newCategory.news.removeAll();
    newCategory.users.removeAll();
    await this.em.flush();
    await this.em.removeAndFlush(newCategory);
    return true;
  }

  private async resolveEntities<T extends object>(
    entityClass: EntityName<T>,
    ids: string[],
    label: string
  ): Promise<CategoryServiceResult<T[]>> {
    const entities: T[] = [];
    for (const id of ids) {
      const objectId = new ObjectId(id);
      const entity = await this.em.findOne(entityClass, { _id: objectId } as any);
      if (!entity) {
        return { ok: false, message: `${label} with id ${id} not found` };
      }
      entities.push(entity);
    }
    return { ok: true, data: entities };
  }
}
