/**
 * Gera docs/colecao-postman.json (Postman Collection v2.1).
 *
 * A colecao e escrita em codigo, e nao exportada a mao do Postman, para que
 * fique versionada, revisavel em diff e facil de manter em sincronia com as
 * rotas. Rode com: npm run colecao
 */
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';

const DIR = path.dirname(fileURLToPath(import.meta.url));

/** Teste padrao: confere o status da resposta. */
const teste = (nome, status, extra = []) => ({
  listen: 'test',
  script: {
    type: 'text/javascript',
    exec: [`pm.test("${nome}", () => pm.response.to.have.status(${status}));`, ...extra]
  }
});

/** Guarda o token do login numa variavel da colecao. */
const salvarToken = (variavel) => ({
  listen: 'test',
  script: {
    type: 'text/javascript',
    exec: [
      'pm.test("login devolve token", () => pm.response.to.have.status(200));',
      'const corpo = pm.response.json();',
      `pm.collectionVariables.set("${variavel}", corpo.data.token);`,
      'pm.test("token tem 3 partes", () => pm.expect(corpo.data.token.split(".").length).to.eql(3));',
      'pm.test("resposta nao traz hash de senha", () => pm.expect(pm.response.text()).to.not.include("$2"));'
    ]
  }
});

const req = ({ nome, metodo, rota, corpo, token, eventos = [], descricao }) => ({
  name: nome,
  event: eventos,
  request: {
    method: metodo,
    header: [
      ...(corpo ? [{ key: 'Content-Type', value: 'application/json' }] : []),
      ...(token ? [{ key: 'Authorization', value: `Bearer {{${token}}}` }] : [])
    ],
    ...(corpo
      ? { body: { mode: 'raw', raw: typeof corpo === 'string' ? corpo : JSON.stringify(corpo, null, 2) } }
      : {}),
    url: {
      raw: `{{baseUrl}}${rota}`,
      host: ['{{baseUrl}}'],
      path: rota.split('?')[0].split('/').filter(Boolean),
      ...(rota.includes('?')
        ? {
            query: rota
              .split('?')[1]
              .split('&')
              .map((p) => ({ key: p.split('=')[0], value: p.split('=')[1] }))
          }
        : {})
    },
    description: descricao
  }
});

