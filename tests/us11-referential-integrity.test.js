const { describe, it } = require('node:test');
const assert = require('node:assert/strict');
const { ObjectId } = require('@mikro-orm/mongodb');

const { AppError } = require('../dist/shared/errors/AppError');
const { UserService } = require('../dist/modules/users/user.service');
const { NewService } = require('../dist/modules/news/new.service');
const { ReadingList } = require('../dist/modules/reading-lists/readingList.entity');

const VALID_ID = '507f1f77bcf86cd799439011';

describe('US-11 referential integrity regression tests (6.A and 6.B)', () => {
  it('6.A: blocks DELETE User with 409 when user has associated ReadingLists', async () => {
    let removeCalled = false;
    let persistCalled = false;
    let categoryRemoveCalled = false;

    const fakeUser = {
      _id: new ObjectId(VALID_ID),
      newscategories: [
        {
          users: {
            isInitialized: () => true,
            remove: () => {
              categoryRemoveCalled = true;
            },
          },
        },
      ],
    };

    const emStub = {
      findOne: async () => fakeUser,
      count: async (entity, where) => {
        assert.equal(entity, ReadingList);
        assert.equal(where.user.toHexString(), VALID_ID);
        return 2;
      },
      persist: () => {
        persistCalled = true;
      },
      removeAndFlush: async () => {
        removeCalled = true;
      },
    };

    const userService = new UserService(emStub);

    await assert.rejects(
      () => userService.delete(VALID_ID),
      (err) => {
        assert.ok(err instanceof AppError);
        assert.equal(err.statusCode, 409);
        assert.equal(err.message, 'Cannot delete user with associated reading lists');
        return true;
      }
    );

    assert.equal(removeCalled, false);
    assert.equal(persistCalled, false);
    assert.equal(categoryRemoveCalled, false);
  });

  it('6.A: deletes User normally when user has no ReadingLists', async () => {
    const removedCategories = [];
    const persisted = [];
    let removedUser = null;

    const fakeCategory = {
      users: {
        isInitialized: () => true,
        remove: (u) => removedCategories.push(u),
      },
    };
    const fakeUser = {
      _id: new ObjectId(VALID_ID),
      newscategories: [fakeCategory],
    };

    const emStub = {
      findOne: async () => fakeUser,
      count: async () => 0,
      persist: (entity) => persisted.push(entity),
      removeAndFlush: async (entity) => {
        removedUser = entity;
      },
    };

    const userService = new UserService(emStub);
    await userService.delete(VALID_ID);

    assert.equal(removedCategories.length, 1);
    assert.equal(removedCategories[0], fakeUser);
    assert.deepEqual(persisted, [fakeCategory]);
    assert.equal(removedUser, fakeUser);
  });

  it('6.A: preserves 404 when deleting nonexistent User', async () => {
    let countCalled = false;
    const emStub = {
      findOne: async () => null,
      count: async () => {
        countCalled = true;
        return 0;
      },
    };

    const userService = new UserService(emStub);
    await assert.rejects(
      () => userService.delete(VALID_ID),
      (err) => err instanceof AppError && err.statusCode === 404 && err.message === 'User not found'
    );
    assert.equal(countCalled, false);
  });

  it('6.B: unlinks News from all ReadingLists, Category, Editorial, and Tags in a single removeAndFlush', async () => {
    const removedFromLists = [];
    const persisted = [];
    let removedFromCategory = null;
    let removedFromEditorial = null;
    let tagsCleared = false;
    let flushCalled = false;
    let removedNews = null;

    const fakeNews = {
      _id: new ObjectId(VALID_ID),
      category: { news: { remove: (n) => (removedFromCategory = n) } },
      editorial: { news: { remove: (n) => (removedFromEditorial = n) } },
      tags: { removeAll: () => (tagsCleared = true) },
    };

    const rl1 = { id: 'rl-1', news: { remove: (n) => removedFromLists.push(['rl-1', n]) } };
    const rl2 = { id: 'rl-2', news: { remove: (n) => removedFromLists.push(['rl-2', n]) } };

    const emStub = {
      findOne: async () => fakeNews,
      find: async (entity, where, options) => {
        assert.equal(entity, ReadingList);
        assert.equal(where.news.toHexString(), VALID_ID);
        assert.deepEqual(options, { populate: ['news'] });
        return [rl1, rl2];
      },
      persist: (entity) => persisted.push(entity),
      flush: async () => {
        flushCalled = true;
      },
      removeAndFlush: async (entity) => {
        removedNews = entity;
      },
    };

    const newService = new NewService(emStub);
    await newService.delete(VALID_ID);

    assert.deepEqual(removedFromLists, [
      ['rl-1', fakeNews],
      ['rl-2', fakeNews],
    ]);
    assert.deepEqual(persisted, [rl1, rl2]);
    assert.equal(removedFromCategory, fakeNews);
    assert.equal(removedFromEditorial, fakeNews);
    assert.equal(tagsCleared, true);
    assert.equal(flushCalled, false);
    assert.equal(removedNews, fakeNews);
  });

  it('6.B: deletes News without associated ReadingLists cleanly', async () => {
    let tagsCleared = false;
    let removedNews = null;

    const fakeNews = {
      _id: new ObjectId(VALID_ID),
      category: null,
      editorial: null,
      tags: { removeAll: () => (tagsCleared = true) },
    };

    const emStub = {
      findOne: async () => fakeNews,
      find: async () => [],
      persist: () => {
        throw new Error('persist should not be called when no reading lists match');
      },
      removeAndFlush: async (entity) => {
        removedNews = entity;
      },
    };

    const newService = new NewService(emStub);
    await newService.delete(VALID_ID);

    assert.equal(tagsCleared, true);
    assert.equal(removedNews, fakeNews);
  });

  it('6.B: preserves 404 when deleting nonexistent News', async () => {
    let findCalled = false;
    const emStub = {
      findOne: async () => null,
      find: async () => {
        findCalled = true;
        return [];
      },
    };

    const newService = new NewService(emStub);
    await assert.rejects(
      () => newService.delete(VALID_ID),
      (err) => err instanceof AppError && err.statusCode === 404 && err.message === 'New not found'
    );
    assert.equal(findCalled, false);
  });
});
