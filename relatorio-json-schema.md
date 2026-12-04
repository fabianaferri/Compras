# Relatório — Conformidade das respostas com o JSON Schema (Swagger)

**API:** API de Compras — http://localhost:3000
**Especificação:** `docs/swagger.json` (OpenAPI 3.0.3)
**Executado em:** 2026-12-03T00:37:43.188Z
**Escopo:** apenas verificação do corpo da resposta contra o JSON Schema documentado para cada combinação operação (verbo + endpoint) × status code.

## Resumo

| Métrica | Valor |
|---|---|
| Combinações operação × status documentadas | 27 |
| Casos executados | 26 |
| Casos não executáveis | 1 (GET /health → 503) |
| Conformes ao schema | 26 / 26 |
| Não conformes | 0 |
| Casos com avisos (divergências que o schema permite) | 14 |

### Critérios de validação aplicados
- O status code recebido deve ser o esperado para o cenário.
- `Content-Type` deve ser `application/json`.
- O corpo deve ser um JSON válido e atender ao schema do status recebido: `type`, `properties`, `required`, `enum`, `format` (`date-time`, `email`), `items` e `$ref` resolvidos.
- **Avisos** (não reprovam o caso): propriedade documentada que não veio na resposta, ou propriedade da resposta que não está no schema. O Swagger não declara `required` nem `additionalProperties: false` nos schemas de resposta, então essas situações não violam o schema, mas são registradas.

### Visão geral

| ID | Operação | Status esperado | Status recebido | Resultado |
|---|---|---|---|---|
| CT01 | `GET /health` | 200 | 200 | ✅ Conforme |
| CT02 | `POST /users/register` | 201 | 201 | ✅ Conforme |
| CT03 | `POST /users/register` | 400 | 400 | ✅ Conforme |
| CT04 | `POST /users/register` | 409 | 409 | ✅ Conforme (com aviso) |
| CT05 | `POST /users/login` | 200 | 200 | ✅ Conforme |
| CT06 | `POST /users/login` | 400 | 400 | ✅ Conforme |
| CT07 | `POST /users/login` | 401 | 401 | ✅ Conforme (com aviso) |
| CT08 | `GET /users/me` | 200 | 200 | ✅ Conforme |
| CT09 | `GET /users/me` | 401 | 401 | ✅ Conforme (com aviso) |
| CT10 | `GET /products` | 200 | 200 | ✅ Conforme |
| CT11 | `GET /products` | 401 | 401 | ✅ Conforme (com aviso) |
| CT12 | `GET /products/{id}` | 200 | 200 | ✅ Conforme |
| CT13 | `GET /products/{id}` | 400 | 400 | ✅ Conforme (com aviso) |
| CT14 | `GET /products/{id}` | 401 | 401 | ✅ Conforme (com aviso) |
| CT15 | `GET /products/{id}` | 404 | 404 | ✅ Conforme (com aviso) |
| CT16 | `POST /purchases` | 201 | 201 | ✅ Conforme |
| CT17 | `POST /purchases` | 400 | 400 | ✅ Conforme |
| CT18 | `POST /purchases` | 401 | 401 | ✅ Conforme (com aviso) |
| CT19 | `POST /purchases` | 404 | 404 | ✅ Conforme (com aviso) |
| CT20 | `POST /purchases` | 422 | 422 | ✅ Conforme (com aviso) |
| CT21 | `GET /purchases` | 200 | 200 | ✅ Conforme |
| CT22 | `GET /purchases` | 401 | 401 | ✅ Conforme (com aviso) |
| CT23 | `GET /purchases/{id}` | 200 | 200 | ✅ Conforme |
| CT24 | `GET /purchases/{id}` | 400 | 400 | ✅ Conforme (com aviso) |
| CT25 | `GET /purchases/{id}` | 401 | 401 | ✅ Conforme (com aviso) |
| CT26 | `GET /purchases/{id}` | 404 | 404 | ✅ Conforme (com aviso) |
| CT27 | `GET /health` | 503 | — | ⚠️ Não executado |

## Possíveis erros identificados

