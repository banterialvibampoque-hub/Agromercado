// server.js
// Backend d'AgroMercado : reçoit les commandes et les demandes B2B du site,
// les enregistre dans une vraie base de données SQLite (agromercado.db) et
// envoie une notification par e-mail au propriétaire du site.

const express = require('express');
const cors = require('cors');
const path = require('path');
const db = require('./database');
const { notifierNouvelleCommande, notifierNouveauLeadB2B } = require('./emailer');
const { installerRoutesAuth, exigerAdmin, installerRoutesClients, exigerClient } = require('./auth');

const app = express();
const PORT = process.env.PORT || 3000;

app.disable('x-powered-by');

// En-têtes de sécurité de base
app.use((req, res, next) => {
    res.setHeader('X-Content-Type-Options', 'nosniff');
    res.setHeader('X-Frame-Options', 'DENY');
    res.setHeader('Referrer-Policy', 'same-origin');
    next();
});

app.use(cors());
app.use(express.json({ limit: '200kb' }));

// Connexion / déconnexion de l'administrateur (voir auth.js)
installerRoutesAuth(app);

// Comptes clients : inscription, connexion, déconnexion (voir auth.js)
installerRoutesClients(app);

// Sert le frontend (index.html, css, js, images) depuis le dossier ../frontend
app.use(express.static(path.join(__dirname, '../frontend')));

// ------------------------------------------------------------------
// COMMANDES
// ------------------------------------------------------------------

// Créer une nouvelle commande (réservé aux clients connectés)
app.post('/api/commandes', exigerClient, async (req, res) => {
    try {
        const { telephone, type_client, adresse, notes, total, articles } = req.body;

        // L'identité vient du compte connecté (pas du formulaire)
        const nom = (req.body.nom || '').trim() || req.client.nom;
        const email = req.client.email;

        if (!total || !Array.isArray(articles) || articles.length === 0) {
            return res.status(400).json({ erreur: 'Commande invalide : panier vide ou total manquant.' });
        }

        const commandeId = db.creerCommande({
            nom, email, telephone, type_client, adresse, notes, total, articles,
            client_id: req.client.id
        });
        const commandeComplete = db.listerCommandes().find(c => c.id === commandeId);

        // Notification par e-mail au propriétaire (ne bloque pas la réponse en cas d'échec)
        notifierNouvelleCommande(commandeComplete);

        res.status(201).json({ ok: true, commande: commandeComplete });
    } catch (err) {
        console.error(err);
        res.status(500).json({ erreur: 'Erreur lors de l’enregistrement de la commande.' });
    }
});

// Lister toutes les commandes (utilisé par le panneau d'administration)
app.get('/api/commandes', exigerAdmin, (req, res) => {
    try {
        res.json(db.listerCommandes());
    } catch (err) {
        console.error(err);
        res.status(500).json({ erreur: 'Erreur lors du chargement des commandes.' });
    }
});

// Mettre à jour le statut d'une commande (en attente → confirmée → en cours → terminée)
app.patch('/api/commandes/:id/statut', exigerAdmin, (req, res) => {
    try {
        const { statut } = req.body;
        const statutsValides = ['En attente', 'Confirmée', 'En cours', 'Terminée'];
        if (!statutsValides.includes(statut)) return res.status(400).json({ erreur: 'Statut invalide.' });

        db.mettreAJourStatutCommande(Number(req.params.id), statut);
        res.json({ ok: true });
    } catch (err) {
        console.error(err);
        res.status(500).json({ erreur: 'Erreur lors de la mise à jour du statut de la commande.' });
    }
});

// ------------------------------------------------------------------
// ACHETEURS B2B
// ------------------------------------------------------------------

app.post('/api/b2b', async (req, res) => {
    try {
        const { entreprise, type, contact, email, telephone, localisation, message } = req.body;

        if (!entreprise) {
            return res.status(400).json({ erreur: 'Nom de l’entreprise manquant.' });
        }

        const leadId = db.creerLeadB2B({ entreprise, type, contact, email, telephone, localisation, message });
        const leadComplet = db.listerLeadsB2B().find(l => l.id === leadId);

        notifierNouveauLeadB2B(leadComplet);

        res.status(201).json({ ok: true, lead: leadComplet });
    } catch (err) {
        console.error(err);
        res.status(500).json({ erreur: 'Erreur lors de l’enregistrement de la demande de partenariat.' });
    }
});

