/**
 * Service de Autenticação: cadastro, login e validação de tokens JWT.
 */
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const config = require('../config');
const User = require('../models/User');
const userRepository = require('../repositories/userRepository');
const AppError = require('../utils/AppError');
const { createLogger } = require('../utils/logger');

const logger = createLogger('SERVICE', 'AuthService');

const SALT_ROUNDS = 10;

async function register(data) {
  logger.info('Iniciando cadastro de usuário', { email: data && data.email });

  const errors = User.validateRegistration(data);
  if (errors.length) {
    logger.warn('Cadastro rejeitado por dados inválidos', { errors });
    throw new AppError('Dados inválidos', 400, errors);
  }

  if (userRepository.findByEmail(data.email)) {
    logger.warn('Cadastro rejeitado: email já cadastrado', { email: data.email });
    throw new AppError('Email já cadastrado', 409);
  }

  const passwordHash = await bcrypt.hash(data.password, SALT_ROUNDS);
  const user = userRepository.create({ name: data.name, email: data.email, passwordHash });

  logger.info('Usuário cadastrado com sucesso', { userId: user.id });
  return user.toPublic();
}

async function login(data) {
  logger.info('Tentativa de login', { email: data && data.email });

  const errors = User.validateLogin(data);
  if (errors.length) {
    logger.warn('Login rejeitado por dados inválidos', { errors });
    throw new AppError('Dados inválidos', 400, errors);
  }

  const user = userRepository.findByEmail(data.email);
  const passwordOk = user ? await bcrypt.compare(data.password, user.passwordHash) : false;

  if (!user || !passwordOk) {
    logger.warn('Login falhou: credenciais inválidas', { email: data.email });
    throw new AppError('Email ou senha inválidos', 401);
  }

  const token = jwt.sign({ sub: user.id, email: user.email, name: user.name }, config.jwt.secret, {
    expiresIn: config.jwt.expiresIn,
  });

  logger.info('Login realizado com sucesso', { userId: user.id });
  return { token, tokenType: 'Bearer', expiresIn: config.jwt.expiresIn, user: user.toPublic() };
}

/**
 * Valida o token e retorna o usuário autenticado.
 * Lança AppError 401 se o token for inválido, expirado ou o usuário não existir mais.
 */
function verifyToken(token) {
  let payload;
  try {
    payload = jwt.verify(token, config.jwt.secret);
  } catch (err) {
    const reason = err.name === 'TokenExpiredError' ? 'Token expirado' : 'Token inválido';
    logger.warn('Falha na validação do token', { reason, error: err.message });
    throw new AppError(reason, 401);
  }

  const user = userRepository.findById(payload.sub);
  if (!user) {
    logger.warn('Token válido, mas usuário não existe', { userId: payload.sub });
    throw new AppError('Usuário do token não encontrado', 401);
  }

  logger.debug('Token validado', { userId: user.id });
  return user.toPublic();
}

module.exports = { register, login, verifyToken };
