# Evidencias de funcionamento

> Arquivo **gerado automaticamente** por `npm run evidencias`
> (`docs/gerar-evidencias.mjs`). Ultima geracao: 2026-11-26T23:49:58.454Z.

Cada item abaixo e uma requisicao real executada contra a API, com o status e o corpo
que a aplicacao devolveu. Tokens aparecem truncados e listas longas sao abreviadas
apenas para caber na pagina; nada mais foi editado a mao.

Para reproduzir: `npm install && npm run evidencias`.

## Resumo

| # | Cenario | Esperado | Obtido |
|---|---|---|---|
| 1 | Cadastro de usuario comum | sucesso | **201** |
| 2 | Login do usuario comum | sucesso | **200** |
| 3 | Rota protegida com token valido | sucesso | **200** |
| 4 | Login do administrador | sucesso | **200** |
| 5 | Admin cria produto | sucesso | **201** |
| 6 | Leitura publica do produto criado | sucesso | **200** |
| 7 | Admin atualiza o preco | sucesso | **200** |
| 8 | Admin remove o produto | sucesso | **200** |
| 9 | Produto removido deixa de existir (404) | 404 | **404** |
| 10 | Pagina 2 com 5 itens | sucesso | **200** |
| 11 | limit acima do teto e reduzido a 100 | sucesso | **200** |
| 12 | Filtros combinados e intervalo de preco | sucesso | **200** |
| 13 | 401 - rota protegida sem token | 401 | **401** |
| 14 | 401 - token adulterado | 401 | **401** |
| 15 | 401 - credenciais incorretas | 401 | **401** |
| 16 | 403 - perfil comum em rota administrativa | 403 | **403** |
| 17 | 400 - dados invalidos no cadastro | 400 | **400** |
| 18 | 400 - parametro de query desconhecido | 400 | **400** |
| 19 | 400 - JSON malformado | 400 | **400** |
| 20 | 404 - recurso inexistente | 404 | **404** |
| 21 | 404 - rota inexistente | 404 | **404** |
| 22 | 409 - e-mail duplicado | 409 | **409** |

## 1. Fluxo de sucesso

Cadastro, login e acesso a rota protegida com o token recebido.

### Cadastro de usuario comum

```http
POST /register
Content-Type: application/json

{
  "nome": "Ana Souza",
  "email": "ana@exemplo.com",
  "senha": "senhaforte123"
}
```

**Status: 201**

```json
{
  "status": 201,
  "data": {
    "id": 2,
    "nome": "Ana Souza",
    "email": "ana@exemplo.com",
    "perfil": "comum",
    "criadoEm": "2026-11-26T23:49:58.261Z"
  }
}
```

### Login do usuario comum

```http
POST /login
Content-Type: application/json

{
  "email": "ana@exemplo.com",
  "senha": "senhaforte123"
}
```

**Status: 200**

```json
{
  "status": 200,
  "data": {
    "token": "eyJhbGciOiJIUzI1NiIsInR5... (truncado)",
    "tokenType": "Bearer",
    "expiresIn": "1h",
    "usuario": {
      "id": 2,
      "nome": "Ana Souza",
      "email": "ana@exemplo.com",
      "perfil": "comum",
      "criadoEm": "2026-11-26T23:49:58.261Z"
    }
  }
}
```

### Rota protegida com token valido

```http
GET /perfil
Authorization: Bearer <token>
```

**Status: 200**

```json
{
  "status": 200,
  "data": {
    "id": 2,
    "perfil": "comum",
    "email": "ana@exemplo.com"
  }
}
```

### Login do administrador

```http
POST /login
Content-Type: application/json

{
  "email": "admin@exemplo.com",
  "senha": "admin12345"
}
```

**Status: 200**

```json
{
  "status": 200,
  "data": {
    "token": "eyJhbGciOiJIUzI1NiIsInR5... (truncado)",
    "tokenType": "Bearer",
    "expiresIn": "1h",
    "usuario": {
      "id": 1,
      "nome": "Administrador",
      "email": "admin@exemplo.com",
      "perfil": "admin",
      "criadoEm": "2026-11-26T23:49:58.178Z"
    }
  }
}
```