app.get('/api/b2b', exigerAdmin, (req, res) => {
    try {
        res.json(db.listerLeadsB2B());
    } catch (err) {
        console.error(err);
        res.status(500).json({ erreur: 'Erreur lors du chargement des demandes B2B.' });
    }
});

// ------------------------------------------------------------------
// AGRICULTEURS
// ------------------------------------------------------------------

app.get('/api/agriculteurs', (req, res) => {
    try {
        res.json(db.listerAgriculteurs());
    } catch (err) {
        console.error(err);
        res.status(500).json({ erreur: 'Erreur lors du chargement des agriculteurs.' });
    }
});

app.post('/api/agriculteurs', exigerAdmin, (req, res) => {
    try {
        if (!req.body.nom) {
            return res.status(400).json({ erreur: 'Nom de l’agriculteur manquant.' });
        }
        const id = db.creerAgriculteur(req.body);
        res.status(201).json({ ok: true, id });
    } catch (err) {
        console.error(err);
        res.status(500).json({ erreur: 'Erreur lors de la création de l’agriculteur.' });
    }
});

app.put('/api/agriculteurs/:id', exigerAdmin, (req, res) => {
    try {
        if (!req.body.nom) {
            return res.status(400).json({ erreur: 'Nom de l’agriculteur manquant.' });
        }
        db.mettreAJourAgriculteur(Number(req.params.id), req.body);
        res.json({ ok: true });
    } catch (err) {
        console.error(err);
        res.status(500).json({ erreur: 'Erreur lors de la modification de l’agriculteur.' });
    }
});

app.delete('/api/agriculteurs/:id', exigerAdmin, (req, res) => {
    try {
        db.supprimerAgriculteur(Number(req.params.id));
        res.json({ ok: true });
    } catch (err) {
        console.error(err);
        res.status(500).json({ erreur: 'Erreur lors de la suppression de l’agriculteur.' });
    }
});

// ------------------------------------------------------------------
// PRODUITS
// ------------------------------------------------------------------

app.get('/api/produits', (req, res) => {
    try {
        res.json(db.listerProduits());
    } catch (err) {
        console.error(err);
        res.status(500).json({ erreur: 'Erreur lors du chargement des produits.' });
    }
});

app.post('/api/produits', exigerAdmin, (req, res) => {
    try {
        if (!req.body.nom || !req.body.prix) {
            return res.status(400).json({ erreur: 'Le nom et le prix du produit sont obligatoires.' });
        }
        const id = db.creerProduit(req.body);
        res.status(201).json({ ok: true, id });
    } catch (err) {
        console.error(err);
        res.status(500).json({ erreur: 'Erreur lors de la création du produit.' });
    }
});

app.put('/api/produits/:id', exigerAdmin, (req, res) => {
    try {
        if (!req.body.nom || !req.body.prix) {
            return res.status(400).json({ erreur: 'Le nom et le prix du produit sont obligatoires.' });
        }
        db.mettreAJourProduit(Number(req.params.id), req.body);
        res.json({ ok: true });
    } catch (err) {
        console.error(err);
        res.status(500).json({ erreur: 'Erreur lors de la modification du produit.' });
    }
});

app.delete('/api/produits/:id', exigerAdmin, (req, res) => {
    try {
        db.supprimerProduit(Number(req.params.id));
        res.json({ ok: true });
    } catch (err) {
        console.error(err);
        res.status(500).json({ erreur: 'Erreur lors de la suppression du produit.' });
    }
});

// ------------------------------------------------------------------

app.get('/api/health', (req, res) => {
    res.json({ ok: true, message: 'Serveur AgroMercado en fonctionnement.' });
});

if (!process.env.ADMIN_PASSWORD_HASH) {
    console.warn('⚠️  Aucun mot de passe administrateur configuré : le panneau d’administration est verrouillé.');
    console.warn('   Lancez « npm run admin-password » puis ajoutez la ligne affichée dans backend/.env\n');
}

app.listen(PORT, () => {
    console.log(`\n🌱 Serveur AgroMercado en cours d’exécution sur http://localhost:${PORT}`);
    console.log(`   Base de données : agromercado.db (SQLite)\n`);
});