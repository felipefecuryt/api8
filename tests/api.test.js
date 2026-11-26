process.env.NODE_ENV = 'test';
process.env.JWT_SECRET = 'segredo-de-teste-com-mais-de-32-caracteres-aqui';
process.env.BCRYPT_ROUNDS = '4';

const { test, before, after, describe } = await import('node:test');
const assert = (await import('node:assert/strict')).default;
const { default: app } = await import('../src/app.js');
const { garantirAdmin } = await import('../src/services/auth.service.js');
const usuarioRepo = await import('../src/repositories/usuarioRepository.js');
const produtoRepo = await import('../src/repositories/produtoRepository.js');

let server;
let base;
let tokenAdmin;
let tokenComum;

const COMUM = { nome: 'Ana Souza', email: 'ana@exemplo.com', senha: 'senhaforte123' };
const ADMIN_EMAIL = 'admin@exemplo.com';
const ADMIN_SENHA = 'admin12345';

const req = async (metodo, rota, { corpo, token, raw } = {}) => {
  const headers = {};
  if (corpo !== undefined || raw !== undefined) headers['Content-Type'] = 'application/json';
  if (token) headers.Authorization = `Bearer ${token}`;

  const res = await fetch(`${base}${rota}`, {
    method: metodo,
    headers,
    body: raw ?? (corpo === undefined ? undefined : JSON.stringify(corpo))
  });

  return { status: res.status, corpo: await res.json().catch(() => null) };
};

const logar = async (email, senha) => {
  const { corpo } = await req('POST', '/login', { corpo: { email, senha } });
  return corpo.data.token;
};

/** Todo erro da API deve respeitar este contrato unico. */
const assertContratoErro = (corpo, status, code) => {
  assert.equal(corpo.status, status);
  assert.equal(corpo.error, code);
  assert.equal(typeof corpo.message, 'string');
  assert.ok(Array.isArray(corpo.details));
  assert.ok(!Number.isNaN(Date.parse(corpo.timestamp)));
  assert.equal(corpo.stack, undefined, 'a resposta nunca deve expor stack trace');
};

before(async () => {
  server = app.listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  base = `http://127.0.0.1:${server.address().port}`;
  await garantirAdmin();
  await req('POST', '/register', { corpo: COMUM });
  tokenAdmin = await logar(ADMIN_EMAIL, ADMIN_SENHA);
  tokenComum = await logar(COMUM.email, COMUM.senha);
});

after(() => server.close());

// ---------------------------------------------------------------------------
describe('Fluxo de sucesso: cadastro -> login -> rota protegida', () => {
  test('cadastro devolve 201 sem expor senha nem hash', async () => {
    const { status, corpo } = await req('POST', '/register', {
      corpo: { nome: 'Bruno Lima', email: 'bruno@exemplo.com', senha: 'senhaforte123' }
    });
    assert.equal(status, 201);
    assert.equal(corpo.data.perfil, 'comum');
    assert.ok(!JSON.stringify(corpo).includes('$2'), 'hash vazou na resposta');
    assert.ok(!JSON.stringify(corpo).includes('senhaforte123'), 'senha vazou na resposta');
  });

  test('login devolve token JWT com id e perfil no payload', async () => {
    const { status, corpo } = await req('POST', '/login', {
      corpo: { email: COMUM.email, senha: COMUM.senha }
    });
    assert.equal(status, 200);
    assert.equal(corpo.data.tokenType, 'Bearer');

    const payload = JSON.parse(Buffer.from(corpo.data.token.split('.')[1], 'base64url').toString());
    assert.equal(typeof payload.sub, 'number');
    assert.equal(payload.perfil, 'comum');
    assert.ok(payload.exp > payload.iat);
  });

  test('rota protegida aceita o token', async () => {
    const { status, corpo } = await req('GET', '/perfil', { token: tokenComum });
    assert.equal(status, 200);
    assert.equal(corpo.data.email, COMUM.email);
  });

  test('senha e salva como hash bcrypt, nunca em texto plano', async () => {
    const usuario = await usuarioRepo.findByEmail(COMUM.email);
    assert.ok(usuario.senhaHash.startsWith('$2'));
    assert.notEqual(usuario.senhaHash, COMUM.senha);
  });
});

