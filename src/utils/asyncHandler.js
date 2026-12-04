/**
 * Envolve handlers assíncronos para que erros sejam encaminhados ao errorHandler
 * (o Express 4 não captura rejeições de Promises automaticamente).
 */
module.exports = (fn) => (req, res, next) => Promise.resolve(fn(req, res, next)).catch(next);