1. **Respostas de erro sem o campo `details`** (CT04, CT07, CT09, CT11, CT13, CT14, CT15, CT18, CT19, CT20, CT22, CT24, CT25, CT26). O schema `Error` documenta `details` (array de string), mas a API só o envia nos erros de validação de corpo (CT03, CT06, CT17). Como o schema não marca `details` como obrigatório, a resposta é tecnicamente válida, mas contradiz o README ("Todas as respostas de erro seguem o formato { error, details, requestId }"). Destaque para **CT13 e CT24 (400 por id inválido)**: o README diz que respostas 400 trazem a "lista de erros em `details`", e esses dois 400 não trazem.
2. **Schemas de resposta permissivos demais.** Nenhum schema de resposta (`User`, `LoginResponse`, `Product`, `Purchase`, `PurchaseItem`, `Health`, `Error`) declara `required` nem `additionalProperties: false`. Na prática, um objeto vazio `{}` passaria na validação de qualquer resposta. Isso enfraquece o contrato: a API pode deixar de enviar campos essenciais (ex.: `token`, `id`, `total`) sem que um teste de contrato perceba. Sugestão: marcar os campos obrigatórios em cada schema.
3. **`status` de `Purchase` sem `enum`.** O campo é documentado só como `string` (exemplo `CONFIRMED`), enquanto `paymentMethod` tem `enum`. Se houver um conjunto fechado de estados, ele não está no contrato.
4. **GET /health → 503 não pôde ser verificado.** Exigiria derrubar o banco em memória; sem alterar a aplicação, não há como provocar esse status.
5. **Observação de contexto:** o Swagger está em `docs/swagger.json`, e não em `src/docs/swagger.json` como indicado na tarefa.

Nenhuma resposta violou tipo, formato, enum ou estrutura do schema documentado.

## Detalhamento dos casos de teste

### CT01 — `GET /health` → 200 (API saudável)

**Resultado:** ✅ Conforme — status recebido 200, `Content-Type: application/json; charset=utf-8`

**1) Requisição enviada**

```http
GET http://localhost:3000/health
```

**2) JSON Schema esperado (status 200)**

```json
{
  "type": "object",
  "properties": {
    "status": {
      "type": "string",
      "enum": [
        "UP",
        "DOWN"
      ]
    },
    "timestamp": {
      "type": "string",
      "format": "date-time"
    },
    "startedAt": {
      "type": "string",
      "format": "date-time"
    },
    "uptimeSeconds": {
      "type": "integer"
    },
    "checks": {
      "type": "object",
      "properties": {
        "database": {
          "type": "object",
          "properties": {
            "status": {
              "type": "string"
            },
            "users": {
              "type": "integer"
            },
            "products": {
              "type": "integer"
            },
            "purchases": {
              "type": "integer"
            }
          }
        },
        "memory": {
          "type": "object",
          "properties": {
            "rssMB": {
              "type": "number"
            },
            "heapUsedMB": {
              "type": "number"
            }
          }
        }
      }
    }
  }
}
```

**3) JSON recebido no corpo da resposta**

```json
{
  "status": "UP",
  "timestamp": "2026-12-03T00:37:06.565Z",
  "startedAt": "2026-12-03T00:36:21.646Z",
  "uptimeSeconds": 45,
  "checks": {
    "database": {
      "status": "UP",
      "users": 3,
      "products": 7,
      "purchases": 3
    },
    "memory": {
      "rssMB": 52.37,
      "heapUsedMB": 9.36
    }
  }
}
```

**4) Possíveis erros identificados**

Nenhum.

### CT02 — `POST /users/register` → 201 (Cadastro com dados válidos)

**Resultado:** ✅ Conforme — status recebido 201, `Content-Type: application/json; charset=utf-8`

**1) Requisição enviada**

```http
POST http://localhost:3000/users/register
Content-Type: application/json

{
  "name": "Ana Pereira",
  "email": "ana.1796258226563@compras.com",
  "password": "123456"
}
```

**2) JSON Schema esperado (status 201)**

```json
{
  "type": "object",
  "properties": {
    "id": {
      "type": "integer"
    },
    "name": {
      "type": "string"
    },
    "email": {
      "type": "string"
    },
    "createdAt": {
      "type": "string",
      "format": "date-time"
    }
  }
}
```

**3) JSON recebido no corpo da resposta**

```json
{
  "id": 4,
  "name": "Ana Pereira",
  "email": "ana.1796258226563@compras.com",
  "createdAt": "2026-12-03T00:37:06.642Z"
}
```

**4) Possíveis erros identificados**

Nenhum.

### CT03 — `POST /users/register` → 400 (Cadastro com dados inválidos)

**Resultado:** ✅ Conforme — status recebido 400, `Content-Type: application/json; charset=utf-8`

**1) Requisição enviada**

```http
POST http://localhost:3000/users/register
Content-Type: application/json

{
  "name": "A",
  "email": "email-invalido",
  "password": "1"
}
```

**2) JSON Schema esperado (status 400)**

```json
{
  "type": "object",
  "properties": {
    "error": {
      "type": "string"
    },
    "details": {
      "type": "array",
      "items": {
        "type": "string"
      }
    },
    "requestId": {
      "type": "string"
    }
  }
}
```

**3) JSON recebido no corpo da resposta**

```json
{
  "error": "Dados inválidos",
  "requestId": "334a0769-95e6-4806-a94b-2a947e90801d",
  "details": [
    "name é obrigatório e deve ter ao menos 2 caracteres",
    "email é obrigatório e deve ser válido",
    "password é obrigatório e deve ter ao menos 6 caracteres"
  ]
}
```

**4) Possíveis erros identificados**

Nenhum.

### CT04 — `POST /users/register` → 409 (Cadastro com email já existente)

