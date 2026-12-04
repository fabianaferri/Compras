/**
 * Middleware para rotas inexistentes (404).
 */
const AppError = require('../utils/AppError');
const { createLogger } = require('../utils/logger');

const logger = createLogger('MIDDLEWARE', 'NotFoundHandler');

module.exports = function notFoundHandler(req, res, next) {
  logger.warn('Rota não encontrada', { method: req.method, url: req.originalUrl });
  next(new AppError(`Rota ${req.method} ${req.originalUrl} não encontrada`, 404));
};
