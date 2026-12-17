import { EntityManager } from '@mikro-orm/core';
import { ObjectId } from '@mikro-orm/mongodb';
import { New } from './new.entity';
import { Newcategory } from '../categories/category.entity';
import { Editorial } from '../editorials/editorial.entity';

export type NewServiceResult<T> =
  | { ok: true; data: T }
  | { ok: false; message: string };

export class NewService {
  constructor(private em: EntityManager) {}

  public async findAll(): Promise<New[]> {
    return this.em.find(New, {}, { populate: ['category', 'editorial'] });
  }

  public async findById(id: string): Promise<New | null> {
    return this.em.findOne(New, { _id: new ObjectId(id) }, { populate: ['category', 'editorial'] });
  }

  public async create(input: Record<string, any>): Promise<NewServiceResult<New>> {
    const { category, editorial, ...newData } = input;
    const newNoti = this.em.create(New, newData as any);

    const relationsResult = await this.applyRelations(newNoti, category, editorial, false);
    if (!relationsResult.ok) {
      return relationsResult;
    }

    await this.em.persistAndFlush(newNoti);
    return { ok: true, data: newNoti };
  }

  public async update(id: string, input: Record<string, any>): Promise<NewServiceResult<New>> {
    const objectId = new ObjectId(id);
    const noti = await this.em.findOne(New, { _id: objectId });
    if (!noti) {
      return { ok: false, message: 'New not found' };
    }

    const { category, editorial, ...updateData } = input;
    this.em.assign(noti, updateData);

    const relationsResult = await this.applyRelations(noti, category, editorial, true);
    if (!relationsResult.ok) {
      return relationsResult;
    }

    await this.em.flush();
    return { ok: true, data: noti };
  }

  public async delete(id: string): Promise<boolean> {
    const objectId = new ObjectId(id);
    const noti = await this.em.findOne(
      New,
      { _id: objectId },
      { populate: ['category.news', 'editorial.news'] }
    );

    if (!noti) {
      return false;
    }

    if (noti.category) {
      noti.category.news.remove(noti);
    }
    if (noti.editorial) {
      noti.editorial.news.remove(noti);
    }

    await this.em.flush();
    await this.em.removeAndFlush(noti);
    return true;
  }

  private async applyRelations(
    noti: New,
    category: any,
    editorial: any,
    requireValidObjectId: boolean
  ): Promise<NewServiceResult<New>> {
    if (category && (!requireValidObjectId || ObjectId.isValid(category))) {
      const categoryObjectId = new ObjectId(category);
      const categoryEntity = await this.em.findOne(Newcategory, { _id: categoryObjectId });
      if (!categoryEntity) {
        return { ok: false, message: 'Category not found' };
      }
      noti.category = categoryEntity;
    }

    if (editorial && (!requireValidObjectId || ObjectId.isValid(editorial))) {
      const editorialObjectId = new ObjectId(editorial);
      const editorialEntity = await this.em.findOne(Editorial, { _id: editorialObjectId });
      if (!editorialEntity) {
        return { ok: false, message: 'Editorial not found' };
      }
      noti.editorial = editorialEntity;
    }

    return { ok: true, data: noti };
  }
}