**Resultado:** ✅ Conforme — status recebido 409, `Content-Type: application/json; charset=utf-8`

**1) Requisição enviada**

```http
POST http://localhost:3000/users/register
Content-Type: application/json

{
  "name": "Julio de Lima",
  "email": "julio@compras.com",
  "password": "123456"
}
```

**2) JSON Schema esperado (status 409)**

```json
{
  "type": "object",
  "properties": {
    "error": {
      "type": "string"
    },
    "details": {
      "type": "array",
      "items": {
        "type": "string"
      }
    },
    "requestId": {
      "type": "string"
    }
  }
}
```

**3) JSON recebido no corpo da resposta**

```json
{
  "error": "Email já cadastrado",
  "requestId": "f1f506fa-c02a-4019-b16d-55303159c663"
}
```

**4) Possíveis erros identificados**

- ⚠️ propriedade documentada "details" ausente na resposta (permitido pelo schema, pois não é obrigatório)

### CT05 — `POST /users/login` → 200 (Login com credenciais válidas)

**Resultado:** ✅ Conforme — status recebido 200, `Content-Type: application/json; charset=utf-8`

**1) Requisição enviada**

```http
POST http://localhost:3000/users/login
Content-Type: application/json

{
  "email": "julio@compras.com",
  "password": "123456"
}
```

**2) JSON Schema esperado (status 200)**

```json
{
  "type": "object",
  "properties": {
    "token": {
      "type": "string"
    },
    "tokenType": {
      "type": "string"
    },
    "expiresIn": {
      "type": "string"
    },
    "user": {
      "type": "object",
      "properties": {
        "id": {
          "type": "integer"
        },
        "name": {
          "type": "string"
        },
        "email": {
          "type": "string"
        },
        "createdAt": {
          "type": "string",
          "format": "date-time"
        }
      }
    }
  }
}
```

**3) JSON recebido no corpo da resposta**

```json
{
  "token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJzdWIiOjEsImVtYWlsIjoianVsaW9AY29tcHJhcy5jb20iLCJuYW1lIjoiSnVsaW8gZGUgTGltYSIsImlhdCI6MTc5NjI1ODIyNiwiZXhwIjoxNzk2MjYxODI2fQ.D9UhlfQbQcHxUqzy-t15zpXohABGvMCnQ_FxTNeGeAM",
  "tokenType": "Bearer",
  "expiresIn": "1h",
  "user": {
    "id": 1,
    "name": "Julio de Lima",
    "email": "julio@compras.com",
    "createdAt": "2026-12-03T00:36:21.864Z"
  }
}
```

**4) Possíveis erros identificados**

Nenhum.

### CT06 — `POST /users/login` → 400 (Login sem campos obrigatórios)

**Resultado:** ✅ Conforme — status recebido 400, `Content-Type: application/json; charset=utf-8`

**1) Requisição enviada**

```http
POST http://localhost:3000/users/login
Content-Type: application/json

{}
```

**2) JSON Schema esperado (status 400)**

```json
{
  "type": "object",
  "properties": {
    "error": {
      "type": "string"
    },
    "details": {
      "type": "array",
      "items": {
        "type": "string"
      }
    },
    "requestId": {
      "type": "string"
    }
  }
}
```

**3) JSON recebido no corpo da resposta**

```json
{
  "error": "Dados inválidos",
  "requestId": "55351eb4-7d76-45c9-b83b-04ea1d91e9e0",
  "details": [
    "email é obrigatório",
    "password é obrigatório"
  ]
}
```

**4) Possíveis erros identificados**

Nenhum.

### CT07 — `POST /users/login` → 401 (Login com senha incorreta)

**Resultado:** ✅ Conforme — status recebido 401, `Content-Type: application/json; charset=utf-8`

**1) Requisição enviada**

```http
POST http://localhost:3000/users/login
Content-Type: application/json

{
  "email": "julio@compras.com",
  "password": "senhaerrada"
}
```

**2) JSON Schema esperado (status 401)**

```json
{
  "type": "object",
  "properties": {
    "error": {
      "type": "string"
    },
    "details": {
      "type": "array",
      "items": {
        "type": "string"
      }
    },
    "requestId": {
      "type": "string"
    }
  }
}
```

**3) JSON recebido no corpo da resposta**

```json
{
  "error": "Email ou senha inválidos",
  "requestId": "9d9cc735-e9c6-4e5f-ba63-bf7914fe059b"
}
```

**4) Possíveis erros identificados**

- ⚠️ propriedade documentada "details" ausente na resposta (permitido pelo schema, pois não é obrigatório)

### CT08 — `GET /users/me` → 200 (Usuário autenticado)

**Resultado:** ✅ Conforme — status recebido 200, `Content-Type: application/json; charset=utf-8`

**1) Requisição enviada**

```http
GET http://localhost:3000/users/me
Authorization: Bearer <token JWT>
```

