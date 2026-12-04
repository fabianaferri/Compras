const path = require('path');
const Ajv = require('ajv');
const addFormats = require('ajv-formats');
const { expect } = require('chai');

const swagger = require(path.resolve(__dirname, '../../docs/swagger.json'));

// O documento Swagger inteiro é registrado como schema: os $ref internos
// (#/components/...) são resolvidos pelo próprio Ajv.
const ajv = new Ajv({ allErrors: true, strict: false, validateSchema: false });
addFormats(ajv);
ajv.addSchema(swagger, 'swagger');

const cache = new Map();

// Escapa um segmento de JSON Pointer para uso no fragmento de uma URI
function segmento(valor) {
  return encodeURIComponent(String(valor).replace(/~/g, '~0').replace(/\//g, '~1'));
}

// Localiza o schema de resposta documentado para operação × status
function validadorDaResposta(method, rota, status) {
  const chave = `${method} ${rota} ${status}`;
  if (cache.has(chave)) return cache.get(chave);

  const operacao = swagger.paths[rota] && swagger.paths[rota][method.toLowerCase()];
  if (!operacao) throw new Error(`Operação não documentada no Swagger: ${method} ${rota}`);
  let resposta = operacao.responses[String(status)];
  if (!resposta) throw new Error(`Status ${status} não documentado para ${method} ${rota}`);

  let ponteiro = `/paths/${segmento(rota)}/${method.toLowerCase()}/responses/${status}`;
  if (resposta.$ref) {
    ponteiro = resposta.$ref.replace(/^#/, '');
    resposta = ponteiro.split('/').slice(1).reduce((o, k) => o[k], swagger);
  }
  if (!resposta.content || !resposta.content['application/json']) {
    throw new Error(`Sem schema JSON para ${method} ${rota} ${status}`);
  }
  ponteiro += `/content/${segmento('application/json')}/schema`;

  const validar = ajv.compile({ $ref: `swagger#${ponteiro}` });
  cache.set(chave, validar);
  return validar;
}

// Asserção: a resposta tem o status, o Content-Type e o corpo conforme o Swagger
function validarContrato(resposta, method, rota, status) {
  expect(resposta.status, 'status code').to.equal(status);
  expect(resposta.headers['content-type'], 'Content-Type').to.match(/application\/json/);

  const validar = validadorDaResposta(method, rota, status);
  const valido = validar(resposta.body);
  const erros = (validar.errors || [])
    .map((e) => `${e.instancePath || '$'} ${e.message}`)
    .join('; ');
  expect(valido, `Corpo fora do JSON Schema de ${method} ${rota} ${status}: ${erros}`).to.be.true;
}

module.exports = { validarContrato };
