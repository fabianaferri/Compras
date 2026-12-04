/**
 * Model de Usuário: define a estrutura e as regras de validação.
 */
const { createLogger } = require('../utils/logger');

const logger = createLogger('MODEL', 'User');

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const MIN_PASSWORD_LENGTH = 6;

class User {
  constructor({ id, name, email, passwordHash, createdAt }) {
    this.id = id;
    this.name = name;
    this.email = email;
    this.passwordHash = passwordHash;
    this.createdAt = createdAt || new Date().toISOString();
  }

  /** Retorna o usuário sem dados sensíveis. */
  toPublic() {
    return { id: this.id, name: this.name, email: this.email, createdAt: this.createdAt };
  }

  static validateRegistration(data = {}) {
    const errors = [];
    const { name, email, password } = data;

    if (typeof name !== 'string' || name.trim().length < 2) {
      errors.push('name é obrigatório e deve ter ao menos 2 caracteres');
    }
    if (typeof email !== 'string' || !EMAIL_REGEX.test(email.trim())) {
      errors.push('email é obrigatório e deve ser válido');
    }
    if (typeof password !== 'string' || password.length < MIN_PASSWORD_LENGTH) {
      errors.push(`password é obrigatório e deve ter ao menos ${MIN_PASSWORD_LENGTH} caracteres`);
    }

    if (errors.length) logger.debug('Validação de cadastro falhou', { errors });
    return errors;
  }

  static validateLogin(data = {}) {
    const errors = [];
    if (typeof data.email !== 'string' || !data.email.trim()) errors.push('email é obrigatório');
    if (typeof data.password !== 'string' || !data.password) errors.push('password é obrigatório');

    if (errors.length) logger.debug('Validação de login falhou', { errors });
    return errors;
  }
}

module.exports = User;