**2) JSON Schema esperado (status 200)**

```json
{
  "type": "object",
  "properties": {
    "id": {
      "type": "integer"
    },
    "name": {
      "type": "string"
    },
    "email": {
      "type": "string"
    },
    "createdAt": {
      "type": "string",
      "format": "date-time"
    }
  }
}
```

**3) JSON recebido no corpo da resposta**

```json
{
  "id": 1,
  "name": "Julio de Lima",
  "email": "julio@compras.com",
  "createdAt": "2026-12-03T00:36:21.864Z"
}
```

**4) Possíveis erros identificados**

Nenhum.

### CT09 — `GET /users/me` → 401 (Sem token)

**Resultado:** ✅ Conforme — status recebido 401, `Content-Type: application/json; charset=utf-8`

**1) Requisição enviada**

```http
GET http://localhost:3000/users/me
```

**2) JSON Schema esperado (status 401)**

```json
{
  "type": "object",
  "properties": {
    "error": {
      "type": "string"
    },
    "details": {
      "type": "array",
      "items": {
        "type": "string"
      }
    },
    "requestId": {
      "type": "string"
    }
  }
}
```

**3) JSON recebido no corpo da resposta**

```json
{
  "error": "Token de autenticação não informado",
  "requestId": "2e1ae1c3-b66f-4c2a-9ed9-4687e89423f8"
}
```

**4) Possíveis erros identificados**

- ⚠️ propriedade documentada "details" ausente na resposta (permitido pelo schema, pois não é obrigatório)

### CT10 — `GET /products` → 200 (Lista de produtos)

**Resultado:** ✅ Conforme — status recebido 200, `Content-Type: application/json; charset=utf-8`

**1) Requisição enviada**

```http
GET http://localhost:3000/products
Authorization: Bearer <token JWT>
```

**2) JSON Schema esperado (status 200)**

```json
{
  "type": "array",
  "items": {
    "type": "object",
    "properties": {
      "id": {
        "type": "integer"
      },
      "name": {
        "type": "string"
      },
      "description": {
        "type": "string"
      },
      "price": {
        "type": "number"
      },
      "stock": {
        "type": "integer"
      },
      "createdAt": {
        "type": "string",
        "format": "date-time"
      }
    }
  }
}
```

**3) JSON recebido no corpo da resposta**

```json
[
  {
    "id": 1,
    "name": "Arroz Integral 1kg",
    "description": "Pacote de arroz integral tipo 1",
    "price": 8.99,
    "stock": 98,
    "createdAt": "2026-12-03T00:36:22.010Z"
  },
  {
    "id": 2,
    "name": "Feijão Carioca 1kg",
    "description": "Pacote de feijão carioca tipo 1",
    "price": 7.49,
    "stock": 77,
    "createdAt": "2026-12-03T00:36:22.013Z"
  },
  {
    "id": 3,
    "name": "Café Torrado 500g",
    "description": "Café torrado e moído tradicional",
    "price": 18.9,
    "stock": 49,
    "createdAt": "2026-12-03T00:36:22.013Z"
  },
  {
    "id": 4,
    "name": "Leite Integral 1L",
    "description": "Caixa de leite integral UHT",
    "price": 5.29,
    "stock": 114,
    "createdAt": "2026-12-03T00:36:22.013Z"
  },
  {
    "id": 5,
    "name": "Azeite Extra Virgem 500ml",
    "description": "Azeite de oliva extra virgem",
    "price": 32.5,
    "stock": 29,
    "createdAt": "2026-12-03T00:36:22.013Z"
  },
  {
    "id": 6,
    "name": "Detergente 500ml",
    "description": "Detergente líquido neutro",
    "price": 2.79,
    "stock": 198,
    "createdAt": "2026-12-03T00:36:22.013Z"
  },
  {
    "id": 7,
    "name": "Chocolate 90g",
    "description": "Barra de chocolate ao leite",
    "price": 6.99,
    "stock": 0,
    "createdAt": "2026-12-03T00:36:22.014Z"
  }
]
```

**4) Possíveis erros identificados**

Nenhum.

### CT11 — `GET /products` → 401 (Sem token)

**Resultado:** ✅ Conforme — status recebido 401, `Content-Type: application/json; charset=utf-8`

**1) Requisição enviada**

```http
GET http://localhost:3000/products
```

**2) JSON Schema esperado (status 401)**

```json
{
  "type": "object",
  "properties": {
    "error": {
      "type": "string"
    },
    "details": {
      "type": "array",
      "items": {
        "type": "string"
      }
    },
    "requestId": {
      "type": "string"
    }
  }
}
```

**3) JSON recebido no corpo da resposta**

```json
{
  "error": "Token de autenticação não informado",
  "requestId": "5a78f347-aeb3-4fbb-9d28-61cf2928317a"
}
```

**4) Possíveis erros identificados**

- ⚠️ propriedade documentada "details" ausente na resposta (permitido pelo schema, pois não é obrigatório)

