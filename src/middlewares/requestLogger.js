/**
 * Middleware de log de requisições.
 * Gera um requestId único (ou reaproveita o header X-Request-Id), devolve-o na resposta
 * e registra entrada e saída de cada requisição com status e duração.
 */
const crypto = require('node:crypto');
const requestContext = require('../utils/requestContext');
const { createLogger } = require('../utils/logger');

const logger = createLogger('MIDDLEWARE', 'RequestLogger');

module.exports = function requestLogger(req, res, next) {
  const requestId = req.get('X-Request-Id') || crypto.randomUUID();
  const start = process.hrtime.bigint();

  res.set('X-Request-Id', requestId);

  requestContext.run({ requestId }, () => {
    logger.info('Requisição recebida', {
      method: req.method,
      url: req.originalUrl,
      ip: req.ip,
      userAgent: req.get('User-Agent'),
    });

    res.on('finish', () => {
      const durationMs = Number(process.hrtime.bigint() - start) / 1e6;
      const meta = {
        method: req.method,
        url: req.originalUrl,
        statusCode: res.statusCode,
        durationMs: Math.round(durationMs * 100) / 100,
      };
      if (res.statusCode >= 500) logger.error('Requisição finalizada com erro', meta);
      else if (res.statusCode >= 400) logger.warn('Requisição finalizada com falha do cliente', meta);
      else logger.info('Requisição finalizada', meta);
    });

    next();
  });
};