// ---------------------------------------------------------------------------
describe('Erros esperados: 400, 401, 403, 404', () => {
  test('401 - rota protegida sem token', async () => {
    const { status, corpo } = await req('GET', '/perfil');
    assert.equal(status, 401);
    assertContratoErro(corpo, 401, 'TOKEN_MISSING');
  });

  test('401 - token adulterado', async () => {
    const { status, corpo } = await req('GET', '/perfil', {
      token: `${tokenComum.slice(0, -4)}aaaa`
    });
    assert.equal(status, 401);
    assertContratoErro(corpo, 401, 'TOKEN_INVALID');
  });

  test('401 - token expirado tem codigo proprio', async () => {
    const jwt = (await import('jsonwebtoken')).default;
    const expirado = jwt.sign({ sub: 1, perfil: 'comum' }, process.env.JWT_SECRET, {
      expiresIn: '-1s'
    });
    const { status, corpo } = await req('GET', '/perfil', { token: expirado });
    assert.equal(status, 401);
    assertContratoErro(corpo, 401, 'TOKEN_EXPIRED');
  });

  test('401 - credenciais incorretas, com a mesma resposta para e-mail inexistente', async () => {
    const senhaErrada = await req('POST', '/login', {
      corpo: { email: COMUM.email, senha: 'errada123' }
    });
    const inexistente = await req('POST', '/login', {
      corpo: { email: 'x@y.com', senha: 'errada123' }
    });
    assert.equal(senhaErrada.status, 401);
    assertContratoErro(senhaErrada.corpo, 401, 'INVALID_CREDENTIALS');
    assert.equal(senhaErrada.corpo.message, inexistente.corpo.message);
  });

  test('403 - perfil comum em rota administrativa', async () => {
    const { status, corpo } = await req('POST', '/produtos', {
      token: tokenComum,
      corpo: { nome: 'Produto Proibido', categoria: 'eletronicos', preco: 10 }
    });
    assert.equal(status, 403);
    assertContratoErro(corpo, 403, 'FORBIDDEN');
  });

  test('403 - perfil comum tentando listar usuarios', async () => {
    const { status } = await req('GET', '/usuarios', { token: tokenComum });
    assert.equal(status, 403);
  });

  test('401 (nao 403) quando nem ha token na rota administrativa', async () => {
    const { status } = await req('GET', '/usuarios');
    assert.equal(status, 401);
  });

  test('400 - dados invalidos no cadastro, com todos os campos acusados', async () => {
    const { status, corpo } = await req('POST', '/register', {
      corpo: { nome: 'Jo', email: 'invalido', senha: '123' }
    });
    assert.equal(status, 400);
    assertContratoErro(corpo, 400, 'VALIDATION_ERROR');
    const campos = corpo.details.map((d) => d.field);
    for (const campo of ['nome', 'email', 'senha']) assert.ok(campos.includes(campo), campo);
  });

  test('400 - corpo invalido ao criar produto', async () => {
    const { status, corpo } = await req('POST', '/produtos', {
      token: tokenAdmin,
      corpo: { nome: 'ab', categoria: 'inexistente', preco: -5 }
    });
    assert.equal(status, 400);
    assertContratoErro(corpo, 400, 'VALIDATION_ERROR');
  });

  test('400 - JSON malformado', async () => {
    const { status, corpo } = await req('POST', '/login', { raw: '{"email":"a@a.com",}' });
    assert.equal(status, 400);
    assertContratoErro(corpo, 400, 'BAD_JSON');
  });

  test('404 - recurso inexistente', async () => {
    const { status, corpo } = await req('GET', '/produtos/999999');
    assert.equal(status, 404);
    assertContratoErro(corpo, 404, 'NOT_FOUND');
  });

  test('404 - rota inexistente responde em JSON, nao em HTML', async () => {
    const { status, corpo } = await req('GET', '/rota-que-nao-existe');
    assert.equal(status, 404);
    assertContratoErro(corpo, 404, 'NOT_FOUND');
  });

  test('409 - e-mail duplicado', async () => {
    const { status, corpo } = await req('POST', '/register', { corpo: COMUM });
    assert.equal(status, 409);
    assertContratoErro(corpo, 409, 'USER_ALREADY_EXISTS');
  });
});

