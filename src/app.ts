import express, { Application } from 'express';
import cors from 'cors';
import { MikroORM, RequestContext } from '@mikro-orm/core';
import { initORM } from './shared/db/orm';
import { AppError } from './shared/errors/AppError';
import { errorHandler } from './shared/middlewares/errorHandler';
import { CategoryService } from './modules/categories/category.service';
import { CategoryController } from './modules/categories/category.controller';
import categoryRoutes from './modules/categories/category.routes';
import { EditorialService } from './modules/editorials/editorial.service';
import { EditorialController } from './modules/editorials/editorial.controller';
import editorialRoutes from './modules/editorials/editorial.routes';
import { NewService } from './modules/news/new.service';
import { NewController } from './modules/news/new.controller';
import newRoutes from './modules/news/new.routes';
import { UserService } from './modules/users/user.service';
import { UserController } from './modules/users/user.controller';
import userRoutes from './modules/users/user.routes';
import { TagService } from './modules/tags/tag.service';
import { TagController } from './modules/tags/tag.controller';
import tagRoutes from './modules/tags/tag.routes';
import { ReadingListService } from './modules/reading-lists/readingList.service';
import { ReadingListController } from './modules/reading-lists/readingList.controller';
import readingListRoutes from './modules/reading-lists/readingList.routes';

export const configureApp = async (app: Application): Promise<void> => {
  // Middleware CORS leyendo el origen permitido desde .env y habilitando preflight OPTIONS
  const corsOrigin = process.env.CORS_ORIGIN?.trim() || 'http://localhost:4200';
  const corsOptions: cors.CorsOptions = {
    origin: corsOrigin,
    methods: ['GET', 'HEAD', 'PUT', 'PATCH', 'POST', 'DELETE', 'OPTIONS'],
  };
  app.use(cors(corsOptions));
  app.options('*', cors(corsOptions));

  // Middleware para parsear el body de las requests como JSON
  app.use(express.json());

  // Middleware para parsear el body de las requests con URL encoding
  app.use(express.urlencoded({ extended: true }));

  // Inicializar MikroORM
  const orm = await MikroORM.init(initORM);
  console.log('MikroORM initialized successfully');

  // Middleware de RequestContext
  app.use((_req, _res, next) => {
    try {
      RequestContext.create(orm.em, next);
    } catch (error) {
      next(error);
    }
  });

  // Healthcheck preservado en raíz
  app.get('/health', (_req, res) => {
    res.status(200).json({ status: 'ok' });
  });

  const categoryService = new CategoryService(orm.em);
  const editorialService = new EditorialService(orm.em);
  const newService = new NewService(orm.em);
  const userService = new UserService(orm.em);
  const tagService = new TagService(orm.em);
  const readingListService = new ReadingListService(orm.em);

  const categoryController = new CategoryController(categoryService);
  const editorialController = new EditorialController(editorialService);
  const newController = new NewController(newService);
  const userController = new UserController(userService);
  const tagController = new TagController(tagService);
  const readingListController = new ReadingListController(readingListService);

  app.use('/api/categories', categoryRoutes(categoryController));
  app.use('/api/editorials', editorialRoutes(editorialController));
  app.use('/api/news', newRoutes(newController));
  app.use('/api/users', userRoutes(userController));
  app.use('/api/tags', tagRoutes(tagController));
  app.use('/api/reading-lists', readingListRoutes(readingListController));

  // Middleware 404 para rutas inexistentes
  app.use((_req, _res, next) => {
    next(AppError.notFound('Resource not found'));
  });

  // Middleware global de manejo de errores
  app.use(errorHandler);
};
