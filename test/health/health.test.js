const { expect } = require('chai');
const { api } = require('../helpers/api');
const { validarContrato } = require('../helpers/schema');

describe('Health', () => {
  describe('GET /health', () => {
    it('CT01 - deve retornar 200 com a saúde da API conforme o schema Health', async () => {
      const resposta = await api.get('/health');

      validarContrato(resposta, 'GET', '/health', 200);
      expect(resposta.body.status).to.equal('UP');
    });

    // CT27: o 503 exigiria derrubar o banco em memória, o que não é possível sem alterar a aplicação
    it.skip('CT27 - deve retornar 503 conforme o schema Health quando a API estiver com problemas');
  });
});
