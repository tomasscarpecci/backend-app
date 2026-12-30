import { EntityManager, FilterQuery } from '@mikro-orm/core';
import { ObjectId } from '@mikro-orm/mongodb';
import { AppError } from '../../shared/errors/AppError';
import { buildAccentInsensitiveRegex, escapeRegex } from '../../shared/utils/regex';
import { isValidObjectId } from '../../shared/validation/objectId.schema';
import { New } from './new.entity';
import { CreateNewInput, NewsQueryInput, UpdateNewInput } from './new.schema';
import { Newcategory } from '../categories/category.entity';
import { Editorial } from '../editorials/editorial.entity';
import { Tag } from '../tags/tag.entity';
import { ReadingList } from '../reading-lists/readingList.entity';

const DEFAULT_RELATED_LIMIT = 5;
const MS_PER_DAY = 1000 * 60 * 60 * 24;

const TITLE_STOPWORDS = new Set([
  'a', 'al', 'algo', 'algunas', 'algunos', 'ante', 'antes', 'bajo', 'como', 'con',
  'contra', 'cual', 'cuando', 'de', 'del', 'desde', 'donde', 'durante', 'e', 'el',
  'ella', 'ellas', 'ellos', 'en', 'entre', 'era', 'es', 'esa', 'esas', 'ese', 'eso',
  'esos', 'esta', 'estaba', 'estamos', 'estan', 'estar', 'estas', 'este', 'esto',
  'estos', 'fue', 'fueron', 'ha', 'haber', 'han', 'hasta', 'hay', 'la', 'las', 'le',
  'les', 'lo', 'los', 'mas', 'me', 'mi', 'mucho', 'muchos', 'muy', 'nada', 'ni',
  'no', 'nos', 'nosotros', 'o', 'otra', 'otras', 'otro', 'otros', 'para', 'pero',
  'poco', 'por', 'porque', 'que', 'quien', 'quienes', 'se', 'sea', 'ser', 'si',
  'sin', 'sobre', 'son', 'su', 'sus', 'tambien', 'tanto', 'todo', 'todos', 'tras',
  'un', 'una', 'unas', 'uno', 'unos', 'y', 'ya', 'yo',
]);

const extractTitleKeywords = (title: string): Set<string> => {
  const normalized = title
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s]/g, ' ');

  const keywords = new Set<string>();
  for (const token of normalized.split(/\s+/)) {
    if (token.length >= 2 && !TITLE_STOPWORDS.has(token)) {
      keywords.add(token);
    }
  }
  return keywords;
};

const getEntityId = (entity: unknown): string | null => {
  if (!entity) {
    return null;
  }
  if (typeof entity === 'string') {
    return entity;
  }
  if (typeof entity === 'object') {
    const candidate = entity as { _id?: unknown; id?: unknown };
    if (candidate._id !== undefined && candidate._id !== null) {
      if (typeof candidate._id === 'string') {
        return candidate._id;
      }
      if (typeof (candidate._id as { toHexString?: () => string }).toHexString === 'function') {
        return (candidate._id as { toHexString: () => string }).toHexString();
      }
      return String(candidate._id);
    }
    if (typeof candidate.id === 'string') {
      return candidate.id;
    }
  }
  return null;
};

const getTagIds = (tags: unknown): Set<string> => {
  const ids = new Set<string>();
  if (!tags) {
    return ids;
  }
  const items: unknown[] = Array.isArray(tags)
    ? tags
    : typeof (tags as { getItems?: () => unknown[] }).getItems === 'function'
      ? (tags as { getItems: () => unknown[] }).getItems()
      : [];
  for (const tag of items) {
    const id = getEntityId(tag);
    if (id) {
      ids.add(id);
    }
  }
  return ids;
};

const getReferenceDateMs = (noti: New): number | null => {
  const candidate = noti.fechaPublicacion ?? noti.fechaCreacion;
  if (!candidate) {
    return null;
  }
  const time = candidate instanceof Date ? candidate.getTime() : new Date(candidate).getTime();
  return Number.isFinite(time) ? time : null;
};

const countIntersection = (a: Set<string>, b: Set<string>): number => {
  let count = 0;
  for (const value of a) {
    if (b.has(value)) {
      count += 1;
    }
  }
  return count;
};

export class NewService {
  constructor(private em: EntityManager) {}

  public async findAll(filters?: NewsQueryInput): Promise<New[]> {
    const where = this.buildListFilter(filters);
    return this.em.find(New, where, { populate: ['category', 'editorial', 'tags'] });
  }

