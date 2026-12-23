const { describe, it, before, after } = require('node:test');
const assert = require('node:assert/strict');
const express = require('express');

const { AppError } = require('../dist/shared/errors/AppError');
const { errorHandler } = require('../dist/shared/middlewares/errorHandler');
const { CategoryController } = require('../dist/modules/categories/category.controller');
const categoryRoutes = require('../dist/modules/categories/category.routes').default;
const { EditorialController } = require('../dist/modules/editorials/editorial.controller');
const editorialRoutes = require('../dist/modules/editorials/editorial.routes').default;
const { NewController } = require('../dist/modules/news/new.controller');
const newRoutes = require('../dist/modules/news/new.routes').default;
const { UserController } = require('../dist/modules/users/user.controller');
const userRoutes = require('../dist/modules/users/user.routes').default;

const VALID_OBJECT_ID = '507f1f77bcf86cd799439011';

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