const colecao = {
  info: {
    name: 'API REST - Projeto Final (Semana 8)',
    description:
      'Colecao de testes dos fluxos principais da API.\n\n' +
      'Como usar:\n' +
      '1. Ajuste a variavel `baseUrl` (local: http://localhost:3000; deploy: a URL publica).\n' +
      '2. Rode a colecao inteira pelo Collection Runner, de cima para baixo.\n' +
      'Os logins salvam os tokens nas variaveis `token` e `tokenAdmin` automaticamente,\n' +
      'entao nao e preciso copiar e colar token em nenhuma requisicao.\n\n' +
      'Cada requisicao tem um teste que confere o status esperado.',
    schema: 'https://schema.getpostman.com/json/collection/v2.1.0/collection.json'
  },
  variable: [
    { key: 'baseUrl', value: 'http://localhost:3000', type: 'string' },
    { key: 'emailComum', value: 'ana@exemplo.com', type: 'string' },
    { key: 'senhaComum', value: 'senhaforte123', type: 'string' },
    { key: 'emailAdmin', value: 'admin@exemplo.com', type: 'string' },
    { key: 'senhaAdmin', value: 'admin12345', type: 'string' },
    { key: 'token', value: '', type: 'string' },
    { key: 'tokenAdmin', value: '', type: 'string' },
    { key: 'produtoId', value: '', type: 'string' },
    {
      key: 'tokenInvalido',
      value: 'eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOjEsInBlcmZpbCI6ImFkbWluIn0.assinatura-invalida',
      type: 'string'
    }
  ],
  item: [
    {
      name: '1. Fluxo de sucesso',
      item: [
        req({ nome: 'Health check', metodo: 'GET', rota: '/health', eventos: [teste('API no ar', 200)] }),
        req({
          nome: 'Cadastro (POST /register)',
          metodo: 'POST',
          rota: '/register',
          corpo: { nome: 'Ana Souza', email: '{{emailComum}}', senha: '{{senhaComum}}' },
          descricao: 'Cria usuario comum. Rode uma vez; na segunda vez retorna 409 (ver pasta de erros).',
          eventos: [
            {
              listen: 'test',
              script: {
                type: 'text/javascript',
                exec: [
                  'pm.test("cadastro criado (201) ou ja existente (409)", () => pm.expect([201, 409]).to.include(pm.response.code));',
                  'pm.test("nunca retorna senha nem hash", () => {',
                  '  pm.expect(pm.response.text()).to.not.include("$2");',
                  '  pm.expect(pm.response.text()).to.not.include(pm.collectionVariables.get("senhaComum"));',
                  '});'
                ]
              }
            }
          ]
        }),
        req({
          nome: 'Login comum (POST /login)',
          metodo: 'POST',
          rota: '/login',
          corpo: { email: '{{emailComum}}', senha: '{{senhaComum}}' },
          descricao: 'Salva o token na variavel {{token}}.',
          eventos: [salvarToken('token')]
        }),
        req({
          nome: 'Rota protegida (GET /perfil)',
          metodo: 'GET',
          rota: '/perfil',
          token: 'token',
          eventos: [
            teste('acesso liberado com token', 200, [
              'pm.test("perfil e comum", () => pm.expect(pm.response.json().data.perfil).to.eql("comum"));'
            ])
          ]
        }),
        req({
          nome: 'Login admin (POST /login)',
          metodo: 'POST',
          rota: '/login',
          corpo: { email: '{{emailAdmin}}', senha: '{{senhaAdmin}}' },
          descricao: 'Salva o token na variavel {{tokenAdmin}}.',
          eventos: [salvarToken('tokenAdmin')]
        })
      ]
    },
    {
      name: '2. CRUD de produtos (admin)',
      item: [
        req({
          nome: 'Listar produtos paginado (GET /produtos)',
          metodo: 'GET',
          rota: '/produtos?page=1&limit=5',
          descricao: 'Leitura publica, sem token.',
          eventos: [
            teste('listagem publica', 200, [
              'const corpo = pm.response.json();',
              'pm.test("devolve 5 itens", () => pm.expect(corpo.data.length).to.eql(5));',
              'pm.test("meta completo", () => pm.expect(corpo.meta).to.have.all.keys("totalItems","itemsPerPage","currentPage","totalPages","hasPrevPage","hasNextPage","links"));'
            ])
          ]
        }),
        req({
          nome: 'Filtros e intervalo de preco',
          metodo: 'GET',
          rota: '/produtos?categoria=eletronicos&ativo=true&minPrice=100&maxPrice=500&sort=preco&order=desc',
          eventos: [
            teste('filtros aplicados', 200, [
              'const itens = pm.response.json().data;',
              'pm.test("respeita os filtros", () => itens.forEach((p) => {',
              '  pm.expect(p.categoria).to.eql("eletronicos");',
              '  pm.expect(p.ativo).to.be.true;',
              '  pm.expect(p.preco).to.be.at.least(100);',
              '  pm.expect(p.preco).to.be.at.most(500);',
              '}));'
            ])
          ]
        }),
        req({
          nome: 'Admin cria produto (POST /produtos)',
          metodo: 'POST',
          rota: '/produtos',
          token: 'tokenAdmin',
          corpo: { nome: 'Teclado Mecanico', categoria: 'eletronicos', preco: 349.9, estoque: 25, avaliacao: 4.5 },
          eventos: [
            teste('produto criado', 201, ['pm.collectionVariables.set("produtoId", pm.response.json().data.id);'])
          ]
        }),
        req({
          nome: 'Admin atualiza produto (PUT /produtos/:id)',
          metodo: 'PUT',
          rota: '/produtos/{{produtoId}}',
          token: 'tokenAdmin',
          corpo: { preco: 299.9, estoque: 10 },
          eventos: [
            teste('produto atualizado', 200, [
              'pm.test("preco alterado", () => pm.expect(pm.response.json().data.preco).to.eql(299.9));',
              'pm.test("campos nao enviados preservados", () => pm.expect(pm.response.json().data.nome).to.eql("Teclado Mecanico"));'
            ])
          ]
        }),
        req({
          nome: 'Admin remove produto (DELETE /produtos/:id)',
          metodo: 'DELETE',
          rota: '/produtos/{{produtoId}}',
          token: 'tokenAdmin',
          eventos: [teste('produto removido', 200)]
        }),
        req({
          nome: 'Produto removido deixa de existir',
          metodo: 'GET',
          rota: '/produtos/{{produtoId}}',
          eventos: [teste('404 depois da remocao', 404)]
        }),
        req({
          nome: 'Admin lista usuarios (GET /usuarios)',
          metodo: 'GET',
          rota: '/usuarios',
          token: 'tokenAdmin',
          eventos: [
            teste('admin autorizado', 200, [
              'pm.test("sem hash de senha na resposta", () => pm.expect(pm.response.text()).to.not.include("$2"));'
            ])
          ]
        })
      ]
    },
    {
      name: '3. Erros esperados',
      item: [
        req({
          nome: '401 - sem token',
          metodo: 'GET',
          rota: '/perfil',
          eventos: [
            teste('401 sem token', 401, [
              'pm.test("codigo TOKEN_MISSING", () => pm.expect(pm.response.json().error).to.eql("TOKEN_MISSING"));'
            ])
          ]
        }),
        req({
          nome: '401 - token invalido',
          metodo: 'GET',
          rota: '/perfil',
          token: 'tokenInvalido',
          eventos: [teste('401 token invalido', 401)]
        }),
        req({
          nome: '401 - credenciais incorretas',
          metodo: 'POST',
          rota: '/login',
          corpo: { email: '{{emailComum}}', senha: 'senha-errada-123' },
          eventos: [
            teste('401 credenciais', 401, [
              'pm.test("codigo INVALID_CREDENTIALS", () => pm.expect(pm.response.json().error).to.eql("INVALID_CREDENTIALS"));'
            ])
          ]
        }),
        req({
          nome: '403 - perfil comum em rota de admin',
          metodo: 'POST',
          rota: '/produtos',
          token: 'token',
          corpo: { nome: 'Produto Proibido', categoria: 'eletronicos', preco: 10 },
          eventos: [
            teste('403 perfil insuficiente', 403, [
              'pm.test("codigo FORBIDDEN", () => pm.expect(pm.response.json().error).to.eql("FORBIDDEN"));'
            ])
          ]
        }),
        req({
          nome: '400 - dados invalidos',
          metodo: 'POST',
          rota: '/register',
          corpo: { nome: 'Jo', email: 'invalido', senha: '123' },
          eventos: [
            teste('400 validacao', 400, [
              'pm.test("acusa nome, email e senha", () => {',
              '  const campos = pm.response.json().details.map((d) => d.field);',
              '  ["nome","email","senha"].forEach((c) => pm.expect(campos).to.include(c));',
              '});'
            ])
          ]
        }),
        req({
          nome: '400 - query desconhecida',
          metodo: 'GET',
          rota: '/produtos?pagina=2',
          eventos: [teste('400 parametro desconhecido', 400)]
        }),
        req({
          nome: '400 - JSON malformado',
          metodo: 'POST',
          rota: '/login',
          corpo: '{"email":"a@a.com",}',
          eventos: [
            teste('400 BAD_JSON', 400, [
              'pm.test("codigo BAD_JSON", () => pm.expect(pm.response.json().error).to.eql("BAD_JSON"));'
            ])
          ]
        }),
        req({
          nome: '404 - recurso inexistente',
          metodo: 'GET',
          rota: '/produtos/999999',
          eventos: [teste('404 recurso', 404)]
        }),
        req({
          nome: '404 - rota inexistente',
          metodo: 'GET',
          rota: '/rota-que-nao-existe',
          eventos: [
            teste('404 rota', 404, [
              'pm.test("responde em JSON", () => pm.expect(pm.response.json().error).to.eql("NOT_FOUND"));'
            ])
          ]
        }),
        req({
          nome: '409 - e-mail duplicado',
          metodo: 'POST',
          rota: '/register',
          corpo: { nome: 'Ana Souza', email: '{{emailComum}}', senha: '{{senhaComum}}' },
          eventos: [teste('409 duplicado', 409)]
        })
      ]
    }
  ]
};

writeFileSync(path.join(DIR, 'colecao-postman.json'), `${JSON.stringify(colecao, null, 2)}\n`);
const total = colecao.item.reduce((acc, pasta) => acc + pasta.item.length, 0);
console.log(`docs/colecao-postman.json gerado com ${colecao.item.length} pastas e ${total} requisicoes.`);
