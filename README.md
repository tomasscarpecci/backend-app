# backend-app

Backend del Trabajo Práctico de Desarrollo de Software (UTN FRRo — Portal de Noticias Comparativo).

## Documentación
* **Documentación del backend:** [docs/README.md](./docs/README.md)
* **Repositorio principal y propuesta:** [DSW-2024_COM305_SCARPECCI-VUELTA-AQUILANTE](https://github.com/tomasscarpecci/DSW-2024_COM305_SCARPECCI-VUELTA-AQUILANTE)
* **Frontend:** [Frontend](https://github.com/tomasscarpecci/frontend-app)

## Requisitos previos

Para ejecutar el backend se necesita:

- Node.js 20 LTS y npm.
- Git.
- MongoDB Community Server instalado y ejecutándose,
  o acceso a una instancia externa de MongoDB.

## Instalación

1. Clonar el repositorio:

```bash
git clone https://github.com/tomasscarpecci/backend-app.git
cd backend-app
```

2. Instalar las dependencias:

```bash
npm install
```

3. Crear el archivo de configuración local:

En PowerShell:

```powershell
Copy-Item .env.example .env
```

4. Revisar las variables de entorno:

```env
PORT=3000
MONGO_URI=mongodb://127.0.0.1:27017
DB_NAME=newsportalusers
CORS_ORIGIN=http://localhost:4200
```

El archivo `.env` contiene la configuración local y no debe
subirse al repositorio.

Si se utiliza MongoDB Atlas, reemplazar `MONGO_URI`
por la cadena de conexión correspondiente.

## Ejecución en desarrollo

Verificar que MongoDB esté disponible y ejecutar:

```bash
npm run dev
```

El servidor estará disponible en:

http://localhost:3000

Para comprobar su funcionamiento:

http://localhost:3000/health

Respuesta esperada:

```json
{
  "status": "ok"
}
```

## Compilación y ejecución

Compilar TypeScript:

```bash
npm run build
```

Ejecutar el código compilado:

```bash
npm start
```

El comando `npm start` ejecuta `dist/index.js`,
por lo que requiere haber compilado previamente.

## Tecnologías utilizadas

- Node.js
- Express
- TypeScript
- MongoDB
- MikroORM
- dotenv
- CORS

## Integración con el frontend

El frontend está desarrollado en Angular 18.

Por defecto:

- Backend: http://localhost:3000
- Frontend: http://localhost:4200

La variable `CORS_ORIGIN` debe coincidir con
el origen desde el cual se ejecuta Angular.

Para instalar y ejecutar el frontend, consultar
el repositorio `frontend-app`.
