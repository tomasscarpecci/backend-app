import express, { Application } from 'express';
import cors from 'cors';
import { MikroORM, RequestContext } from '@mikro-orm/core';
import { initORM } from './shared/db/orm';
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

export const configureApp = async (app: Application): Promise<void> => {
  // Middleware CORS leyendo el origen permitido desde .env y habilitando preflight OPTIONS
  const corsOptions: cors.CorsOptions = {
    origin: process.env.CORS_ORIGIN || false,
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
  app.use((_req, res, next) => {
    try {
      RequestContext.create(orm.em, next);
    } catch (error) {
      console.error('Error creating RequestContext:', error);
      res.status(500).send({ message: 'Internal Server Error' });
    }
  });

  // Configuración de rutas
  app.get('/health', (_req, res) => {
    res.status(200).json({ status: 'ok' });
  });

  const categoryService = new CategoryService(orm.em);
  const editorialService = new EditorialService(orm.em);
  const newService = new NewService(orm.em);
  const userService = new UserService(orm.em);

  const categoryController = new CategoryController(categoryService);
  const editorialController = new EditorialController(editorialService);
  const newController = new NewController(newService);
  const userController = new UserController(userService);

  app.use('/users', userRoutes(userController));
  app.use('/news/category', categoryRoutes(categoryController));
  app.use('/news', newRoutes(newController));
  app.use('/editorial', editorialRoutes(editorialController));

  // Middleware 404 para rutas inexistentes
  app.use((_req, res) => {
    res.status(404).json({ message: 'Resource not found' });
  });
};
