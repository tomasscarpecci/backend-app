import { EntityManager } from '@mikro-orm/core';
import { ObjectId } from '@mikro-orm/mongodb';
import { AppError } from '../../shared/errors/AppError';
import { New } from './new.entity';
import { CreateNewInput, UpdateNewInput } from './new.schema';
import { Newcategory } from '../categories/category.entity';
import { Editorial } from '../editorials/editorial.entity';
import { Tag } from '../tags/tag.entity';
import { ReadingList } from '../reading-lists/readingList.entity';

export class NewService {
  constructor(private em: EntityManager) {}

  public async findAll(): Promise<New[]> {
    return this.em.find(New, {}, { populate: ['category', 'editorial', 'tags'] });
  }

  public async findById(id: string): Promise<New> {
    const noti = await this.em.findOne(
      New,
      { _id: new ObjectId(id) },
      { populate: ['category', 'editorial', 'tags'] }
    );

    if (!noti) {
      throw AppError.notFound('New not found');
    }

    return noti;
  }

  public async create(input: CreateNewInput): Promise<New> {
    const { category, editorial, tags, ...newData } = input;

    const existing = await this.em.findOne(New, { titulo: newData.titulo });
    if (existing) {
      throw AppError.conflict(`News with titulo "${newData.titulo}" already exists`);
    }

    const newNoti = this.em.create(New, newData as any);

    await this.applyRelations(newNoti, category, editorial, tags);

    await this.em.persistAndFlush(newNoti);
    return newNoti;
  }

  public async update(id: string, input: UpdateNewInput): Promise<New> {
    const objectId = new ObjectId(id);
    const noti = await this.em.findOne(
      New,
      { _id: objectId },
      { populate: ['tags'] }
    );
    if (!noti) {
      throw AppError.notFound('New not found');
    }

    const { category, editorial, tags, ...updateData } = input;

    if (updateData.titulo !== undefined) {
      const existing = await this.em.findOne(New, {
        titulo: updateData.titulo,
        _id: { $ne: objectId },
      });
      if (existing) {
        throw AppError.conflict(`News with titulo "${updateData.titulo}" already exists`);
      }
    }

    this.em.assign(noti, updateData);

    await this.applyRelations(noti, category, editorial, tags);

    await this.em.flush();
    return noti;
  }

  public async delete(id: string): Promise<void> {
    const objectId = new ObjectId(id);
    const noti = await this.em.findOne(
      New,
      { _id: objectId },
      { populate: ['category.news', 'editorial.news', 'tags'] }
    );

    if (!noti) {
      throw AppError.notFound('New not found');
    }

    const readingLists = await this.em.find(
      ReadingList,
      { news: objectId },
      { populate: ['news'] }
    );
    for (const readingList of readingLists) {
      readingList.news.remove(noti);
      this.em.persist(readingList);
    }

    if (noti.category) {
      noti.category.news.remove(noti);
    }
    if (noti.editorial) {
      noti.editorial.news.remove(noti);
    }
    noti.tags.removeAll();

    // Un único flush procesa los UPDATE antes del DELETE.
    // En MongoDB standalone esto reduce el riesgo de referencias huérfanas,
    // pero no garantiza atomicidad multidocumento.
    await this.em.removeAndFlush(noti);
  }

  private async applyRelations(
    noti: New,
    category: string | null | undefined,
    editorial: string | null | undefined,
    tags: string[] | undefined
  ): Promise<void> {
    if (category) {
      const categoryObjectId = new ObjectId(category);
      const categoryEntity = await this.em.findOne(Newcategory, { _id: categoryObjectId });
      if (!categoryEntity) {
        throw AppError.notFound('Category not found');
      }
      noti.category = categoryEntity;
    }

    if (editorial) {
      const editorialObjectId = new ObjectId(editorial);
      const editorialEntity = await this.em.findOne(Editorial, { _id: editorialObjectId });
      if (!editorialEntity) {
        throw AppError.notFound('Editorial not found');
      }
      noti.editorial = editorialEntity;
    }

    if (tags !== undefined) {
      const uniqueTagIds = [...new Set(tags)];
      const tagObjectIds = uniqueTagIds.map((tagId) => new ObjectId(tagId));
      const tagEntities =
        tagObjectIds.length > 0
          ? await this.em.find(Tag, { _id: { $in: tagObjectIds } })
          : [];

      if (tagEntities.length !== uniqueTagIds.length) {
        throw AppError.notFound('One or more tags not found');
      }

      noti.tags.set(tagEntities);
    }
  }
}
