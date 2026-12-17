import { EntityManager } from '@mikro-orm/core';
import { ObjectId } from '@mikro-orm/mongodb';
import { User } from './user.entity';
import { Newcategory } from '../categories/category.entity';

export type UserServiceResult<T> =
  | { ok: true; data: T }
  | { ok: false; message: string };

export class UserService {
  constructor(private em: EntityManager) {}

  public async findAll(): Promise<User[]> {
    return this.em.find(User, {}, { populate: ['newscategories'] });
  }

  public async findById(id: string): Promise<User> {
    const objectId = new ObjectId(id);
    return this.em.findOneOrFail(User, { _id: objectId }, { populate: ['newscategories'] });
  }

  public async create(input: Record<string, any>): Promise<UserServiceResult<User>> {
    const { newscategories, ...userData } = input;
    const user = this.em.create(User, userData as any);

    if (Array.isArray(newscategories) && newscategories.length > 0) {
      const categoryIds = newscategories.map((id: any) => new ObjectId(id));
      const categories = await this.em.find(Newcategory, { _id: { $in: categoryIds } });
      if (categories.length !== newscategories.length) {
        return { ok: false, message: 'One or more categories not found' };
      }
      user.newscategories.set(categories);
    }

    await this.em.persistAndFlush(user);
    return { ok: true, data: user };
  }

  public async delete(id: string): Promise<boolean> {
    const objectId = new ObjectId(id);
    const user = await this.em.findOne(
      User,
      { _id: objectId },
      { populate: ['newscategories.users'] }
    );

    if (!user) {
      return false;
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
    return true;
  }
}
