/**
 * Contexto por requisição usando AsyncLocalStorage.
 * Permite que o logger de qualquer camada saiba qual requisição
 * está sendo processada (requestId) sem precisar repassar parâmetros.
 */
const { AsyncLocalStorage } = require('node:async_hooks');

const storage = new AsyncLocalStorage();

function run(context, callback) {
  return storage.run(context, callback);
}

function get() {
  return storage.getStore() || {};
}

function set(key, value) {
  const store = storage.getStore();
  if (store) store[key] = value;
}

module.exports = { run, get, set };
