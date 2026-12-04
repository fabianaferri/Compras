/**
 * Service de Health Check: verifica se a aplicação e o banco em memória estão operacionais.
 */
const userRepository = require('../repositories/userRepository');
const productRepository = require('../repositories/productRepository');
const purchaseRepository = require('../repositories/purchaseRepository');
const { createLogger } = require('../utils/logger');

const logger = createLogger('SERVICE', 'HealthService');

const startedAt = new Date();

function check() {
  let database;
  try {
    database = {
      status: 'UP',
      users: userRepository.count(),
      products: productRepository.count(),
      purchases: purchaseRepository.count(),
    };
  } catch (err) {
    logger.error('Falha ao verificar o banco em memória', err);
    database = { status: 'DOWN', error: err.message };
  }

  const memory = process.memoryUsage();
  const result = {
    status: database.status === 'UP' ? 'UP' : 'DOWN',
    timestamp: new Date().toISOString(),
    startedAt: startedAt.toISOString(),
    uptimeSeconds: Math.round(process.uptime()),
    checks: {
      database,
      memory: {
        rssMB: Math.round((memory.rss / 1024 / 1024) * 100) / 100,
        heapUsedMB: Math.round((memory.heapUsed / 1024 / 1024) * 100) / 100,
      },
    },
  };

  logger.debug('Health check executado', { status: result.status });
  return result;
}

module.exports = { check };
