# API de Compras

## Descrição

API REST em JavaScript (Node.js + Express) para controle de compras. Uma compra é uma lista de produtos e suas quantidades que o usuário quer pagar para levar para casa.

Funcionalidades:

- Cadastro e login de usuários com autenticação via **token JWT**
- Consulta de produtos (catálogo com preço e estoque)
- Realização de compras com validação de estoque (tudo ou nada) e baixa automática do estoque
- Consulta das compras do usuário autenticado
- Documentação **Swagger** interativa
- Endpoint **/health** para monitoramento
- **Logs estruturados por camada** para investigação de erros
- Banco de dados **em memória** (nada para instalar)

### Arquitetura em camadas

```
src/
├── server.js            # Server: ponto de entrada (seed + listen + ciclo de vida)
├── app.js               # Server: monta o Express, middlewares globais e controllers
├── config/              # Configurações (porta, JWT, logs)
├── controllers/         # Controllers: registram rotas e verbos e delegam aos services
├── middlewares/         # Middlewares: log de requisições, autenticação JWT, 404 e erros
├── services/            # Services: regras de negócio
├── models/              # Models: estrutura e validação das entidades
├── repositories/        # Repositories: acesso ao banco em memória
├── database/            # Banco em memória e dados de teste (seed)
└── utils/               # Logger, contexto da requisição, AppError, asyncHandler
docs/
└── swagger.json         # Especificação OpenAPI 3
```

Fluxo de uma requisição: `Server → Middlewares → Controller → Service → Model/Repository → Banco em memória`.

## Como instalar

Pré-requisito: **Node.js 18 ou superior**.

```powershell
npm install
```

Para executar:

```powershell
npm start
```

Para desenvolvimento (reinicia ao salvar arquivos):

```powershell
npm run dev
```

A API sobe em `http://localhost:3000`.

### Variáveis de ambiente (opcionais)

| Variável         | Padrão                                     | Descrição                                   |
|------------------|--------------------------------------------|---------------------------------------------|
| `PORT`           | `3000`                                     | Porta HTTP                                  |
| `JWT_SECRET`     | `compras-api-segredo-de-desenvolvimento`   | Segredo de assinatura do JWT                |
| `JWT_EXPIRES_IN` | `1h`                                       | Validade do token                           |
| `LOG_LEVEL`      | `debug`                                    | `error`, `warn`, `info` ou `debug`          |
| `LOG_TO_FILE`    | `true`                                     | Grava os logs em arquivo                    |
| `LOG_DIR`        | `logs`                                     | Pasta dos logs                              |
| `LOG_FILE`       | `app.log`                                  | Nome do arquivo de log                      |

## Endpoints

Rotas protegidas exigem o header `Authorization: Bearer <token>`.

| Método | Rota               | Auth | Descrição                                       |
|--------|--------------------|------|-------------------------------------------------|
| GET    | `/health`          | Não  | Saúde da API e do banco em memória              |
| GET    | `/api-docs`        | Não  | Swagger UI                                      |
| GET    | `/api-docs.json`   | Não  | Especificação OpenAPI em JSON                   |
| POST   | `/users/register`  | Não  | Cadastro de usuário                             |
| POST   | `/users/login`     | Não  | Login (retorna token JWT)                       |
| GET    | `/users/me`        | Sim  | Dados do usuário autenticado                    |
| GET    | `/products`        | Sim  | Lista os produtos                               |
| GET    | `/products/:id`    | Sim  | Detalha um produto                              |
| POST   | `/purchases`       | Sim  | Realiza uma compra                              |
| GET    | `/purchases`       | Sim  | Lista as compras do usuário autenticado         |
| GET    | `/purchases/:id`   | Sim  | Detalha uma compra do usuário autenticado       |

### Exemplos

**Cadastro**

```http
POST /users/register
Content-Type: application/json

{ "name": "Ana Pereira", "email": "ana@compras.com", "password": "123456" }
```

**Login**

```http
POST /users/login
Content-Type: application/json

{ "email": "julio@compras.com", "password": "123456" }
```

Resposta: `{ "token": "...", "tokenType": "Bearer", "expiresIn": "1h", "user": { ... } }`

**Realizar compra**

```http
POST /purchases
Authorization: Bearer <token>
Content-Type: application/json

{
  "items": [
    { "productId": 1, "quantity": 2 },
    { "productId": 3, "quantity": 1 }
  ],
  "paymentMethod": "PIX"
}
```

Formas de pagamento aceitas: `PIX`, `CREDIT_CARD`, `BOLETO`.

### Códigos de resposta

| Status | Quando                                                                  |
|--------|-------------------------------------------------------------------------|
| 200    | Consulta realizada com sucesso                                          |
| 201    | Usuário cadastrado / compra realizada                                   |
| 400    | Dados inválidos ou JSON malformado (lista de erros em `details`)        |
| 401    | Token ausente, inválido, expirado ou credenciais incorretas             |
| 404    | Produto, compra ou rota não encontrados (compras de outro usuário também) |
| 409    | Email já cadastrado                                                     |
| 422    | Estoque insuficiente                                                    |
| 500    | Erro inesperado (verifique os logs pelo `requestId`)                    |

Todas as respostas de erro seguem o formato:

