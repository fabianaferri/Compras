/**
 * Logger simples por camada.
 *
 * Formato de cada linha (JSON, uma por linha):
 * {"timestamp":"...","level":"info","layer":"SERVICE","module":"PurchaseService","requestId":"...","userId":1,"message":"...","meta":{...}}
 *
 * Os logs são exibidos no console e gravados em logs/app.log (configurável),
 * facilitando a investigação de erros e o filtro por camada (ex.: grep '"layer":"REPOSITORY"').
 */
const fs = require('node:fs');
const path = require('node:path');
const config = require('../config');
const requestContext = require('./requestContext');

const LEVELS = { error: 0, warn: 1, info: 2, debug: 3 };
const currentLevel = LEVELS[config.log.level] ?? LEVELS.debug;

const SENSITIVE_KEYS = ['password', 'token', 'authorization', 'passwordHash'];

let fileStream = null;
if (config.log.toFile) {
  const dir = path.resolve(process.cwd(), config.log.dir);
  fs.mkdirSync(dir, { recursive: true });
  fileStream = fs.createWriteStream(path.join(dir, config.log.file), { flags: 'a' });
}

function sanitize(value) {
  if (Array.isArray(value)) return value.map(sanitize);
  if (value && typeof value === 'object') {
    if (value instanceof Error) {
      return { name: value.name, message: value.message, stack: value.stack };
    }
    return Object.fromEntries(
      Object.entries(value).map(([k, v]) => [
        k,
        SENSITIVE_KEYS.includes(k) ? '***' : sanitize(v),
      ])
    );
  }
  return value;
}

function write(level, layer, moduleName, message, meta) {
  if (LEVELS[level] > currentLevel) return;

  const ctx = requestContext.get();
  const entry = {
    timestamp: new Date().toISOString(),
    level,
    layer,
    module: moduleName,
    requestId: ctx.requestId,
    userId: ctx.userId,
    message,
  };
  if (meta !== undefined) entry.meta = sanitize(meta);

  const line = JSON.stringify(entry);
  const out = level === 'error' ? console.error : console.log;
  out(line);
  if (fileStream) fileStream.write(line + '\n');
}

/**
 * Cria um logger associado a uma camada e a um módulo.
 * @param {'SERVER'|'CONTROLLER'|'MIDDLEWARE'|'SERVICE'|'MODEL'|'REPOSITORY'|'DATABASE'} layer
 * @param {string} moduleName
 */
function createLogger(layer, moduleName) {
  return {
    error: (message, meta) => write('error', layer, moduleName, message, meta),
    warn: (message, meta) => write('warn', layer, moduleName, message, meta),
    info: (message, meta) => write('info', layer, moduleName, message, meta),
    debug: (message, meta) => write('debug', layer, moduleName, message, meta),
  };
}

module.exports = { createLogger };