// ---------------------------------------------------------------------------
describe('CRUD de produtos com RBAC', () => {
  test('leitura e publica', async () => {
    const { status, corpo } = await req('GET', '/produtos?limit=3');
    assert.equal(status, 200);
    assert.equal(corpo.data.length, 3);
  });

  test('admin cria, le, atualiza e remove', async () => {
    const criacao = await req('POST', '/produtos', {
      token: tokenAdmin,
      corpo: { nome: 'Teclado Mecanico', categoria: 'eletronicos', preco: 349.9, estoque: 25 }
    });
    assert.equal(criacao.status, 201);
    const { id } = criacao.corpo.data;

    const leitura = await req('GET', `/produtos/${id}`);
    assert.equal(leitura.status, 200);
    assert.equal(leitura.corpo.data.nome, 'Teclado Mecanico');

    const atualizacao = await req('PUT', `/produtos/${id}`, {
      token: tokenAdmin,
      corpo: { preco: 299.9, estoque: 10 }
    });
    assert.equal(atualizacao.status, 200);
    assert.equal(atualizacao.corpo.data.preco, 299.9);
    assert.equal(
      atualizacao.corpo.data.nome,
      'Teclado Mecanico',
      'campos nao enviados devem ser preservados'
    );
    assert.ok(atualizacao.corpo.data.atualizadoEm);

    const remocao = await req('DELETE', `/produtos/${id}`, { token: tokenAdmin });
    assert.equal(remocao.status, 200);

    const depois = await req('GET', `/produtos/${id}`);
    assert.equal(depois.status, 404);
  });

  test('PUT com corpo vazio retorna 400', async () => {
    const { status } = await req('PUT', '/produtos/1', { token: tokenAdmin, corpo: {} });
    assert.equal(status, 400);
  });

  test('PUT e DELETE em id inexistente retornam 404', async () => {
    const put = await req('PUT', '/produtos/999999', { token: tokenAdmin, corpo: { preco: 10 } });
    const del = await req('DELETE', '/produtos/999999', { token: tokenAdmin });
    assert.equal(put.status, 404);
    assert.equal(del.status, 404);
  });

  test('perfil comum nao atualiza nem remove', async () => {
    const put = await req('PUT', '/produtos/1', { token: tokenComum, corpo: { preco: 1 } });
    const del = await req('DELETE', '/produtos/1', { token: tokenComum });
    assert.equal(put.status, 403);
    assert.equal(del.status, 403);
  });
});

