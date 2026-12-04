/**
 * Controller de Documentação: renderiza o Swagger UI a partir de docs/swagger.json.
 * As rotas e verbos são registrados diretamente aqui.
 */
const path = require('node:path');
const { Router } = require('express');
const swaggerUi = require('swagger-ui-express');
const swaggerDocument = require(path.join(__dirname, '..', '..', 'docs', 'swagger.json'));
const { createLogger } = require('../utils/logger');

const logger = createLogger('CONTROLLER', 'DocsController');
const router = Router();

// GET /api-docs.json - Especificação OpenAPI em JSON
router.get('/api-docs.json', (req, res) => {
  logger.debug('GET /api-docs.json');
  res.status(200).json(swaggerDocument);
});

// GET /api-docs - Interface do Swagger UI
router.use('/api-docs', swaggerUi.serve);
router.get('/api-docs', swaggerUi.setup(swaggerDocument, { customSiteTitle: 'API de Compras - Swagger' }));

module.exports = router;