### CT12 — `GET /products/{id}` → 200 (Produto existente (id 1))

**Resultado:** ✅ Conforme — status recebido 200, `Content-Type: application/json; charset=utf-8`

**1) Requisição enviada**

```http
GET http://localhost:3000/products/1
Authorization: Bearer <token JWT>
```

**2) JSON Schema esperado (status 200)**

```json
{
  "type": "object",
  "properties": {
    "id": {
      "type": "integer"
    },
    "name": {
      "type": "string"
    },
    "description": {
      "type": "string"
    },
    "price": {
      "type": "number"
    },
    "stock": {
      "type": "integer"
    },
    "createdAt": {
      "type": "string",
      "format": "date-time"
    }
  }
}
```

**3) JSON recebido no corpo da resposta**

```json
{
  "id": 1,
  "name": "Arroz Integral 1kg",
  "description": "Pacote de arroz integral tipo 1",
  "price": 8.99,
  "stock": 98,
  "createdAt": "2026-12-03T00:36:22.010Z"
}
```

**4) Possíveis erros identificados**

Nenhum.

### CT13 — `GET /products/{id}` → 400 (Id inválido (abc))

**Resultado:** ✅ Conforme — status recebido 400, `Content-Type: application/json; charset=utf-8`

**1) Requisição enviada**

```http
GET http://localhost:3000/products/abc
Authorization: Bearer <token JWT>
```

**2) JSON Schema esperado (status 400)**

```json
{
  "type": "object",
  "properties": {
    "error": {
      "type": "string"
    },
    "details": {
      "type": "array",
      "items": {
        "type": "string"
      }
    },
    "requestId": {
      "type": "string"
    }
  }
}
```

**3) JSON recebido no corpo da resposta**

```json
{
  "error": "Id do produto deve ser um inteiro positivo",
  "requestId": "533be394-b18c-403f-ae1c-ede720b90403"
}
```

**4) Possíveis erros identificados**

- ⚠️ propriedade documentada "details" ausente na resposta (permitido pelo schema, pois não é obrigatório)

### CT14 — `GET /products/{id}` → 401 (Sem token)

**Resultado:** ✅ Conforme — status recebido 401, `Content-Type: application/json; charset=utf-8`

**1) Requisição enviada**

```http
GET http://localhost:3000/products/1
```

**2) JSON Schema esperado (status 401)**

```json
{
  "type": "object",
  "properties": {
    "error": {
      "type": "string"
    },
    "details": {
      "type": "array",
      "items": {
        "type": "string"
      }
    },
    "requestId": {
      "type": "string"
    }
  }
}
```

**3) JSON recebido no corpo da resposta**

```json
{
  "error": "Token de autenticação não informado",
  "requestId": "089a9c2e-e477-42cc-8fac-9f3c4c95b9dd"
}
```

**4) Possíveis erros identificados**

- ⚠️ propriedade documentada "details" ausente na resposta (permitido pelo schema, pois não é obrigatório)

### CT15 — `GET /products/{id}` → 404 (Produto inexistente (id 999))

**Resultado:** ✅ Conforme — status recebido 404, `Content-Type: application/json; charset=utf-8`

**1) Requisição enviada**

```http
GET http://localhost:3000/products/999
Authorization: Bearer <token JWT>
```

**2) JSON Schema esperado (status 404)**

```json
{
  "type": "object",
  "properties": {
    "error": {
      "type": "string"
    },
    "details": {
      "type": "array",
      "items": {
        "type": "string"
      }
    },
    "requestId": {
      "type": "string"
    }
  }
}
```

**3) JSON recebido no corpo da resposta**

```json
{
  "error": "Produto não encontrado",
  "requestId": "7e785e36-9874-438d-8112-1e58028025c6"
}
```

**4) Possíveis erros identificados**

- ⚠️ propriedade documentada "details" ausente na resposta (permitido pelo schema, pois não é obrigatório)

### CT16 — `POST /purchases` → 201 (Compra válida)

**Resultado:** ✅ Conforme — status recebido 201, `Content-Type: application/json; charset=utf-8`

**1) Requisição enviada**

```http
POST http://localhost:3000/purchases
Authorization: Bearer <token JWT>
Content-Type: application/json

{
  "items": [
    {
      "productId": 1,
      "quantity": 1
    },
    {
      "productId": 3,
      "quantity": 1
    }
  ],
  "paymentMethod": "PIX"
}
```

**2) JSON Schema esperado (status 201)**

