import { EntityManager } from '@mikro-orm/core';
import { ObjectId } from '@mikro-orm/mongodb';
import { AppError } from '../../shared/errors/AppError';
import { escapeRegex } from '../../shared/utils/regex';
import { Tag } from './tag.entity';
import { CreateTagInput, UpdateTagInput } from './tag.schema';

export class TagService {
  constructor(private em: EntityManager) {}

  public async findAll(): Promise<Tag[]> {
    return this.em.find(Tag, {}, { populate: ['news'] });
  }

  public async findById(id: string): Promise<Tag> {
    const objectId = new ObjectId(id);
    const tag = await this.em.findOne(Tag, { _id: objectId }, { populate: ['news'] });

    if (!tag) {
      throw AppError.notFound('Tag not found');
    }

    return tag;
  }

  public async create(input: CreateTagInput): Promise<Tag> {
    const nameRegex = new RegExp(`^${escapeRegex(input.name)}$`, 'i');
    const existing = await this.em.findOne(Tag, { name: nameRegex });
    if (existing) {
      throw AppError.conflict(`Tag with name "${input.name}" already exists`);
    }

    const tag = this.em.create(Tag, input as any);
    await this.em.persistAndFlush(tag);
    return tag;
  }

  public async update(id: string, input: UpdateTagInput): Promise<Tag> {
    const objectId = new ObjectId(id);
    const tag = await this.em.findOne(Tag, { _id: objectId }, { populate: ['news'] });

    if (!tag) {
      throw AppError.notFound('Tag not found');
    }

    if (input.name !== undefined) {
      const nameRegex = new RegExp(`^${escapeRegex(input.name)}$`, 'i');
      const existing = await this.em.findOne(Tag, {
        name: nameRegex,
        _id: { $ne: objectId },
      });
      if (existing) {
        throw AppError.conflict(`Tag with name "${input.name}" already exists`);
      }
    }

    this.em.assign(tag, input);
    await this.em.flush();
    return tag;
  }

  public async delete(id: string): Promise<void> {
    const objectId = new ObjectId(id);
    const tag = await this.em.findOne(Tag, { _id: objectId }, { populate: ['news.tags'] });

    if (!tag) {
      throw AppError.notFound('Tag not found');
    }

    // Desvincular el tag desde el lado dueño (New.tags) sin borrar noticias
    for (const newsItem of tag.news) {
      newsItem.tags.remove(tag);
      this.em.persist(newsItem);
    }

    await this.em.removeAndFlush(tag);
  }
}