import env from '../config/env.js';
import { categoriasDisponiveis } from '../data/produtos.js';
import { CAMPOS_ORDENAVEIS, LIMITE_MAXIMO, LIMITE_PADRAO } from '../schemas/produto.query.schema.js';

/** Atalho para uma resposta de erro no contrato padronizado da API. */
const erro = (descricao) => ({
  description: descricao,
  content: { 'application/json': { schema: { $ref: '#/components/schemas/Erro' } } }
});

/** Atalho para uma resposta de sucesso no formato { status, data }. */
const ok = (descricao, dataSchema) => ({
  description: descricao,
  content: {
    'application/json': {
      schema: {
        type: 'object',
        properties: { status: { type: 'integer', example: 200 }, data: dataSchema }
      }
    }
  }
});

const idPath = {
  name: 'id',
  in: 'path',
  required: true,
  schema: { type: 'integer', minimum: 1 },
  description: 'Identificador do recurso'
};

/** Query params de GET /produtos, descritos um a um para o Swagger UI. */
const queryProdutos = [
  { name: 'page', schema: { type: 'integer', minimum: 1, default: 1 }, description: 'Pagina atual' },
  {
    name: 'limit',
    schema: { type: 'integer', minimum: 1, default: LIMITE_PADRAO },
    description: `Itens por pagina. Valores acima de ${LIMITE_MAXIMO} sao reduzidos a ${LIMITE_MAXIMO}.`
  },
  {
    name: 'sort',
    schema: { type: 'string', enum: CAMPOS_ORDENAVEIS, default: 'id' },
    description: 'Campo de ordenacao'
  },
  {
    name: 'order',
    schema: { type: 'string', enum: ['asc', 'desc'], default: 'asc' },
    description: 'Direcao da ordenacao'
  },
  {
    name: 'categoria',
    schema: { type: 'string', enum: categoriasDisponiveis },
    description: 'Filtra por categoria'
  },
  {
    name: 'ativo',
    schema: { type: 'string', enum: ['true', 'false'] },
    description: 'Filtra por disponibilidade'
  },
  { name: 'search', schema: { type: 'string' }, description: 'Busca parcial no nome' },
  { name: 'minPrice', schema: { type: 'number', minimum: 0 }, description: 'Preco minimo (intervalo)' },
  { name: 'maxPrice', schema: { type: 'number', minimum: 0 }, description: 'Preco maximo (intervalo)' }
].map((p) => ({ ...p, in: 'query', required: false }));

