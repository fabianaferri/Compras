const { api } = require('./api');

// Faz login e devolve a resposta completa (útil para testar o próprio login)
function login(email, password) {
  return api.post('/users/login').send({ email, password });
}

// Faz login e devolve só o token JWT
async function obterToken(email = process.env.USER_EMAIL, password = process.env.USER_PASSWORD) {
  const resposta = await login(email, password);
  if (resposta.status !== 200 || !resposta.body.token) {
    throw new Error(`Falha no login de ${email}: status ${resposta.status}`);
  }
  return resposta.body.token;
}

module.exports = { login, obterToken };
