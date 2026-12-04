/**
 * Controller de Compras: realização e consulta de compras do usuário autenticado.
 * As rotas e verbos são registrados diretamente aqui.
 */
const { Router } = require('express');
const purchaseService = require('../services/purchaseService');
const authMiddleware = require('../middlewares/authMiddleware');
const { createLogger } = require('../utils/logger');

const logger = createLogger('CONTROLLER', 'PurchaseController');
const router = Router();

// POST /purchases - Realiza uma compra
router.post('/purchases', authMiddleware, (req, res) => {
  logger.info('POST /purchases');
  const purchase = purchaseService.create(req.user.id, req.body);
  res.status(201).json(purchase);
});

// GET /purchases - Lista as compras do usuário autenticado
router.get('/purchases', authMiddleware, (req, res) => {
  logger.info('GET /purchases');
  res.status(200).json(purchaseService.listByUser(req.user.id));
});

// GET /purchases/:id - Detalha uma compra do usuário autenticado
router.get('/purchases/:id', authMiddleware, (req, res) => {
  logger.info('GET /purchases/:id', { id: req.params.id });
  res.status(200).json(purchaseService.getByIdForUser(req.user.id, Number(req.params.id)));
});

module.exports = router;