// ---------------------------------------------------------------------------
describe('Paginacao, filtros e metadados', () => {
  test('meta traz o contrato completo', async () => {
    const { corpo } = await req('GET', '/produtos?page=2&limit=10');
    for (const campo of ['totalItems', 'itemsPerPage', 'currentPage', 'totalPages']) {
      assert.ok(campo in corpo.meta, `meta.${campo} ausente`);
    }
    assert.equal(corpo.meta.currentPage, 2);
    assert.equal(corpo.meta.totalPages, Math.ceil(corpo.meta.totalItems / 10));
  });

  test('limit acima do teto e reduzido a 100', async () => {
    const { corpo } = await req('GET', '/produtos?limit=9999999');
    assert.equal(corpo.meta.itemsPerPage, 100);
    assert.equal(corpo.data.length, 100);
  });

  test('filtros combinados e intervalo de preco', async () => {
    const { corpo } = await req(
      'GET',
      '/produtos?categoria=eletronicos&ativo=true&minPrice=100&maxPrice=500&limit=100'
    );
    assert.ok(
      corpo.data.every(
        (p) => p.categoria === 'eletronicos' && p.ativo && p.preco >= 100 && p.preco <= 500
      )
    );
  });

  test('ordenacao por preco desc', async () => {
    const { corpo } = await req('GET', '/produtos?sort=preco&order=desc&limit=50');
    const precos = corpo.data.map((p) => p.preco);
    assert.deepEqual(precos, [...precos].sort((a, b) => b - a));
  });

  test('sort fora da whitelist e parametro desconhecido retornam 400', async () => {
    assert.equal((await req('GET', '/produtos?sort=senhaHash')).status, 400);
    assert.equal((await req('GET', '/produtos?pagina=2')).status, 400);
  });

  test('meta.links preserva filtros e navega para a pagina seguinte', async () => {
    const primeira = await req('GET', '/produtos?categoria=livros&sort=preco&order=desc&limit=5');
    assert.ok(primeira.corpo.meta.links.next.includes('categoria=livros'));
    assert.equal(primeira.corpo.meta.links.prev, null);

    const segunda = await req('GET', primeira.corpo.meta.links.next);
    assert.equal(segunda.status, 200);
    assert.equal(segunda.corpo.meta.currentPage, 2);
  });
});

// ---------------------------------------------------------------------------
describe('Documentacao e seguranca de configuracao', () => {
  test('/api-docs responde', async () => {
    const res = await fetch(`${base}/api-docs/`);
    assert.equal(res.status, 200);
  });

  test('/api-docs.json documenta todas as rotas e o bearerAuth', async () => {
    const { status, corpo } = await req('GET', '/api-docs.json');
    assert.equal(status, 200);
    assert.equal(corpo.components.securitySchemes.bearerAuth.bearerFormat, 'JWT');
    for (const rota of [
      '/register',
      '/login',
      '/perfil',
      '/produtos',
      '/produtos/{id}',
      '/usuarios',
      '/usuarios/{id}'
    ]) {
      assert.ok(corpo.paths[rota], `${rota} ausente na documentacao`);
    }
  });

  test('a documentacao nao expoe segredos', async () => {
    const { corpo } = await req('GET', '/api-docs.json');
    assert.ok(
      !JSON.stringify(corpo).includes(process.env.JWT_SECRET),
      'JWT_SECRET apareceu na documentacao'
    );
  });

  test('nenhuma resposta de erro vaza stack trace, SQL ou caminho de arquivo', async () => {
    const respostas = [
      await req('GET', '/perfil'),
      await req('GET', '/nao-existe'),
      await req('GET', '/produtos/999999'),
      await req('POST', '/produtos', {
        token: tokenComum,
        corpo: { nome: 'x', categoria: 'livros', preco: 1 }
      })
    ];

    for (const r of respostas) {
      assert.equal(r.corpo.stack, undefined);
      assert.ok(!/src[\\/]|node_modules|SELECT |TypeError/i.test(JSON.stringify(r.corpo)));
    }
  });

  test('admin lista usuarios sem nenhum hash na resposta', async () => {
    const { status, corpo } = await req('GET', '/usuarios', { token: tokenAdmin });
    assert.equal(status, 200);
    assert.ok(!JSON.stringify(corpo).includes('$2'));
  });

  test('reset dos repositorios devolve a base ao estado inicial', async () => {
    const antes = (await produtoRepo.list()).length;
    await produtoRepo.create({ nome: 'Temporario', categoria: 'livros', preco: 1 });
    assert.equal((await produtoRepo.list()).length, antes + 1);
    produtoRepo.reset();
    assert.equal((await produtoRepo.list()).length, 150);
  });
});
