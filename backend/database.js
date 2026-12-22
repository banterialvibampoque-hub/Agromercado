// database.js
// Base de données SQLite réelle, enregistrée sur disque (fichier agromercado.db).
// Utilise le module natif node:sqlite de Node.js 22+ : aucune dépendance
// externe ni compilation nécessaire.

const { DatabaseSync } = require('node:sqlite');
const path = require('path');

const dbPath = path.join(__dirname, 'agromercado.db');
const db = new DatabaseSync(dbPath);

// ------------------------------------------------------------------
// Schéma de la base de données
// ------------------------------------------------------------------

db.exec(`
    CREATE TABLE IF NOT EXISTS commandes (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        nom TEXT NOT NULL,
        email TEXT NOT NULL,
        telephone TEXT,
        type_client TEXT,
        adresse TEXT,
        notes TEXT,
        total REAL NOT NULL,
        statut TEXT NOT NULL DEFAULT 'En attente',
        cree_le TEXT NOT NULL DEFAULT (datetime('now'))
    );
`);

// Comptes clients : seul le hash du mot de passe est enregistré
db.exec(`
    CREATE TABLE IF NOT EXISTS clients (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        nom TEXT NOT NULL,
        email TEXT NOT NULL UNIQUE,
        telephone TEXT,
        mot_de_passe_hash TEXT NOT NULL,
        cree_le TEXT NOT NULL DEFAULT (datetime('now'))
    );
`);

// Migration : lie chaque commande au compte du client (sans supprimer la base existante)
const colonnesCommandes = db.prepare(`PRAGMA table_info(commandes)`).all().map(c => c.name);
if (!colonnesCommandes.includes('client_id')) {
    db.exec(`ALTER TABLE commandes ADD COLUMN client_id INTEGER`);
}

db.exec(`
    CREATE TABLE IF NOT EXISTS commande_articles (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        commande_id INTEGER NOT NULL,
        nom_produit TEXT NOT NULL,
        agriculteur TEXT,
        prix REAL NOT NULL,
        unite TEXT,
        quantite INTEGER NOT NULL,
        FOREIGN KEY (commande_id) REFERENCES commandes(id) ON DELETE CASCADE
    );
`);

db.exec(`
    CREATE TABLE IF NOT EXISTS leads_b2b (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        entreprise TEXT NOT NULL,
        type TEXT,
        contact TEXT,
        email TEXT,
        telephone TEXT,
        localisation TEXT,
        message TEXT,
        cree_le TEXT NOT NULL DEFAULT (datetime('now'))
    );
`);

db.exec(`
    CREATE TABLE IF NOT EXISTS agriculteurs (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        nom TEXT NOT NULL UNIQUE,
        ferme TEXT,
        localisation TEXT,
        note REAL DEFAULT 5,
        avis INTEGER DEFAULT 0,
        bio TEXT,
        certifications TEXT,
        telephone TEXT,
        email TEXT,
        adresse TEXT,
        photo TEXT,
        banniere TEXT,
        cree_le TEXT NOT NULL DEFAULT (datetime('now'))
    );
`);

db.exec(`
    CREATE TABLE IF NOT EXISTS produits (
        id INTEGER PRIMARY KEY AUTOINCREMENT,
        nom TEXT NOT NULL,
        categorie TEXT,
        region TEXT,
        agriculteur TEXT,
        prix REAL NOT NULL,
        unite TEXT,
        stock INTEGER DEFAULT 0,
        recolte TEXT,
        certification TEXT,
        description TEXT,
        image TEXT,
        cree_le TEXT NOT NULL DEFAULT (datetime('now'))
    );
`);

// ------------------------------------------------------------------
// Fonctions utilitaires (Agriculteurs)
// ------------------------------------------------------------------

