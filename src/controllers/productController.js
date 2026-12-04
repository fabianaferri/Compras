/**
 * Controller de Produtos: consulta ao catálogo de produtos.
 * As rotas e verbos são registrados diretamente aqui.
 */
const { Router } = require('express');
const productService = require('../services/productService');
const authMiddleware = require('../middlewares/authMiddleware');
const { createLogger } = require('../utils/logger');

const logger = createLogger('CONTROLLER', 'ProductController');
const router = Router();

// GET /products - Lista todos os produtos
router.get('/products', authMiddleware, (req, res) => {
  logger.info('GET /products');
  res.status(200).json(productService.list());
});

// GET /products/:id - Detalha um produto
router.get('/products/:id', authMiddleware, (req, res) => {
  logger.info('GET /products/:id', { id: req.params.id });
  res.status(200).json(productService.getById(Number(req.params.id)));
});

module.exports = router;