  public async findRelated(id: string, limit = DEFAULT_RELATED_LIMIT): Promise<New[]> {
    const baseObjectId = new ObjectId(id);
    const baseNews = await this.em.findOne(
      New,
      { _id: baseObjectId },
      { populate: ['category', 'editorial', 'tags'] }
    );

    if (!baseNews) {
      throw AppError.notFound('New not found');
    }

    const baseIdStr = getEntityId(baseNews) ?? id;
    const baseEditorialIdStr = getEntityId(baseNews.editorial);
    const baseCategoryIdStr = getEntityId(baseNews.category);
    const baseTagIds = getTagIds(baseNews.tags);
    const baseKeywords = extractTitleKeywords(baseNews.titulo ?? '');
    const baseDateMs = getReferenceDateMs(baseNews);

    const candidateWhere: FilterQuery<New> = {
      _id: { $ne: baseObjectId },
    };

    if (baseEditorialIdStr && isValidObjectId(baseEditorialIdStr)) {
      candidateWhere.editorial = { $ne: new ObjectId(baseEditorialIdStr) };
    }

    const candidates = await this.em.find(New, candidateWhere, {
      populate: ['category', 'editorial', 'tags'],
    });

    const scored = candidates
      .filter((candidate) => {
        const candidateIdStr = getEntityId(candidate);
        if (candidateIdStr === baseIdStr) {
          return false;
        }
        if (baseEditorialIdStr) {
          const candidateEditorialIdStr = getEntityId(candidate.editorial);
          if (candidateEditorialIdStr === baseEditorialIdStr) {
            return false;
          }
        }
        return true;
      })
      .map((candidate) => {
        const candidateKeywords = extractTitleKeywords(candidate.titulo ?? '');
        const candidateTagIds = getTagIds(candidate.tags);
        const candidateCategoryIdStr = getEntityId(candidate.category);
        const candidateDateMs = getReferenceDateMs(candidate);

        const sharedKeywords = countIntersection(baseKeywords, candidateKeywords);
        const sharedTags = countIntersection(baseTagIds, candidateTagIds);
        const sameCategory =
          baseCategoryIdStr !== null && candidateCategoryIdStr === baseCategoryIdStr;

        const diffMs =
          baseDateMs !== null && candidateDateMs !== null
            ? Math.abs(candidateDateMs - baseDateMs)
            : Number.POSITIVE_INFINITY;
        const recencyScore = Number.isFinite(diffMs) ? 2 / (1 + diffMs / MS_PER_DAY / 7) : 0;

        const hasThematicMatch = sharedTags > 0 || sharedKeywords > 0 || sameCategory;
        const score = sharedTags * 4 + sharedKeywords * 3 + (sameCategory ? 3 : 0) + recencyScore;

        return { item: candidate, score, diffMs, hasThematicMatch };
      })
      .filter((entry) => entry.hasThematicMatch)
      .sort((a, b) => b.score - a.score || a.diffMs - b.diffMs);

    return scored.slice(0, limit).map((entry) => entry.item);
  }

  private buildListFilter(filters?: NewsQueryInput): FilterQuery<New> {
    if (!filters) {
      return {};
    }

    const conditions: FilterQuery<New>[] = [];

    if (filters.categoryId) {
      conditions.push({ category: new ObjectId(filters.categoryId) });
    }

    if (filters.categories && filters.categories.length > 0) {
      conditions.push({
        category: { $in: filters.categories.map((categoryId) => new ObjectId(categoryId)) },
      });
    }

    if (filters.editorialId) {
      conditions.push({ editorial: new ObjectId(filters.editorialId) });
    }

    if (filters.tagId) {
      conditions.push({ tags: new ObjectId(filters.tagId) });
    }

    if (filters.search) {
      const searchRegex = buildAccentInsensitiveRegex(filters.search);;
      conditions.push({
        $or: [{ titulo: searchRegex }, { resumen: searchRegex }, { contenido: searchRegex }],
      });
    }

    if (conditions.length === 0) {
      return {};
    }

    if (conditions.length === 1) {
      return conditions[0];
    }

    return { $and: conditions };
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
    const { category, editorial, tags, newTags, ...newData } = input;

    const existing = await this.em.findOne(New, { titulo: newData.titulo });
    if (existing) {
      throw AppError.conflict(`News with titulo "${newData.titulo}" already exists`);
    }

    const newNoti = this.em.create(New, {
      ...newData,
      fechaCreacion: newData.fechaCreacion ?? new Date(),
    } as any);

    await this.applyRelations(newNoti, category, editorial, tags, newTags);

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

    const { category, editorial, tags, newTags, ...updateData } = input;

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

    await this.applyRelations(noti, category, editorial, tags, newTags);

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
    tags: string[] | undefined,
    newTags: string[] | undefined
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

    if (tags !== undefined || (newTags !== undefined && newTags.length > 0)) {
      const mergedTags: Tag[] = [];
      const seenTagKeys = new Set<string>();

      const addUniqueTag = (tagEntity: Tag): void => {
        const key = getEntityId(tagEntity) ?? tagEntity.name.toLowerCase();
        if (!seenTagKeys.has(key)) {
          seenTagKeys.add(key);
          mergedTags.push(tagEntity);
        }
      };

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

        for (const tagEntity of tagEntities) {
          addUniqueTag(tagEntity);
        }
      } else {
        for (const existingTag of noti.tags.getItems()) {
          addUniqueTag(existingTag);
        }
      }

      if (newTags && newTags.length > 0) {
        const seenNamesLower = new Set<string>();
        for (const rawName of newTags) {
          const cleanName = rawName.trim();
          const lower = cleanName.toLowerCase();
          if (!cleanName || seenNamesLower.has(lower)) {
            continue;
          }
          seenNamesLower.add(lower);

          const nameRegex = new RegExp(`^${escapeRegex(cleanName)}$`, 'i');
          let tagEntity = await this.em.findOne(Tag, { name: nameRegex });
          if (!tagEntity) {
            tagEntity = this.em.create(Tag, { name: cleanName } as any);
            this.em.persist(tagEntity);
          }
          addUniqueTag(tagEntity);
        }
      }

      noti.tags.set(mergedTags);
    }
  }
}