```json
{
  "type": "object",
  "properties": {
    "id": {
      "type": "integer"
    },
    "userId": {
      "type": "integer"
    },
    "items": {
      "type": "array",
      "items": {
        "type": "object",
        "properties": {
          "productId": {
            "type": "integer"
          },
          "productName": {
            "type": "string"
          },
          "unitPrice": {
            "type": "number"
          },
          "quantity": {
            "type": "integer"
          },
          "subtotal": {
            "type": "number"
          }
        }
      }
    },
    "total": {
      "type": "number"
    },
    "paymentMethod": {
      "type": "string",
      "enum": [
        "PIX",
        "CREDIT_CARD",
        "BOLETO"
      ]
    },
    "status": {
      "type": "string"
    },
    "createdAt": {
      "type": "string",
      "format": "date-time"
    }
  }
}
```

**3) JSON recebido no corpo da resposta**

```json
{
  "id": 4,
  "userId": 1,
  "items": [
    {
      "productId": 1,
      "productName": "Arroz Integral 1kg",
      "unitPrice": 8.99,
      "quantity": 1,
      "subtotal": 8.99
    },
    {
      "productId": 3,
      "productName": "Café Torrado 500g",
      "unitPrice": 18.9,
      "quantity": 1,
      "subtotal": 18.9
    }
  ],
  "total": 27.89,
  "paymentMethod": "PIX",
  "status": "CONFIRMED",
  "createdAt": "2026-12-03T00:37:06.805Z"
}
```

**4) Possíveis erros identificados**

Nenhum.

### CT17 — `POST /purchases` → 400 (Compra com dados inválidos)

**Resultado:** ✅ Conforme — status recebido 400, `Content-Type: application/json; charset=utf-8`

**1) Requisição enviada**

```http
POST http://localhost:3000/purchases
Authorization: Bearer <token JWT>
Content-Type: application/json

{
  "items": [],
  "paymentMethod": "DINHEIRO"
}
```

**2) JSON Schema esperado (status 400)**

```json
{
  "type": "object",
  "properties": {
    "error": {
      "type": "string"
    },
    "details": {
      "type": "array",
      "items": {
        "type": "string"
      }
    },
    "requestId": {
      "type": "string"
    }
  }
}
```

**3) JSON recebido no corpo da resposta**

```json
{
  "error": "Dados inválidos",
  "requestId": "b56bfacb-a77e-477f-aea3-4693af41e84f",
  "details": [
    "items é obrigatório e deve conter ao menos um produto",
    "paymentMethod deve ser um dos valores: PIX, CREDIT_CARD, BOLETO"
  ]
}
```

**4) Possíveis erros identificados**

Nenhum.

### CT18 — `POST /purchases` → 401 (Sem token)

**Resultado:** ✅ Conforme — status recebido 401, `Content-Type: application/json; charset=utf-8`

**1) Requisição enviada**

```http
POST http://localhost:3000/purchases
Content-Type: application/json

{
  "items": [
    {
      "productId": 1,
      "quantity": 1
    }
  ],
  "paymentMethod": "PIX"
}
```

**2) JSON Schema esperado (status 401)**

```json
{
  "type": "object",
  "properties": {
    "error": {
      "type": "string"
    },
    "details": {
      "type": "array",
      "items": {
        "type": "string"
      }
    },
    "requestId": {
      "type": "string"
    }
  }
}
```

**3) JSON recebido no corpo da resposta**

```json
{
  "error": "Token de autenticação não informado",
  "requestId": "145d7b20-070d-4855-8c40-b89a0ef9314e"
}
```

**4) Possíveis erros identificados**

- ⚠️ propriedade documentada "details" ausente na resposta (permitido pelo schema, pois não é obrigatório)

### CT19 — `POST /purchases` → 404 (Produto inexistente)

**Resultado:** ✅ Conforme — status recebido 404, `Content-Type: application/json; charset=utf-8`

**1) Requisição enviada**

```http
POST http://localhost:3000/purchases
Authorization: Bearer <token JWT>
Content-Type: application/json

{
  "items": [
    {
      "productId": 999,
      "quantity": 1
    }
  ],
  "paymentMethod": "PIX"
}
```

**2) JSON Schema esperado (status 404)**

```json
{
  "type": "object",
  "properties": {
    "error": {
      "type": "string"
    },
    "details": {
      "type": "array",
      "items": {
        "type": "string"
      }
    },
    "requestId": {
      "type": "string"
    }
  }
}
```

**3) JSON recebido no corpo da resposta**

```json
{
  "error": "Produto 999 não encontrado",
  "requestId": "960e4168-e8f4-4a30-bac0-db023b0728b2"
}
```

**4) Possíveis erros identificados**

- ⚠️ propriedade documentada "details" ausente na resposta (permitido pelo schema, pois não é obrigatório)

### CT20 — `POST /purchases` → 422 (Estoque insuficiente (produto 7))

**Resultado:** ✅ Conforme — status recebido 422, `Content-Type: application/json; charset=utf-8`

**1) Requisição enviada**

```http
POST http://localhost:3000/purchases
Authorization: Bearer <token JWT>
Content-Type: application/json

{
  "items": [
    {
      "productId": 7,
      "quantity": 1
    }
  ],
  "paymentMethod": "PIX"
}
```

**2) JSON Schema esperado (status 422)**

