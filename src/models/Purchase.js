/**
 * Model de Compra: uma lista de produtos com suas quantidades,
 * o valor total e a forma de pagamento escolhida pelo usuário.
 */
const { createLogger } = require('../utils/logger');

const logger = createLogger('MODEL', 'Purchase');

const PAYMENT_METHODS = ['PIX', 'CREDIT_CARD', 'BOLETO'];
const STATUS = { CONFIRMED: 'CONFIRMED' };

class Purchase {
  constructor({ id, userId, items, total, paymentMethod, status, createdAt }) {
    this.id = id;
    this.userId = userId;
    this.items = items; // [{ productId, productName, unitPrice, quantity, subtotal }]
    this.total = total;
    this.paymentMethod = paymentMethod;
    this.status = status || STATUS.CONFIRMED;
    this.createdAt = createdAt || new Date().toISOString();
  }

  /** Calcula o total a partir dos itens, arredondando para 2 casas decimais. */
  static calculateTotal(items) {
    return Math.round(items.reduce((sum, item) => sum + item.subtotal, 0) * 100) / 100;
  }

  static validateCreate(data = {}) {
    const errors = [];
    const { items, paymentMethod } = data;

    if (!Array.isArray(items) || items.length === 0) {
      errors.push('items é obrigatório e deve conter ao menos um produto');
    } else {
      const seen = new Set();
      items.forEach((item, index) => {
        if (!item || !Number.isInteger(item.productId) || item.productId <= 0) {
          errors.push(`items[${index}].productId deve ser um inteiro positivo`);
        } else if (seen.has(item.productId)) {
          errors.push(`items[${index}].productId ${item.productId} está duplicado`);
        } else {
          seen.add(item.productId);
        }
        if (!item || !Number.isInteger(item.quantity) || item.quantity <= 0) {
          errors.push(`items[${index}].quantity deve ser um inteiro maior que zero`);
        }
      });
    }

    if (!PAYMENT_METHODS.includes(paymentMethod)) {
      errors.push(`paymentMethod deve ser um dos valores: ${PAYMENT_METHODS.join(', ')}`);
    }

    if (errors.length) logger.debug('Validação de compra falhou', { errors });
    return errors;
  }
}

Purchase.PAYMENT_METHODS = PAYMENT_METHODS;
Purchase.STATUS = STATUS;

module.exports = Purchase;
