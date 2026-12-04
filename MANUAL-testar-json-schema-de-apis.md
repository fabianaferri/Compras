# Manual de Uso — `/testar-json-schema-de-apis`

## Nome

**testar-json-schema-de-apis**, um skill de nível de usuário do Claude Code, instalado em `~/.claude/skills/testar-json-schema-de-apis/`. Por estar no nível de usuário, fica disponível em qualquer projeto.

## Objetivo

Testar uma API REST para avaliar se as respostas das suas operações estão em conformidade com o JSON Schema proposto no Swagger/OpenAPI.

- **Operação** é a combinação de verbo + endpoint (ex.: `POST /purchases`).
- **JSON Schema** é o modelo do JSON que a API devolve como corpo da resposta.
- Cada status code documentado de uma operação gera uma verificação própria. Uma operação com 3 status documentados gera 3 casos de teste.

O skill executa **somente** a verificação de schema e não aplica outras técnicas de teste. Ele registra todos os testes e gera, ao final, um relatório com:
1. a requisição enviada;
2. o JSON Schema esperado;
3. o JSON que veio no corpo da resposta;
4. os possíveis erros identificados.

## Modo de uso

Com a API em execução, abra o Claude Code na pasta do projeto e digite:

```
/testar-json-schema-de-apis --argumento="valor" --argumento2="valor"
```

Exemplo completo:

```
/testar-json-schema-de-apis --funcionalidade="Compra" --swagger="src/docs/swagger.json" --url="http://localhost:3000" --dados-banco="Produtos e Usuários" --dados-teste="README.md" --tipo-relatorio="HTML" --relatorio="relatorios/relatorio.html"
```

Sem argumentos, ou com só alguns deles, o skill abre uma sessão interativa e pergunta pelo que faltou:

```
/testar-json-schema-de-apis
```

```
/testar-json-schema-de-apis --funcionalidade="Pedidos"
```

O skill também é acionado sem a barra quando você pede algo como "valide as respostas da API contra o Swagger".

### Sessão interativa

Quando um ou mais argumentos não são informados, o skill pergunta **apenas** por eles:

1. **Procura sugestões no projeto**: arquivos `swagger.json` / `openapi.json`, a URL do servidor no Swagger, no `.env` ou no README, as tags do Swagger, as seções de dados de teste do README e os arquivos de seed.
2. **Faz as perguntas em caixas de seleção.** Cada argumento vira uma pergunta com até 4 sugestões. A mais provável vem primeiro, marcada como "(Recomendado)", e há sempre a opção **Other** para digitar outro valor. São no máximo 4 perguntas por vez, em até duas rodadas:
   - Rodada 1: Swagger, URL do servidor, funcionalidade primária, arquivo de dados de teste.
   - Rodada 2: dados contidos no banco, tipo de relatório, caminho do relatório.

   As sugestões da segunda rodada usam as respostas da primeira (ex.: as entidades do banco vêm do arquivo de dados de teste escolhido).
3. **Valida as respostas.** Se o Swagger ou o arquivo de dados de teste não existir, explica o problema e pergunta de novo só por aquele argumento. O mesmo vale para um caminho inválido passado no comando.
4. **Mostra um resumo** com os valores finais dos sete argumentos e o comando completo equivalente, para você reaproveitar na próxima vez sem passar pelas perguntas.
5. **Segue direto para os testes**, sem pedir outra confirmação.

Se todos os argumentos forem informados no comando, não há perguntas: os testes começam direto.

### O que acontece em cada execução

1. Lê os argumentos, pergunta pelos que faltarem e localiza o Swagger e o arquivo de dados de teste.
2. Lista todas as operações × status codes documentados.
3. Confere se a API responde na URL informada. Se ela não responder, pergunta antes de subir o servidor.
4. Monta um caso de teste por operação × status, usando os dados que já existem no banco. Status que não podem ser provocados sem alterar a aplicação (ex.: 500, 503) entram como **não executados**, com o motivo.
5. Executa as requisições e valida cada corpo de resposta contra o schema (tipos, campos obrigatórios, enum, formatos, limites, itens de arrays, `$ref`, `allOf`/`oneOf`/`anyOf`), além do status e do Content-Type.
6. Analisa os resultados e o próprio contrato (ex.: schemas sem `required`).
7. Gera o relatório no formato e no caminho pedidos e resume o resultado na conversa.

## Argumentos esperados

Todos são opcionais no comando. Os que não forem informados são perguntados na sessão interativa, já com sugestões encontradas no projeto.

