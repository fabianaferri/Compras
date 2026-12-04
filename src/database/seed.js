/**
 * Dados de teste carregados na inicialização da API.
 * Usuários, produtos e compras são inseridos através dos repositories.
 */
const bcrypt = require('bcryptjs');
const userRepository = require('../repositories/userRepository');
const productRepository = require('../repositories/productRepository');
const purchaseRepository = require('../repositories/purchaseRepository');
const Purchase = require('../models/Purchase');
const { createLogger } = require('../utils/logger');

const logger = createLogger('DATABASE', 'Seed');

const USERS = [
  { name: 'Julio de Lima', email: 'julio@compras.com', password: '123456' },
  { name: 'Maria Souza', email: 'maria@compras.com', password: '123456' },
  { name: 'João Silva', email: 'joao@compras.com', password: '123456' },
];

const PRODUCTS = [
  { name: 'Arroz Integral 1kg', description: 'Pacote de arroz integral tipo 1', price: 8.99, stock: 100 },
  { name: 'Feijão Carioca 1kg', description: 'Pacote de feijão carioca tipo 1', price: 7.49, stock: 80 },
  { name: 'Café Torrado 500g', description: 'Café torrado e moído tradicional', price: 18.9, stock: 50 },
  { name: 'Leite Integral 1L', description: 'Caixa de leite integral UHT', price: 5.29, stock: 120 },
  { name: 'Azeite Extra Virgem 500ml', description: 'Azeite de oliva extra virgem', price: 32.5, stock: 30 },
  { name: 'Detergente 500ml', description: 'Detergente líquido neutro', price: 2.79, stock: 200 },
  { name: 'Chocolate 90g', description: 'Barra de chocolate ao leite', price: 6.99, stock: 0 },
];

// Compras de teste: [índice do usuário, itens (productId, quantity), forma de pagamento]
const PURCHASES = [
  { userIndex: 0, items: [{ productId: 1, quantity: 2 }, { productId: 3, quantity: 1 }], paymentMethod: 'PIX' },
  { userIndex: 0, items: [{ productId: 5, quantity: 1 }], paymentMethod: 'CREDIT_CARD' },
  { userIndex: 1, items: [{ productId: 2, quantity: 3 }, { productId: 4, quantity: 6 }, { productId: 6, quantity: 2 }], paymentMethod: 'BOLETO' },
];

function seed() {
  logger.info('Carregando dados de teste');

  const users = USERS.map((u) =>
    userRepository.create({ name: u.name, email: u.email, passwordHash: bcrypt.hashSync(u.password, 10) })
  );
  PRODUCTS.forEach((p) => productRepository.create(p));

  PURCHASES.forEach(({ userIndex, items, paymentMethod }) => {
    const detailed = items.map(({ productId, quantity }) => {
      const product = productRepository.findById(productId);
      productRepository.updateStock(productId, product.stock - quantity);
      return {
        productId,
        productName: product.name,
        unitPrice: product.price,
        quantity,
        subtotal: Math.round(product.price * quantity * 100) / 100,
      };
    });
    purchaseRepository.create({
      userId: users[userIndex].id,
      items: detailed,
      total: Purchase.calculateTotal(detailed),
      paymentMethod,
    });
  });

  logger.info('Dados de teste carregados', {
    users: userRepository.count(),
    products: productRepository.count(),
    purchases: purchaseRepository.count(),
  });
}

module.exports = { seed };
