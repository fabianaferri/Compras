/**
 * Controller de Health Check.
 * As rotas e verbos são registrados diretamente aqui.
 */
const { Router } = require('express');
const healthService = require('../services/healthService');
const { createLogger } = require('../utils/logger');

const logger = createLogger('CONTROLLER', 'HealthController');
const router = Router();

// GET /health - Indica se a API está de pé e saudável
router.get('/health', (req, res) => {
  logger.debug('GET /health');
  const result = healthService.check();
  res.status(result.status === 'UP' ? 200 : 503).json(result);
});

module.exports = router;
