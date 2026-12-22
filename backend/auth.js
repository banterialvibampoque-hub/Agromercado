// auth.js
// Authentification d'AgroMercado : administrateur ET clients.
//
// ADMINISTRATEUR
// - Un seul mot de passe, jamais stocké en clair : seul son hash (scrypt, avec sel)
//   est enregistré dans .env (variable ADMIN_PASSWORD_HASH). Voir : npm run admin-password
//
// CLIENTS
// - Chaque client crée un compte (nom, e-mail, mot de passe). Seul le hash de son
//   mot de passe est enregistré dans la base de données.
// - Il faut être connecté pour passer une commande.
//
// SESSIONS
// - Après connexion, le serveur crée une session et l'envoie dans un cookie
//   HttpOnly + SameSite=Strict (illisible par le JavaScript de la page).
// - Les tentatives de connexion sont limitées pour bloquer les essais automatiques.

require('dotenv').config();
const crypto = require('crypto');
const db = require('./database');

const FENETRE_15_MIN = 15 * 60 * 1000;

// ------------------------------------------------------------------
// Mots de passe (scrypt)
// ------------------------------------------------------------------

function hasherMotDePasse(motDePasse) {
    const sel = crypto.randomBytes(16).toString('hex');
    const hash = crypto.scryptSync(motDePasse, sel, 64).toString('hex');
    return `scrypt:${sel}:${hash}`;
}

function verifierMotDePasse(motDePasse, stocke) {
    if (!stocke) return false;
    const [algo, sel, hash] = stocke.split(':');
    if (algo !== 'scrypt' || !sel || !hash) return false;

    const attendu = Buffer.from(hash, 'hex');
    const calcule = crypto.scryptSync(motDePasse, sel, attendu.length);
    return crypto.timingSafeEqual(calcule, attendu);
}

// Hash factice : sert à faire le même travail de calcul quand l'e-mail n'existe pas,
// pour qu'on ne puisse pas deviner quels e-mails ont un compte en mesurant le temps de réponse.
const HASH_FACTICE = hasherMotDePasse('mot-de-passe-factice-sans-importance');

// ------------------------------------------------------------------
// Limitation des tentatives
// ------------------------------------------------------------------

function creerLimiteur(max, fenetreMs) {
    const compteurs = new Map();

    function purger() {
        const maintenant = Date.now();
        for (const [cle, info] of compteurs) {
            if (maintenant - info.debut > fenetreMs) compteurs.delete(cle);
        }
    }

    return {
        bloque(cle) {
            const info = compteurs.get(cle);
            if (!info) return false;
            if (Date.now() - info.debut > fenetreMs) {
                compteurs.delete(cle);
                return false;
            }
            return info.nombre >= max;
        },
        echec(cle) {
            if (compteurs.size > 5000) purger();
            const info = compteurs.get(cle);
            if (!info || Date.now() - info.debut > fenetreMs) {
                compteurs.set(cle, { nombre: 1, debut: Date.now() });
            } else {
                info.nombre++;
            }
        },
        reinitialiser(cle) {
            compteurs.delete(cle);
        }
    };
}

// ------------------------------------------------------------------
// Sessions (cookie HttpOnly)
// ------------------------------------------------------------------

