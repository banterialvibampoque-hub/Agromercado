// database.js
// Base de dados SQLite real, persistida em disco (ficheiro agromercado.db).
// Usa o módulo nativo node:sqlite do Node.js 22+ — não precisa de dependências
// externas nem de compilação.

const { DatabaseSync } = require('node:sqlite');
const path = require('path');

const dbPath = path.join(__dirname, 'agromercado.db');
const db = new DatabaseSync(dbPath);

// ------------------------------------------------------------------
// Esquema da base de dados
// ------------------------------------------------------------------

db.exec(`
    CREATE TABLE IF NOT EXISTS pedidos (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        nome TEXT NOT NULL,
        email TEXT NOT NULL,
        telefone TEXT,
        tipo_cliente TEXT,
        morada TEXT,
        notas TEXT,
        total REAL NOT NULL,
        estado TEXT NOT NULL DEFAULT 'Pendente',
        criado_em TEXT NOT NULL DEFAULT (datetime('now'))
    );
`);

db.exec(`
    CREATE TABLE IF NOT EXISTS pedido_itens (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        pedido_id INTEGER NOT NULL,
        nome_produto TEXT NOT NULL,
        agricultor TEXT,
        preco REAL NOT NULL,
        unidade TEXT,
        quantidade INTEGER NOT NULL,
        FOREIGN KEY (pedido_id) REFERENCES pedidos(id) ON DELETE CASCADE
    );
`);

db.exec(`
    CREATE TABLE IF NOT EXISTS b2b_leads (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        empresa TEXT NOT NULL,
        tipo TEXT,
        contacto TEXT,
        email TEXT,
        telefone TEXT,
        localizacao TEXT,
        mensagem TEXT,
        criado_em TEXT NOT NULL DEFAULT (datetime('now'))
    );
`);

db.exec(`
    CREATE TABLE IF NOT EXISTS agricultores (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        nome TEXT NOT NULL UNIQUE,
        quinta TEXT,
        localizacao TEXT,
        rating REAL DEFAULT 5,
        reviews INTEGER DEFAULT 0,
        bio TEXT,
        certificacoes TEXT,
        telefone TEXT,
        email TEXT,
        morada TEXT,
        foto TEXT,
        banner TEXT,
        criado_em TEXT NOT NULL DEFAULT (datetime('now'))
    );
`);

db.exec(`
    CREATE TABLE IF NOT EXISTS produtos (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        nome TEXT NOT NULL,
        categoria TEXT,
        regiao TEXT,
        agricultor TEXT,
        preco REAL NOT NULL,
        unidade TEXT,
        stock INTEGER DEFAULT 0,
        colheita TEXT,
        certificacao TEXT,
        descricao TEXT,
        imagem TEXT,
        criado_em TEXT NOT NULL DEFAULT (datetime('now'))
    );
`);

// ------------------------------------------------------------------
// Funções auxiliares (Agricultores)
// ------------------------------------------------------------------