## 2. CRUD de produtos (escrita restrita a admin)

Criacao, leitura, atualizacao e remocao com token de administrador.

### Admin cria produto

```http
POST /produtos
Authorization: Bearer <token>
Content-Type: application/json

{
  "nome": "Teclado Mecanico",
  "categoria": "eletronicos",
  "preco": 349.9,
  "estoque": 25,
  "avaliacao": 4.5
}
```

**Status: 201**

```json
{
  "status": 201,
  "data": {
    "id": 151,
    "nome": "Teclado Mecanico",
    "categoria": "eletronicos",
    "preco": 349.9,
    "estoque": 25,
    "ativo": true,
    "avaliacao": 4.5,
    "criadoEm": "2026-11-26T23:49:58.381Z"
  }
}
```

### Leitura publica do produto criado

```http
GET /produtos/151
```

**Status: 200**

```json
{
  "status": 200,
  "data": {
    "id": 151,
    "nome": "Teclado Mecanico",
    "categoria": "eletronicos",
    "preco": 349.9,
    "estoque": 25,
    "ativo": true,
    "avaliacao": 4.5,
    "criadoEm": "2026-11-26T23:49:58.381Z"
  }
}
```

### Admin atualiza o preco

```http
PUT /produtos/151
Authorization: Bearer <token>
Content-Type: application/json

{
  "preco": 299.9,
  "estoque": 10
}
```

**Status: 200**

```json
{
  "status": 200,
  "data": {
    "id": 151,
    "nome": "Teclado Mecanico",
    "categoria": "eletronicos",
    "preco": 299.9,
    "estoque": 10,
    "ativo": true,
    "avaliacao": 4.5,
    "criadoEm": "2026-11-26T23:49:58.381Z",
    "atualizadoEm": "2026-11-26T23:49:58.383Z"
  }
}
```

### Admin remove o produto

```http
DELETE /produtos/151
Authorization: Bearer <token>
```

**Status: 200**

```json
{
  "status": 200,
  "data": {
    "id": 151,
    "nome": "Teclado Mecanico",
    "categoria": "eletronicos",
    "preco": 299.9,
    "estoque": 10,
    "ativo": true,
    "avaliacao": 4.5,
    "criadoEm": "2026-11-26T23:49:58.381Z",
    "atualizadoEm": "2026-11-26T23:49:58.383Z"
  }
}
```

### Produto removido deixa de existir (404)

```http
GET /produtos/151
```

**Status: 404**

```json
{
  "status": 404,
  "error": "NOT_FOUND",
  "message": "Produto com id 151 nao encontrado.",
  "details": [],
  "path": "/produtos/151",
  "timestamp": "2026-11-26T23:49:58.387Z"
}
```

## 3. Paginacao, filtros e metadados

Resposta no formato data + meta, com links de navegacao.

### Pagina 2 com 5 itens

```http
GET /produtos?page=2&limit=5
```

**Status: 200**

```json
{
  "data": [
    {
      "id": 6,
      "nome": "Romance Max 6",
      "categoria": "livros",
      "preco": 1674.33,
      "estoque": 130,
      "ativo": true,
      "avaliacao": 4.3,
      "criadoEm": "2026-01-07T00:00:00.000Z"
    },
    {
      "id": 7,
      "nome": "Chocolate Especial 7",
      "categoria": "alimentos",
      "preco": 1295.21,
      "estoque": 183,
      "ativo": false,
      "avaliacao": 4.2,
      "criadoEm": "2026-01-08T00:00:00.000Z"
    },
    "... (3 itens omitidos nesta evidencia)"
  ],
  "meta": {
    "totalItems": 150,
    "itemsPerPage": 5,
    "currentPage": 2,
    "totalPages": 30,
    "hasPrevPage": true,
    "hasNextPage": true,
    "links": {
      "self": "/produtos?page=2&limit=5&sort=id&order=asc",
      "first": "/produtos?page=1&limit=5&sort=id&order=asc",
      "prev": "/produtos?page=1&limit=5&sort=id&order=asc",
      "next": "/produtos?page=3&limit=5&sort=id&order=asc",
      "last": "/produtos?page=30&limit=5&sort=id&order=asc"
    }
  }
}
```

