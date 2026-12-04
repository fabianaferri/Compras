/**
 * Repository de Usuários: único ponto de acesso à coleção "users" do banco em memória.
 */
const { db, nextId } = require('../database/memoryDb');
const User = require('../models/User');
const { createLogger } = require('../utils/logger');

const logger = createLogger('REPOSITORY', 'UserRepository');

function findByEmail(email) {
  const normalized = String(email).trim().toLowerCase();
  const user = db.users.find((u) => u.email === normalized) || null;
  logger.debug('Busca de usuário por email', { email: normalized, found: Boolean(user) });
  return user;
}

function findById(id) {
  const user = db.users.find((u) => u.id === id) || null;
  logger.debug('Busca de usuário por id', { id, found: Boolean(user) });
  return user;
}

function create({ name, email, passwordHash }) {
  const user = new User({
    id: nextId('users'),
    name: name.trim(),
    email: email.trim().toLowerCase(),
    passwordHash,
  });
  db.users.push(user);
  logger.info('Usuário inserido', { id: user.id, email: user.email });
  return user;
}

function count() {
  return db.users.length;
}

module.exports = { findByEmail, findById, create, count };
