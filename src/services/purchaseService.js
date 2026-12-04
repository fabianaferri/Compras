/**
 * Service de Compras: regras de negócio para realizar e consultar compras.
 */
const Purchase = require('../models/Purchase');
const productRepository = require('../repositories/productRepository');
const purchaseRepository = require('../repositories/purchaseRepository');
const AppError = require('../utils/AppError');
const { createLogger } = require('../utils/logger');

const logger = createLogger('SERVICE', 'PurchaseService');

/**
 * Realiza uma compra para o usuário autenticado.
 * Todas as validações (existência de produtos e estoque) são feitas antes
 * de qualquer alteração, garantindo que a compra seja "tudo ou nada".
 */
function create(userId, data) {
  logger.info('Iniciando realização de compra', {
    userId,
    itemsCount: Array.isArray(data && data.items) ? data.items.length : 0,
    paymentMethod: data && data.paymentMethod,
  });

  const errors = Purchase.validateCreate(data);
  if (errors.length) {
    logger.warn('Compra rejeitada por dados inválidos', { errors });
    throw new AppError('Dados inválidos', 400, errors);
  }

  // 1) Valida produtos e estoque sem alterar nada
  const resolved = data.items.map(({ productId, quantity }) => {
    const product = productRepository.findById(productId);
    if (!product) {
      logger.warn('Compra rejeitada: produto inexistente', { productId });
      throw new AppError(`Produto ${productId} não encontrado`, 404);
    }
    if (!product.hasStock(quantity)) {
      logger.warn('Compra rejeitada: estoque insuficiente', {
        productId,
        requested: quantity,
        available: product.stock,
      });
      throw new AppError(
        `Estoque insuficiente para o produto "${product.name}" (disponível: ${product.stock}, solicitado: ${quantity})`,
        422
      );
    }
    return { product, quantity };
  });

  // 2) Monta os itens e calcula o total
  const items = resolved.map(({ product, quantity }) => ({
    productId: product.id,
    productName: product.name,
    unitPrice: product.price,
    quantity,
    subtotal: Math.round(product.price * quantity * 100) / 100,
  }));
  const total = Purchase.calculateTotal(items);

  // 3) Baixa o estoque e persiste a compra
  resolved.forEach(({ product, quantity }) => {
    productRepository.updateStock(product.id, product.stock - quantity);
  });
  const purchase = purchaseRepository.create({
    userId,
    items,
    total,
    paymentMethod: data.paymentMethod,
  });

  logger.info('Compra realizada com sucesso', { purchaseId: purchase.id, userId, total });
  return purchase;
}

function listByUser(userId) {
  const purchases = purchaseRepository.findByUserId(userId);
  logger.info('Compras do usuário listadas', { userId, total: purchases.length });
  return purchases;
}

function getByIdForUser(userId, purchaseId) {
  if (!Number.isInteger(purchaseId) || purchaseId <= 0) {
    logger.warn('Id de compra inválido', { purchaseId });
    throw new AppError('Id da compra deve ser um inteiro positivo', 400);
  }

  const purchase = purchaseRepository.findById(purchaseId);
  // Compras de outros usuários são tratadas como inexistentes para não vazar informação
  if (!purchase || purchase.userId !== userId) {
    logger.warn('Compra não encontrada para o usuário', {
      purchaseId,
      userId,
      existsForOtherUser: Boolean(purchase),
    });
    throw new AppError('Compra não encontrada', 404);
  }

  logger.info('Compra consultada', { purchaseId, userId });
  return purchase;
}

module.exports = { create, listByUser, getByIdForUser };
