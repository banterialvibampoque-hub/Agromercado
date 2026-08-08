// server.js
// Backend do AgroMercado: recebe pedidos e leads B2B do site, guarda-os
// numa base de dados SQLite real (agromercado.db) e envia notificação por
// email ao dono do site.

const express = require('express');
const cors = require('cors');
const db = require('./database');
const { notificarNovoPedido, notificarNovoLeadB2B } = require('./emailer');

const app = express();
const PORT = process.env.PORT || 3000;

app.use(cors());
app.use(express.json());

// ------------------------------------------------------------------
// PEDIDOS
// ------------------------------------------------------------------

// Criar um novo pedido (chamado pelo Checkout do site)
app.post('/api/pedidos', async (req, res) => {
    try {
        const { nome, email, telefone, tipo_cliente, morada, notas, total, itens } = req.body;

        if (!nome || !email || !total) {
            return res.status(400).json({ erro: 'Campos obrigatórios em falta (nome, email, total).' });
        }

        const pedidoId = db.criarPedido({ nome, email, telefone, tipo_cliente, morada, notas, total, itens });
        const [pedidoCompleto] = db.listarPedidos().filter(p => p.id === pedidoId);

        // Notificação por email ao dono do site (não bloqueia a resposta se falhar)
        notificarNovoPedido(pedidoCompleto);

        res.status(201).json({ ok: true, pedido: pedidoCompleto });
    } catch (err) {
        console.error(err);
        res.status(500).json({ erro: 'Erro ao guardar o pedido.' });
    }
});

// Listar todos os pedidos (usado pelo Painel de Administração)
app.get('/api/pedidos', (req, res) => {
    try {
        res.json(db.listarPedidos());
    } catch (err) {
        console.error(err);
        res.status(500).json({ erro: 'Erro ao carregar pedidos.' });
    }
});

// Atualizar o estado de um pedido (Pendente → Confirmado → Em Curso → Concluído)
app.patch('/api/pedidos/:id/estado', (req, res) => {
    try {
        const { estado } = req.body;
        if (!estado) return res.status(400).json({ erro: 'Estado em falta.' });

        db.atualizarEstadoPedido(Number(req.params.id), estado);
        res.json({ ok: true });
    } catch (err) {
        console.error(err);
        res.status(500).json({ erro: 'Erro ao atualizar estado do pedido.' });
    }
});

// ------------------------------------------------------------------
// COMPRADORES B2B
// ------------------------------------------------------------------

app.post('/api/b2b', async (req, res) => {
    try {
        const { empresa, tipo, contacto, email, telefone, localizacao, mensagem } = req.body;

        if (!empresa) {
            return res.status(400).json({ erro: 'Nome da empresa em falta.' });
        }

        const leadId = db.criarLeadB2B({ empresa, tipo, contacto, email, telefone, localizacao, mensagem });
        const leadCompleto = db.listarLeadsB2B().find(l => l.id === leadId);

        notificarNovoLeadB2B(leadCompleto);

        res.status(201).json({ ok: true, lead: leadCompleto });
    } catch (err) {
        console.error(err);
        res.status(500).json({ erro: 'Erro ao guardar o pedido de parceria.' });
    }
});

app.get('/api/b2b', (req, res) => {
    try {
        res.json(db.listarLeadsB2B());
    } catch (err) {
        console.error(err);
        res.status(500).json({ erro: 'Erro ao carregar pedidos B2B.' });
    }
});

// ------------------------------------------------------------------
// AGRICULTORES
// ------------------------------------------------------------------

app.get('/api/agricultores', (req, res) => {
    try {
        res.json(db.listarAgricultores());
    } catch (err) {
        console.error(err);
        res.status(500).json({ erro: 'Erro ao carregar agricultores.' });
    }
});

app.post('/api/agricultores', (req, res) => {
    try {
        if (!req.body.nome) {
            return res.status(400).json({ erro: 'Nome do agricultor em falta.' });
        }
        const id = db.criarAgricultor(req.body);
        res.status(201).json({ ok: true, id });
    } catch (err) {
        console.error(err);
        res.status(500).json({ erro: 'Erro ao criar agricultor.' });
    }
});

app.put('/api/agricultores/:id', (req, res) => {
    try {
        if (!req.body.nome) {
            return res.status(400).json({ erro: 'Nome do agricultor em falta.' });
        }
        db.atualizarAgricultor(Number(req.params.id), req.body);
        res.json({ ok: true });
    } catch (err) {
        console.error(err);
        res.status(500).json({ erro: 'Erro ao atualizar agricultor.' });
    }
});

app.delete('/api/agricultores/:id', (req, res) => {
    try {
        db.apagarAgricultor(Number(req.params.id));
        res.json({ ok: true });
    } catch (err) {
        console.error(err);
        res.status(500).json({ erro: 'Erro ao apagar agricultor.' });
    }
});

// ------------------------------------------------------------------
// PRODUTOS
// ------------------------------------------------------------------

app.get('/api/produtos', (req, res) => {
    try {
        res.json(db.listarProdutos());
    } catch (err) {
        console.error(err);
        res.status(500).json({ erro: 'Erro ao carregar produtos.' });
    }
});

app.post('/api/produtos', (req, res) => {
    try {
        if (!req.body.nome || !req.body.preco) {
            return res.status(400).json({ erro: 'Nome e preço do produto são obrigatórios.' });
        }
        const id = db.criarProduto(req.body);
        res.status(201).json({ ok: true, id });
    } catch (err) {
        console.error(err);
        res.status(500).json({ erro: 'Erro ao criar produto.' });
    }
});

app.put('/api/produtos/:id', (req, res) => {
    try {
        if (!req.body.nome || !req.body.preco) {
            return res.status(400).json({ erro: 'Nome e preço do produto são obrigatórios.' });
        }
        db.atualizarProduto(Number(req.params.id), req.body);
        res.json({ ok: true });
    } catch (err) {
        console.error(err);
        res.status(500).json({ erro: 'Erro ao atualizar produto.' });
    }
});

app.delete('/api/produtos/:id', (req, res) => {
    try {
        db.apagarProduto(Number(req.params.id));
        res.json({ ok: true });
    } catch (err) {
        console.error(err);
        res.status(500).json({ erro: 'Erro ao apagar produto.' });
    }
});

// ------------------------------------------------------------------

app.get('/api/health', (req, res) => {
    res.json({ ok: true, mensagem: 'Servidor AgroMercado a funcionar.' });
});

app.listen(PORT, () => {
    console.log(`\n🌱 Servidor AgroMercado a correr em http://localhost:${PORT}`);
    console.log(`   Base de dados: agromercado.db (SQLite)\n`);
});
