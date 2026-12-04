/**
 * Camada Server: monta a aplicação Express (middlewares globais + controllers).
 * Exportada separadamente do server.js para facilitar testes automatizados futuros
 * (ex.: supertest(app) sem precisar subir a porta).
 */
const express = require('express');
const requestLogger = require('./middlewares/requestLogger');
const notFoundHandler = require('./middlewares/notFoundHandler');
const errorHandler = require('./middlewares/errorHandler');

const healthController = require('./controllers/healthController');
const docsController = require('./controllers/docsController');
const userController = require('./controllers/userController');
const productController = require('./controllers/productController');
const purchaseController = require('./controllers/purchaseController');

function createApp() {
  const app = express();

  app.disable('x-powered-by');
  app.use(requestLogger);
  app.use(express.json());

  // Controllers (cada um registra suas próprias rotas e verbos)
  app.use(healthController);
  app.use(docsController);
  app.use(userController);
  app.use(productController);
  app.use(purchaseController);

  app.use(notFoundHandler);
  app.use(errorHandler);

  return app;
}

module.exports = { createApp };