| Argumento | Descrição | Exemplo | Sugestões oferecidas na pergunta |
|---|---|---|---|
| `--funcionalidade` | Funcionalidade primária da API testada | `"Compra"` | Título e tags do Swagger |
| `--swagger` | Caminho do arquivo Swagger/OpenAPI (JSON) | `"src/docs/swagger.json"` | Arquivos `swagger.json` / `openapi.json` encontrados no projeto |
| `--url` | URL base do servidor | `"http://localhost:3000"` | `servers[].url` do Swagger, porta do `.env` ou do README, `http://localhost:3000` |
| `--dados-banco` | Dados que já existem no banco de dados | `"Produtos e Usuários"` | Entidades citadas no arquivo de dados de teste |
| `--dados-teste` | Arquivo com os dados de teste (credenciais, ids etc.) | `"README.md"` | README com seção de dados de teste, arquivos de seed ou fixtures |
| `--tipo-relatorio` | Formato do relatório: `HTML`, `Markdown` ou `JSON` | `"HTML"` | `HTML` (recomendado), `Markdown`, `JSON` |
| `--relatorio` | Caminho do arquivo do relatório | `"relatorios/relatorio.html"` | `relatorios/relatorio-json-schema.<ext>` e pastas de relatório já existentes |

Observações:
- Use aspas duplas nos valores, principalmente quando houver espaços.
- Caminhos relativos partem da pasta do projeto aberto.
- Se um caminho informado no comando não existir, o skill pergunta por ele de novo na sessão interativa.
- Se a extensão de `--relatorio` não combinar com `--tipo-relatorio`, vale o tipo.

## Saída esperada

### Na conversa
Um resumo curto com:
- quantos casos foram executados e quantos estão conformes;
- quantos não foram executados, e por quê;
- os principais possíveis erros;
- os efeitos colaterais dos testes (ex.: usuário criado, estoque baixado);
- o link para o relatório.

### No arquivo de relatório

| Seção | Conteúdo |
|---|---|
| Resumo | Conclusão, API, especificação, data, e totais de conformes, não conformes, com aviso e não executados |
| Cobertura | Matriz operação × status code com o resultado de cada caso |
| Possíveis erros identificados | Achados agrupados por causa, citando os casos afetados |
| Análise do contrato | Schemas que enfraquecem a validação (sem `required`, sem `additionalProperties: false`, respostas sem schema) |
| Casos de teste | Para cada caso: 1) requisição enviada, 2) JSON Schema esperado, 3) JSON recebido, 4) possíveis erros |

Classificação de cada caso:
- **Conforme**: o corpo atende ao schema.
- **Conforme, com aviso**: o corpo atende ao schema, mas há uma divergência que o schema permite (ex.: campo documentado que não veio, sem ser obrigatório).
- **Não conforme**: violação de tipo, enum, formato, campo obrigatório, status diferente do esperado ou não documentado, Content-Type errado ou corpo que não é JSON.
- **Não executado**: o status não pôde ser provocado sem alterar a aplicação.

Formatos disponíveis:
- **HTML**: página única que funciona offline, com matriz clicável, filtros (não conformes, com aviso, sem aviso) e botão Copiar em cada bloco.
- **Markdown**: o mesmo conteúdo em `.md`, bom para versionar no repositório.
- **JSON**: os dados brutos, para integrar com outras ferramentas.

Tokens e senhas aparecem mascarados no relatório.

## Requisitos

- Claude Code.
- Node.js 18 ou superior (os scripts não têm dependências).
- A API em execução e acessível na URL informada.
- Swagger/OpenAPI em JSON (OpenAPI 3.x ou Swagger 2.0).

## Estrutura do skill

```
~/.claude/skills/testar-json-schema-de-apis/
├── SKILL.md                   # instruções que o Claude segue
├── MANUAL.md                  # este manual
├── scripts/
│   ├── executar-testes.js     # executa os casos e valida os schemas
│   └── gerar-relatorio.js     # gera o relatório HTML, Markdown ou JSON
├── assets/
│   └── relatorio.html         # modelo do relatório HTML
└── references/
    └── formato-casos.md       # formato dos casos de teste e dos resultados
```

## Limitações

- Swagger em YAML: o Claude precisa convertê-lo para JSON antes de executar o script.
- `$ref` para arquivos externos não é suportado.
- Os testes criam e alteram dados reais na API (cadastros, compras, estoque). Use um ambiente local ou de teste, nunca de produção.
