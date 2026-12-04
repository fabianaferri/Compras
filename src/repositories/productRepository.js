/**
 * Repository de Produtos: único ponto de acesso à coleção "products" do banco em memória.
 */
const { db, nextId } = require('../database/memoryDb');
const Product = require('../models/Product');
const { createLogger } = require('../utils/logger');

const logger = createLogger('REPOSITORY', 'ProductRepository');

function findAll() {
  logger.debug('Listando produtos', { total: db.products.length });
  return [...db.products];
}

function findById(id) {
  const product = db.products.find((p) => p.id === id) || null;
  logger.debug('Busca de produto por id', { id, found: Boolean(product) });
  return product;
}

function create({ name, description, price, stock }) {
  const product = new Product({ id: nextId('products'), name, description, price, stock });
  db.products.push(product);
  logger.info('Produto inserido', { id: product.id, name: product.name });
  return product;
}

function updateStock(id, newStock) {
  const product = findById(id);
  if (!product) return null;
  const previous = product.stock;
  product.stock = newStock;
  logger.info('Estoque atualizado', { id, previous, current: newStock });
  return product;
}

function count() {
  return db.products.length;
}

module.exports = { findAll, findById, create, updateStock, count };