function creerGestionnaireSessions(nomCookie, dureeMs) {
    const sessions = new Map(); // jeton -> { ...données, expiration }

    function lireJeton(req) {
        const brut = req.headers.cookie || '';
        for (const partie of brut.split(';')) {
            const [cle, ...valeur] = partie.trim().split('=');
            if (cle === nomCookie) return decodeURIComponent(valeur.join('='));
        }
        return null;
    }

    function purger() {
        const maintenant = Date.now();
        for (const [jeton, session] of sessions) {
            if (session.expiration <= maintenant) sessions.delete(jeton);
        }
    }

    const securise = () => (process.env.NODE_ENV === 'production' ? '; Secure' : '');

    return {
        creer(res, donnees = {}) {
            purger();
            const jeton = crypto.randomBytes(32).toString('hex');
            sessions.set(jeton, { ...donnees, expiration: Date.now() + dureeMs });
            res.append(
                'Set-Cookie',
                `${nomCookie}=${jeton}; HttpOnly; SameSite=Strict; Path=/; Max-Age=${dureeMs / 1000}${securise()}`
            );
        },
        lire(req) {
            const jeton = lireJeton(req);
            if (!jeton) return null;
            const session = sessions.get(jeton);
            if (!session) return null;
            if (session.expiration <= Date.now()) {
                sessions.delete(jeton);
                return null;
            }
            return session;
        },
        detruire(req, res) {
            const jeton = lireJeton(req);
            if (jeton) sessions.delete(jeton);
            res.append('Set-Cookie', `${nomCookie}=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0`);
        }
    };
}

const sessionsAdmin = creerGestionnaireSessions('agro_admin', 8 * 60 * 60 * 1000);          // 8 heures
const sessionsClient = creerGestionnaireSessions('agro_client', 7 * 24 * 60 * 60 * 1000);   // 7 jours

// ------------------------------------------------------------------
// ADMINISTRATEUR : middleware et routes
// ------------------------------------------------------------------

// À placer devant toute route réservée à l'administrateur
function exigerAdmin(req, res, next) {
    if (sessionsAdmin.lire(req)) return next();
    res.status(401).json({ erreur: 'Authentification administrateur requise.' });
}

function installerRoutesAuth(app) {
    const limiteur = creerLimiteur(5, FENETRE_15_MIN);

    app.post('/api/admin/login', async (req, res) => {
        const hashStocke = process.env.ADMIN_PASSWORD_HASH;

        if (!hashStocke) {
            return res.status(503).json({
                erreur: 'Aucun mot de passe administrateur configuré. Lancez « npm run admin-password » dans le dossier backend.'
            });
        }

        const ip = req.ip || 'inconnue';

        if (limiteur.bloque(ip)) {
            return res.status(429).json({ erreur: 'Trop de tentatives. Réessayez dans 15 minutes.' });
        }

        const motDePasse = typeof req.body.mot_de_passe === 'string' ? req.body.mot_de_passe : '';

        if (!verifierMotDePasse(motDePasse, hashStocke)) {
            limiteur.echec(ip);
            await new Promise(r => setTimeout(r, 500)); // ralentit les essais automatiques
            return res.status(401).json({ erreur: 'Mot de passe incorrect.' });
        }

        limiteur.reinitialiser(ip);
        sessionsAdmin.creer(res);
        res.json({ ok: true });
    });

    app.get('/api/admin/session', (req, res) => {
        res.json({ connecte: !!sessionsAdmin.lire(req) });
    });

    app.post('/api/admin/logout', (req, res) => {
        sessionsAdmin.detruire(req, res);
        res.json({ ok: true });
    });
}

// ------------------------------------------------------------------
// CLIENTS : middleware et routes
// ------------------------------------------------------------------

// À placer devant toute route réservée aux clients connectés
function exigerClient(req, res, next) {
    const session = sessionsClient.lire(req);
    const client = session ? db.trouverClientParId(session.clientId) : null;

    if (!client) {
        return res.status(401).json({ erreur: 'Connectez-vous ou créez un compte pour continuer.' });
    }

    req.client = client;
    next();
}

function clientPublic(client) {
    return { id: client.id, nom: client.nom, email: client.email, telephone: client.telephone || '' };
}

