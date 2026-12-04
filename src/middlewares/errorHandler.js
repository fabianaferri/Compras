/**
 * Middleware central de tratamento de erros.
 * Converte AppError em respostas HTTP padronizadas e registra erros inesperados com stack trace.
 *
 * Formato da resposta de erro:
 * { "error": "mensagem", "details": [...], "requestId": "..." }
 */
const AppError = require('../utils/AppError');
const requestContext = require('../utils/requestContext');
const { createLogger } = require('../utils/logger');

const logger = createLogger('MIDDLEWARE', 'ErrorHandler');

// eslint-disable-next-line no-unused-vars
module.exports = function errorHandler(err, req, res, next) {
  const { requestId } = requestContext.get();

  // JSON malformado no corpo da requisição
  if (err.type === 'entity.parse.failed') {
    logger.warn('Corpo da requisição com JSON inválido', { error: err.message });
    return res.status(400).json({ error: 'JSON inválido no corpo da requisição', requestId });
  }

  if (err instanceof AppError) {
    logger.warn('Erro de aplicação', {
      statusCode: err.statusCode,
      message: err.message,
      details: err.details,
    });
    const body = { error: err.message, requestId };
    if (err.details) body.details = err.details;
    return res.status(err.statusCode).json(body);
  }

  logger.error('Erro inesperado', { error: err, method: req.method, url: req.originalUrl });
  return res.status(500).json({ error: 'Erro interno do servidor', requestId });
};
