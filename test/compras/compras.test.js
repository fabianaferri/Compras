const { api, autorizacao } = require('../helpers/api');
const { obterToken } = require('../helpers/auth');
const { validarContrato } = require('../helpers/schema');
const dados = require('./dados.json');

describe('Compras', () => {
  let token;

  before(async () => {
    token = await obterToken();
  });

  describe('POST /purchases', () => {
    it('CT16 - deve retornar 201 ao realizar uma compra válida', async () => {
      const resposta = await api.post('/purchases').set(autorizacao(token)).send(dados.compraValida);

      validarContrato(resposta, 'POST', '/purchases', 201);
    });

    it('CT17 - deve retornar 400 ao comprar sem itens e sem forma de pagamento', async () => {
      const resposta = await api.post('/purchases').set(autorizacao(token)).send(dados.compraSemCampos);

      validarContrato(resposta, 'POST', '/purchases', 400);
    });

    it('CT18 - deve retornar 401 sem o cabeçalho Authorization', async () => {
      const resposta = await api.post('/purchases').send(dados.compraValida);

      validarContrato(resposta, 'POST', '/purchases', 401);
    });

    it('CT19 - deve retornar 404 ao comprar produto inexistente', async () => {
      const resposta = await api.post('/purchases').set(autorizacao(token)).send(dados.compraProdutoInexistente);

      validarContrato(resposta, 'POST', '/purchases', 404);
    });

    it('CT20 - deve retornar 422 ao comprar produto sem estoque', async () => {
      const resposta = await api.post('/purchases').set(autorizacao(token)).send(dados.compraSemEstoque);

      validarContrato(resposta, 'POST', '/purchases', 422);
    });
  });

  describe('GET /purchases', () => {
    it('CT21 - deve retornar 200 com as compras do usuário autenticado', async () => {
      const resposta = await api.get('/purchases').set(autorizacao(token));

      validarContrato(resposta, 'GET', '/purchases', 200);
    });

    it('CT22 - deve retornar 401 sem o cabeçalho Authorization', async () => {
      const resposta = await api.get('/purchases');

      validarContrato(resposta, 'GET', '/purchases', 401);
    });
  });

  describe('GET /purchases/{id}', () => {
    it('CT23 - deve retornar 200 ao detalhar uma compra do usuário', async () => {
      const resposta = await api.get(`/purchases/${dados.compraExistente}`).set(autorizacao(token));

      validarContrato(resposta, 'GET', '/purchases/{id}', 200);
    });

    it('CT24 - deve retornar 400 quando o id não é numérico', async () => {
      const resposta = await api.get(`/purchases/${dados.idInvalido}`).set(autorizacao(token));

      validarContrato(resposta, 'GET', '/purchases/{id}', 400);
    });

    it('CT25 - deve retornar 401 sem o cabeçalho Authorization', async () => {
      const resposta = await api.get(`/purchases/${dados.compraExistente}`);

      validarContrato(resposta, 'GET', '/purchases/{id}', 401);
    });

    it('CT26 - deve retornar 404 para compra inexistente', async () => {
      const resposta = await api.get(`/purchases/${dados.compraInexistente}`).set(autorizacao(token));

      validarContrato(resposta, 'GET', '/purchases/{id}', 404);
    });
  });
});
