// Testes de conformidade de JSON Schema (Swagger) da API de Compras
const fs = require('fs');
const path = require('path');

const PROJECT = process.argv[2];
const OUT = process.argv[3];
const BASE = 'http://localhost:3000';
const spec = JSON.parse(fs.readFileSync(path.join(PROJECT, 'docs', 'swagger.json'), 'utf8'));

// ---------- resolução de $ref ----------
function resolveRef(ref) {
  return ref.replace(/^#\//, '').split('/').reduce((o, k) => o[k], spec);
}
function deref(schema, seen = new Set()) {
  if (schema && schema.$ref) return deref(resolveRef(schema.$ref), seen);
  if (Array.isArray(schema)) return schema.map((s) => deref(s, seen));
  if (schema && typeof schema === 'object') {
    const out = {};
    for (const [k, v] of Object.entries(schema)) out[k] = k === 'example' ? v : deref(v, seen);
    return out;
  }
  return schema;
}
function responseSchema(method, route, status) {
  let r = spec.paths[route]?.[method]?.responses?.[String(status)];
  if (!r) return null;
  if (r.$ref) r = resolveRef(r.$ref);
  const s = r.content?.['application/json']?.schema;
  return s ? deref(s) : null;
}
function stripExamples(s) {
  if (Array.isArray(s)) return s.map(stripExamples);
  if (s && typeof s === 'object') {
    const o = {};
    for (const [k, v] of Object.entries(s)) if (k !== 'example') o[k] = stripExamples(v);
    return o;
  }
  return s;
}

// ---------- validador (subconjunto OpenAPI 3.0) ----------
const DATE_TIME = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?(Z|[+-]\d{2}:\d{2})$/;
const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
function typeOf(v) {
  if (v === null) return 'null';
  if (Array.isArray(v)) return 'array';
  if (typeof v === 'number') return Number.isInteger(v) ? 'integer' : 'number';
  return typeof v;
}
function validate(schema, data, p = '$', errors = [], warnings = []) {
  if (!schema) return { errors, warnings };
  const t = typeOf(data);
  if (schema.type) {
    const ok = schema.type === t || (schema.type === 'number' && t === 'integer') || (data === null && schema.nullable);
    if (!ok) { errors.push(`${p}: tipo esperado "${schema.type}", recebido "${t}" (${JSON.stringify(data)})`); return { errors, warnings }; }
  }
  if (schema.enum && !schema.enum.includes(data)) errors.push(`${p}: valor ${JSON.stringify(data)} fora do enum ${JSON.stringify(schema.enum)}`);
  if (t === 'string' && schema.format === 'date-time' && !DATE_TIME.test(data)) errors.push(`${p}: não está no formato date-time (${data})`);
  if (t === 'string' && schema.format === 'email' && !EMAIL.test(data)) errors.push(`${p}: não está no formato email (${data})`);
  if (t === 'object' && schema.properties) {
    for (const req of schema.required || []) if (!(req in data)) errors.push(`${p}: propriedade obrigatória "${req}" ausente`);
    for (const [k, sub] of Object.entries(schema.properties)) {
      if (k in data) validate(sub, data[k], `${p}.${k}`, errors, warnings);
      else if (!(schema.required || []).includes(k)) warnings.push(`${p}: propriedade documentada "${k}" ausente na resposta`);
    }
    for (const k of Object.keys(data)) if (!(k in schema.properties)) {
      if (schema.additionalProperties === false) errors.push(`${p}: propriedade não permitida "${k}"`);
      else warnings.push(`${p}: propriedade "${k}" não documentada no schema`);
    }
  }
  if (t === 'array' && schema.items) {
    if (schema.minItems && data.length < schema.minItems) errors.push(`${p}: menos itens que minItems=${schema.minItems}`);
    data.forEach((it, i) => validate(schema.items, it, `${p}[${i}]`, errors, warnings));
    if (data.length === 0) warnings.push(`${p}: array vazio — schema dos itens não pôde ser exercitado`);
  }
  return { errors, warnings };
}

// ---------- HTTP ----------
async function call(method, url, { token, body, rawBody } = {}) {
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  if (body !== undefined || rawBody !== undefined) headers['Content-Type'] = 'application/json';
  const res = await fetch(BASE + url, { method, headers, body: rawBody ?? (body !== undefined ? JSON.stringify(body) : undefined) });
  const text = await res.text();
  let json; try { json = JSON.parse(text); } catch { json = undefined; }
  return { status: res.status, contentType: res.headers.get('content-type'), text, json, reqHeaders: headers };
}

const results = [];
async function test(id, op, route, expectedStatus, description, { method, url, token, body, rawBody }) {
  const schema = responseSchema(method.toLowerCase(), route, expectedStatus);
  const r = await call(method, url, { token, body, rawBody });
  const errors = []; const warnings = [];
  if (r.status !== expectedStatus) {
    errors.push(`Status recebido ${r.status} difere do esperado ${expectedStatus}`);
    const doc = spec.paths[route][method.toLowerCase()].responses[String(r.status)];
    if (!doc) errors.push(`Status ${r.status} não está documentado no Swagger para ${op}`);
  }
  if (!r.contentType || !r.contentType.includes('application/json')) errors.push(`Content-Type "${r.contentType}" diferente de application/json`);
  if (r.json === undefined) errors.push('Corpo da resposta não é um JSON válido');
  else {
    const effSchema = r.status === expectedStatus ? schema : responseSchema(method.toLowerCase(), route, r.status);
    const v = validate(effSchema, r.json);
    errors.push(...v.errors); warnings.push(...v.warnings);
  }
  const shownHeaders = { ...r.reqHeaders };
  if (shownHeaders.Authorization) shownHeaders.Authorization = shownHeaders.Authorization === 'Bearer invalido' ? 'Bearer invalido' : 'Bearer <token JWT>';
  results.push({
    id, op, expectedStatus, description,
    request: { method, url: BASE + url, headers: shownHeaders, body: rawBody ?? body },
    schema: stripExamples(schema),
    response: { status: r.status, contentType: r.contentType, body: r.json ?? r.text },
    errors, warnings, passed: errors.length === 0,
  });
  return r;
}

(async () => {
  // token de apoio (login do Julio) — não é um caso de teste
  const login = await call('POST', '/users/login', { body: { email: 'julio@compras.com', password: '123456' } });
  const T = login.json.token;
  const uniq = Date.now();

  await test('CT01', 'GET /health', '/health', 200, 'API saudável', { method: 'GET', url: '/health' });

  await test('CT02', 'POST /users/register', '/users/register', 201, 'Cadastro com dados válidos', { method: 'POST', url: '/users/register', body: { name: 'Ana Pereira', email: `ana.${uniq}@compras.com`, password: '123456' } });
  await test('CT03', 'POST /users/register', '/users/register', 400, 'Cadastro com dados inválidos', { method: 'POST', url: '/users/register', body: { name: 'A', email: 'email-invalido', password: '1' } });
  await test('CT04', 'POST /users/register', '/users/register', 409, 'Cadastro com email já existente', { method: 'POST', url: '/users/register', body: { name: 'Julio de Lima', email: 'julio@compras.com', password: '123456' } });

  await test('CT05', 'POST /users/login', '/users/login', 200, 'Login com credenciais válidas', { method: 'POST', url: '/users/login', body: { email: 'julio@compras.com', password: '123456' } });
  await test('CT06', 'POST /users/login', '/users/login', 400, 'Login sem campos obrigatórios', { method: 'POST', url: '/users/login', body: {} });
  await test('CT07', 'POST /users/login', '/users/login', 401, 'Login com senha incorreta', { method: 'POST', url: '/users/login', body: { email: 'julio@compras.com', password: 'senhaerrada' } });

  await test('CT08', 'GET /users/me', '/users/me', 200, 'Usuário autenticado', { method: 'GET', url: '/users/me', token: T });
  await test('CT09', 'GET /users/me', '/users/me', 401, 'Sem token', { method: 'GET', url: '/users/me' });

  await test('CT10', 'GET /products', '/products', 200, 'Lista de produtos', { method: 'GET', url: '/products', token: T });
  await test('CT11', 'GET /products', '/products', 401, 'Sem token', { method: 'GET', url: '/products' });

  await test('CT12', 'GET /products/{id}', '/products/{id}', 200, 'Produto existente (id 1)', { method: 'GET', url: '/products/1', token: T });
  await test('CT13', 'GET /products/{id}', '/products/{id}', 400, 'Id inválido (abc)', { method: 'GET', url: '/products/abc', token: T });
  await test('CT14', 'GET /products/{id}', '/products/{id}', 401, 'Sem token', { method: 'GET', url: '/products/1' });
  await test('CT15', 'GET /products/{id}', '/products/{id}', 404, 'Produto inexistente (id 999)', { method: 'GET', url: '/products/999', token: T });

  await test('CT16', 'POST /purchases', '/purchases', 201, 'Compra válida', { method: 'POST', url: '/purchases', token: T, body: { items: [{ productId: 1, quantity: 1 }, { productId: 3, quantity: 1 }], paymentMethod: 'PIX' } });
  await test('CT17', 'POST /purchases', '/purchases', 400, 'Compra com dados inválidos', { method: 'POST', url: '/purchases', token: T, body: { items: [], paymentMethod: 'DINHEIRO' } });
  await test('CT18', 'POST /purchases', '/purchases', 401, 'Sem token', { method: 'POST', url: '/purchases', body: { items: [{ productId: 1, quantity: 1 }], paymentMethod: 'PIX' } });
  await test('CT19', 'POST /purchases', '/purchases', 404, 'Produto inexistente', { method: 'POST', url: '/purchases', token: T, body: { items: [{ productId: 999, quantity: 1 }], paymentMethod: 'PIX' } });
  await test('CT20', 'POST /purchases', '/purchases', 422, 'Estoque insuficiente (produto 7)', { method: 'POST', url: '/purchases', token: T, body: { items: [{ productId: 7, quantity: 1 }], paymentMethod: 'PIX' } });

  await test('CT21', 'GET /purchases', '/purchases', 200, 'Compras do usuário (Julio)', { method: 'GET', url: '/purchases', token: T });
  await test('CT22', 'GET /purchases', '/purchases', 401, 'Sem token', { method: 'GET', url: '/purchases' });

  await test('CT23', 'GET /purchases/{id}', '/purchases/{id}', 200, 'Compra do próprio usuário (id 1)', { method: 'GET', url: '/purchases/1', token: T });
  await test('CT24', 'GET /purchases/{id}', '/purchases/{id}', 400, 'Id inválido (abc)', { method: 'GET', url: '/purchases/abc', token: T });
  await test('CT25', 'GET /purchases/{id}', '/purchases/{id}', 401, 'Sem token', { method: 'GET', url: '/purchases/1' });
  await test('CT26', 'GET /purchases/{id}', '/purchases/{id}', 404, 'Compra inexistente (id 999)', { method: 'GET', url: '/purchases/999', token: T });

  fs.writeFileSync(OUT, JSON.stringify(results, null, 2));
  for (const r of results) console.log(`${r.id} ${r.op} [${r.expectedStatus}] -> ${r.response.status} ${r.passed ? 'OK' : 'FALHA'} | E:${r.errors.length} W:${r.warnings.length}`);
  for (const r of results) { if (r.errors.length || r.warnings.length) { console.log(`\n${r.id}`); r.errors.forEach(e => console.log('  ERRO ' + e)); r.warnings.forEach(w => console.log('  AVISO ' + w)); } }
})().catch((e) => { console.error(e); process.exit(1); });
