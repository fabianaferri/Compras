/**
 * Camada Server: ponto de entrada da aplicação.
 * Carrega os dados de teste, sobe o servidor HTTP e registra eventos do ciclo de vida.
 */
const config = require('./config');
const { createApp } = require('./app');
const { seed } = require('./database/seed');
const { createLogger } = require('./utils/logger');

const logger = createLogger('SERVER', 'Server');

process.on('unhandledRejection', (reason) => {
  logger.error('Promise rejeitada sem tratamento', { error: reason });
});

process.on('uncaughtException', (err) => {
  logger.error('Exceção não capturada. Encerrando processo.', { error: err });
  process.exit(1);
});

seed();

const app = createApp();
const server = app.listen(config.port, () => {
  logger.info('API de Compras iniciada', {
    port: config.port,
    baseUrl: `http://localhost:${config.port}`,
    swagger: `http://localhost:${config.port}/api-docs`,
    health: `http://localhost:${config.port}/health`,
  });
});

server.on('error', (err) => {
  logger.error('Falha ao iniciar o servidor', { error: err });
  process.exit(1);
});

function shutdown(signal) {
  logger.info('Sinal de encerramento recebido', { signal });
  server.close(() => {
    logger.info('Servidor encerrado');
    process.exit(0);
  });
}

process.on('SIGINT', () => shutdown('SIGINT'));
process.on('SIGTERM', () => shutdown('SIGTERM'));

module.exports = server;