const REGEX_EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function installerRoutesClients(app) {
    const limiteConnexion = creerLimiteur(8, FENETRE_15_MIN);
    const limiteInscription = creerLimiteur(5, 60 * 60 * 1000);

    app.post('/api/clients/inscription', async (req, res) => {
        try {
            const ip = req.ip || 'inconnue';

            if (limiteInscription.bloque(ip)) {
                return res.status(429).json({ erreur: 'Trop de créations de compte. Réessayez plus tard.' });
            }

            const nom = typeof req.body.nom === 'string' ? req.body.nom.trim() : '';
            const email = typeof req.body.email === 'string' ? req.body.email.trim().toLowerCase() : '';
            const telephone = typeof req.body.telephone === 'string' ? req.body.telephone.trim() : '';
            const motDePasse = typeof req.body.mot_de_passe === 'string' ? req.body.mot_de_passe : '';

            if (nom.length < 2 || nom.length > 100) {
                return res.status(400).json({ erreur: 'Entrez votre nom (2 caractères minimum).' });
            }
            if (!REGEX_EMAIL.test(email) || email.length > 254) {
                return res.status(400).json({ erreur: 'Adresse e-mail invalide.' });
            }
            if (telephone.length > 30) {
                return res.status(400).json({ erreur: 'Numéro de téléphone trop long.' });
            }
            if (motDePasse.length < 8 || motDePasse.length > 200) {
                return res.status(400).json({ erreur: 'Le mot de passe doit contenir au moins 8 caractères.' });
            }

            if (db.trouverClientParEmail(email)) {
                return res.status(409).json({ erreur: 'Un compte existe déjà avec cet e-mail. Connectez-vous.' });
            }

            const id = db.creerClient({
                nom,
                email,
                telephone: telephone || null,
                mot_de_passe_hash: hasherMotDePasse(motDePasse)
            });

            limiteInscription.echec(ip); // compte chaque création pour freiner les comptes en masse

            sessionsClient.creer(res, { clientId: id });
            res.status(201).json({ ok: true, client: clientPublic(db.trouverClientParId(id)) });
        } catch (err) {
            console.error(err);
            res.status(500).json({ erreur: 'Erreur lors de la création du compte.' });
        }
    });

    app.post('/api/clients/connexion', async (req, res) => {
        try {
            const ip = req.ip || 'inconnue';
            const email = typeof req.body.email === 'string' ? req.body.email.trim().toLowerCase() : '';
            const motDePasse = typeof req.body.mot_de_passe === 'string' ? req.body.mot_de_passe : '';

            const cleIp = `ip:${ip}`;
            const cleEmail = `email:${email}`;

            if (limiteConnexion.bloque(cleIp) || limiteConnexion.bloque(cleEmail)) {
                return res.status(429).json({ erreur: 'Trop de tentatives. Réessayez dans 15 minutes.' });
            }

            if (motDePasse.length > 200) {
                return res.status(400).json({ erreur: 'Identifiants incorrects.' });
            }

            const client = db.trouverClientParEmail(email);
            const valide = verifierMotDePasse(motDePasse, client ? client.mot_de_passe_hash : HASH_FACTICE);

            if (!client || !valide) {
                limiteConnexion.echec(cleIp);
                limiteConnexion.echec(cleEmail);
                await new Promise(r => setTimeout(r, 400));
                return res.status(401).json({ erreur: 'E-mail ou mot de passe incorrect.' });
            }

            limiteConnexion.reinitialiser(cleIp);
            limiteConnexion.reinitialiser(cleEmail);

            sessionsClient.creer(res, { clientId: client.id });
            res.json({ ok: true, client: clientPublic(client) });
        } catch (err) {
            console.error(err);
            res.status(500).json({ erreur: 'Erreur lors de la connexion.' });
        }
    });

    app.get('/api/clients/moi', (req, res) => {
        const session = sessionsClient.lire(req);
        const client = session ? db.trouverClientParId(session.clientId) : null;
        res.json(client ? { connecte: true, client: clientPublic(client) } : { connecte: false });
    });

    app.post('/api/clients/deconnexion', (req, res) => {
        sessionsClient.detruire(req, res);
        res.json({ ok: true });
    });
}

module.exports = {
    hasherMotDePasse,
    verifierMotDePasse,
    exigerAdmin,
    installerRoutesAuth,
    exigerClient,
    installerRoutesClients
};