```json
{
  "type": "object",
  "properties": {
    "error": {
      "type": "string"
    },
    "details": {
      "type": "array",
      "items": {
        "type": "string"
      }
    },
    "requestId": {
      "type": "string"
    }
  }
}
```

**3) JSON recebido no corpo da resposta**

```json
{
  "error": "Estoque insuficiente para o produto \"Chocolate 90g\" (disponível: 0, solicitado: 1)",
  "requestId": "0f125794-fdef-48ff-b635-2931f8630b87"
}
```

**4) Possíveis erros identificados**

- ⚠️ propriedade documentada "details" ausente na resposta (permitido pelo schema, pois não é obrigatório)

### CT21 — `GET /purchases` → 200 (Compras do usuário (Julio))

**Resultado:** ✅ Conforme — status recebido 200, `Content-Type: application/json; charset=utf-8`

**1) Requisição enviada**

```http
GET http://localhost:3000/purchases
Authorization: Bearer <token JWT>
```

**2) JSON Schema esperado (status 200)**

```json
{
  "type": "array",
  "items": {
    "type": "object",
    "properties": {
      "id": {
        "type": "integer"
      },
      "userId": {
        "type": "integer"
      },
      "items": {
        "type": "array",
        "items": {
          "type": "object",
          "properties": {
            "productId": {
              "type": "integer"
            },
            "productName": {
              "type": "string"
            },
            "unitPrice": {
              "type": "number"
            },
            "quantity": {
              "type": "integer"
            },
            "subtotal": {
              "type": "number"
            }
          }
        }
      },
      "total": {
        "type": "number"
      },
      "paymentMethod": {
        "type": "string",
        "enum": [
          "PIX",
          "CREDIT_CARD",
          "BOLETO"
        ]
      },
      "status": {
        "type": "string"
      },
      "createdAt": {
        "type": "string",
        "format": "date-time"
      }
    }
  }
}
```

**3) JSON recebido no corpo da resposta**

```json
[
  {
    "id": 1,
    "userId": 1,
    "items": [
      {
        "productId": 1,
        "productName": "Arroz Integral 1kg",
        "unitPrice": 8.99,
        "quantity": 2,
        "subtotal": 17.98
      },
      {
        "productId": 3,
        "productName": "Café Torrado 500g",
        "unitPrice": 18.9,
        "quantity": 1,
        "subtotal": 18.9
      }
    ],
    "total": 36.88,
    "paymentMethod": "PIX",
    "status": "CONFIRMED",
    "createdAt": "2026-12-03T00:36:22.014Z"
  },
  {
    "id": 2,
    "userId": 1,
    "items": [
      {
        "productId": 5,
        "productName": "Azeite Extra Virgem 500ml",
        "unitPrice": 32.5,
        "quantity": 1,
        "subtotal": 32.5
      }
    ],
    "total": 32.5,
    "paymentMethod": "CREDIT_CARD",
    "status": "CONFIRMED",
    "createdAt": "2026-12-03T00:36:22.014Z"
  },
  {
    "id": 4,
    "userId": 1,
    "items": [
      {
        "productId": 1,
        "productName": "Arroz Integral 1kg",
        "unitPrice": 8.99,
        "quantity": 1,
        "subtotal": 8.99
      },
      {
        "productId": 3,
        "productName": "Café Torrado 500g",
        "unitPrice": 18.9,
        "quantity": 1,
        "subtotal": 18.9
      }
    ],
    "total": 27.89,
    "paymentMethod": "PIX",
    "status": "CONFIRMED",
    "createdAt": "2026-12-03T00:37:06.805Z"
  }
]
```

**4) Possíveis erros identificados**

Nenhum.

### CT22 — `GET /purchases` → 401 (Sem token)

**Resultado:** ✅ Conforme — status recebido 401, `Content-Type: application/json; charset=utf-8`

**1) Requisição enviada**

```http
GET http://localhost:3000/purchases
```

**2) JSON Schema esperado (status 401)**

```json
{
  "type": "object",
  "properties": {
    "error": {
      "type": "string"
    },
    "details": {
      "type": "array",
      "items": {
        "type": "string"
      }
    },
    "requestId": {
      "type": "string"
    }
  }
}
```

**3) JSON recebido no corpo da resposta**

```json
{
  "error": "Token de autenticação não informado",
  "requestId": "65e9f179-1bf9-430a-9c06-7fe57f14a72d"
}
```

**4) Possíveis erros identificados**

- ⚠️ propriedade documentada "details" ausente na resposta (permitido pelo schema, pois não é obrigatório)

### CT23 — `GET /purchases/{id}` → 200 (Compra do próprio usuário (id 1))

**Resultado:** ✅ Conforme — status recebido 200, `Content-Type: application/json; charset=utf-8`

**1) Requisição enviada**

```http
GET http://localhost:3000/purchases/1
Authorization: Bearer <token JWT>
```

