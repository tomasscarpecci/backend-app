const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const express = require('express');
const { ObjectId } = require('@mikro-orm/mongodb');

const { AppError } = require('../dist/shared/errors/AppError');
const { errorHandler } = require('../dist/shared/middlewares/errorHandler');
const { CategoryController } = require('../dist/modules/categories/category.controller');
const categoryRoutes = require('../dist/modules/categories/category.routes').default;
const { EditorialController } = require('../dist/modules/editorials/editorial.controller');
const editorialRoutes = require('../dist/modules/editorials/editorial.routes').default;
const { EditorialService } = require('../dist/modules/editorials/editorial.service');
const { NewController } = require('../dist/modules/news/new.controller');
const newRoutes = require('../dist/modules/news/new.routes').default;
const { NewService } = require('../dist/modules/news/new.service');
const { UserController } = require('../dist/modules/users/user.controller');
const userRoutes = require('../dist/modules/users/user.routes').default;

const VALID_OBJECT_ID = '507f1f77bcf86cd799439011';
const CATEGORY_ID_1 = '507f1f77bcf86cd799439012';
const CATEGORY_ID_2 = '507f1f77bcf86cd799439013';
const EDITORIAL_ID_1 = '507f1f77bcf86cd799439014';
const EDITORIAL_ID_2 = '507f1f77bcf86cd799439015';
const EDITORIAL_ID_3 = '507f1f77bcf86cd799439016';
const TAG_ID_1 = '507f1f77bcf86cd799439017';
const TAG_ID_2 = '507f1f77bcf86cd799439018';
const NEWS_ID_BASE = '507f1f77bcf86cd799439020';
const NEWS_ID_1 = '507f1f77bcf86cd799439021';
const NEWS_ID_2 = '507f1f77bcf86cd799439022';
const NEWS_ID_3 = '507f1f77bcf86cd799439023';
const NEWS_ID_4 = '507f1f77bcf86cd799439024';
const NEWS_ID_5 = '507f1f77bcf86cd799439025';

