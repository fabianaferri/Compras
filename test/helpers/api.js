const supertest = require('supertest');

if (!process.env.BASE_URL) {
  throw new Error('BASE_URL não definida. Crie o arquivo .env na raiz do projeto (veja .env.example).');
}

// Cliente HTTP apontando para a URL base definida no .env
const api = supertest(process.env.BASE_URL);

// Monta o cabeçalho Authorization com o token informado
function autorizacao(token) {
  return { Authorization: `Bearer ${token}` };
}

module.exports = { api, autorizacao };
