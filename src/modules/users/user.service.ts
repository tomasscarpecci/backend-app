import { EntityManager } from '@mikro-orm/core';
import { ObjectId } from '@mikro-orm/mongodb';
import { AppError } from '../../shared/errors/AppError';
import { User } from './user.entity';
import { CreateUserInput, UpdateUserInput } from './user.schema';
import { Newcategory } from '../categories/category.entity';
import { ReadingList } from '../reading-lists/readingList.entity';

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

    const existing = await this.em.findOne(User, { Mail: userData.Mail });
    if (existing) {
      throw AppError.conflict(`User with Mail "${userData.Mail}" already exists`);
    }

    const user = this.em.create(User, userData as any);

    if (Array.isArray(newscategories) && newscategories.length > 0) {
      await this.applyCategories(user, newscategories);
    }

    await this.em.persistAndFlush(user);
    return user;
  }

  public async update(id: string, input: UpdateUserInput): Promise<User> {
    const objectId = new ObjectId(id);
    const user = await this.em.findOne(User, { _id: objectId }, { populate: ['newscategories'] });

    if (!user) {
      throw AppError.notFound('User not found');
    }

    const { newscategories, ...updateData } = input;

    if (updateData.Mail !== undefined) {
      const existing = await this.em.findOne(User, {
        Mail: updateData.Mail,
        _id: { $ne: objectId },
      });
      if (existing) {
        throw AppError.conflict(`User with Mail "${updateData.Mail}" already exists`);
      }
    }

    this.em.assign(user, updateData);

    if (newscategories !== undefined) {
      await this.applyCategories(user, newscategories);
    }

    await this.em.flush();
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

    const associatedReadingListsCount = await this.em.count(ReadingList, {
      user: objectId,
    });
    if (associatedReadingListsCount > 0) {
      throw AppError.conflict('Cannot delete user with associated reading lists');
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

  private async applyCategories(user: User, newscategories: string[]): Promise<void> {
    const uniqueIds = [...new Set(newscategories)];
    const categoryIds = uniqueIds.map((id) => new ObjectId(id));
    const categories =
      categoryIds.length > 0
        ? await this.em.find(Newcategory, { _id: { $in: categoryIds } })
        : [];

    if (categories.length !== uniqueIds.length) {
      throw AppError.notFound('One or more categories not found');
    }

    user.newscategories.set(categories);
  }
}