describe('US-10 API validation, error handling, and REST contract', () => {
  let server;
  let baseUrl;
  let capturedUserCreateInput = null;

  before(async () => {
    const app = express();
    app.use(express.json());

    app.get('/health', (_req, res) => {
      res.status(200).json({ status: 'ok' });
    });

    const categoryServiceStub = {
      findAll: async () => [],
      findById: async () => {
        throw AppError.notFound('Category not found');
      },
      create: async () => {
        throw AppError.conflict('Category with name "Tech" already exists');
      },
      update: async () => {
        throw AppError.notFound('Category not found');
      },
      delete: async () => undefined,
    };

    const editorialServiceStub = {
      findAll: async () => [],
      findById: async () => {
        throw AppError.notFound('Editorial not found');
      },
      create: async () => {
        const mongoDuplicateError = new Error('E11000 duplicate key error');
        mongoDuplicateError.code = 11000;
        mongoDuplicateError.keyPattern = { nombreFantasia: 1 };
        throw mongoDuplicateError;
      },
      update: async () => {
        throw new Error('Unexpected database failure');
      },
      delete: async () => {
        throw AppError.notFound('Editorial not found');
      },
    };

    const newServiceStub = {
      findAll: async () => [],
      findById: async () => {
        throw AppError.notFound('New not found');
      },
      create: async () => {
        const wrappedDuplicateError = new Error('Unique constraint violation');
        wrappedDuplicateError.driverException = {
          code: 11000,
          keyPattern: { titulo: 1 },
        };
        throw wrappedDuplicateError;
      },
      update: async () => {
        throw AppError.notFound('New not found');
      },
      delete: async () => {
        throw AppError.notFound('New not found');
      },
    };

    const userServiceStub = {
      findAll: async () => [],
      findById: async () => {
        throw AppError.notFound('User not found');
      },
      create: async (input) => {
        capturedUserCreateInput = input;
        return { id: VALID_OBJECT_ID, ...input };
      },
      update: async (id, input) => ({ id, ...input }),
      delete: async () => {
        throw AppError.notFound('User not found');
      },
    };

    app.use('/api/categories', categoryRoutes(new CategoryController(categoryServiceStub)));
    app.use('/api/editorials', editorialRoutes(new EditorialController(editorialServiceStub)));
    app.use('/api/news', newRoutes(new NewController(newServiceStub)));
    app.use('/api/users', userRoutes(new UserController(userServiceStub)));

    app.use((_req, _res, next) => {
      next(AppError.notFound('Resource not found'));
    });

    app.use(errorHandler);

    await new Promise((resolve) => {
      server = app.listen(0, '127.0.0.1', () => {
        const address = server.address();
        baseUrl = `http://127.0.0.1:${address.port}`;
        resolve();
      });
    });
  });

  after(async () => {
    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
  });

  it('preserves GET /health', async () => {
    const res = await fetch(`${baseUrl}/health`);
    const body = await res.json();
    assert.equal(res.status, 200);
    assert.deepEqual(body, { status: 'ok' });
  });

  it('returns 400 for invalid ObjectId across modules (including 12-char strings)', async () => {
    const cases = [
      ['GET', '/api/categories/invalid-id'],
      ['GET', '/api/editorials/123456789012'],
      ['DELETE', '/api/news/bad-id'],
      ['GET', '/api/users/invalid-id'],
    ];

    for (const [method, path] of cases) {
      const res = await fetch(`${baseUrl}${path}`, { method });
      const body = await res.json();
      assert.equal(res.status, 400, `${method} ${path} should return 400`);
      assert.equal(body.message, 'Invalid ID format');
    }
  });

  it('returns 400 with field errors for invalid request body and strips unknown fields', async () => {
    const invalidRes = await fetch(`${baseUrl}/api/users`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ Nombre: '', Mail: 'not-an-email' }),
    });
    const invalidBody = await invalidRes.json();
    assert.equal(invalidRes.status, 400);
    assert.equal(invalidBody.message, 'Validation error');
    assert.ok(Array.isArray(invalidBody.errors) && invalidBody.errors.length > 0);

    const validRes = await fetch(`${baseUrl}/api/users`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        Nombre: 'Ana',
        Apellido: 'Perez',
        Mail: 'ana@example.com',
        Clave: 'secret',
        rolNoPermitido: 'admin',
      }),
    });
    const validBody = await validRes.json();
    assert.equal(validRes.status, 201);
    assert.equal(validBody.message, 'User created');
    assert.equal('rolNoPermitido' in capturedUserCreateInput, false);
  });

  it('returns 400 when news category or editorial is null', async () => {
    const baseNewsPayload = {
      titulo: 'Noticia de prueba',
      contenido: 'Contenido',
      fechaPublicacion: '2026-01-01',
      fechaCreacion: '2026-01-01',
    };

    const nullCategoryRes = await fetch(`${baseUrl}/api/news`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...baseNewsPayload, category: null }),
    });
    const nullCategoryBody = await nullCategoryRes.json();
    assert.equal(nullCategoryRes.status, 400);
    assert.equal(nullCategoryBody.message, 'Validation error');
    assert.ok(nullCategoryBody.errors.some((e) => e.path === 'category'));

    const nullEditorialRes = await fetch(`${baseUrl}/api/news`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...baseNewsPayload, editorial: null }),
    });
    const nullEditorialBody = await nullEditorialRes.json();
    assert.equal(nullEditorialRes.status, 400);
    assert.equal(nullEditorialBody.message, 'Validation error');
    assert.ok(nullEditorialBody.errors.some((e) => e.path === 'editorial'));

    const nullUpdateRes = await fetch(`${baseUrl}/api/news/${VALID_OBJECT_ID}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ category: null, editorial: null }),
    });
    const nullUpdateBody = await nullUpdateRes.json();
    assert.equal(nullUpdateRes.status, 400);
    assert.equal(nullUpdateBody.message, 'Validation error');
    assert.ok(nullUpdateBody.errors.some((e) => e.path === 'category'));
    assert.ok(nullUpdateBody.errors.some((e) => e.path === 'editorial'));
  });

  it('returns 404 for nonexistent resources and unknown routes', async () => {
    const categoryRes = await fetch(`${baseUrl}/api/categories/${VALID_OBJECT_ID}`);
    assert.equal(categoryRes.status, 404);
    assert.deepEqual(await categoryRes.json(), { message: 'Category not found' });

    const userRes = await fetch(`${baseUrl}/api/users/${VALID_OBJECT_ID}`);
    assert.equal(userRes.status, 404);
    assert.deepEqual(await userRes.json(), { message: 'User not found' });

    const unknownRes = await fetch(`${baseUrl}/users`);
    assert.equal(unknownRes.status, 404);
    assert.deepEqual(await unknownRes.json(), { message: 'Resource not found' });
  });

  it('returns 409 for conflict errors and MongoDB 11000 duplicate key errors', async () => {
    const catRes = await fetch(`${baseUrl}/api/categories`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ name: 'Tech' }),
    });
    assert.equal(catRes.status, 409);
    assert.equal((await catRes.json()).message, 'Category with name "Tech" already exists');

    const edRes = await fetch(`${baseUrl}/api/editorials`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        nombreFantasia: 'Diario Uno',
        cuil: '30-12345678-9',
        razonSocial: 'Diario Uno SA',
      }),
    });
    assert.equal(edRes.status, 409);
    assert.deepEqual(await edRes.json(), {
      message: 'Duplicate value for field: nombreFantasia',
    });

    const newsRes = await fetch(`${baseUrl}/api/news`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        titulo: 'Titulo duplicado',
        contenido: 'Contenido',
        fechaPublicacion: '2026-01-01',
        fechaCreacion: '2026-01-01',
      }),
    });
    assert.equal(newsRes.status, 409);
    assert.deepEqual(await newsRes.json(), {
      message: 'Duplicate value for field: titulo',
    });
  });

  it('standardizes collection GET, DELETE, PUT /api/users/:id (200), and unhandled 500', async () => {
    const listRes = await fetch(`${baseUrl}/api/categories`);
    const listBody = await listRes.json();
    assert.equal(listRes.status, 200);
    assert.ok(Array.isArray(listBody.data));

    const delRes = await fetch(`${baseUrl}/api/categories/${VALID_OBJECT_ID}`, {
      method: 'DELETE',
    });
    assert.equal(delRes.status, 200);
    assert.deepEqual(await delRes.json(), {
      message: 'Category deleted successfully',
      data: null,
    });

    const putUserRes = await fetch(`${baseUrl}/api/users/${VALID_OBJECT_ID}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ Nombre: 'Otro' }),
    });
    assert.equal(putUserRes.status, 200);
    assert.deepEqual(await putUserRes.json(), {
      message: 'User updated successfully',
      data: { id: VALID_OBJECT_ID, Nombre: 'Otro' },
    });

    const errorRes = await fetch(`${baseUrl}/api/editorials/${VALID_OBJECT_ID}`, {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ razonSocial: 'Nueva SA' }),
    });
    assert.equal(errorRes.status, 500);
    assert.deepEqual(await errorRes.json(), { message: 'Internal server error' });
  });
});