const openapi = {
  openapi: '3.0.3',
  info: {
    title: 'API REST - Projeto Final',
    version: '1.0.0',
    description:
      'API REST integrando tudo o que foi construido no semestre: CRUD, tratamento global de ' +
      'excecoes com erros padronizados, paginacao com filtros e metadados, autenticacao JWT, ' +
      'controle de acesso por perfil (RBAC) e esta documentacao.\n\n' +
      '**Como testar as rotas protegidas aqui:**\n' +
      '1. `POST /login` com as credenciais de administrador.\n' +
      '2. Clique em **Authorize** (cadeado, no topo) e cole apenas o token.\n' +
      '3. As rotas privadas passam a enviar `Authorization: Bearer <token>` automaticamente.\n\n' +
      `Administrador inicial (criado na primeira subida): \`${env.ADMIN_EMAIL}\`.\n\n` +
      '**Leitura de produtos e publica; escrita exige perfil admin.**'
  },
  servers: [{ url: '/', description: 'Servidor atual (local ou deploy)' }],
  tags: [
    { name: 'Infra', description: 'Disponibilidade' },
    { name: 'Autenticacao', description: 'Registro, login e perfil' },
    { name: 'Produtos', description: 'Leitura publica, escrita restrita a admin' },
    { name: 'Usuarios (admin)', description: 'Rotas restritas ao perfil admin' }
  ],
  components: {
    securitySchemes: {
      bearerAuth: {
        type: 'http',
        scheme: 'bearer',
        bearerFormat: 'JWT',
        description: 'Cole o token devolvido por POST /login (sem a palavra Bearer).'
      }
    },
    schemas: {
      Erro: {
        type: 'object',
        description:
          'Formato unico de erro da API, para qualquer status (400, 401, 403, 404, 409, 422, 500).',
        properties: {
          status: { type: 'integer', example: 403 },
          error: { type: 'string', example: 'FORBIDDEN', description: 'Codigo estavel de maquina' },
          message: { type: 'string', example: 'Voce nao tem permissao para acessar este recurso.' },
          details: {
            type: 'array',
            items: {
              type: 'object',
              properties: { field: { type: 'string' }, message: { type: 'string' } }
            }
          },
          path: { type: 'string', example: '/produtos/1' },
          timestamp: { type: 'string', format: 'date-time' }
        }
      },
      Usuario: {
        type: 'object',
        description: 'O campo senha/senhaHash NUNCA aparece na resposta.',
        properties: {
          id: { type: 'integer', example: 1 },
          nome: { type: 'string', example: 'Ana Souza' },
          email: { type: 'string', format: 'email', example: 'ana@exemplo.com' },
          perfil: { type: 'string', enum: ['comum', 'admin'], example: 'comum' },
          criadoEm: { type: 'string', format: 'date-time' }
        }
      },
      Produto: {
        type: 'object',
        properties: {
          id: { type: 'integer', example: 6 },
          nome: { type: 'string', example: 'Monitor Premium 6' },
          categoria: { type: 'string', enum: categoriasDisponiveis },
          preco: { type: 'number', example: 1899.9 },
          estoque: { type: 'integer', example: 42 },
          ativo: { type: 'boolean', example: true },
          avaliacao: { type: 'number', example: 4.3 },
          criadoEm: { type: 'string', format: 'date-time' },
          atualizadoEm: { type: 'string', format: 'date-time' }
        }
      },
      ProdutoInput: {
        type: 'object',
        required: ['nome', 'categoria', 'preco'],
        properties: {
          nome: { type: 'string', minLength: 3, example: 'Teclado Mecanico' },
          categoria: { type: 'string', enum: categoriasDisponiveis, example: 'eletronicos' },
          preco: { type: 'number', minimum: 0.01, example: 349.9 },
          estoque: { type: 'integer', minimum: 0, default: 0, example: 25 },
          ativo: { type: 'boolean', default: true },
          avaliacao: { type: 'number', minimum: 0, maximum: 5, default: 0, example: 4.5 }
        }
      },
      MetaPaginacao: {
        type: 'object',
        properties: {
          totalItems: { type: 'integer', example: 150 },
          itemsPerPage: { type: 'integer', example: 10 },
          currentPage: { type: 'integer', example: 1 },
          totalPages: { type: 'integer', example: 15 },
          hasPrevPage: { type: 'boolean', example: false },
          hasNextPage: { type: 'boolean', example: true },
          links: {
            type: 'object',
            description: 'Links de navegacao (HATEOAS) ja com os filtros atuais preservados.',
            properties: {
              self: { type: 'string' },
              first: { type: 'string' },
              prev: { type: 'string', nullable: true },
              next: { type: 'string', nullable: true },
              last: { type: 'string' }
            }
          }
        }
      },
      RegisterInput: {
        type: 'object',
        required: ['nome', 'email', 'senha'],
        properties: {
          nome: { type: 'string', minLength: 3, example: 'Ana Souza' },
          email: { type: 'string', format: 'email', example: 'ana@exemplo.com' },
          senha: { type: 'string', minLength: 8, format: 'password', example: 'senhaforte123' }
        }
      },
      LoginInput: {
        type: 'object',
        required: ['email', 'senha'],
        properties: {
          email: { type: 'string', format: 'email', example: env.ADMIN_EMAIL },
          senha: { type: 'string', format: 'password', example: 'admin12345' }
        }
      }
    }
  },
  paths: {
    '/health': {
      get: {
        tags: ['Infra'],
        summary: 'Checagem de disponibilidade',
        security: [],
        responses: { 200: { description: 'API no ar' } }
      }
    },
    '/register': {
      post: {
        tags: ['Autenticacao'],
        summary: 'Cria usuario (perfil comum)',
        description: 'Rota publica. A senha e salva como hash bcrypt.',
        security: [],
        requestBody: {
          required: true,
          content: { 'application/json': { schema: { $ref: '#/components/schemas/RegisterInput' } } }
        },
        responses: {
          201: ok('Usuario criado', { $ref: '#/components/schemas/Usuario' }),
          400: erro('Dados invalidos (VALIDATION_ERROR)'),
          409: erro('E-mail ja cadastrado (USER_ALREADY_EXISTS)')
        }
      }
    },
    '/login': {
      post: {
        tags: ['Autenticacao'],
        summary: 'Autentica e devolve o token JWT',
        security: [],
        requestBody: {
          required: true,
          content: { 'application/json': { schema: { $ref: '#/components/schemas/LoginInput' } } }
        },
        responses: {
          200: ok('Token emitido', {
            type: 'object',
            properties: {
              token: { type: 'string' },
              tokenType: { type: 'string', example: 'Bearer' },
              expiresIn: { type: 'string', example: '1h' },
              usuario: { $ref: '#/components/schemas/Usuario' }
            }
          }),
          400: erro('Dados invalidos'),
          401: erro('Credenciais incorretas (INVALID_CREDENTIALS)')
        }
      }
    },
    '/perfil': {
      get: {
        tags: ['Autenticacao'],
        summary: 'Dados do usuario autenticado',
        security: [{ bearerAuth: [] }],
        responses: {
          200: ok('Usuario autenticado', { $ref: '#/components/schemas/Usuario' }),
          401: erro('Token ausente, invalido ou expirado')
        }
      }
    },
    '/produtos': {
      get: {
        tags: ['Produtos'],
        summary: 'Lista produtos (paginado, com filtros e ordenacao)',
        description:
          'Rota publica. A resposta usa `data` + `meta`, com links de navegacao em `meta.links`.',
        security: [],
        parameters: queryProdutos,
        responses: {
          200: {
            description: 'Pagina de produtos',
            content: {
              'application/json': {
                schema: {
                  type: 'object',
                  properties: {
                    data: { type: 'array', items: { $ref: '#/components/schemas/Produto' } },
                    meta: { $ref: '#/components/schemas/MetaPaginacao' }
                  }
                }
              }
            }
          },
          400: erro('Query string invalida (VALIDATION_ERROR)')
        }
      },
      post: {
        tags: ['Produtos'],
        summary: 'Cria produto',
        description: 'Exige token valido E perfil admin. Perfil comum recebe 403.',
        security: [{ bearerAuth: [] }],
        requestBody: {
          required: true,
          content: { 'application/json': { schema: { $ref: '#/components/schemas/ProdutoInput' } } }
        },
        responses: {
          201: ok('Produto criado', { $ref: '#/components/schemas/Produto' }),
          400: erro('Dados invalidos'),
          401: erro('Sem token valido'),
          403: erro('Perfil insuficiente (FORBIDDEN)')
        }
      }
    },
    '/produtos/meta/opcoes': {
      get: {
        tags: ['Produtos'],
        summary: 'Categorias, campos ordenaveis e limites de paginacao',
        security: [],
        responses: { 200: { description: 'Opcoes disponiveis para filtros e ordenacao' } }
      }
    },
    '/produtos/{id}': {
      get: {
        tags: ['Produtos'],
        summary: 'Busca produto por id',
        security: [],
        parameters: [idPath],
        responses: {
          200: ok('Produto encontrado', { $ref: '#/components/schemas/Produto' }),
          400: erro('Id invalido'),
          404: erro('Produto inexistente (NOT_FOUND)')
        }
      },
      put: {
        tags: ['Produtos'],
        summary: 'Atualiza produto',
        description:
          'Exige perfil admin. Todos os campos sao opcionais, mas o corpo nao pode vir vazio.',
        security: [{ bearerAuth: [] }],
        parameters: [idPath],
        requestBody: {
          required: true,
          content: { 'application/json': { schema: { $ref: '#/components/schemas/ProdutoInput' } } }
        },
        responses: {
          200: ok('Produto atualizado', { $ref: '#/components/schemas/Produto' }),
          400: erro('Dados invalidos'),
          401: erro('Sem token valido'),
          403: erro('Perfil insuficiente (FORBIDDEN)'),
          404: erro('Produto inexistente')
        }
      },
      delete: {
        tags: ['Produtos'],
        summary: 'Remove produto',
        description: 'Exige perfil admin.',
        security: [{ bearerAuth: [] }],
        parameters: [idPath],
        responses: {
          200: ok('Produto removido', { $ref: '#/components/schemas/Produto' }),
          401: erro('Sem token valido'),
          403: erro('Perfil insuficiente (FORBIDDEN)'),
          404: erro('Produto inexistente')
        }
      }
    },
    '/usuarios': {
      get: {
        tags: ['Usuarios (admin)'],
        summary: 'Lista usuarios',
        security: [{ bearerAuth: [] }],
        responses: {
          200: ok('Lista de usuarios (sem hash de senha)', {
            type: 'array',
            items: { $ref: '#/components/schemas/Usuario' }
          }),
          401: erro('Sem token valido'),
          403: erro('Perfil insuficiente (FORBIDDEN)')
        }
      }
    },
    '/usuarios/{id}': {
      delete: {
        tags: ['Usuarios (admin)'],
        summary: 'Remove usuario',
        security: [{ bearerAuth: [] }],
        parameters: [idPath],
        responses: {
          200: ok('Usuario removido', { $ref: '#/components/schemas/Usuario' }),
          401: erro('Sem token valido'),
          403: erro('Perfil insuficiente (FORBIDDEN)'),
          404: erro('Usuario inexistente')
        }
      }
    }
  }
};

export default openapi;
