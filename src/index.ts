/*import express, { response } from 'express';
import { configureApp } from './app';

const app = express();
configureApp(app);
const port = 3000;

app.use((_,res)=>{
  return res.status(404).send({message:'Resource not found'})
});

app.listen(port, () => {
  console.log(`Server is running at http://localhost:${port}`);
});*/


import 'dotenv/config';
import express, { response } from 'express';
import { configureApp } from './app';

const app = express();
const parsedPort = Number(process.env.PORT);
const port: number =
  Number.isInteger(parsedPort) && parsedPort > 0 ? parsedPort : 3000;

configureApp(app).then(() => {
  app.listen(port, () => {
    console.log(`Server is running at http://localhost:${port}`);
  });
}).catch((err) => {
  console.error('Failed to configure app:', err);
});

/* app.use((_, res) => {
  return res.status(404).send({ message: 'Resource not found' });
}); */