### limit acima do teto e reduzido a 100

```http
GET /produtos?limit=9999999
```

**Status: 200**

```json
{
  "data": [
    {
      "id": 1,
      "nome": "Biografia Leve 1",
      "categoria": "livros",
      "preco": 2102.17,
      "estoque": 150,
      "ativo": true,
      "avaliacao": 2.6,
      "criadoEm": "2026-01-02T00:00:00.000Z"
    },
    {
      "id": 2,
      "nome": "Monitor Premium 2",
      "categoria": "eletronicos",
      "preco": 876.34,
      "estoque": 199,
      "ativo": true,
      "avaliacao": 3.4,
      "criadoEm": "2026-01-03T00:00:00.000Z"
    },
    "... (98 itens omitidos nesta evidencia)"
  ],
  "meta": {
    "totalItems": 150,
    "itemsPerPage": 100,
    "currentPage": 1,
    "totalPages": 2,
    "hasPrevPage": false,
    "hasNextPage": true,
    "links": {
      "self": "/produtos?page=1&limit=100&sort=id&order=asc",
      "first": "/produtos?page=1&limit=100&sort=id&order=asc",
      "prev": null,
      "next": "/produtos?page=2&limit=100&sort=id&order=asc",
      "last": "/produtos?page=2&limit=100&sort=id&order=asc"
    }
  }
}
```

### Filtros combinados e intervalo de preco

```http
GET /produtos?categoria=eletronicos&ativo=true&minPrice=100&maxPrice=500&sort=preco&order=desc
```

**Status: 200**

```json
{
  "data": [
    {
      "id": 32,
      "nome": "Monitor Basico 32",
      "categoria": "eletronicos",
      "preco": 454.21,
      "estoque": 168,
      "ativo": true,
      "avaliacao": 1.7,
      "criadoEm": "2026-02-02T00:00:00.000Z"
    },
    {
      "id": 96,
      "nome": "Notebook Premium 96",
      "categoria": "eletronicos",
      "preco": 397.9,
      "estoque": 16,
      "ativo": true,
      "avaliacao": 2.3,
      "criadoEm": "2026-04-07T00:00:00.000Z"
    },
    "... (3 itens omitidos nesta evidencia)"
  ],
  "meta": {
    "totalItems": 5,
    "itemsPerPage": 10,
    "currentPage": 1,
    "totalPages": 1,
    "hasPrevPage": false,
    "hasNextPage": false,
    "links": {
      "self": "/produtos?page=1&limit=10&sort=preco&order=desc&categoria=eletronicos&ativo=true&minPrice=100&maxPrice=500",
      "first": "/produtos?page=1&limit=10&sort=preco&order=desc&categoria=eletronicos&ativo=true&minPrice=100&maxPrice=500",
      "prev": null,
      "next": null,
      "last": "/produtos?page=1&limit=10&sort=preco&order=desc&categoria=eletronicos&ativo=true&minPrice=100&maxPrice=500"
    }
  }
}
```

## 4. Erros esperados

Os erros planejados da API, todos no mesmo contrato JSON.

### 401 - rota protegida sem token

```http
GET /perfil
```

**Status: 401**

```json
{
  "status": 401,
  "error": "TOKEN_MISSING",
  "message": "Token nao informado. Envie o header Authorization: Bearer <token>.",
  "details": [],
  "path": "/perfil",
  "timestamp": "2026-11-26T23:49:58.392Z"
}
```

### 401 - token adulterado

```http
GET /perfil
Authorization: Bearer <token>
```

**Status: 401**

```json
{
  "status": 401,
  "error": "TOKEN_INVALID",
  "message": "Token invalido.",
  "details": [],
  "path": "/perfil",
  "timestamp": "2026-11-26T23:49:58.393Z"
}
```

### 401 - credenciais incorretas