function criarAgricultor(dados) {
    const stmt = db.prepare(`
        INSERT INTO agricultores (nome, quinta, localizacao, rating, reviews, bio, certificacoes, telefone, email, morada, foto, banner)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    const result = stmt.run(
        dados.nome, dados.quinta || null, dados.localizacao || null,
        dados.rating || 5, dados.reviews || 0, dados.bio || null,
        dados.certificacoes || null, dados.telefone || null, dados.email || null,
        dados.morada || null, dados.foto || null, dados.banner || null
    );
    return Number(result.lastInsertRowid);
}

function listarAgricultores() {
    return db.prepare(`SELECT * FROM agricultores ORDER BY nome ASC`).all();
}

function atualizarAgricultor(id, dados) {
    const stmt = db.prepare(`
        UPDATE agricultores SET
            nome = ?, quinta = ?, localizacao = ?, rating = ?, reviews = ?,
            bio = ?, certificacoes = ?, telefone = ?, email = ?, morada = ?, foto = ?, banner = ?
        WHERE id = ?
    `);
    stmt.run(
        dados.nome, dados.quinta || null, dados.localizacao || null,
        dados.rating || 5, dados.reviews || 0, dados.bio || null,
        dados.certificacoes || null, dados.telefone || null, dados.email || null,
        dados.morada || null, dados.foto || null, dados.banner || null,
        id
    );
}

function apagarAgricultor(id) {
    db.prepare(`DELETE FROM agricultores WHERE id = ?`).run(id);
}

// ------------------------------------------------------------------
// Funções auxiliares (Produtos)
// ------------------------------------------------------------------

function criarProduto(dados) {
    const stmt = db.prepare(`
        INSERT INTO produtos (nome, categoria, regiao, agricultor, preco, unidade, stock, colheita, certificacao, descricao, imagem)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    const result = stmt.run(
        dados.nome, dados.categoria || null, dados.regiao || null, dados.agricultor || null,
        dados.preco, dados.unidade || 'un', dados.stock || 0, dados.colheita || null,
        dados.certificacao || null, dados.descricao || null, dados.imagem || null
    );
    return Number(result.lastInsertRowid);
}

function listarProdutos() {
    return db.prepare(`SELECT * FROM produtos ORDER BY id DESC`).all();
}

function atualizarProduto(id, dados) {
    const stmt = db.prepare(`
        UPDATE produtos SET
            nome = ?, categoria = ?, regiao = ?, agricultor = ?, preco = ?,
            unidade = ?, stock = ?, colheita = ?, certificacao = ?, descricao = ?, imagem = ?
        WHERE id = ?
    `);
    stmt.run(
        dados.nome, dados.categoria || null, dados.regiao || null, dados.agricultor || null,
        dados.preco, dados.unidade || 'un', dados.stock || 0, dados.colheita || null,
        dados.certificacao || null, dados.descricao || null, dados.imagem || null,
        id
    );
}

function apagarProduto(id) {
    db.prepare(`DELETE FROM produtos WHERE id = ?`).run(id);
}

// ------------------------------------------------------------------
// Funções auxiliares (Pedidos)
// ------------------------------------------------------------------

function criarPedido({ nome, email, telefone, tipo_cliente, morada, notas, total, itens }) {
    const insertPedido = db.prepare(`
        INSERT INTO pedidos (nome, email, telefone, tipo_cliente, morada, notas, total)
        VALUES (?, ?, ?, ?, ?, ?, ?)
    `);
    const result = insertPedido.run(nome, email, telefone || null, tipo_cliente || null, morada || null, notas || null, total);
    const pedidoId = Number(result.lastInsertRowid);

    const insertItem = db.prepare(`
        INSERT INTO pedido_itens (pedido_id, nome_produto, agricultor, preco, unidade, quantidade)
        VALUES (?, ?, ?, ?, ?, ?)
    `);
    for (const item of itens || []) {
        insertItem.run(pedidoId, item.name, item.agricultor || null, item.price, item.unidade || null, item.quantity);
    }

    return pedidoId;
}

function listarPedidos() {
    const pedidos = db.prepare(`SELECT * FROM pedidos ORDER BY id DESC`).all();
    const itensStmt = db.prepare(`SELECT * FROM pedido_itens WHERE pedido_id = ?`);

    return pedidos.map(p => ({
        ...p,
        itens: itensStmt.all(p.id)
    }));
}

function atualizarEstadoPedido(id, novoEstado) {
    db.prepare(`UPDATE pedidos SET estado = ? WHERE id = ?`).run(novoEstado, id);
}

// ------------------------------------------------------------------
// Funções auxiliares (Compradores B2B)
// ------------------------------------------------------------------

function criarLeadB2B({ empresa, tipo, contacto, email, telefone, localizacao, mensagem }) {
    const stmt = db.prepare(`
        INSERT INTO b2b_leads (empresa, tipo, contacto, email, telefone, localizacao, mensagem)
        VALUES (?, ?, ?, ?, ?, ?, ?)
    `);
    const result = stmt.run(empresa, tipo || null, contacto || null, email || null, telefone || null, localizacao || null, mensagem || null);
    return Number(result.lastInsertRowid);
}

function listarLeadsB2B() {
    return db.prepare(`SELECT * FROM b2b_leads ORDER BY id DESC`).all();
}

module.exports = {
    criarPedido,
    listarPedidos,
    atualizarEstadoPedido,
    criarLeadB2B,
    listarLeadsB2B,
    criarAgricultor,
    listarAgricultores,
    atualizarAgricultor,
    apagarAgricultor,
    criarProduto,
    listarProdutos,
    atualizarProduto,
    apagarProduto
};
