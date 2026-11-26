# API REST — Projeto Final

API REST que integra tudo o que foi construido ao longo do semestre: CRUD completo, tratamento
global de excecoes com erros padronizados, paginacao com filtros e metadados, autenticacao com
JWT, controle de acesso por perfil (RBAC) e documentacao interativa em OpenAPI/Swagger.

> Atividade — Desenvolvimento de APIs e Backend, Semana 8 (Projeto Final: Conclusao, Testes e Apresentacao).

**Deploy:** _a preencher com a URL publica apos o deploy_ — ver [Parte 3](#parte-3--deploy-e-apresentacao).
Depois do deploy, a documentacao fica em `<URL>/api-docs`.

## O que esta integrado

| Semana | Tema | Onde esta neste projeto |
|---|---|---|
| 5 | Validacao e tratamento global de excecoes | `middlewares/validate.js`, `middlewares/errorHandler.js`, `errors/` |
| 6 | Paginacao, filtros, ordenacao e metadados | `services/paginacao.js`, `schemas/produto.query.schema.js` |
| 7 | Hash de senha, JWT, RBAC e Swagger | `services/auth.service.js`, `middlewares/autenticar.js`, `middlewares/autorizar.js`, `docs/openapi.js` |
| 8 | CRUD integrado, testes, evidencias e deploy | `repositories/produtoRepository.js`, `tests/`, `docs/`, `Dockerfile`, `render.yaml` |

## Stack

| Item | Escolha |
|---|---|
| Runtime | Node.js 20+ (ES Modules) |
| Framework | Express |
| Validacao | Zod |
| Hash de senha | bcryptjs |
| Token | jsonwebtoken (HS256) |
| Documentacao | swagger-ui-express + OpenAPI 3.0.3 |
| Log | Winston |
| Testes | `node:test` nativo (34 testes) |

## Como rodar localmente

```bash
npm install
cp .env.example .env        # no Windows: copy .env.example .env
npm start                   # http://localhost:3000

npm test                    # 34 testes
npm run evidencias          # regenera docs/EVIDENCIAS.md com respostas reais
npm run colecao             # regenera docs/colecao-postman.json
```

- Documentacao: **http://localhost:3000/api-docs**
- Contrato OpenAPI em JSON: **http://localhost:3000/api-docs.json**
- Administrador inicial, criado na primeira subida a partir do `.env`: `admin@exemplo.com` / `admin12345`

## Endpoints

| Metodo | Rota | Acesso | Descricao |
|---|---|---|---|
| `GET` | `/health` | Publico | Disponibilidade (usado como health check no deploy) |
| `POST` | `/register` | Publico | Cria usuario (sempre perfil `comum`) |
| `POST` | `/login` | Publico | Valida credenciais e devolve o token JWT |
| `GET` | `/perfil` | **Token** | Dados do usuario autenticado |
| `GET` | `/produtos` | Publico | Lista paginada, com filtros e ordenacao |
| `GET` | `/produtos/:id` | Publico | Busca por id |
| `GET` | `/produtos/meta/opcoes` | Publico | Categorias, campos ordenaveis e limites |
| `POST` | `/produtos` | **Admin** | Cria produto |
| `PUT` | `/produtos/:id` | **Admin** | Atualiza produto (campos parciais) |
| `DELETE` | `/produtos/:id` | **Admin** | Remove produto |
| `GET` | `/usuarios` | **Admin** | Lista usuarios (sem hash de senha) |
| `DELETE` | `/usuarios/:id` | **Admin** | Remove usuario |
| `GET` | `/api-docs` | Publico | Swagger UI |

Leitura de produtos e publica; **escrita exige perfil admin**. Perfil comum recebe `403`.

## Estrutura

```
src/
├── app.js                          # Express, Swagger UI e ordem dos middlewares
├── server.js                       # bootstrap, admin inicial, shutdown
├── config/
│   ├── env.js                      # .env validado com Zod; falha rapido em producao
│   ├── logger.js                   # Winston (console + logs/error.log)
│   └── zodPtBr.js                  # mensagens de validacao em portugues
├── data/produtos.js                # 150 produtos deterministicos (semente fixa)
├── docs/openapi.js                 # CONTRATO OPENAPI 3.0 completo
├── errors/                         # AppError + 400/401/403/404/409 tipados
├── middlewares/
│   ├── autenticar.js               # valida o Bearer token (401)
│   ├── autorizar.js                # RBAC por perfil (403)
│   ├── validate.js                 # corpo, params e query com Zod
│   ├── asyncHandler.js
│   ├── notFoundHandler.js
│   └── errorHandler.js             # TRATAMENTO GLOBAL DE EXCECOES
├── schemas/                        # contratos de entrada (auth, produto, query)
├── services/
│   ├── auth.service.js             # hash, comparacao, assinatura do token
│   └── paginacao.js                # filtrar -> ordenar -> paginar -> meta
├── repositories/                   # "banco" em memoria (usuarios e produtos)
├── controllers/
└── routes/                         # arquivos de rotas

docs/
├── EVIDENCIAS.md                   # 22 requisicoes reais com status e resposta (gerado)
├── colecao-postman.json            # colecao de testes com asserts (gerado)
├── gerar-evidencias.mjs            # script que produz EVIDENCIAS.md
├── gerar-colecao.mjs               # script que produz a colecao
└── requests.http                   # mesmas requisicoes para VS Code / IntelliJ

Dockerfile  .dockerignore  render.yaml  Procfile   # deploy
```

## Parte 1 — Code review da integracao

### Funcionalidades das semanas anteriores, verificadas

- **CRUD** — `POST`, `GET`, `PUT` e `DELETE` em `/produtos`, com `PUT` parcial que preserva os
  campos nao enviados (ha teste para isso).
- **Tratamento global de excecoes** — todo erro sai no mesmo contrato JSON
  (`status`, `error`, `message`, `details`, `path`, `timestamp`), inclusive 404 de rota e JSON
  malformado. Nenhuma resposta expoe stack trace: um teste varre as respostas de erro procurando
  `stack`, caminho de arquivo, `node_modules`, `SELECT` e `TypeError`.
- **Paginacao e filtros** — `page`, `limit` (teto de 100), `sort` por whitelist, `order`,
  `categoria`, `ativo`, `search`, `minPrice`/`maxPrice`, com `meta` e links HATEOAS que preservam
  os filtros.
- **Autenticacao JWT e RBAC** — `401` para falta/invalidez/expiracao de token (com codigos
  distintos: `TOKEN_MISSING`, `TOKEN_MALFORMED`, `TOKEN_INVALID`, `TOKEN_EXPIRED`) e `403` para
  perfil insuficiente.

### Checklist de segredos

- O arquivo `.env` esta no `.gitignore`; **somente `.env.example` esta versionado**, com valores
  de exemplo (nenhum segredo real).
- `JWT_SECRET` nunca aparece em codigo. Em producao e **obrigatorio**: se faltar, o processo nao
  sobe (`config/env.js`). Em desenvolvimento, um segredo aleatorio e gerado em memoria com aviso
  no log.
- No `render.yaml`, `JWT_SECRET` usa `generateValue: true` — a plataforma gera e guarda o valor,
  que nao passa pelo repositorio. `ADMIN_EMAIL` e `ADMIN_PASSWORD` usam `sync: false`, para serem
  definidos manualmente no painel.
- Nenhuma resposta da API devolve `senha` ou `senhaHash`: `repositories/usuarioRepository.js`
  expoe `sanitizar()`, por onde passa toda saida de usuario. Tres testes verificam isso, inclusive
  procurando o prefixo `$2` (hash bcrypt) nos corpos de resposta.
- Um teste confere que o proprio `/api-docs.json` nao contem o `JWT_SECRET`.

Conferir por conta propria:

```bash
git ls-files | findstr /X .env     # Windows  — nao deve retornar nada
git ls-files | grep -x .env        # Linux/Mac — nao deve retornar nada
```

## Parte 2 — Testes e evidencias

### Testes automatizados

```bash
npm test     # 34 testes, 5 grupos
```

| Grupo | Cobre |
|---|---|
| Fluxo de sucesso | Cadastro, login e rota protegida; hash bcrypt persistido |
| Erros esperados | 400, 401 (4 variacoes), 403, 404, 409, JSON malformado |
| CRUD com RBAC | Criar, ler, atualizar, remover; 403 para perfil comum; 404 pos-remocao |
| Paginacao e filtros | `meta` completo, teto do `limit`, filtros combinados, range, HATEOAS |
| Documentacao e seguranca | `/api-docs`, contrato completo, ausencia de stack trace e de segredos |

### Evidencias de funcionamento

[`docs/EVIDENCIAS.md`](docs/EVIDENCIAS.md) traz **22 requisicoes reais** — metodo, rota, corpo
enviado, status e corpo recebido — cobrindo os fluxos de sucesso e todos os erros planejados
(401, 403, 400, 404, 409). O arquivo e **gerado por script** (`npm run evidencias`), nao escrito a
mao: qualquer pessoa regenera e confere que os status continuam iguais. Tokens aparecem truncados
e listas longas sao abreviadas; nada mais foi editado.

### Colecao de testes de API

- **Postman:** importe [`docs/colecao-postman.json`](docs/colecao-postman.json). Sao 22
  requisicoes em 3 pastas, **cada uma com um teste de status**, e os logins salvam os tokens nas
  variaveis `token` e `tokenAdmin` automaticamente — nao e preciso copiar e colar token em lugar
  nenhum. Rode tudo de uma vez pelo Collection Runner.
- **VS Code / IntelliJ:** [`docs/requests.http`](docs/requests.http) tem as mesmas requisicoes,
  encadeando o token por variavel de resposta.

Em ambos, basta trocar `baseUrl` para apontar para o deploy em vez do `localhost`.

## Parte 3 — Deploy e apresentacao

O repositorio ja esta preparado para deploy; falta executa-lo numa conta de nuvem.

### Render (via blueprint)

O `render.yaml` ja define build, start, health check em `/health` e as variaveis de ambiente:

1. No Render: **New > Blueprint**, aponte para este repositorio.
2. Preencha `ADMIN_EMAIL` e `ADMIN_PASSWORD` no painel (`JWT_SECRET` e gerado automaticamente).
3. Apos o deploy, a documentacao fica em `https://<seu-app>.onrender.com/api-docs`.
4. Atualize o link de deploy no topo deste README e o `baseUrl` da colecao.

### Docker (Railway, Fly.io, Cloud Run)

```bash
docker build -t api-rest-final .
docker run -p 3000:3000 -e JWT_SECRET=$(node -e "console.log(require('crypto').randomBytes(48).toString('hex'))") api-rest-final
```

A imagem roda como usuario sem privilegios e instala apenas dependencias de producao.

### Atencao no dia da apresentacao

Plano gratuito **hiberna** apos inatividade: a primeira requisicao pode levar ~30s. Faca uma
chamada de aquecimento em `/health` alguns minutos antes de apresentar.

### Roteiro do pitch (10 minutos)

| Tempo | O que mostrar |
|---|---|
| 0–1 min | Problema e escopo da API |
| 1–3 min | Swagger em producao: visao geral das rotas, publicas vs protegidas |
| 3–5 min | Fluxo feliz ao vivo: cadastro, login, **Authorize**, rota protegida |
| 5–7 min | Erros planejados: 401 sem token, 403 com perfil comum, 400 invalido, 404 inexistente |
| 7–8 min | Paginacao e filtros: `meta`, teto do `limit`, links HATEOAS |
| 8–10 min | Arquitetura (camadas), `npm test` rodando, e onde ficam os segredos |

Mostre **apenas erros planejados** (4xx). Um 500 na apresentacao sinaliza falta de robustez — e
justamente por isso existe o handler global.

### Pendencias desta entrega

Dois itens dependem de acesso que o repositorio nao tem e precisam ser feitos por voce:

1. **Executar o deploy** numa conta de nuvem (a configuracao esta pronta; falta criar o servico) e
   colar a URL publica no topo deste README.
2. **Prints/GIFs** da interface. As evidencias em `docs/EVIDENCIAS.md` cobrem as requisicoes e
   respostas de forma reproduzivel, mas a atividade pede captura de tela. Sugestao de 5 imagens
   para `docs/`:
   - `01-swagger-visao-geral.png` — `/api-docs` com a lista de rotas
   - `02-login-token.png` — `POST /login` com o token na resposta
   - `03-authorize.png` — o cadeado **Authorize** com o token colado
   - `04-rota-protegida-200.png` — `GET /perfil` autorizado
   - `05-erros.png` — `403` com perfil comum (e, se quiser, `401` e `404`)

## Parte 4 — Reflexao

### Qual a diferenca entre "funciona na minha maquina" e "esta pronto para producao"?

A maquina local e o melhor cenario possivel, e por isso ela engana. Nela existe **um usuario**
(voce), **zero latencia** (tudo em `localhost`), **o estado perfeito** (acabou de subir, memoria
limpa, banco recem-populado), **as credenciais certas** (seu `.env`, que voce mesmo preencheu) e
**nenhum adversario** — ninguem mandando `?limit=9999999`, JSON cortado no meio ou token forjado.
"Funciona" ali significa apenas: *o caminho felizmente percorrido por quem escreveu o codigo nao
quebrou*.

Producao retira todas essas garantias ao mesmo tempo:

- **Concorrencia.** Varias requisicoes simultaneas, possivelmente em mais de uma instancia. Estado
  guardado em memoria do processo — como os repositorios deste projeto — deixa de funcionar: cada
  instancia tem a sua copia, e um reinicio apaga tudo. Em producao de verdade, isso vira banco de
  dados; e uma limitacao consciente deste projeto academico, nao um detalhe esquecido.
- **Rede.** Timeout de proxy, conexao caindo no meio da resposta, DNS, HTTPS obrigatorio (sem ele,
  o JWT viaja em claro e pode ser interceptado), cold start de plano gratuito.
- **Configuracao.** O `.env` que existe na sua maquina **nao existe** no servidor. Variavel
  faltando e uma das causas mais comuns de falha no primeiro deploy — e por isso `config/env.js`
  valida tudo na subida e **recusa** iniciar em producao sem `JWT_SECRET`. Falhar na partida, com
  mensagem clara, e melhor que subir e vazar depois.
- **Adversarios.** Em producao ha quem mande entrada malformada de proposito, provoque erros para
  ler stack traces, teste `?sort=senhaHash` e tente `{"perfil":"admin"}` no cadastro. Os tres estao
  barrados aqui — e nenhum deles aparece quando se testa so o caminho feliz.
- **Observabilidade.** Localmente o erro aparece no terminal. Em producao, se nao houver log
  estruturado com rota, horario e stack, o problema e invisivel: alguem reclama de "erro" e nao ha
  como saber o que aconteceu.
- **Irreversibilidade.** Local, um bug se corrige com Ctrl+C. Em producao ele ja respondeu errado
  para usuarios reais, ja gravou dado inconsistente, ja apareceu no faturamento.

Em uma frase: local prova que o codigo **pode** funcionar; producao exige provar que ele
**continua** funcionando quando as condicoes sao ruins e ninguem esta olhando.

### Por que a triade Documentacao + Testes + Deploy separa projeto de estudante de projeto profissional?

Porque ela troca **"confie em mim"** por **"verifique voce mesmo"**. Cada perna cobre uma pergunta
diferente, e nenhuma substitui as outras:

- **Deploy responde "existe?"** Codigo em repositorio e potencial; servico no ar e produto. O
  deploy e o unico momento em que as suposicoes silenciosas aparecem: variavel de ambiente que
  faltava, porta chumbada, dependencia que estava instalada so na sua maquina, caminho de arquivo
  com barra invertida. Um projeto que nunca saiu do `localhost` tem uma classe inteira de bugs
  ainda nao descobertos — e eles sempre aparecem na pior hora.
- **Testes respondem "funciona mesmo?"** E, mais importante, **continua funcionando?** Um teste
  nao e burocracia: e a afirmacao "este comportamento e obrigatorio", escrita de forma executavel.
  Aqui, os 34 testes travam decisoes que seriam faceis de quebrar sem querer — que o hash nunca
  aparece numa resposta, que `limit` tem teto, que perfil comum recebe 403 e nao 200, que erro
  interno nao vaza stack trace. Sem eles, cada refatoracao e uma aposta e a unica forma de
  verificar e clicar em tudo de novo, na mao, para sempre.
- **Documentacao responde "como eu uso?"** Sem ela, a API so e utilizavel por quem a escreveu —
  o que significa que ela **nao esta pronta**, porque API existe para ser consumida por outra
  pessoa. O Swagger transforma o contrato em algo navegavel e testavel: o avaliador loga, cola o
  token e exercita as rotas protegidas sem instalar nada e sem perguntar nada.

O que as tres juntas produzem e **previsibilidade**, que e o que diferencia os dois tipos de
projeto. O projeto de estudante funciona quando o autor esta presente, na maquina dele, seguindo o
caminho que ele conhece. O profissional funciona quando o autor esta de ferias: outra pessoa
entende o contrato pela documentacao, muda o codigo com a rede de seguranca dos testes e publica
sem rezar. E tem mais um efeito, menos obvio: as tres **tornam o sistema auditavel**. Qualquer um
consegue conferir que nao ha segredo no repositorio, que o erro e padronizado, que o 403 acontece
de fato — sem precisar ler todo o codigo e sem precisar acreditar na palavra de ninguem.

E vale a honestidade sobre o que ainda falta aqui: os dados vivem em memoria, nao ha banco, nem
rate limiting, nem refresh token, nem monitoramento. Reconhecer esses limites tambem faz parte da
diferenca — projeto profissional nao e o que se declara pronto, e o que se sabe exatamente o
quanto esta pronto.

## Licenca

MIT
