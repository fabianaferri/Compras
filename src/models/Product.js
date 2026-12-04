/**
 * Model de Produto: define a estrutura de um produto disponível para compra.
 */
class Product {
  constructor({ id, name, description, price, stock, createdAt }) {
    this.id = id;
    this.name = name;
    this.description = description;
    this.price = price;
    this.stock = stock;
    this.createdAt = createdAt || new Date().toISOString();
  }

  hasStock(quantity) {
    return this.stock >= quantity;
  }

  toJSON() {
    return {
      id: this.id,
      name: this.name,
      description: this.description,
      price: this.price,
      stock: this.stock,
      createdAt: this.createdAt,
    };
  }
}

module.exports = Product;
