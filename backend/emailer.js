// emailer.js
// Envoie un email de notification au propriétaire du site
// lorsqu'une nouvelle commande est reçue.
//
// Pour activer les notifications, remplissez le fichier .env
// avec les identifiants SMTP. Si les informations ne sont pas
// configurées, le serveur continue de fonctionner normalement.
// Les commandes seront enregistrées dans la base de données,
// mais aucun email ne sera envoyé.

require('dotenv').config();
const nodemailer = require('nodemailer');

const smtpConfigure =
    process.env.SMTP_HOST &&
    process.env.SMTP_USER &&
    process.env.SMTP_PASS;

let transporteur = null;

if (smtpConfigure) {
    transporteur = nodemailer.createTransport({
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
        '⚠️  SMTP non configuré (fichier .env manquant ou incomplet).\n' +
        '   Les commandes continueront à être enregistrées dans la base de données,\n' +
        '   mais aucun email de notification ne sera envoyé.\n' +
        '   Consultez le fichier README.md pour configurer l’envoi des emails.'
    );
}

// Formater un prix en FCFA
function formaterPrixFCFA(prix) {
    return `${Number(prix).toLocaleString('fr-FR')} FCFA`;
}

// Notification lorsqu'une nouvelle commande est reçue
async function notifierNouvelleCommande(commande) {
    if (!transporteur) return;

    const articlesTexte = (commande.articles || [])
        .map(
            a =>
                `  • ${a.quantite}x ${a.nom_produit} (${a.agriculteur || '—'}) — ${formaterPrixFCFA(
                    a.prix * a.quantite
                )}`
        )
        .join('\n');

    const destinataire = process.env.OWNER_EMAIL || process.env.SMTP_USER;

    try {
        await transporteur.sendMail({
            from: `"AgroMercado" <${process.env.SMTP_USER}>`,
            to: destinataire,
            subject: `🧾 Nouvelle commande #CMD-${commande.id} — ${commande.nom}`,
            text:
`Nouvelle commande reçue sur AgroMercado !

Commande : #CMD-${commande.id}
Client : ${commande.nom}
Email : ${commande.email}
Téléphone : ${commande.telephone || '—'}
Type de client : ${commande.type_client || '—'}
Adresse de livraison : ${commande.adresse || '—'}
Notes : ${commande.notes || '—'}

Articles :
${articlesTexte || '  (aucun article)'}

Total : ${formaterPrixFCFA(commande.total)}

Consultez le panneau d'administration pour gérer cette commande.`
        });

        console.log(
            `📧 Email de notification envoyé à ${destinataire} (commande #${commande.id})`
        );
    } catch (err) {
        console.error(
            "Erreur lors de l'envoi de l'email de notification :",
            err.message
        );
    }
}

// Notification lorsqu'une nouvelle demande de partenariat B2B est reçue
async function notifierNouveauLeadB2B(lead) {
    if (!transporteur) return;

    const destinataire = process.env.OWNER_EMAIL || process.env.SMTP_USER;

    try {
        await transporteur.sendMail({
            from: `"AgroMercado" <${process.env.SMTP_USER}>`,
            to: destinataire,
            subject: `🏢 Nouvelle demande de partenariat B2B — ${lead.entreprise}`,
            text:
`Nouvelle demande de partenariat B2B reçue !

Entreprise : ${lead.entreprise}
Type : ${lead.type || '—'}
Personne à contacter : ${lead.contact || '—'}
Email : ${lead.email || '—'}
Téléphone : ${lead.telephone || '—'}
Localisation : ${lead.localisation || '—'}

Message :
${lead.message || '—'}`
        });

        console.log(
            `📧 Email de notification B2B envoyé à ${destinataire}`
        );
    } catch (err) {
        console.error(
            "Erreur lors de l'envoi de l'email de notification B2B :",
            err.message
        );
    }
}

module.exports = {
    notifierNouvelleCommande,
    notifierNouveauLeadB2B
};