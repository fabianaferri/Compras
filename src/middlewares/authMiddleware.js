/**
 * Middleware de autenticação JWT.
 * Espera o header: Authorization: Bearer <token>
 * Em caso de sucesso, disponibiliza o usuário autenticado em req.user.
 */
const authService = require('../services/authService');
const requestContext = require('../utils/requestContext');
const AppError = require('../utils/AppError');
const { createLogger } = require('../utils/logger');

const logger = createLogger('MIDDLEWARE', 'AuthMiddleware');

module.exports = function authMiddleware(req, res, next) {
  const header = req.get('Authorization');

  if (!header) {
    logger.warn('Acesso negado: header Authorization ausente', { url: req.originalUrl });
    return next(new AppError('Token de autenticação não informado', 401));
  }

  const [scheme, token] = header.split(' ');
  if (scheme !== 'Bearer' || !token) {
    logger.warn('Acesso negado: formato do header Authorization inválido', { url: req.originalUrl });
    return next(new AppError('Formato do token inválido. Use: Bearer <token>', 401));
  }

  try {
    req.user = authService.verifyToken(token);
    requestContext.set('userId', req.user.id);
    logger.debug('Usuário autenticado', { userId: req.user.id });
    return next();
  } catch (err) {
    return next(err);
  }
};