function creerAgriculteur(donnees) {
    const stmt = db.prepare(`
        INSERT INTO agriculteurs (nom, ferme, localisation, note, avis, bio, certifications, telephone, email, adresse, photo, banniere)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    const result = stmt.run(
        donnees.nom, donnees.ferme || null, donnees.localisation || null,
        donnees.note || 5, donnees.avis || 0, donnees.bio || null,
        donnees.certifications || null, donnees.telephone || null, donnees.email || null,
        donnees.adresse || null, donnees.photo || null, donnees.banniere || null
    );
    return Number(result.lastInsertRowid);
}

function listerAgriculteurs() {
    return db.prepare(`SELECT * FROM agriculteurs ORDER BY nom ASC`).all();
}

function mettreAJourAgriculteur(id, donnees) {
    const stmt = db.prepare(`
        UPDATE agriculteurs SET
            nom = ?, ferme = ?, localisation = ?, note = ?, avis = ?,
            bio = ?, certifications = ?, telephone = ?, email = ?, adresse = ?, photo = ?, banniere = ?
        WHERE id = ?
    `);
    stmt.run(
        donnees.nom, donnees.ferme || null, donnees.localisation || null,
        donnees.note || 5, donnees.avis || 0, donnees.bio || null,
        donnees.certifications || null, donnees.telephone || null, donnees.email || null,
        donnees.adresse || null, donnees.photo || null, donnees.banniere || null,
        id
    );
}

function supprimerAgriculteur(id) {
    db.prepare(`DELETE FROM agriculteurs WHERE id = ?`).run(id);
}

// ------------------------------------------------------------------
// Fonctions utilitaires (Produits)
// ------------------------------------------------------------------

function creerProduit(donnees) {
    const stmt = db.prepare(`
        INSERT INTO produits (nom, categorie, region, agriculteur, prix, unite, stock, recolte, certification, description, image)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?)
    `);
    const result = stmt.run(
        donnees.nom, donnees.categorie || null, donnees.region || null, donnees.agriculteur || null,
        donnees.prix, donnees.unite || 'un', donnees.stock || 0, donnees.recolte || null,
        donnees.certification || null, donnees.description || null, donnees.image || null
    );
    return Number(result.lastInsertRowid);
}

function listerProduits() {
    return db.prepare(`SELECT * FROM produits ORDER BY id DESC`).all();
}

function mettreAJourProduit(id, donnees) {
    const stmt = db.prepare(`
        UPDATE produits SET
            nom = ?, categorie = ?, region = ?, agriculteur = ?, prix = ?,
            unite = ?, stock = ?, recolte = ?, certification = ?, description = ?, image = ?
        WHERE id = ?
    `);
    stmt.run(
        donnees.nom, donnees.categorie || null, donnees.region || null, donnees.agriculteur || null,
        donnees.prix, donnees.unite || 'un', donnees.stock || 0, donnees.recolte || null,
        donnees.certification || null, donnees.description || null, donnees.image || null,
        id
    );
}

function supprimerProduit(id) {
    db.prepare(`DELETE FROM produits WHERE id = ?`).run(id);
}

// ------------------------------------------------------------------
// Fonctions utilitaires (Commandes)
// ------------------------------------------------------------------

function creerCommande({ nom, email, telephone, type_client, adresse, notes, total, articles, client_id }) {
    const insererCommande = db.prepare(`
        INSERT INTO commandes (nom, email, telephone, type_client, adresse, notes, total, client_id)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    `);
    const result = insererCommande.run(nom, email, telephone || null, type_client || null, adresse || null, notes || null, total, client_id || null);
    const commandeId = Number(result.lastInsertRowid);

    const insererArticle = db.prepare(`
        INSERT INTO commande_articles (commande_id, nom_produit, agriculteur, prix, unite, quantite)
        VALUES (?, ?, ?, ?, ?, ?)
    `);
    for (const article of articles || []) {
        insererArticle.run(commandeId, article.nom, article.agriculteur || null, article.prix, article.unite || null, article.quantite);
    }

    return commandeId;
}

function listerCommandes() {
    const commandes = db.prepare(`SELECT * FROM commandes ORDER BY id DESC`).all();
    const articlesStmt = db.prepare(`SELECT * FROM commande_articles WHERE commande_id = ?`);

    return commandes.map(c => ({
        ...c,
        articles: articlesStmt.all(c.id)
    }));
}

function mettreAJourStatutCommande(id, nouveauStatut) {
    db.prepare(`UPDATE commandes SET statut = ? WHERE id = ?`).run(nouveauStatut, id);
}

// ------------------------------------------------------------------
// Fonctions utilitaires (Acheteurs B2B)
// ------------------------------------------------------------------

function creerLeadB2B({ entreprise, type, contact, email, telephone, localisation, message }) {
    const stmt = db.prepare(`
        INSERT INTO leads_b2b (entreprise, type, contact, email, telephone, localisation, message)
        VALUES (?, ?, ?, ?, ?, ?, ?)
    `);
    const result = stmt.run(entreprise, type || null, contact || null, email || null, telephone || null, localisation || null, message || null);
    return Number(result.lastInsertRowid);
}

function listerLeadsB2B() {
    return db.prepare(`SELECT * FROM leads_b2b ORDER BY id DESC`).all();
}

// ------------------------------------------------------------------
// Fonctions utilitaires (Clients)
// ------------------------------------------------------------------

function creerClient({ nom, email, telephone, mot_de_passe_hash }) {
    const result = db.prepare(`
        INSERT INTO clients (nom, email, telephone, mot_de_passe_hash)
        VALUES (?, ?, ?, ?)
    `).run(nom, email, telephone || null, mot_de_passe_hash);
    return Number(result.lastInsertRowid);
}

function trouverClientParEmail(email) {
    return db.prepare(`SELECT * FROM clients WHERE email = ?`).get(email);
}

function trouverClientParId(id) {
    return db.prepare(`SELECT * FROM clients WHERE id = ?`).get(id);
}

module.exports = {
    creerClient,
    trouverClientParEmail,
    trouverClientParId,
    creerCommande,
    listerCommandes,
    mettreAJourStatutCommande,
    creerLeadB2B,
    listerLeadsB2B,
    creerAgriculteur,
    listerAgriculteurs,
    mettreAJourAgriculteur,
    supprimerAgriculteur,
    creerProduit,
    listerProduits,
    mettreAJourProduit,
    supprimerProduit
};