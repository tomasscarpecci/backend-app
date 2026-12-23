import { EntityManager } from '@mikro-orm/core';
import { ObjectId } from '@mikro-orm/mongodb';
import { AppError } from '../../shared/errors/AppError';
import { ReadingList } from './readingList.entity';
import { CreateReadingListInput, UpdateReadingListInput } from './readingList.schema';
import { User } from '../users/user.entity';
import { New } from '../news/new.entity';

export class ReadingListService {
  constructor(private em: EntityManager) {}

  public async findAll(): Promise<ReadingList[]> {
    return this.em.find(ReadingList, {}, { populate: ['user', 'news'] });
  }

  public async findById(id: string): Promise<ReadingList> {
    const objectId = new ObjectId(id);
    const list = await this.em.findOne(
      ReadingList,
      { _id: objectId },
      { populate: ['user', 'news'] }
    );
    if (!list) {
      throw AppError.notFound('Reading list not found');
    }
    return list;
  }

  public async create(input: CreateReadingListInput): Promise<ReadingList> {
    const { user, news, name } = input;

    const userEntity = await this.em.findOne(User, { _id: new ObjectId(user) });
    if (!userEntity) {
      throw AppError.notFound('User not found');
    }

    const list = this.em.create(ReadingList, { name, user: userEntity } as any);

    if (news !== undefined) {
      await this.applyNews(list, news);
    }

    await this.em.persistAndFlush(list);
    return list;
  }

  public async update(id: string, input: UpdateReadingListInput): Promise<ReadingList> {
    const objectId = new ObjectId(id);
    const list = await this.em.findOne(
      ReadingList,
      { _id: objectId },
      { populate: ['user', 'news'] }
    );
    if (!list) {
      throw AppError.notFound('Reading list not found');
    }

    const { user, news, name } = input;

    if (name !== undefined) {
      list.name = name;
    }

    if (user !== undefined) {
      const userEntity = await this.em.findOne(User, { _id: new ObjectId(user) });
      if (!userEntity) {
        throw AppError.notFound('User not found');
      }
      list.user = userEntity;
    }

    if (news !== undefined) {
      await this.applyNews(list, news);
    }

    await this.em.flush();
    return list;
  }

  public async delete(id: string): Promise<void> {
    const objectId = new ObjectId(id);
    const list = await this.em.findOne(ReadingList, { _id: objectId }, { populate: ['news'] });
    if (!list) {
      throw AppError.notFound('Reading list not found');
    }

    list.news.removeAll();
    await this.em.removeAndFlush(list);
  }

  private async applyNews(list: ReadingList, newsIds: string[]): Promise<void> {
    const uniqueIds = [...new Set(newsIds)];
    const objectIds = uniqueIds.map((id) => new ObjectId(id));
    const newsEntities =
      objectIds.length > 0 ? await this.em.find(New, { _id: { $in: objectIds } }) : [];

    if (newsEntities.length !== uniqueIds.length) {
      throw AppError.notFound('One or more news items not found');
    }

    list.news.set(newsEntities);
  }
}
