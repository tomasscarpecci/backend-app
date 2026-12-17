import { MikroORM, Options } from '@mikro-orm/core';
import { MongoHighlighter } from '@mikro-orm/mongo-highlighter';
import { defineConfig } from '@mikro-orm/mongodb';

const dbName: string = process.env.DB_NAME?.trim() || 'newsportalusers';
const clientUrl: string =
  process.env.MONGO_URI?.trim() || 'mongodb://127.0.0.1:27017';

export const initORM: Options = defineConfig({
  entities: ['dist/modules/**/*.entity.js'], // Entidades compiladas
  entitiesTs: ['src/modules/**/*.entity.ts'], // Entidades TypeScript
  dbName, // Nombre de la base de datos
  clientUrl, // URL de conexión a MongoDB
  debug: true, // Habilitar el modo debug
  highlighter: new MongoHighlighter(), // Resaltador de consultas
});