```json
{ "error": "mensagem", "details": ["..."], "requestId": "uuid" }
```

## Dados de teste

Carregados automaticamente a cada inicialização (o banco é em memória, então qualquer alteração se perde ao reiniciar).

### Usuários

| ID | Nome          | Email               | Senha    |
|----|---------------|---------------------|----------|
| 1  | Julio de Lima | `julio@compras.com` | `123456` |
| 2  | Maria Souza   | `maria@compras.com` | `123456` |
| 3  | João Silva    | `joao@compras.com`  | `123456` |

### Produtos (estoque já considera as compras de teste)

| ID | Nome                      | Preço (R$) | Estoque |
|----|---------------------------|-----------:|--------:|
| 1  | Arroz Integral 1kg        | 8,99       | 98      |
| 2  | Feijão Carioca 1kg        | 7,49       | 77      |
| 3  | Café Torrado 500g         | 18,90      | 49      |
| 4  | Leite Integral 1L         | 5,29       | 114     |
| 5  | Azeite Extra Virgem 500ml | 32,50      | 29      |
| 6  | Detergente 500ml          | 2,79       | 198     |
| 7  | Chocolate 90g             | 6,99       | 0 (útil para testar estoque insuficiente) |

### Compras

| ID | Usuário | Itens                                              | Pagamento   | Total (R$) |
|----|---------|----------------------------------------------------|-------------|-----------:|
| 1  | Julio   | 2x Arroz, 1x Café                                  | PIX         | 36,88      |
| 2  | Julio   | 1x Azeite                                          | CREDIT_CARD | 32,50      |
| 3  | Maria   | 3x Feijão, 6x Leite, 2x Detergente                 | BOLETO      | 59,79      |

O usuário João não possui compras (útil para testar lista vazia).

## URLs importantes

| Recurso          | URL                                    |
|------------------|----------------------------------------|
| Base da API      | http://localhost:3000                  |
| Swagger UI       | http://localhost:3000/api-docs         |
| OpenAPI (JSON)   | http://localhost:3000/api-docs.json    |
| Health check     | http://localhost:3000/health           |

## Testes automatizados

Testes de API com **Mocha** + **Chai** + **Supertest**. Cada teste verifica o status code, o Content-Type e se o corpo da resposta segue o JSON Schema documentado em `docs/swagger.json` (validado com Ajv).

1. Copie `.env.example` para `.env` e preencha `BASE_URL`, `USER_EMAIL` e `USER_PASSWORD`.
2. Suba a API (`npm start`).
3. Rode os testes:

| Comando                 | O que faz                                      |
|-------------------------|------------------------------------------------|
| `npm test`              | Todos os testes, com relatório Mochawesome     |
| `npm run test:health`   | Só o módulo Health                             |
| `npm run test:usuarios` | Só o módulo Usuários                           |
| `npm run test:produtos` | Só o módulo Produtos                           |
| `npm run test:compras`  | Só o módulo Compras                            |
| `npm run test:console`  | Todos os testes, com saída só no terminal      |

Relatório HTML: `reports/mochawesome/relatorio-testes-api.html`.

Estrutura: `test/<modulo>/*.test.js` (testes), `test/<modulo>/dados.json` (dados de teste) e `test/helpers/` (cliente HTTP, login e validação de schema).

Os testes criam um usuário e uma compra (1x Detergente) a cada execução; reiniciar a API restaura os dados.

## Logs

Cada camada registra seus eventos internos (`SERVER`, `MIDDLEWARE`, `CONTROLLER`, `SERVICE`, `MODEL`, `REPOSITORY`, `DATABASE`). Os logs aparecem no console e são gravados em `logs/app.log`, uma linha JSON por evento:

```json
{"timestamp":"2026-12-01T12:00:00.000Z","level":"warn","layer":"SERVICE","module":"PurchaseService","requestId":"b1f...","userId":1,"message":"Compra rejeitada: estoque insuficiente","meta":{"productId":7,"requested":1,"available":0}}
```

- Toda resposta traz o header `X-Request-Id` (e erros trazem `requestId` no corpo). Use-o para encontrar todos os logs daquela requisição, em todas as camadas.
- Senhas e tokens são mascarados (`***`) automaticamente.

Exemplos de investigação no PowerShell:

```powershell
Select-String -Path logs\app.log -Pattern '<requestId>'
```

```powershell
Select-String -Path logs\app.log -Pattern '"layer":"REPOSITORY"'
```

```powershell
Select-String -Path logs\app.log -Pattern '"level":"error"'
```

## Notas finais

- O banco é **em memória**: reiniciar a API restaura os dados de teste.
- O `JWT_SECRET` padrão é apenas para desenvolvimento; defina outro valor em qualquer ambiente compartilhado.
- O mesmo `productId` não pode se repetir em uma compra; some as quantidades em um único item.
- A compra é atômica: se algum produto não existir ou não tiver estoque, nenhuma alteração é feita.
- Valores monetários são arredondados para 2 casas decimais.
- `src/app.js` exporta `createApp()` separado do `server.js`, facilitando a criação de testes automatizados (por exemplo, com Supertest) sem precisar subir a porta.
- Os testes automatizados de API estão em `test/` (veja a seção Testes automatizados).