**2) JSON Schema esperado (status 200)**

```json
{
  "type": "object",
  "properties": {
    "id": {
      "type": "integer"
    },
    "userId": {
      "type": "integer"
    },
    "items": {
      "type": "array",
      "items": {
        "type": "object",
        "properties": {
          "productId": {
            "type": "integer"
          },
          "productName": {
            "type": "string"
          },
          "unitPrice": {
            "type": "number"
          },
          "quantity": {
            "type": "integer"
          },
          "subtotal": {
            "type": "number"
          }
        }
      }
    },
    "total": {
      "type": "number"
    },
    "paymentMethod": {
      "type": "string",
      "enum": [
        "PIX",
        "CREDIT_CARD",
        "BOLETO"
      ]
    },
    "status": {
      "type": "string"
    },
    "createdAt": {
      "type": "string",
      "format": "date-time"
    }
  }
}
```

**3) JSON recebido no corpo da resposta**

```json
{
  "id": 1,
  "userId": 1,
  "items": [
    {
      "productId": 1,
      "productName": "Arroz Integral 1kg",
      "unitPrice": 8.99,
      "quantity": 2,
      "subtotal": 17.98
    },
    {
      "productId": 3,
      "productName": "Café Torrado 500g",
      "unitPrice": 18.9,
      "quantity": 1,
      "subtotal": 18.9
    }
  ],
  "total": 36.88,
  "paymentMethod": "PIX",
  "status": "CONFIRMED",
  "createdAt": "2026-12-03T00:36:22.014Z"
}
```

**4) Possíveis erros identificados**

Nenhum.

### CT24 — `GET /purchases/{id}` → 400 (Id inválido (abc))

**Resultado:** ✅ Conforme — status recebido 400, `Content-Type: application/json; charset=utf-8`

**1) Requisição enviada**

```http
GET http://localhost:3000/purchases/abc
Authorization: Bearer <token JWT>
```

**2) JSON Schema esperado (status 400)**

```json
{
  "type": "object",
  "properties": {
    "error": {
      "type": "string"
    },
    "details": {
      "type": "array",
      "items": {
        "type": "string"
      }
    },
    "requestId": {
      "type": "string"
    }
  }
}
```

**3) JSON recebido no corpo da resposta**

```json
{
  "error": "Id da compra deve ser um inteiro positivo",
  "requestId": "87f418ed-343d-4fec-97a7-9d1989798ddc"
}
```

**4) Possíveis erros identificados**

- ⚠️ propriedade documentada "details" ausente na resposta (permitido pelo schema, pois não é obrigatório)

### CT25 — `GET /purchases/{id}` → 401 (Sem token)

**Resultado:** ✅ Conforme — status recebido 401, `Content-Type: application/json; charset=utf-8`

**1) Requisição enviada**

```http
GET http://localhost:3000/purchases/1
```

**2) JSON Schema esperado (status 401)**

```json
{
  "type": "object",
  "properties": {
    "error": {
      "type": "string"
    },
    "details": {
      "type": "array",
      "items": {
        "type": "string"
      }
    },
    "requestId": {
      "type": "string"
    }
  }
}
```

**3) JSON recebido no corpo da resposta**

```json
{
  "error": "Token de autenticação não informado",
  "requestId": "bd8a78da-f533-4c91-8be5-7c6bac26354f"
}
```

**4) Possíveis erros identificados**

- ⚠️ propriedade documentada "details" ausente na resposta (permitido pelo schema, pois não é obrigatório)

### CT26 — `GET /purchases/{id}` → 404 (Compra inexistente (id 999))

**Resultado:** ✅ Conforme — status recebido 404, `Content-Type: application/json; charset=utf-8`

**1) Requisição enviada**

```http
GET http://localhost:3000/purchases/999
Authorization: Bearer <token JWT>
```

**2) JSON Schema esperado (status 404)**

```json
{
  "type": "object",
  "properties": {
    "error": {
      "type": "string"
    },
    "details": {
      "type": "array",
      "items": {
        "type": "string"
      }
    },
    "requestId": {
      "type": "string"
    }
  }
}
```

**3) JSON recebido no corpo da resposta**

```json
{
  "error": "Compra não encontrada",
  "requestId": "104da9b0-0320-460c-9738-678d3d46f845"
}
```

**4) Possíveis erros identificados**

- ⚠️ propriedade documentada "details" ausente na resposta (permitido pelo schema, pois não é obrigatório)

### CT27 — `GET /health` → 503 (API com problemas)

**Resultado:** ⚠️ Não executado

**1) Requisição que seria enviada**

```http
GET http://localhost:3000/health
```

**2) JSON Schema esperado:** `Health` (o mesmo do CT01).

**3) JSON recebido:** não se aplica.

**4) Possíveis erros identificados:** o cenário depende de o banco em memória ficar indisponível, o que não pode ser provocado sem alterar a aplicação. Fica pendente de verificação.
