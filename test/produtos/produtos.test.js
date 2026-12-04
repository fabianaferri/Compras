const { api, autorizacao } = require('../helpers/api');
const { obterToken } = require('../helpers/auth');
const { validarContrato } = require('../helpers/schema');
const dados = require('./dados.json');

describe('Produtos', () => {
  let token;

  before(async () => {
    token = await obterToken();
  });

  describe('GET /products', () => {
    it('CT10 - deve retornar 200 com a lista de produtos', async () => {
      const resposta = await api.get('/products').set(autorizacao(token));

      validarContrato(resposta, 'GET', '/products', 200);
    });

    it('CT11 - deve retornar 401 sem o cabeçalho Authorization', async () => {
      const resposta = await api.get('/products');

      validarContrato(resposta, 'GET', '/products', 401);
    });
  });

  describe('GET /products/{id}', () => {
    it('CT12 - deve retornar 200 ao detalhar um produto existente', async () => {
      const resposta = await api.get(`/products/${dados.produtoExistente}`).set(autorizacao(token));

      validarContrato(resposta, 'GET', '/products/{id}', 200);
    });

    it('CT13 - deve retornar 400 quando o id não é numérico', async () => {
      const resposta = await api.get(`/products/${dados.idInvalido}`).set(autorizacao(token));

      validarContrato(resposta, 'GET', '/products/{id}', 400);
    });

    it('CT14 - deve retornar 401 sem o cabeçalho Authorization', async () => {
      const resposta = await api.get(`/products/${dados.produtoExistente}`);

      validarContrato(resposta, 'GET', '/products/{id}', 401);
    });

    it('CT15 - deve retornar 404 para produto inexistente', async () => {
      const resposta = await api.get(`/products/${dados.produtoInexistente}`).set(autorizacao(token));

      validarContrato(resposta, 'GET', '/products/{id}', 404);
    });
  });
});
