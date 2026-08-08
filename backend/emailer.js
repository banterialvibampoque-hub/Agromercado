// emailer.js
// Envia um email de notificação ao dono do site sempre que chega um pedido novo.
//
// Para ativar, preenche o ficheiro .env (copia .env.example) com as
// credenciais SMTP. Se não preencheres, o servidor continua a funcionar
// normalmente — só não envia emails (fica só registado na base de dados).

require('dotenv').config();
const nodemailer = require('nodemailer');

const smtpConfigured = process.env.SMTP_HOST && process.env.SMTP_USER && process.env.SMTP_PASS;

let transporter = null;

if (smtpConfigured) {
    transporter = nodemailer.createTransport({
        host: process.env.SMTP_HOST,
        port: Number(process.env.SMTP_PORT) || 587,
        secure: Number(process.env.SMTP_PORT) === 465,
        auth: {
            user: process.env.SMTP_USER,
            pass: process.env.SMTP_PASS
        }
    });
} else {
    console.warn(
        '⚠️  SMTP não configurado (ficheiro .env em falta ou incompleto).\n' +
        '   Os pedidos vão continuar a ser guardados na base de dados normalmente,\n' +
        '   mas não serão enviados emails de notificação.\n' +
        '   Ver README.md para configurar o envio de email.'
    );
}

async function notificarNovoPedido(pedido) {
    if (!transporter) return;

    const itensTexto = (pedido.itens || [])
        .map(i => `  • ${i.quantidade}x ${i.nome_produto} (${i.agricultor}) — €${(i.preco * i.quantidade).toFixed(2)}`)
        .join('\n');

    const destino = process.env.OWNER_EMAIL || process.env.SMTP_USER;

    try {
        await transporter.sendMail({
            from: `"AgroMercado" <${process.env.SMTP_USER}>`,
            to: destino,
            subject: `🧾 Nova encomenda #PED-${pedido.id} — ${pedido.nome}`,
            text:
`Nova encomenda recebida no AgroMercado!

Pedido: #PED-${pedido.id}
Cliente: ${pedido.nome}
Email: ${pedido.email}
Telefone: ${pedido.telefone || '—'}
Tipo de cliente: ${pedido.tipo_cliente || '—'}
Morada de entrega: ${pedido.morada || '—'}
Notas: ${pedido.notas || '—'}

Itens:
${itensTexto || '  (sem itens)'}

Total: €${pedido.total.toFixed(2)}

Consulta o Painel de Administração para gerir este pedido.`
        });
        console.log(`📧 Email de notificação enviado para ${destino} (pedido #${pedido.id})`);
    } catch (err) {
        console.error('Erro ao enviar email de notificação:', err.message);
    }
}

async function notificarNovoLeadB2B(lead) {
    if (!transporter) return;

    const destino = process.env.OWNER_EMAIL || process.env.SMTP_USER;

    try {
        await transporter.sendMail({
            from: `"AgroMercado" <${process.env.SMTP_USER}>`,
            to: destino,
            subject: `🏢 Novo pedido de parceria B2B — ${lead.empresa}`,
            text:
`Novo pedido de parceria B2B recebido!

Empresa: ${lead.empresa}
Tipo: ${lead.tipo || '—'}
Pessoa de contacto: ${lead.contacto || '—'}
Email: ${lead.email || '—'}
Telefone: ${lead.telefone || '—'}
Localização: ${lead.localizacao || '—'}

Mensagem:
${lead.mensagem || '—'}`
        });
        console.log(`📧 Email de notificação B2B enviado para ${destino}`);
    } catch (err) {
        console.error('Erro ao enviar email de notificação B2B:', err.message);
    }
}

module.exports = { notificarNovoPedido, notificarNovoLeadB2B };
