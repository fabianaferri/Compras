/**
 * Controller de Usuários: cadastro, login e dados do usuário autenticado.
 * As rotas e verbos são registrados diretamente aqui.
 */
const { Router } = require('express');
const authService = require('../services/authService');
const authMiddleware = require('../middlewares/authMiddleware');
const asyncHandler = require('../utils/asyncHandler');
const { createLogger } = require('../utils/logger');

const logger = createLogger('CONTROLLER', 'UserController');
const router = Router();

// POST /users/register - Cadastro de usuário
router.post(
  '/users/register',
  asyncHandler(async (req, res) => {
    logger.info('POST /users/register');
    const user = await authService.register(req.body);
    res.status(201).json(user);
  })
);

// POST /users/login - Login de usuário (retorna token JWT)
router.post(
  '/users/login',
  asyncHandler(async (req, res) => {
    logger.info('POST /users/login');
    const result = await authService.login(req.body);
    res.status(200).json(result);
  })
);

// GET /users/me - Dados do usuário autenticado
router.get('/users/me', authMiddleware, (req, res) => {
  logger.info('GET /users/me');
  res.status(200).json(req.user);
});

module.exports = router;
