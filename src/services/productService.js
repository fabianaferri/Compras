/**
 * Service de Produtos: regras de consulta ao catálogo.
 */
const productRepository = require('../repositories/productRepository');
const AppError = require('../utils/AppError');
const { createLogger } = require('../utils/logger');

const logger = createLogger('SERVICE', 'ProductService');

function list() {
  const products = productRepository.findAll();
  logger.info('Produtos listados', { total: products.length });
  return products;
}

function getById(id) {
  if (!Number.isInteger(id) || id <= 0) {
    logger.warn('Id de produto inválido', { id });
    throw new AppError('Id do produto deve ser um inteiro positivo', 400);
  }

  const product = productRepository.findById(id);
  if (!product) {
    logger.warn('Produto não encontrado', { id });
    throw new AppError('Produto não encontrado', 404);
  }

  logger.info('Produto consultado', { id });
  return product;
}

module.exports = { list, getById };
