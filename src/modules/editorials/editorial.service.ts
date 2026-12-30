import { EntityManager, FilterQuery } from '@mikro-orm/core';
import { ObjectId } from '@mikro-orm/mongodb';
import { AppError } from '../../shared/errors/AppError';
import { buildAccentInsensitiveRegex } from '../../shared/utils/regex';
import { Editorial } from './editorial.entity';
import {
  CreateEditorialInput,
  EditorialQueryInput,
  UpdateEditorialInput,
} from './editorial.schema';
import { New } from '../news/new.entity';

export class EditorialService {
  constructor(private em: EntityManager) {}

  public async findAll(filters?: EditorialQueryInput): Promise<Editorial[]> {
    const where: FilterQuery<Editorial> = {};

    if (filters?.search) {
      const searchRegex = buildAccentInsensitiveRegex(filters.search);
      where.$or = [{ nombreFantasia: searchRegex }, { razonSocial: searchRegex }];
    }

    return this.em.find(Editorial, where, { populate: ['news'] });
  }

  public async findById(id: string): Promise<Editorial> {
    const objectId = new ObjectId(id);
    const editorial = await this.em.findOne(Editorial, { _id: objectId }, { populate: ['news'] });

    if (!editorial) {
      throw AppError.notFound('Editorial not found');
    }

    return editorial;
  }

  public async create(input: CreateEditorialInput): Promise<Editorial> {
    const { news, ...editorialData } = input;

    const existing = await this.em.findOne(Editorial, {
      nombreFantasia: editorialData.nombreFantasia,
    });
    if (existing) {
      throw AppError.conflict(
        `Editorial with nombreFantasia "${editorialData.nombreFantasia}" already exists`
      );
    }

    const editorial = this.em.create(Editorial, editorialData as any);

    if (news && Array.isArray(news)) {
      const newsEntities = await this.resolveNewsByIds(news);
      for (const existingNew of newsEntities) {
        existingNew.editorial = editorial;
        editorial.news.add(existingNew);
      }
    }

    await this.em.persistAndFlush(editorial);
    return editorial;
  }

  public async update(id: string, input: UpdateEditorialInput): Promise<Editorial> {
    const objectId = new ObjectId(id);
    const editorial = await this.em.findOne(
      Editorial,
      { _id: objectId },
      { populate: ['news'] }
    );

    if (!editorial) {
      throw AppError.notFound('Editorial not found');
    }

    const { news, ...updateData } = input;

    if (updateData.nombreFantasia !== undefined) {
      const existing = await this.em.findOne(Editorial, {
        nombreFantasia: updateData.nombreFantasia,
        _id: { $ne: objectId },
      });
      if (existing) {
        throw AppError.conflict(
          `Editorial with nombreFantasia "${updateData.nombreFantasia}" already exists`
        );
      }
    }

    this.em.assign(editorial, updateData);

    if (news && Array.isArray(news)) {
      const newsEntities = await this.resolveNewsByIds(news);
      for (const existingNew of newsEntities) {
        existingNew.editorial = editorial;
      }
      editorial.news.set(newsEntities);
    }

    await this.em.flush();
    return editorial;
  }

  public async delete(id: string): Promise<void> {
    const objectId = new ObjectId(id);
    const editorial = await this.em.findOne(
      Editorial,
      { _id: objectId },
      { populate: ['news'] }
    );

    if (!editorial) {
      throw AppError.notFound('Editorial not found');
    }

    if (editorial.news.length > 0) {
      throw AppError.conflict(
        'Cannot delete editorial with associated news'
      );
    }

    await this.em.removeAndFlush(editorial);
  }

  private async resolveNewsByIds(ids: string[]): Promise<New[]> {
    const validNews: New[] = [];
    for (const newsId of ids) {
      const newsObjectId = new ObjectId(newsId);
      const existingNew = await this.em.findOne(New, { _id: newsObjectId });
      if (!existingNew) {
        throw AppError.notFound(`News with ID ${newsId} not found`);
      }
      validNews.push(existingNew);
    }
    return validNews;
  }
}
