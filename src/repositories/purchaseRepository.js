/**
 * Repository de Compras: único ponto de acesso à coleção "purchases" do banco em memória.
 */
const { db, nextId } = require('../database/memoryDb');
const Purchase = require('../models/Purchase');
const { createLogger } = require('../utils/logger');

const logger = createLogger('REPOSITORY', 'PurchaseRepository');

function findByUserId(userId) {
  const purchases = db.purchases.filter((p) => p.userId === userId);
  logger.debug('Listando compras do usuário', { userId, total: purchases.length });
  return purchases;
}

function findById(id) {
  const purchase = db.purchases.find((p) => p.id === id) || null;
  logger.debug('Busca de compra por id', { id, found: Boolean(purchase) });
  return purchase;
}

function create({ userId, items, total, paymentMethod, createdAt }) {
  const purchase = new Purchase({
    id: nextId('purchases'),
    userId,
    items,
    total,
    paymentMethod,
    createdAt,
  });
  db.purchases.push(purchase);
  logger.info('Compra inserida', { id: purchase.id, userId, total });
  return purchase;
}

function count() {
  return db.purchases.length;
}

module.exports = { findByUserId, findById, create, count };
