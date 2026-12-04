const { api, autorizacao } = require('../helpers/api');
const { login, obterToken } = require('../helpers/auth');
const { validarContrato } = require('../helpers/schema');
const dados = require('./dados.json');

describe('Usuários', () => {
  describe('POST /users/register', () => {
    it('CT02 - deve retornar 201 ao cadastrar usuário com dados válidos', async () => {
      const { name, emailPrefixo, emailDominio, password } = dados.cadastroValido;
      const email = `${emailPrefixo}.${Date.now()}@${emailDominio}`;

      const resposta = await api.post('/users/register').send({ name, email, password });

      validarContrato(resposta, 'POST', '/users/register', 201);
    });

    it('CT03 - deve retornar 400 ao cadastrar sem os campos obrigatórios', async () => {
      const resposta = await api.post('/users/register').send(dados.cadastroSemCampos);

      validarContrato(resposta, 'POST', '/users/register', 400);
    });

    it('CT04 - deve retornar 409 ao cadastrar com e-mail já existente', async () => {
      const resposta = await api
        .post('/users/register')
        .send({ ...dados.cadastroDuplicado, email: process.env.USER_EMAIL });

      validarContrato(resposta, 'POST', '/users/register', 409);
    });
  });

  describe('POST /users/login', () => {
    it('CT05 - deve retornar 200 e o token ao logar com credenciais válidas', async () => {
      const resposta = await login(process.env.USER_EMAIL, process.env.USER_PASSWORD);

      validarContrato(resposta, 'POST', '/users/login', 200);
    });

    it('CT06 - deve retornar 400 ao logar sem os campos obrigatórios', async () => {
      const resposta = await api.post('/users/login').send(dados.loginSemCampos);

      validarContrato(resposta, 'POST', '/users/login', 400);
    });

    it('CT07 - deve retornar 401 ao logar com senha incorreta', async () => {
      const resposta = await login(process.env.USER_EMAIL, dados.senhaIncorreta);

      validarContrato(resposta, 'POST', '/users/login', 401);
    });
  });

  describe('GET /users/me', () => {
    let token;

    before(async () => {
      token = await obterToken();
    });

    it('CT08 - deve retornar 200 com os dados do usuário autenticado', async () => {
      const resposta = await api.get('/users/me').set(autorizacao(token));

      validarContrato(resposta, 'GET', '/users/me', 200);
    });

    it('CT09 - deve retornar 401 sem o cabeçalho Authorization', async () => {
      const resposta = await api.get('/users/me');

      validarContrato(resposta, 'GET', '/users/me', 401);
    });
  });
});