describe('US-17 news filters, editorial search, detail populate, and related news', () => {
  let server;
  let baseUrl;
  let lastNewsFilters = null;
  let lastEditorialFilters = null;
  let lastRelatedCall = null;
  let findByIdCalled = false;

  before(async () => {
    const app = express();
    app.use(express.json());

    const editorialServiceStub = {
      findAll: async (filters) => {
        lastEditorialFilters = filters;
        return [{ id: EDITORIAL_ID_1, nombreFantasia: 'Diario Norte', news: [] }];
      },
      findById: async () => {
        throw AppError.notFound('Editorial not found');
      },
      create: async () => ({}),
      update: async () => ({}),
      delete: async () => undefined,
    };

    const newServiceStub = {
      findAll: async (filters) => {
        lastNewsFilters = filters;
        return [{ id: NEWS_ID_1, titulo: 'Noticia filtrada', tags: [] }];
      },
      findRelated: async (id, limit) => {
        lastRelatedCall = { id, limit };
        return [{ id: NEWS_ID_2, titulo: 'Relacionada', tags: [] }];
      },
      findById: async () => {
        findByIdCalled = true;
        throw AppError.notFound('New not found');
      },
      create: async () => ({}),
      update: async () => ({}),
      delete: async () => undefined,
    };

    app.use('/api/editorials', editorialRoutes(new EditorialController(editorialServiceStub)));
    app.use('/api/news', newRoutes(new NewController(newServiceStub)));
    app.use(errorHandler);

    await new Promise((resolve) => {
      server = app.listen(0, '127.0.0.1', () => {
        const address = server.address();
        baseUrl = `http://127.0.0.1:${address.port}`;
        resolve();
      });
    });
  });

  after(async () => {
    if (server) {
      await new Promise((resolve) => server.close(resolve));
    }
  });

  it('validates and parses combined query params on GET /api/news', async () => {
    const invalidQueries = [
      'categoryId=bad-id',
      'editorialId=123456789012',
      'tagId=not-an-objectid',
      `categories=${CATEGORY_ID_1},invalid`,
      `categories=${CATEGORY_ID_1},`,
      'categories=',
      'categories[a]=bad',
      'search=a&search=b',
      'search[nested]=foo',
    ];

    for (const qs of invalidQueries) {
      const res = await fetch(`${baseUrl}/api/news?${qs}`);
      const body = await res.json();
      assert.equal(res.status, 400, `GET /api/news?${qs} should return 400`);
      assert.equal(body.message, 'Validation error');
      assert.ok(Array.isArray(body.errors) && body.errors.length > 0);
    }

    const csvRes = await fetch(
      `${baseUrl}/api/news?categoryId=${CATEGORY_ID_1}&editorialId=${EDITORIAL_ID_1}&tagId=${TAG_ID_1}&search=%20Econom%C3%ADa%20&categories=${CATEGORY_ID_1},${CATEGORY_ID_2},${CATEGORY_ID_1}`
    );
    const csvBody = await csvRes.json();
    assert.equal(csvRes.status, 200);
    assert.equal(csvBody.message, 'Found all news');
    assert.ok(Array.isArray(csvBody.data));
    assert.deepEqual(lastNewsFilters, {
      categoryId: CATEGORY_ID_1,
      editorialId: EDITORIAL_ID_1,
      tagId: TAG_ID_1,
      search: 'Economía',
      categories: [CATEGORY_ID_1, CATEGORY_ID_2],
    });

    const arrRes = await fetch(
      `${baseUrl}/api/news?categories=${CATEGORY_ID_1}&categories=${CATEGORY_ID_2}&search=%20%20`
    );
    assert.equal(arrRes.status, 200);
    assert.deepEqual(lastNewsFilters, {
      categories: [CATEGORY_ID_1, CATEGORY_ID_2],
      search: undefined,
    });
  });

  it('builds combined Mongo filter and keeps populate in NewService.findAll', async () => {
    let capturedWhere = null;
    let capturedOptions = null;

    const emStub = {
      find: async (_entity, where, options) => {
        capturedWhere = where;
        capturedOptions = options;
        return [];
      },
    };

    const service = new NewService(emStub);
    await service.findAll({
      categoryId: CATEGORY_ID_1,
      categories: [CATEGORY_ID_1, CATEGORY_ID_2],
      editorialId: EDITORIAL_ID_1,
      tagId: TAG_ID_1,
      search: 'C++ (2026)?',
    });

    assert.deepEqual(capturedOptions, { populate: ['category', 'editorial', 'tags'] });
    assert.ok(Array.isArray(capturedWhere.$and));
    assert.equal(capturedWhere.$and.length, 5);

    const catCond = capturedWhere.$and[0];
    const categoriesCond = capturedWhere.$and[1];
    const editorialCond = capturedWhere.$and[2];
    const tagCond = capturedWhere.$and[3];
    const searchCond = capturedWhere.$and[4];

    assert.equal(catCond.category.toHexString(), CATEGORY_ID_1);
    assert.deepEqual(
      categoriesCond.category.$in.map((id) => id.toHexString()),
      [CATEGORY_ID_1, CATEGORY_ID_2]
    );
    assert.equal(editorialCond.editorial.toHexString(), EDITORIAL_ID_1);
    assert.equal(tagCond.tags.toHexString(), TAG_ID_1);

    assert.ok(Array.isArray(searchCond.$or));
    assert.equal(searchCond.$or.length, 3);
    assert.ok(searchCond.$or[0].titulo instanceof RegExp);
    assert.ok(searchCond.$or[1].resumen instanceof RegExp);
    assert.ok(searchCond.$or[2].contenido instanceof RegExp);
    assert.equal(searchCond.$or[0].titulo.flags.includes('i'), true);
    assert.equal(searchCond.$or[0].titulo.test('Novedades de c++ (2026)? hoy'), true);
    assert.equal(searchCond.$or[0].titulo.test('Novedades de c++ 2026 hoy'), false);
  });

  it('validates search on GET /api/editorials and builds case-insensitive filter in EditorialService.findAll', async () => {
    const invalidRes1 = await fetch(`${baseUrl}/api/editorials?search=a&search=b`);
    assert.equal(invalidRes1.status, 400);

    const invalidRes2 = await fetch(`${baseUrl}/api/editorials?search[a]=1`);
    assert.equal(invalidRes2.status, 400);

    const emptyRes = await fetch(`${baseUrl}/api/editorials?search=%20%20`);
    assert.equal(emptyRes.status, 200);
    assert.deepEqual(lastEditorialFilters, { search: undefined });

    const validRes = await fetch(`${baseUrl}/api/editorials?search=%20Diario%20`);
    const validBody = await validRes.json();
    assert.equal(validRes.status, 200);
    assert.equal(validBody.message, 'Found all editorials');
    assert.ok(Array.isArray(validBody.data));
    assert.deepEqual(lastEditorialFilters, { search: 'Diario' });

    let capturedWhere = null;
    let capturedOptions = null;
    const emStub = {
      find: async (_entity, where, options) => {
        capturedWhere = where;
        capturedOptions = options;
        return [];
      },
    };
    const service = new EditorialService(emStub);
    await service.findAll({ search: 'Norte (S.A.)' });

    assert.deepEqual(capturedOptions, { populate: ['news'] });
    assert.ok(Array.isArray(capturedWhere.$or));
    assert.equal(capturedWhere.$or.length, 2);
    assert.ok(capturedWhere.$or[0].nombreFantasia instanceof RegExp);
    assert.ok(capturedWhere.$or[1].razonSocial instanceof RegExp);
    assert.equal(capturedWhere.$or[0].nombreFantasia.flags.includes('i'), true);
    assert.equal(capturedWhere.$or[0].nombreFantasia.test('diario norte (s.a.)'), true);
    assert.equal(capturedWhere.$or[1].razonSocial.test('EDITORIAL NORTE (S.A.)'), true);
    assert.equal(capturedWhere.$or[1].razonSocial.test('EDITORIAL NORTE SxA'), false);
      await service.findAll({ search: 'Cronica' });
    assert.equal(capturedWhere.$or[0].nombreFantasia.test('Crónica'), true);
      await service.findAll({ search: 'Crónica' });
    assert.equal(capturedWhere.$or[0].nombreFantasia.test('Cronica'), true);
  });

  it('keeps full populate and consistent 400/404 on detail endpoints', async () => {
    const badNewsRes = await fetch(`${baseUrl}/api/news/invalid-id`);
    assert.equal(badNewsRes.status, 400);
    assert.equal((await badNewsRes.json()).message, 'Invalid ID format');

    const badEdRes = await fetch(`${baseUrl}/api/editorials/123456789012`);
    assert.equal(badEdRes.status, 400);
    assert.equal((await badEdRes.json()).message, 'Invalid ID format');

    const notFoundNewsRes = await fetch(`${baseUrl}/api/news/${NEWS_ID_1}`);
    assert.equal(notFoundNewsRes.status, 404);
    assert.deepEqual(await notFoundNewsRes.json(), { message: 'New not found' });

    const notFoundEdRes = await fetch(`${baseUrl}/api/editorials/${EDITORIAL_ID_1}`);
    assert.equal(notFoundEdRes.status, 404);
    assert.deepEqual(await notFoundEdRes.json(), { message: 'Editorial not found' });

    let newsOptions = null;
    const newsService = new NewService({
      findOne: async (_entity, _where, options) => {
        newsOptions = options;
        return { _id: new ObjectId(NEWS_ID_1), category: {}, editorial: {}, tags: [] };
      },
    });
    await newsService.findById(NEWS_ID_1);
    assert.deepEqual(newsOptions, { populate: ['category', 'editorial', 'tags'] });

    let editorialOptions = null;
    const editorialService = new EditorialService({
      findOne: async (_entity, _where, options) => {
        editorialOptions = options;
        return { _id: new ObjectId(EDITORIAL_ID_1), news: [] };
      },
    });
    await editorialService.findById(EDITORIAL_ID_1);
    assert.deepEqual(editorialOptions, { populate: ['news'] });
  });

  it('routes GET /api/news/:id/related before /:id and validates params', async () => {
    findByIdCalled = false;

    const badIdRes = await fetch(`${baseUrl}/api/news/invalid-id/related`);
    assert.equal(badIdRes.status, 400);
    assert.equal((await badIdRes.json()).message, 'Invalid ID format');

    for (const badLimit of ['0', '-1', '1.5', 'abc', '51', '']) {
      const res = await fetch(
        `${baseUrl}/api/news/${NEWS_ID_BASE}/related?limit=${encodeURIComponent(badLimit)}`
      );
      assert.equal(res.status, 400, `limit=${badLimit} should return 400`);
    }

    const dupLimitRes = await fetch(`${baseUrl}/api/news/${NEWS_ID_BASE}/related?limit=2&limit=3`);
    assert.equal(dupLimitRes.status, 400);

    const okRes = await fetch(`${baseUrl}/api/news/${NEWS_ID_BASE}/related?limit=3`);
    const okBody = await okRes.json();
    assert.equal(okRes.status, 200);
    assert.equal(okBody.message, 'Related news found');
    assert.ok(Array.isArray(okBody.data));
    assert.equal(findByIdCalled, false);
    assert.deepEqual(lastRelatedCall, { id: NEWS_ID_BASE, limit: 3 });
  });

  it('scores related news by normalized title, tags, category, and date while excluding same editorial', async () => {
    const baseDate = new Date('2026-06-10T12:00:00Z');
    const baseNews = {
      _id: new ObjectId(NEWS_ID_BASE),
      titulo: 'La economía argentina, ¿crece con la inflación de junio!',
      fechaPublicacion: baseDate,
      fechaCreacion: baseDate,
      category: { _id: new ObjectId(CATEGORY_ID_1) },
      editorial: { _id: new ObjectId(EDITORIAL_ID_1) },
      tags: [{ _id: new ObjectId(TAG_ID_1) }, { _id: new ObjectId(TAG_ID_2) }],
    };

    const sameEditorialDuplicate = {
      _id: new ObjectId(NEWS_ID_1),
      titulo: baseNews.titulo,
      fechaPublicacion: baseDate,
      fechaCreacion: baseDate,
      category: { _id: new ObjectId(CATEGORY_ID_1) },
      editorial: { _id: new ObjectId(EDITORIAL_ID_1) },
      tags: [{ _id: new ObjectId(TAG_ID_1) }, { _id: new ObjectId(TAG_ID_2) }],
    };

    // Highest score: 2 shared tags (+8) + 2 normalized keywords (+6) + same category (+3) + recent
    const bestMatch = {
      _id: new ObjectId(NEWS_ID_2),
      titulo: 'Economia e inflacion: claves para el mes',
      fechaPublicacion: new Date('2026-06-11T12:00:00Z'),
      fechaCreacion: new Date('2026-06-11T12:00:00Z'),
      category: { _id: new ObjectId(CATEGORY_ID_1) },
      editorial: { _id: new ObjectId(EDITORIAL_ID_2) },
      tags: [{ _id: new ObjectId(TAG_ID_1) }, { _id: new ObjectId(TAG_ID_2) }],
    };

    // Mid score: same category (+3) + 1 keyword ("argentina", +3) + closer date (1 day vs 30 days)
    const tieCloser = {
      _id: new ObjectId(NEWS_ID_3),
      titulo: 'Perspectivas en Argentina para empresas',
      fechaPublicacion: new Date('2026-06-09T12:00:00Z'),
      fechaCreacion: new Date('2026-06-09T12:00:00Z'),
      category: { _id: new ObjectId(CATEGORY_ID_1) },
      editorial: { _id: new ObjectId(EDITORIAL_ID_3) },
      tags: [],
    };

    // Lower than tieCloser: same category (+3) + 1 keyword ("argentina", +3) + older date (fallback fechaCreacion)
    const tieOlder = {
      _id: new ObjectId(NEWS_ID_4),
      titulo: 'Argentina debate reformas',
      fechaPublicacion: undefined,
      fechaCreacion: new Date('2026-05-01T12:00:00Z'),
      category: { _id: new ObjectId(CATEGORY_ID_1) },
      editorial: { _id: new ObjectId(EDITORIAL_ID_2) },
      tags: [],
    };

    // Lowest score: only stopwords in common, different category, no tags, old date
    const weakMatch = {
      _id: new ObjectId(NEWS_ID_5),
      titulo: 'De la y con para en el',
      fechaPublicacion: new Date('2025-01-01T12:00:00Z'),
      fechaCreacion: new Date('2025-01-01T12:00:00Z'),
      category: { _id: new ObjectId(CATEGORY_ID_2) },
      editorial: { _id: new ObjectId(EDITORIAL_ID_3) },
      tags: [],
    };

    let candidateWhere = null;
    let candidateOptions = null;

    const emStub = {
      findOne: async () => baseNews,
      find: async (_entity, where, options) => {
        candidateWhere = where;
        candidateOptions = options;
        return [baseNews, sameEditorialDuplicate, weakMatch, tieOlder, tieCloser, bestMatch];
      },
    };

    const service = new NewService(emStub);
    const result = await service.findRelated(NEWS_ID_BASE, 3);

    assert.equal(candidateWhere._id.$ne.toHexString(), NEWS_ID_BASE);
    assert.equal(candidateWhere.editorial.$ne.toHexString(), EDITORIAL_ID_1);
    assert.deepEqual(candidateOptions, { populate: ['category', 'editorial', 'tags'] });
    assert.deepEqual(
      result.map((item) => item._id.toHexString()),
      [NEWS_ID_2, NEWS_ID_3, NEWS_ID_4]
    );
        const unfilteredLimitResult = await service.findRelated(NEWS_ID_BASE, 10);
    assert.deepEqual(
      unfilteredLimitResult.map((item) => item._id.toHexString()),
      [NEWS_ID_2, NEWS_ID_3, NEWS_ID_4]
    );

    const missingService = new NewService({
      findOne: async () => null,
      find: async () => {
        throw new Error('find should not be called when base news is missing');
      },
    });
    await assert.rejects(
      () => missingService.findRelated(NEWS_ID_BASE),
      (err) => err instanceof AppError && err.statusCode === 404 && err.message === 'New not found'
    );
  });
});
describe('US-19 agile news publishing validations and quick tags', () => {
  const { createNewSchema } = require('../dist/modules/news/new.schema');
  const { TagService } = require('../dist/modules/tags/tag.service');
  const { Tag } = require('../dist/modules/tags/tag.entity');
  const { New } = require('../dist/modules/news/new.entity');
  const { Newcategory } = require('../dist/modules/categories/category.entity');
  const { Editorial } = require('../dist/modules/editorials/editorial.entity');

  it('validates imagenUrl protocol, lengths, empty optional strings, and optional fechaCreacion', () => {
    const valid = createNewSchema.safeParse({
      titulo: '  Nota de prueba  ',
      contenido: 'Cuerpo completo',
      resumen: '   ',
      imagenUrl: '   ',
      fechaPublicacion: '2026-12-29',
      category: CATEGORY_ID_1,
      editorial: EDITORIAL_ID_1,
      newTags: ['Dólar', 'Economía'],
    });

    assert.equal(valid.success, true);
    assert.equal(valid.data.titulo, 'Nota de prueba');
    assert.equal(valid.data.resumen, undefined);
    assert.equal(valid.data.imagenUrl, undefined);
    assert.equal(valid.data.fechaCreacion, undefined);
    assert.deepEqual(valid.data.newTags, ['Dólar', 'Economía']);

    const badProtocol = createNewSchema.safeParse({
      titulo: 'Nota',
      contenido: 'Texto',
      imagenUrl: 'ftp://example.com/foto.jpg',
      fechaPublicacion: '2026-12-29',
    });
    assert.equal(badProtocol.success, false);

    const longTitle = createNewSchema.safeParse({
      titulo: 'a'.repeat(201),
      contenido: 'Texto',
      fechaPublicacion: '2026-12-29',
    });
    assert.equal(longTitle.success, false);

    const longResumen = createNewSchema.safeParse({
      titulo: 'Nota',
      contenido: 'Texto',
      resumen: 'b'.repeat(401),
      fechaPublicacion: '2026-12-29',
    });
    assert.equal(longResumen.success, false);
  });

  it('enforces case-insensitive uniqueness when creating or updating tags', async () => {
    let createWhere = null;
    let updateWhere = null;

    const tagService = new TagService({
      findOne: async (_entity, where) => {
        if (where && where.name instanceof RegExp && !where._id) {
          createWhere = where;
          return { _id: new ObjectId(TAG_ID_1), name: 'Economía' };
        }
        if (where && where._id && !where.name) {
          return { _id: new ObjectId(TAG_ID_1), name: 'Actual' };
        }
        if (where && where.name instanceof RegExp && where._id) {
          updateWhere = where;
          return { _id: new ObjectId(TAG_ID_2), name: 'Economía' };
        }
        return null;
      },
    });

    await assert.rejects(
      () => tagService.create({ name: 'economía' }),
      (err) => err instanceof AppError && err.statusCode === 409
    );
    assert.ok(createWhere.name instanceof RegExp);
    assert.equal(createWhere.name.flags.includes('i'), true);

    await assert.rejects(
      () => tagService.update(TAG_ID_1, { name: 'ECONOMÍA' }),
      (err) => err instanceof AppError && err.statusCode === 409
    );
    assert.ok(updateWhere.name instanceof RegExp);
    assert.equal(updateWhere._id.$ne.toHexString(), TAG_ID_1);
  });

  it('creates news with default fechaCreacion and deduplicates/finds-or-creates newTags', async () => {
    const persistedTags = [];
    let flushedNews = null;

    const emStub = {
      findOne: async (entity, where) => {
        if (entity === New) {
          return null;
        }
        if (entity === Newcategory) {
          return { _id: new ObjectId(CATEGORY_ID_1), name: 'Economía' };
        }
        if (entity === Editorial) {
          return { _id: new ObjectId(EDITORIAL_ID_1), nombreFantasia: 'Diario Norte' };
        }
        if (entity === Tag && where && where.name instanceof RegExp) {
          if (where.name.test('Economía')) {
            return { _id: new ObjectId(TAG_ID_1), name: 'Economía' };
          }
          return null;
        }
        return null;
      },
      find: async (entity) => {
        if (entity === Tag) {
          return [{ _id: new ObjectId(TAG_ID_1), name: 'Economía' }];
        }
        return [];
      },
      create: (entity, data) => {
        if (entity === Tag) {
          return { _id: new ObjectId(TAG_ID_2), ...data };
        }
        const assignedTags = [];
        return {
          _id: new ObjectId(NEWS_ID_1),
          ...data,
          tags: {
            set(items) {
              assignedTags.splice(0, assignedTags.length, ...items);
            },
            getItems() {
              return assignedTags;
            },
          },
        };
      },
      persist: (entity) => {
        persistedTags.push(entity);
      },
      persistAndFlush: async (entity) => {
        flushedNews = entity;
      },
    };

    const newService = new NewService(emStub);
    const created = await newService.create({
      titulo: 'Publicación ágil',
      contenido: 'Contenido completo',
      fechaPublicacion: new Date('2026-12-29'),
      category: CATEGORY_ID_1,
      editorial: EDITORIAL_ID_1,
      tags: [TAG_ID_1],
      newTags: ['economía', 'Dólar', 'dólar'],
    });

    assert.equal(flushedNews, created);
    assert.ok(created.fechaCreacion instanceof Date);
    assert.equal(persistedTags.length, 1);
    assert.equal(persistedTags[0].name, 'Dólar');
    assert.deepEqual(
      created.tags.getItems().map((t) => t.name),
      ['Economía', 'Dólar']
    );
  });
});