```http
POST /login
Content-Type: application/json

{
  "email": "ana@exemplo.com",
  "senha": "senha-errada-123"
}
```

**Status: 401**

```json
{
  "status": 401,
  "error": "INVALID_CREDENTIALS",
  "message": "E-mail ou senha incorretos.",
  "details": [],
  "path": "/login",
  "timestamp": "2026-11-26T23:49:58.445Z"
}
```

### 403 - perfil comum em rota administrativa

```http
POST /produtos
Authorization: Bearer <token>
Content-Type: application/json

{
  "nome": "Produto Proibido",
  "categoria": "eletronicos",
  "preco": 10
}
```

**Status: 403**

```json
{
  "status": 403,
  "error": "FORBIDDEN",
  "message": "Voce nao tem permissao para acessar este recurso.",
  "details": [
    {
      "field": "perfil",
      "message": "Perfil necessario: admin."
    }
  ],
  "path": "/produtos",
  "timestamp": "2026-11-26T23:49:58.447Z"
}
```

### 400 - dados invalidos no cadastro

```http
POST /register
Content-Type: application/json

{
  "nome": "Jo",
  "email": "invalido",
  "senha": "123"
}
```

**Status: 400**

```json
{
  "status": 400,
  "error": "VALIDATION_ERROR",
  "message": "Os dados fornecidos sao invalidos.",
  "details": [
    {
      "field": "nome",
      "message": "O nome deve ter ao menos 3 caracteres."
    },
    {
      "field": "email",
      "message": "O formato do e-mail esta incorreto."
    },
    {
      "field": "senha",
      "message": "A senha deve ter ao menos 8 caracteres."
    }
  ],
  "path": "/register",
  "timestamp": "2026-11-26T23:49:58.448Z"
}
```

### 400 - parametro de query desconhecido

```http
GET /produtos?pagina=2
```

**Status: 400**

```json
{
  "status": 400,
  "error": "VALIDATION_ERROR",
  "message": "Os dados fornecidos sao invalidos.",
  "details": [
    {
      "field": "query",
      "message": "Parametro nao reconhecido: pagina. Confira a grafia."
    }
  ],
  "path": "/produtos?pagina=2",
  "timestamp": "2026-11-26T23:49:58.449Z"
}
```

### 400 - JSON malformado

```http
POST /login
Content-Type: application/json

{"email":"a@a.com",}
```

**Status: 400**

```json
{
  "status": 400,
  "error": "BAD_JSON",
  "message": "O corpo da requisicao nao e um JSON valido.",
  "details": [
    {
      "field": "body",
      "message": "Verifique virgulas, chaves e aspas do JSON enviado."
    }
  ],
  "path": "/login",
  "timestamp": "2026-11-26T23:49:58.451Z"
}
```

### 404 - recurso inexistente

```http
GET /produtos/999999
```

**Status: 404**

```json
{
  "status": 404,
  "error": "NOT_FOUND",
  "message": "Produto com id 999999 nao encontrado.",
  "details": [],
  "path": "/produtos/999999",
  "timestamp": "2026-11-26T23:49:58.451Z"
}
```

### 404 - rota inexistente

```http
GET /rota-que-nao-existe
```

**Status: 404**

```json
{
  "status": 404,
  "error": "NOT_FOUND",
  "message": "Rota GET /rota-que-nao-existe nao encontrada.",
  "details": [],
  "path": "/rota-que-nao-existe",
  "timestamp": "2026-11-26T23:49:58.452Z"
}
```

### 409 - e-mail duplicado

```http
POST /register
Content-Type: application/json

{
  "nome": "Ana Souza",
  "email": "ana@exemplo.com",
  "senha": "senhaforte123"
}
```

**Status: 409**

```json
{
  "status": 409,
  "error": "USER_ALREADY_EXISTS",
  "message": "Ja existe um usuario cadastrado com o e-mail ana@exemplo.com.",
  "details": [
    {
      "field": "email",
      "message": "E-mail ja cadastrado."
    }
  ],
  "path": "/register",
  "timestamp": "2026-11-26T23:49:58.453Z"
}
```

