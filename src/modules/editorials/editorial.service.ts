import { EntityManager } from '@mikro-orm/core';
import { ObjectId } from '@mikro-orm/mongodb';
import { Editorial } from './editorial.entity';
import { New } from '../news/new.entity';

export type EditorialServiceResult<T> =
  | { ok: true; data: T }
  | { ok: false; message: string };

export class EditorialService {
  constructor(private em: EntityManager) {}

  public async findAll(): Promise<Editorial[]> {
    return this.em.find(Editorial, {}, { populate: ['news'] });
  }

  public async findById(id: string): Promise<Editorial | null> {
    const objectId = new ObjectId(id);
    return this.em.findOne(Editorial, { _id: objectId }, { populate: ['news'] });
  }

  public async create(input: Record<string, any>): Promise<EditorialServiceResult<Editorial>> {
    const { news, ...editorialData } = input;
    const editorial = this.em.create(Editorial, editorialData as any);

    if (news && Array.isArray(news)) {
      const newsResult = await this.resolveNewsByIds(news);
      if (!newsResult.ok) {
        return newsResult;
      }
      for (const existingNew of newsResult.data) {
        existingNew.editorial = editorial;
        editorial.news.add(existingNew);
      }
    }

    await this.em.persistAndFlush(editorial);
    return { ok: true, data: editorial };
  }

  public async update(
    id: string,
    input: Record<string, any>
  ): Promise<EditorialServiceResult<Editorial>> {
    const objectId = new ObjectId(id);
    const editorial = await this.em.findOne(
      Editorial,
      { _id: objectId },
      { populate: ['news'] }
    );

    if (!editorial) {
      return { ok: false, message: 'Editorial not found' };
    }

    const { news, ...updateData } = input;
    this.em.assign(editorial, updateData);

    if (news && Array.isArray(news)) {
      const newsResult = await this.resolveNewsByIds(news);
      if (!newsResult.ok) {
        return newsResult;
      }
      for (const existingNew of newsResult.data) {
        existingNew.editorial = editorial;
      }
      editorial.news.set(newsResult.data);
    }

    await this.em.flush();
    return { ok: true, data: editorial };
  }

  public async delete(id: string): Promise<boolean> {
    const objectId = new ObjectId(id);
    const editorial = await this.em.findOne(
      Editorial,
      { _id: objectId },
      { populate: ['news'] }
    );

    if (!editorial) {
      return false;
    }

    editorial.news.removeAll();
    await this.em.flush();
    await this.em.removeAndFlush(editorial);
    return true;
  }

  private async resolveNewsByIds(ids: string[]): Promise<EditorialServiceResult<New[]>> {
    const validNews: New[] = [];
    for (const newsId of ids) {
      const newsObjectId = new ObjectId(newsId);
      const existingNew = await this.em.findOne(New, { _id: newsObjectId });
      if (!existingNew) {
        return { ok: false, message: `News with ID ${newsId} not found` };
      }
      validNews.push(existingNew);
    }
    return { ok: true, data: validNews };
  }
}
