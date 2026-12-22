import { EntityManager } from '@mikro-orm/core';
import { ObjectId } from '@mikro-orm/mongodb';
import { AppError } from '../../shared/errors/AppError';
import { User } from './user.entity';
import { CreateUserInput } from './user.schema';
import { Newcategory } from '../categories/category.entity';

export class UserService {
  constructor(private em: EntityManager) {}

  public async findAll(): Promise<User[]> {
    return this.em.find(User, {}, { populate: ['newscategories'] });
  }

  public async findById(id: string): Promise<User> {
    const objectId = new ObjectId(id);
    const user = await this.em.findOne(User, { _id: objectId }, { populate: ['newscategories'] });

    if (!user) {
      throw AppError.notFound('User not found');
    }

    return user;
  }

  public async create(input: CreateUserInput): Promise<User> {
    const { newscategories, ...userData } = input;
    const user = this.em.create(User, userData as any);

    if (Array.isArray(newscategories) && newscategories.length > 0) {
      const categoryIds = newscategories.map((id) => new ObjectId(id));
      const categories = await this.em.find(Newcategory, { _id: { $in: categoryIds } });
      if (categories.length !== newscategories.length) {
        throw AppError.notFound('One or more categories not found');
      }
      user.newscategories.set(categories);
    }

    await this.em.persistAndFlush(user);
    return user;
  }

  public async delete(id: string): Promise<void> {
    const objectId = new ObjectId(id);
    const user = await this.em.findOne(
      User,
      { _id: objectId },
      { populate: ['newscategories.users'] }
    );

    if (!user) {
      throw AppError.notFound('User not found');
    }

    for (const category of user.newscategories) {
      if (category.users.isInitialized()) {
        category.users.remove(user);
      } else {
        await this.em.populate(category, ['users']);
        category.users.remove(user);
      }
      this.em.persist(category);
    }

    await this.em.removeAndFlush(user);
  }
}
