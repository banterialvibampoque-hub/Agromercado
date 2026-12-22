document.addEventListener('DOMContentLoaded', () => {

    // =========================
    // CONNEXION AU BACKEND (vraie base de données)
    // =========================
    // Si le serveur (dossier backend, "node server.js") tourne, le site enregistre
    // les commandes dans une vraie base de données et le propriétaire est
    // notifié par e-mail. Sinon, le site fonctionne quand même, mais les
    // données restent seulement en mémoire dans le navigateur.
    // On utilise le MÊME nom d'hôte que celui de la page (127.0.0.1, localhost...),
    // car certains navigateurs (Safari) traitent les deux comme des origines différentes.
    const API_HOST = window.location.hostname || 'localhost';
    const API_URL = `http://${API_HOST}:3000/api`;
    let backendEnLigne = false;

    // NOTE : les identifiants (id), les classes CSS, les attributs data-* et les noms
    // des champs de formulaire de index.html ne changent pas. Seuls les noms utilisés
    // dans le JavaScript et dans l'API (backend) sont en français.

    // Catégories : "Frutas" est la valeur utilisée dans index.html ;
    // "Fruits" est la valeur enregistrée dans la base de données.
    const LIBELLES_CATEGORIES = {
        'Frutas': 'Fruits',
        'Fruits': 'Fruits',
        'Legumes': 'Légumes'
    };

    function libelleCategorie(cat) { return LIBELLES_CATEGORIES[cat] || cat || ''; }
    function categorieVersFormulaire(cat) { return cat === 'Fruits' ? 'Frutas' : cat; }
    function categorieDepuisFormulaire(cat) { return cat === 'Frutas' ? 'Fruits' : cat; }
    function pluriel(n, singulier, formePlurielle) { return n !== 1 ? formePlurielle : singulier; }

    // Prix en francs CFA (FCFA / XOF), sans décimales : 1 450 FCFA
    function formaterPrix(valeur) {
        return Math.round(Number(valeur) || 0).toLocaleString('fr-FR') + ' FCFA';
    }

    async function verifierBackend() {
        try {
            const res = await fetch(`${API_URL}/health`, { signal: AbortSignal.timeout(2500) });
            backendEnLigne = res.ok;
        } catch (err) {
            backendEnLigne = false;
            console.warn('Backend inaccessible à', API_URL, err);
        }
        mettreAJourStatutBackend();
        return backendEnLigne;
    }

    function mettreAJourStatutBackend() {
        const el = document.getElementById('backend-status');
        if (!el) return;
        el.textContent = backendEnLigne
            ? '🟢 Serveur connecté — les commandes sont enregistrées dans la base de données'
            : '🟡 Serveur hors ligne — les commandes ne sont conservées que pendant cette session du navigateur';
        el.className = backendEnLigne ? 'backend-status online' : 'backend-status offline';
    }

    verifierBackend();

    // =========================
    // CONNEXION ADMINISTRATEUR
    // =========================
    // Le serveur vérifie le mot de passe et envoie un cookie de session sécurisé.
    // Pour que ce cookie fonctionne, le site doit être ouvert depuis le serveur
    // (http://localhost:3000) et non depuis Live Server (port 5500).

    let adminConnecte = false;

    // Évite qu'un texte saisi par un client (nom, entreprise...) soit interprété comme du HTML
    function echapperHtml(texte) {
        return String(texte ?? '').replace(/[&<>"']/g, c => ({
            '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
        }[c]));
    }

    async function verifierSessionAdmin() {
        try {
            const res = await fetch(`${API_URL}/admin/session`);
            const data = await res.json();
            adminConnecte = !!data.connecte;
        } catch (err) {
            adminConnecte = false;
        }
        mettreAJourBoutonDeconnexion();
        return adminConnecte;
    }

    function sessionAdminExpiree() {
        adminConnecte = false;
        mettreAJourBoutonDeconnexion();
        allerALaPage('inicio');
        ouvrirModaleAdmin();
    }

    function ouvrirModaleAdmin() {
        let overlay = document.getElementById('admin-login-overlay');

        if (!overlay) {
            const style = document.createElement('style');
            style.textContent = `
                #admin-login-overlay { position:fixed; inset:0; background:rgba(0,0,0,.55); display:none;
                    align-items:center; justify-content:center; z-index:10000; padding:16px; }
                #admin-login-box { background:#fff; border-radius:14px; padding:28px; width:100%; max-width:380px;
                    box-shadow:0 10px 40px rgba(0,0,0,.3); font-family:inherit; }
                #admin-login-box h2 { margin:0 0 6px; color:#285b35; }
                #admin-login-box p { margin:0 0 16px; color:#555; font-size:.92rem; }
                #admin-login-box input { width:100%; padding:11px 12px; border:1px solid #bbb; border-radius:8px;
                    font:inherit; box-sizing:border-box; margin-bottom:12px; }
                #admin-login-box button { padding:10px 16px; border-radius:8px; border:0; font:inherit; cursor:pointer; }
                #admin-login-submit { background:#285b35; color:#fff; }
                #admin-login-cancel { background:#eee; margin-left:8px; }
                #admin-login-error { color:#b3261e; font-size:.9rem; min-height:1.2em; margin-top:10px; }
                #admin-logout-btn { display:none; margin:0 0 16px; padding:8px 14px; border-radius:8px;
                    border:1px solid #285b35; background:#fff; color:#285b35; font:inherit; cursor:pointer; }
            `;
            document.head.appendChild(style);

            overlay = document.createElement('div');
            overlay.id = 'admin-login-overlay';
            overlay.innerHTML = `
                <div id="admin-login-box" role="dialog" aria-modal="true" aria-labelledby="admin-login-title">
                    <h2 id="admin-login-title">🔒 Espace administrateur</h2>
                    <p>Entrez le mot de passe pour accéder au panneau d'administration.</p>
                    <input type="password" id="admin-login-password" placeholder="Mot de passe" autocomplete="current-password">
                    <button type="button" id="admin-login-submit">Se connecter</button>
                    <button type="button" id="admin-login-cancel">Annuler</button>
                    <div id="admin-login-error"></div>
                </div>
            `;
            document.body.appendChild(overlay);

            const champ = document.getElementById('admin-login-password');
            const erreurEl = document.getElementById('admin-login-error');
            const boutonValider = document.getElementById('admin-login-submit');

            async function seConnecter() {
                erreurEl.textContent = '';
                boutonValider.disabled = true;
                try {
                    const res = await fetch(`${API_URL}/admin/login`, {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify({ mot_de_passe: champ.value })
                    });
                    const data = await res.json().catch(() => ({}));
                    if (!res.ok) {
                        erreurEl.textContent = data.erreur || 'Connexion impossible.';
                        return;
                    }
                    adminConnecte = true;
                    champ.value = '';
                    overlay.style.display = 'none';
                    mettreAJourBoutonDeconnexion();
                    allerALaPage('admin');
                } catch (err) {
                    erreurEl.textContent = 'Serveur injoignable. Vérifiez qu’il est démarré et ouvrez le site depuis http://localhost:3000.';
                } finally {
                    boutonValider.disabled = false;
                }
            }

            boutonValider.addEventListener('click', seConnecter);
            champ.addEventListener('keydown', (e) => { if (e.key === 'Enter') seConnecter(); });
            document.getElementById('admin-login-cancel').addEventListener('click', () => {
                overlay.style.display = 'none';
                champ.value = '';
            });
        }

        document.getElementById('admin-login-error').textContent = '';
        overlay.style.display = 'flex';
        document.getElementById('admin-login-password').focus();
    }

    function mettreAJourBoutonDeconnexion() {
        const adminPage = document.getElementById('admin');
        if (!adminPage) return;

        let bouton = document.getElementById('admin-logout-btn');
        if (!bouton) {
            // Crée aussi le style du bouton si la modale n'a pas encore été ouverte
            if (!document.getElementById('admin-login-overlay')) ouvrirModaleAdmin();
            document.getElementById('admin-login-overlay').style.display = 'none';

            bouton = document.createElement('button');
            bouton.type = 'button';
            bouton.id = 'admin-logout-btn';
            bouton.textContent = '🔒 Se déconnecter';
            bouton.addEventListener('click', async () => {
                try { await fetch(`${API_URL}/admin/logout`, { method: 'POST' }); } catch (err) { /* ignoré */ }
                adminConnecte = false;
                mettreAJourBoutonDeconnexion();
                allerALaPage('inicio');
            });
            adminPage.insertBefore(bouton, adminPage.firstChild);
        }
        bouton.style.display = (adminConnecte && backendEnLigne) ? 'inline-block' : 'none';
    }

    // =========================
    // COMPTES CLIENTS
    // =========================
    // Il faut un compte (et être connecté) pour finaliser une commande.
    // Le mot de passe est vérifié par le serveur ; la session est un cookie sécurisé.

    let clientConnecte = null;   // { id, nom, email, telephone } ou null

    async function verifierSessionClient() {
        try {
            const res = await fetch(`${API_URL}/clients/moi`);
            const data = await res.json();
            clientConnecte = data.connecte ? data.client : null;
        } catch (err) {
            clientConnecte = null;
        }
        mettreAJourCompte();
        return clientConnecte;
    }

    function mettreAJourCompte() {
        const icone = document.getElementById('account-icon');
        if (icone) {
            icone.title = clientConnecte ? `Connecté : ${clientConnecte.nom}` : 'Se connecter';
            icone.style.outline = clientConnecte ? '2px solid #4a8a56' : '';
            icone.style.outlineOffset = '2px';
            icone.style.borderRadius = '50%';
        }

        // Pré-remplit le formulaire de commande avec les infos du compte
        const form = document.getElementById('checkout-form');
        if (form && clientConnecte) {
            [['nome', clientConnecte.nom], ['email', clientConnecte.email], ['telefone', clientConnecte.telephone]]
                .forEach(([champ, valeur]) => {
                    const el = form.elements[champ];
                    if (el && 'value' in el && !el.value) el.value = valeur || '';
                });
        }

        if (!clientConnecte) fermerMenuCompte();
    }

    function fermerMenuCompte() {
        const menu = document.getElementById('compte-menu');
        if (menu) menu.style.display = 'none';
    }

    function afficherMenuCompte() {
        let menu = document.getElementById('compte-menu');

        if (!menu) {
            const style = document.createElement('style');
            style.textContent = `
                #compte-menu { position:fixed; top:84px; right:20px; z-index:9000; background:#fff; color:#222;
                    border-radius:12px; box-shadow:0 8px 30px rgba(0,0,0,.25); padding:16px; min-width:230px; display:none; }
                #compte-menu strong { display:block; color:#285b35; }
                #compte-menu span { display:block; font-size:.88rem; color:#555; margin:2px 0 12px; word-break:break-all; }
                #compte-menu button { width:100%; padding:9px 12px; border-radius:8px; border:1px solid #285b35;
                    background:#fff; color:#285b35; font:inherit; cursor:pointer; }
            `;
            document.head.appendChild(style);

            menu = document.createElement('div');
            menu.id = 'compte-menu';
            menu.innerHTML = '<strong></strong><span></span><button type="button" id="compte-deconnexion">Se déconnecter</button>';
            document.body.appendChild(menu);

            document.getElementById('compte-deconnexion').addEventListener('click', async () => {
                try { await fetch(`${API_URL}/clients/deconnexion`, { method: 'POST' }); } catch (err) { /* ignoré */ }
                clientConnecte = null;
                mettreAJourCompte();
            });

            // Ferme le menu quand on clique ailleurs
            document.addEventListener('click', (e) => {
                if (!e.target.closest('#compte-menu') && !e.target.closest('#account-icon')) fermerMenuCompte();
            });
        }

        menu.querySelector('strong').textContent = clientConnecte.nom;
        menu.querySelector('span').textContent = clientConnecte.email;
        menu.style.display = menu.style.display === 'block' ? 'none' : 'block';
    }

    // Lit les champs d'un formulaire de la fenêtre de connexion d'après leur type
    // (ne dépend donc pas des noms de champs de index.html)
    function lireChampsCompte(form) {
        const texte = Array.from(form.querySelectorAll('input[type="text"]'));
        const tel = form.querySelector('input[type="tel"]');
        return {
            email: (form.querySelector('input[type="email"]')?.value || '').trim(),
            motsDePasse: Array.from(form.querySelectorAll('input[type="password"]')).map(i => i.value),
            nom: (texte[0]?.value || '').trim(),
            telephone: ((tel || texte[1])?.value || '').trim()
        };
    }

    // Revérifie à chaque entrée dans le panneau d'administration
    // (au cas où le serveur a été démarré après l'ouverture de la page)
    window.recheckBackend = verifierBackend;


    // =========================
    // NAVIGATION ENTRE LES PAGES (MENU)
    // =========================

    const liensMenu = document.querySelectorAll('.menu a[data-target]');
    const pages = document.querySelectorAll('.page');

    function allerALaPage(idCible) {
        // Le panneau d'administration exige une connexion (quand le serveur est connecté)
        if (idCible === 'admin' && backendEnLigne && !adminConnecte) {
            verifierSessionAdmin().then(ok => {
                if (ok) allerALaPage('admin');
                else ouvrirModaleAdmin();
            });
            return;
        }

        // Masque toutes les pages, affiche seulement celle demandée
        pages.forEach(page => {
            page.classList.toggle('active', page.id === idCible);
        });

        // Met à jour le lien actif du menu
        liensMenu.forEach(lien => {
            lien.classList.toggle('active', lien.dataset.target === idCible);
        });

        // En entrant dans l'admin : revérifie le serveur puis charge les données
        if (idCible === 'admin' && typeof afficherToutAdmin === 'function') {
            verifierBackend().then(() => afficherToutAdmin());
        }

        // Retour en haut de page
        window.scrollTo({ top: 0, behavior: 'smooth' });
    }

    liensMenu.forEach(lien => {
        lien.addEventListener('click', (e) => {
            e.preventDefault();
            allerALaPage(lien.dataset.target);
            fermerMenuMobile();
        });
    });

    // Bouton « Découvrir les produits » de l'accueil -> Catalogue
    const boutonCta = document.querySelector('.cta-btn[data-target]');
    if (boutonCta) {
        boutonCta.addEventListener('click', () => {
            allerALaPage(boutonCta.dataset.target);
        });
    }


    // =========================
    // MENU HAMBURGER (mobile)
    // =========================

    const boutonHamburger = document.getElementById('hamburger-btn');
    const menuPrincipal = document.getElementById('main-menu');
    const superpositionMenu = document.getElementById('menu-overlay');

    function ouvrirMenuMobile() {
        menuPrincipal.classList.add('mobile-open');
        superpositionMenu.classList.add('mobile-open');
    }

    function fermerMenuMobile() {
        menuPrincipal.classList.remove('mobile-open');
        superpositionMenu.classList.remove('mobile-open');
    }

    if (boutonHamburger) {
        boutonHamburger.addEventListener('click', () => {
            menuPrincipal.classList.contains('mobile-open') ? fermerMenuMobile() : ouvrirMenuMobile();
        });
    }

    if (superpositionMenu) {
        superpositionMenu.addEventListener('click', fermerMenuMobile);
    }


    // =========================
    // TIROIR DES FILTRES (mobile)
    // =========================

    const boutonOuvrirFiltres = document.getElementById('filters-toggle-btn');
    const boutonFermerFiltres = document.getElementById('filters-close-btn');
    const panneauFiltres = document.getElementById('filters-panel');
    const superpositionFiltres = document.getElementById('filters-overlay');

    function ouvrirTiroirFiltres() {
        panneauFiltres.classList.add('drawer-open');
        superpositionFiltres.classList.add('drawer-open');
    }

    function fermerTiroirFiltres() {
        panneauFiltres.classList.remove('drawer-open');
        superpositionFiltres.classList.remove('drawer-open');
    }

    if (boutonOuvrirFiltres) boutonOuvrirFiltres.addEventListener('click', ouvrirTiroirFiltres);
    if (boutonFermerFiltres) boutonFermerFiltres.addEventListener('click', fermerTiroirFiltres);
    if (superpositionFiltres) superpositionFiltres.addEventListener('click', fermerTiroirFiltres);


    // =========================
    // PANIER
    // =========================

    const compteurPanierEl = document.querySelector('.cart b');
    const iconePanier = document.querySelector('.cart[data-target]');

    // État réel du panier : liste d'articles avec quantité
    // Chaque article : { nom, prix, unite, agriculteur, region, image, quantite }
    let articlesPanier = [];

    function mettreAJourCompteurPanier() {
        const total = articlesPanier.reduce((somme, article) => somme + article.quantite, 0);
        compteurPanierEl.textContent = total;
    }

    function ajouterAuPanier(produitEl, qte = 1) {
        const nom = produitEl.querySelector('h3').textContent.trim();
        const prix = parseFloat(produitEl.dataset.preco) || 0;
        const unite = produitEl.dataset.unidade || 'un';
        const agriculteur = produitEl.dataset.agricultor || '';
        const region = produitEl.dataset.regiao || '';
        const image = produitEl.querySelector('img')?.getAttribute('src') || '';

        const existant = articlesPanier.find(article => article.nom === nom);

        if (existant) {
            existant.quantite += qte;
        } else {
            articlesPanier.push({ nom, prix, unite, agriculteur, region, image, quantite: qte });
        }

        mettreAJourCompteurPanier();
        afficherPanier();
    }

    function afficherPanier() {
        const tbody = document.getElementById('carrinho-itens');
        const table = document.getElementById('carrinho-table');
        const videEl = document.getElementById('carrinho-vazio');
        if (!tbody) return; // la page du panier n'est pas encore dans le DOM

        tbody.innerHTML = '';

        if (articlesPanier.length === 0) {
            table.style.display = 'none';
            videEl.style.display = 'block';
        } else {
            table.style.display = '';
            videEl.style.display = 'none';
        }

        let sousTotal = 0;

        articlesPanier.forEach(article => {
            const sousTotalArticle = article.prix * article.quantite;
            sousTotal += sousTotalArticle;

            const fermier = donneesAgriculteurs[article.agriculteur];
            const ferme = fermier ? fermier.ferme : article.agriculteur;
            const localisation = fermier ? fermier.localisation : article.region;

            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td>
                    <div class="cart-item-produto">
                        <img src="${article.image}" alt="${article.nom}">
                        <div>
                            <span class="nome">${article.nom}</span>
                            <span class="qtd-label">${article.quantite} ${article.unite}</span>
                        </div>
                    </div>
                </td>
                <td>
                    <div class="cart-item-produtor">
                        <span class="avatar">${fermier && fermier.photo ? `<img src="${fermier.photo}" alt="${ferme}">` : (fermier ? fermier.avatar : '👤')}</span>
                        <div>
                            <span>${ferme}</span>
                            <span class="local">${localisation}</span>
                        </div>
                    </div>
                </td>
                <td>
                    <div class="qty-control">
                        <button type="button" class="qty-minus" data-nom="${article.nom}">−</button>
                        <span>${article.quantite}</span>
                        <button type="button" class="qty-plus" data-nom="${article.nom}">+</button>
                    </div>
                </td>
                <td>${formaterPrix(article.prix)}</td>
                <td class="cart-item-subtotal">${formaterPrix(sousTotalArticle)}</td>
                <td><button type="button" class="cart-remove" data-nom="${article.nom}" title="Supprimer">🗑</button></td>
            `;
            tbody.appendChild(tr);
        });

        document.getElementById('carrinho-subtotal').textContent = formaterPrix(sousTotal);
        document.getElementById('carrinho-total').textContent = formaterPrix(sousTotal);
    }

    if (iconePanier) {
        iconePanier.addEventListener('click', () => {
            allerALaPage(iconePanier.dataset.target);
        });
    }

    const iconeAdminRapide = document.querySelector('.admin-quick-icon[data-target]');
    if (iconeAdminRapide) {
        iconeAdminRapide.addEventListener('click', () => {
            allerALaPage(iconeAdminRapide.dataset.target);
        });
    }


    // =========================
    // MODALE : SE CONNECTER / CRÉER UN COMPTE
    // =========================

    const modaleConnexion = document.getElementById('login-modal');
    const iconeCompte = document.getElementById('account-icon');
    const boutonFermerModaleConnexion = document.getElementById('login-modal-close');
    const ongletsModale = document.querySelectorAll('.modal-tab[data-tab]');
    const panneauxModale = document.querySelectorAll('.modal-panel[data-panel]');

    function ouvrirModaleConnexion() {
        modaleConnexion.classList.add('active');
    }

    function fermerModaleConnexion() {
        modaleConnexion.classList.remove('active');
    }

    if (iconeCompte) {
        iconeCompte.addEventListener('click', () => {
            if (clientConnecte) afficherMenuCompte();
            else ouvrirModaleConnexion();
        });
    }

    if (boutonFermerModaleConnexion) {
        boutonFermerModaleConnexion.addEventListener('click', fermerModaleConnexion);
    }

    if (modaleConnexion) {
        // Ferme en cliquant en dehors de la boîte (sur le fond assombri)
        modaleConnexion.addEventListener('click', (e) => {
            if (e.target === modaleConnexion) fermerModaleConnexion();
        });
    }

    ongletsModale.forEach(onglet => {
        onglet.addEventListener('click', () => {
            ongletsModale.forEach(t => t.classList.toggle('active', t === onglet));
            panneauxModale.forEach(p => p.classList.toggle('active', p.dataset.panel === onglet.dataset.tab));
        });
    });

    const formulaireConnexion = document.getElementById('login-form');
    if (formulaireConnexion) {
        formulaireConnexion.addEventListener('submit', async (e) => {
            e.preventDefault();
            const retour = document.getElementById('login-feedback');
            const { email, motsDePasse } = lireChampsCompte(formulaireConnexion);

            if (!email || !motsDePasse[0]) {
                retour.textContent = 'Entrez votre e-mail et votre mot de passe.';
                return;
            }

            await verifierBackend();
            if (!backendEnLigne) {
                retour.textContent = '❌ Serveur hors ligne : connexion impossible pour le moment.';
                return;
            }

            try {
                const res = await fetch(`${API_URL}/clients/connexion`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ email, mot_de_passe: motsDePasse[0] })
                });
                const data = await res.json().catch(() => ({}));

                if (!res.ok) {
                    retour.textContent = '❌ ' + (data.erreur || 'Connexion impossible.');
                    return;
                }

                clientConnecte = data.client;
                mettreAJourCompte();
                retour.textContent = `✔ Bienvenue ${data.client.nom} !`;
                setTimeout(() => {
                    retour.textContent = '';
                    fermerModaleConnexion();
                    formulaireConnexion.reset();
                }, 1000);
            } catch (err) {
                retour.textContent = '❌ Serveur injoignable. Ouvrez le site depuis http://localhost:3000.';
            }
        });
    }

    const formulaireInscription = document.getElementById('signup-form');
    if (formulaireInscription) {
        formulaireInscription.addEventListener('submit', async (e) => {
            e.preventDefault();
            const retour = document.getElementById('signup-feedback');
            const { email, motsDePasse, nom, telephone } = lireChampsCompte(formulaireInscription);

            if (!nom || !email || !motsDePasse[0]) {
                retour.textContent = 'Remplissez votre nom, votre e-mail et un mot de passe.';
                return;
            }
            if (motsDePasse[0].length < 8) {
                retour.textContent = '❌ Le mot de passe doit contenir au moins 8 caractères.';
                return;
            }
            if (motsDePasse.length > 1 && motsDePasse[0] !== motsDePasse[1]) {
                retour.textContent = '❌ Les deux mots de passe ne correspondent pas.';
                return;
            }

            await verifierBackend();
            if (!backendEnLigne) {
                retour.textContent = '❌ Serveur hors ligne : création de compte impossible pour le moment.';
                return;
            }

            try {
                const res = await fetch(`${API_URL}/clients/inscription`, {
                    method: 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify({ nom, email, telephone, mot_de_passe: motsDePasse[0] })
                });
                const data = await res.json().catch(() => ({}));

                if (!res.ok) {
                    retour.textContent = '❌ ' + (data.erreur || 'Création du compte impossible.');
                    return;
                }

                clientConnecte = data.client;
                mettreAJourCompte();
                retour.textContent = '✔ Compte créé avec succès ! Vous êtes connecté.';
                setTimeout(() => {
                    retour.textContent = '';
                    fermerModaleConnexion();
                    formulaireInscription.reset();
                }, 1200);
            } catch (err) {
                retour.textContent = '❌ Serveur injoignable. Ouvrez le site depuis http://localhost:3000.';
            }
        });
    }

    // Délégation d'événements : fonctionne aussi pour les produits clonés
    // dynamiquement (ex. : grille de produits du profil d'un agriculteur)
    document.addEventListener('click', (e) => {
        // Liens du pied de page (Accueil, Catalogue, À propos, Contact, Partenaires...)
        const lienPiedDePage = e.target.closest('.footer a[data-target]');
        if (lienPiedDePage) {
            e.preventDefault();
            allerALaPage(lienPiedDePage.dataset.target);
            return;
        }

        const boutonFavori = e.target.closest('.favorite');
        if (boutonFavori) {
            boutonFavori.classList.toggle('active');
            boutonFavori.textContent = boutonFavori.classList.contains('active') ? '♥' : '♡';
            return;
        }

        // Clic sur un agriculteur (carte produit, accueil, bannière du détail...)
        const lienAgriculteur = e.target.closest('.farmer-link');
        if (lienAgriculteur) {
            const nom = lienAgriculteur.dataset.agricultor;
            if (nom) afficherProfilAgriculteur(nom);
            return;
        }

        // Clic sur l'image ou le nom d'un produit -> page de détail
        const ouvreurProduit = e.target.closest('.product-image, .product-info h3');
        if (ouvreurProduit) {
            const produitEl = ouvreurProduit.closest('.product');
            if (produitEl) {
                afficherDetailProduit(produitEl);
                return;
            }
        }

        // Bouton « Ajouter au panier » de la page de détail
        const boutonAjoutDetail = e.target.closest('#detalhe-add-btn');
        if (boutonAjoutDetail) {
            if (produitDetailActuel) {
                ajouterAuPanier(produitDetailActuel, quantiteDetail);
            }

            const texteOriginal = boutonAjoutDetail.innerHTML;
            boutonAjoutDetail.innerHTML = '✔ Ajouté au panier';
            boutonAjoutDetail.disabled = true;

            setTimeout(() => {
                boutonAjoutDetail.innerHTML = texteOriginal;
                boutonAjoutDetail.disabled = false;
            }, 1000);
            return;
        }

        // Sélecteur de quantité de la page de détail
        const detailQtePlus = e.target.closest('.detail-qty-plus');
        if (detailQtePlus) {
            quantiteDetail++;
            document.getElementById('detalhe-quantidade').textContent = quantiteDetail;
            return;
        }

        const detailQteMoins = e.target.closest('.detail-qty-minus');
        if (detailQteMoins) {
            if (quantiteDetail > 1) quantiteDetail--;
            document.getElementById('detalhe-quantidade').textContent = quantiteDetail;
            return;
        }

        const boutonAjout = e.target.closest('.add');
        if (boutonAjout) {
            const produitEl = boutonAjout.closest('.product');
            if (produitEl) ajouterAuPanier(produitEl);

            const texteOriginal = boutonAjout.innerHTML;
            boutonAjout.innerHTML = '✔ Ajouté';
            boutonAjout.disabled = true;

            setTimeout(() => {
                boutonAjout.innerHTML = texteOriginal;
                boutonAjout.disabled = false;
            }, 1000);
            return;
        }

        const boutonPlus = e.target.closest('.qty-plus');
        if (boutonPlus) {
            const article = articlesPanier.find(i => i.nom === boutonPlus.dataset.nom);
            if (article) article.quantite++;
            mettreAJourCompteurPanier();
            afficherPanier();
            return;
        }

        const boutonMoins = e.target.closest('.qty-minus');
        if (boutonMoins) {
            const article = articlesPanier.find(i => i.nom === boutonMoins.dataset.nom);
            if (article) {
                article.quantite--;
                if (article.quantite <= 0) {
                    articlesPanier = articlesPanier.filter(i => i.nom !== boutonMoins.dataset.nom);
                }
            }
            mettreAJourCompteurPanier();
            afficherPanier();
            return;
        }

        const boutonSupprimer = e.target.closest('.cart-remove');
        if (boutonSupprimer) {
            articlesPanier = articlesPanier.filter(i => i.nom !== boutonSupprimer.dataset.nom);
            mettreAJourCompteurPanier();
            afficherPanier();
            return;
        }

        const boutonLien = e.target.closest('.link-btn[data-target]');
        if (boutonLien) {
            allerALaPage(boutonLien.dataset.target);
        }
    });


    // =========================
    // FILTRES, RECHERCHE ET TRI (CATALOGUE)
    // =========================

    const grilleProduits = document.querySelector('.products');
    let produits = document.querySelectorAll('.product');
    const casesCategorie = document.querySelectorAll('.filter-categoria');
    const casesRegion = document.querySelectorAll('.filter-regiao');
    const selectAgriculteur = document.querySelector('.filter-agricultor');
    const champRecherche = document.querySelector('.search-input');
    const selectTri = document.querySelector('.sort-select');
    const boutonEffacer = document.getElementById('clear-filters-btn');
    const compteurResultatsEl = document.querySelector('.title span');
    let aucunResultatEl = document.querySelector('.no-results');

    function appliquerFiltres() {
        const categoriesSelectionnees = Array.from(casesCategorie)
            .filter(cb => cb.checked)
            .map(cb => cb.value);

        const regionsSelectionnees = Array.from(casesRegion)
            .filter(cb => cb.checked)
            .map(cb => cb.value);

        const agriculteurSelectionne = selectAgriculteur ? selectAgriculteur.value : '';
        const terme = champRecherche ? champRecherche.value.trim().toLowerCase() : '';

        let nombreVisibles = 0;

        produits.forEach(produit => {
            const categorie = produit.dataset.categoria;
            const region = produit.dataset.regiao;
            const agriculteur = produit.dataset.agricultor;
            const nomProduit = produit.querySelector('h3').textContent.toLowerCase();

            const correspondCategorie = categoriesSelectionnees.length === 0 || categoriesSelectionnees.includes(categorie);
            const correspondRegion = regionsSelectionnees.length === 0 || regionsSelectionnees.includes(region);
            const correspondAgriculteur = !agriculteurSelectionne || agriculteur === agriculteurSelectionne;
            const correspondTerme = !terme || nomProduit.includes(terme);

            if (correspondCategorie && correspondRegion && correspondAgriculteur && correspondTerme) {
                produit.style.display = '';
                nombreVisibles++;
            } else {
                produit.style.display = 'none';
            }
        });

        if (compteurResultatsEl) {
            compteurResultatsEl.textContent = `— ${nombreVisibles} ${pluriel(nombreVisibles, 'produit disponible', 'produits disponibles')}`;
        }

        if (aucunResultatEl) {
            aucunResultatEl.style.display = nombreVisibles === 0 ? 'block' : 'none';
        }
    }

    function appliquerTri() {
        if (!selectTri || !grilleProduits) return;

        const valeur = selectTri.value;
        const tries = Array.from(produits);

        if (valeur === 'preco-asc') {
            tries.sort((a, b) => parseFloat(a.dataset.preco) - parseFloat(b.dataset.preco));
        } else if (valeur === 'preco-desc') {
            tries.sort((a, b) => parseFloat(b.dataset.preco) - parseFloat(a.dataset.preco));
        } else if (valeur === 'distance') {
            const dist = el => el.dataset.distance !== undefined ? parseFloat(el.dataset.distance) : Infinity;
            tries.sort((a, b) => dist(a) - dist(b));
        }
        // 'recentes' conserve l'ordre d'origine du HTML

        tries.forEach(produit => grilleProduits.appendChild(produit));

        if (aucunResultatEl) {
            grilleProduits.appendChild(aucunResultatEl);
        }
    }

    casesCategorie.forEach(cb => cb.addEventListener('change', appliquerFiltres));
    casesRegion.forEach(cb => cb.addEventListener('change', appliquerFiltres));

    if (selectAgriculteur) {
        selectAgriculteur.addEventListener('change', appliquerFiltres);
    }

    if (champRecherche) {
        champRecherche.addEventListener('input', appliquerFiltres);
    }

    if (selectTri) {
        selectTri.addEventListener('change', appliquerTri);
    }

    if (boutonEffacer) {
        boutonEffacer.addEventListener('click', () => {
            casesCategorie.forEach(cb => cb.checked = false);
            casesRegion.forEach(cb => cb.checked = false);
            if (selectAgriculteur) selectAgriculteur.value = '';
            if (champRecherche) champRecherche.value = '';
            appliquerFiltres();
        });
    }


    // =========================
    // PROFIL DE L'AGRICULTEUR
    // =========================

    // Informations éditoriales de chaque agriculteur (fixes ici).
    // Les produits sont lus automatiquement depuis les cartes du Catalogue,
    // ils restent donc toujours synchronisés.
    const donneesAgriculteurs = {
        "Mamadou Diop": {
            banniere: "images/Cebola.jpg",
            photo: "images/mamadou-diop.jpg",
            avatar: "👨🏿",
            ferme: "Ferme Diop et Fils",
            localisation: "Niayes, Mboro",
            note: 4.8,
            avis: 128,
            bio: "Exploitation maraîchère familiale installée dans la zone des Niayes, entre Mboro et Kayar. Nous cultivons oignons, tomates, choux et carottes toute l'année, avec une irrigation raisonnée et un grand respect des sols.",
            certifications: ["Production durable"],
            telephone: "+221 77 000 00 01",
            email: "mamadou.diop@agromercado.sn",
            adresse: "Ferme Diop et Fils, Mboro, Thiès, Sénégal",
            latitude: 15.1333,
            longitude: -16.9
        },
        "Aïssatou Ba": {
            banniere: "images/melon.jpg",
            photo: "images/aissatou-ba.jpg",
            avatar: "👩🏿",
            ferme: "Ferme du Delta",
            localisation: "Vallée du fleuve, Richard-Toll",
            note: 4.6,
            avis: 94,
            bio: "Production de légumes et de melons dans la vallée du fleuve Sénégal, avec des récoltes régulières toute l'année grâce à l'irrigation du fleuve.",
            certifications: [],
            telephone: "+221 77 000 00 02",
            email: "aissatou.ba@agromercado.sn",
            adresse: "Ferme du Delta, Richard-Toll, Saint-Louis, Sénégal",
            latitude: 16.4625,
            longitude: -15.7014
        },
        "Ibrahima Ndiaye": {
            banniere: "images/melancia.jpg",
            photo: "images/ibrahima-ndiaye.jpg",
            avatar: "👨🏿",
            ferme: "Ferme Ndiaye",
            localisation: "Bassin arachidier, Kaolack",
            note: 4.9,
            avis: 156,
            bio: "Culture traditionnelle de gombo, de diakhatou, de manioc et de pastèque dans le bassin arachidier, avec des méthodes transmises de génération en génération et une production à petite échelle.",
            certifications: ["Production durable"],
            telephone: "+221 77 000 00 03",
            email: "ibrahima.ndiaye@agromercado.sn",
            adresse: "Ferme Ndiaye, Kaolack, Sénégal",
            latitude: 14.15,
            longitude: -16.0833
        },
        "Mariama Sané": {
            banniere: "images/mangue.jpg",
            photo: "images/mariama-sane.jpg",
            avatar: "👩🏿",
            ferme: "Verger de Bignona",
            localisation: "Casamance, Bignona",
            note: 4.7,
            avis: 87,
            bio: "Vergers de manguiers, de bananiers, d'orangers et de papayers en Casamance. Les récoltes sont suivies de près pour garantir fraîcheur et douceur des fruits.",
            certifications: ["Agriculture biologique (BIO)"],
            telephone: "+221 77 000 00 04",
            email: "mariama.sane@agromercado.sn",
            adresse: "Verger de Bignona, Bignona, Ziguinchor, Sénégal",
            latitude: 12.81,
            longitude: -16.23
        },
        "Moussa Camara": {
            banniere: "images/citron.jpg",
            photo: "images/moussa-camara.jpg",
            avatar: "👨🏿",
            ferme: "Coopérative de Kédougou",
            localisation: "Sénégal oriental, Tambacounda",
            note: 4.8,
            avis: 63,
            bio: "Coopérative de producteurs du Sénégal oriental : citrons, tamarins, goyaves et aubergines, cultivés selon des méthodes traditionnelles et en petites quantités.",
            certifications: ["Agriculture biologique (BIO)"],
            telephone: "+221 77 000 00 05",
            email: "moussa.camara@agromercado.sn",
            adresse: "Coopérative de Kédougou, Tambacounda, Sénégal",
            latitude: 13.77,
            longitude: -13.67
        },
        "Fatou Faye": {
            banniere: "images/noix-de-coco.jpg",
            photo: "images/fatou-faye.jpg",
            avatar: "👩🏿",
            ferme: "Ferme de Mbour",
            localisation: "Petite Côte, Mbour",
            note: 4.9,
            avis: 102,
            bio: "Exploitation fruitière de la Petite Côte : noix de coco, ananas et corossol, récoltés à maturité et vendus tout frais sur les marchés de Mbour et de Dakar.",
            certifications: [],
            telephone: "+221 77 000 00 06",
            email: "fatou.faye@agromercado.sn",
            adresse: "Ferme de Mbour, Mbour, Thiès, Sénégal",
            latitude: 14.4198,
            longitude: -16.965
        },
        "Abdoulaye Sarr": {
            banniere: "images/piment.jpg",
            photo: "images/abdoulaye-sarr.jpg",
            avatar: "👨🏿",
            ferme: "Ferme des îles du Saloum",
            localisation: "Sine-Saloum, Foundiougne",
            note: 4.8,
            avis: 71,
            bio: "Maraîchage sur les terres du delta du Saloum : piments et haricots verts cultivés avec soin, dans le respect de l'écosystème.",
            certifications: ["Production durable"],
            telephone: "+221 77 000 00 07",
            email: "abdoulaye.sarr@agromercado.sn",
            adresse: "Ferme des îles du Saloum, Foundiougne, Fatick, Sénégal",
            latitude: 14.1333,
            longitude: -16.4667
        }
    };

    // =========================
    // PRODUITS PRÈS DE MOI (localisation du client)
    // =========================
    // La position du client reste dans son navigateur : elle n'est envoyée à aucun serveur.

    const VILLES = {
        "Dakar": [14.6937, -17.4441],
        "Thiès": [14.7910, -16.9359],
        "Mbour": [14.4198, -16.9650],
        "Touba": [14.8500, -15.8833],
        "Kaolack": [14.1500, -16.0833],
        "Saint-Louis": [16.0179, -16.4896],
        "Ziguinchor": [12.5833, -16.2719],
        "Tambacounda": [13.7700, -13.6700]
    };

    let positionClient = null;

    // Distance à vol d'oiseau entre deux points (formule de Haversine), en km
    function distanceKm(lat1, lon1, lat2, lon2) {
        const rad = d => d * Math.PI / 180;
        const dLat = rad(lat2 - lat1);
        const dLon = rad(lon2 - lon1);
        const a = Math.sin(dLat / 2) ** 2 +
            Math.cos(rad(lat1)) * Math.cos(rad(lat2)) * Math.sin(dLon / 2) ** 2;
        return 6371 * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
    }

    function formaterDistance(km) {
        return km < 1 ? 'à moins de 1 km' : `à ${Math.round(km)} km`;
    }

    function afficherDistances() {
        if (!positionClient) return;

        produits.forEach(produit => {
            const f = donneesAgriculteurs[produit.dataset.agricultor];
            let badge = produit.querySelector('.distance-badge');

            if (!f || f.latitude === undefined) {
                if (badge) badge.remove();
                delete produit.dataset.distance;
                return;
            }

            const km = distanceKm(positionClient.lat, positionClient.lon, f.latitude, f.longitude);
            produit.dataset.distance = km.toFixed(1);

            if (!badge) {
                badge = document.createElement('span');
                badge.className = 'distance-badge';
                // Placé juste sous la ligne « agriculteur / zone », avant le bouton Ajouter
                const ligneAgriculteur = produit.querySelector('.farmer');
                const boutonAjout = produit.querySelector('.add');
                if (ligneAgriculteur) ligneAgriculteur.after(badge);
                else if (boutonAjout) boutonAjout.before(badge);
                else (produit.querySelector('.product-info') || produit).appendChild(badge);
            }
            badge.textContent = `📍 ${formaterDistance(km)}`;
        });
    }

    function definirPositionClient(lat, lon, libelle) {
        positionClient = { lat, lon };
        afficherDistances();

        if (selectTri) {
            if (!selectTri.querySelector('option[value="distance"]')) {
                selectTri.insertAdjacentHTML('beforeend', '<option value="distance">Les plus proches de moi</option>');
            }
            selectTri.value = 'distance';
            appliquerTri();
        }

        const statut = document.getElementById('localisation-statut');
        if (statut) statut.textContent = `✔ Produits triés selon la distance depuis ${libelle}.`;
    }

    if (grilleProduits) {
        const style = document.createElement('style');
        style.textContent = `
            .localisation-bar { display:flex; flex-wrap:wrap; align-items:center; gap:10px; margin:0 0 16px; }
            .localisation-bar button, .localisation-bar select {
                padding:9px 14px; border-radius:8px; border:1px solid #4a8a56;
                background:#fff; color:#285b35; font:inherit; cursor:pointer;
            }
            .localisation-bar button { background:#285b35; color:#fff; border-color:#285b35; }
            .localisation-bar button:disabled { opacity:.6; cursor:wait; }
            #localisation-statut { font-size:.9rem; color:#285b35; }
            .distance-badge { display:block; margin:-4px 0 12px; font-size:.85rem; color:#285b35; font-weight:600; }
        `;
        document.head.appendChild(style);

        const barre = document.createElement('div');
        barre.className = 'localisation-bar';
        barre.innerHTML = `
            <button type="button" id="localisation-btn">📍 Utiliser ma position</button>
            <select id="localisation-ville">
                <option value="">Ou choisir ma ville…</option>
                ${Object.keys(VILLES).map(v => `<option value="${v}">${v}</option>`).join('')}
            </select>
            <span id="localisation-statut"></span>
        `;
        grilleProduits.parentNode.insertBefore(barre, grilleProduits);

        const boutonPosition = document.getElementById('localisation-btn');
        const selectVille = document.getElementById('localisation-ville');
        const statutPosition = document.getElementById('localisation-statut');

        boutonPosition.addEventListener('click', () => {
            if (!navigator.geolocation) {
                statutPosition.textContent = 'La géolocalisation n’est pas disponible sur cet appareil. Choisissez votre ville.';
                return;
            }
            boutonPosition.disabled = true;
            statutPosition.textContent = 'Recherche de votre position…';

            navigator.geolocation.getCurrentPosition(
                (pos) => {
                    boutonPosition.disabled = false;
                    selectVille.value = '';
                    definirPositionClient(pos.coords.latitude, pos.coords.longitude, 'votre position');
                },
                () => {
                    boutonPosition.disabled = false;
                    statutPosition.textContent = 'Position refusée ou indisponible. Choisissez plutôt votre ville.';
                },
                { timeout: 10000, maximumAge: 300000 }
            );
        });

        selectVille.addEventListener('change', () => {
            const ville = selectVille.value;
            if (ville && VILLES[ville]) {
                definirPositionClient(VILLES[ville][0], VILLES[ville][1], ville);
            }
        });
    }

    function afficherEtoiles(note) {
        const etoilesPleines = Math.round(note);
        return '★★★★★'.slice(0, etoilesPleines) + '☆☆☆☆☆'.slice(0, 5 - etoilesPleines);
    }

    function afficherProfilAgriculteur(nom) {
        const donnees = donneesAgriculteurs[nom];
        if (!donnees) return;

        // Bannière : photo thématique sur un dégradé foncé (lisibilité du texte)
        const banniereEl = document.querySelector('.farmer-banner');
        if (banniereEl) {
            banniereEl.style.backgroundImage = donnees.banniere
                ? `linear-gradient(120deg, rgba(40, 91, 53, 0.75), rgba(74, 138, 86, 0.75)), url('${donnees.banniere}')`
                : '';
        }

        const avatarProfilEl = document.getElementById('perfil-avatar');
        avatarProfilEl.innerHTML = donnees.photo
            ? `<img src="${donnees.photo}" alt="${nom}">`
            : donnees.avatar;
        document.getElementById('perfil-nome').textContent = nom;
        document.getElementById('perfil-localizacao').textContent = donnees.localisation;
        document.getElementById('perfil-rating').firstChild.textContent = afficherEtoiles(donnees.note) + ' ';
        document.getElementById('perfil-rating-text').textContent = `${donnees.note.toFixed(1)} (${donnees.avis} avis)`;
        document.getElementById('perfil-bio').textContent = donnees.bio;

        document.getElementById('perfil-email').href = `mailto:${donnees.email}`;
        document.getElementById('perfil-telefone').href = `tel:${donnees.telephone.replace(/\s/g, '')}`;
        document.getElementById('perfil-whatsapp').href = `https://wa.me/${donnees.telephone.replace(/\D/g, '')}`;

        document.getElementById('perfil-contacto-tel').textContent = donnees.telephone;
        document.getElementById('perfil-contacto-email').textContent = donnees.email;
        document.getElementById('perfil-contacto-morada').textContent = donnees.adresse;

        const conteneurCerts = document.getElementById('perfil-certs');
        conteneurCerts.innerHTML = '';
        donnees.certifications.forEach(cert => {
            const badge = document.createElement('span');
            badge.className = 'cert-badge';
            badge.textContent = cert;
            conteneurCerts.appendChild(badge);
        });

        // Produits de cet agriculteur, lus directement dans le Catalogue
        const conteneurProduits = document.getElementById('perfil-products');
        conteneurProduits.innerHTML = '';

        const produitsAgriculteur = Array.from(produits).filter(p => p.dataset.agricultor === nom);

        document.getElementById('perfil-produtos-count').textContent =
            `— ${produitsAgriculteur.length} ${pluriel(produitsAgriculteur.length, 'produit disponible', 'produits disponibles')}`;

        produitsAgriculteur.forEach(produit => {
            const clone = produit.cloneNode(true);
            clone.querySelector('.favorite')?.remove();
            conteneurProduits.appendChild(clone);
        });

        allerALaPage('perfil-agricultor');
    }

    // =========================
    // DÉTAIL DU PRODUIT
    // =========================

    let produitDetailActuel = null;
    let quantiteDetail = 1;

    function afficherDetailProduit(produitEl) {
        produitDetailActuel = produitEl;
        quantiteDetail = 1;

        const nom = produitEl.querySelector('h3').textContent.trim();
        const image = produitEl.querySelector('img')?.getAttribute('src') || '';
        const prix = parseFloat(produitEl.dataset.preco) || 0;
        const unite = produitEl.dataset.unidade || 'un';
        const categorie = libelleCategorie(produitEl.dataset.categoria);
        const region = produitEl.dataset.regiao || '';
        const agriculteur = produitEl.dataset.agricultor || '';
        const stock = produitEl.dataset.stock || '—';
        const recolte = produitEl.dataset.colheita || '—';
        const certification = produitEl.dataset.certificacao || '—';
        const description = produitEl.dataset.descricao || '';

        const fermier = donneesAgriculteurs[agriculteur];

        document.getElementById('detalhe-imagem').src = image;
        document.getElementById('detalhe-imagem').alt = nom;
        document.getElementById('detalhe-categoria-badge').textContent = categorie;
        document.getElementById('detalhe-nome').textContent = nom;
        document.getElementById('detalhe-descricao').textContent = description;
        document.getElementById('detalhe-preco').textContent = formaterPrix(prix);
        document.getElementById('detalhe-preco-unidade').textContent = `/ ${unite}`;
        document.getElementById('detalhe-stock').textContent = `✔ ${stock} ${unite} disponibles en stock`;

        const avatarFermierDetailEl = document.getElementById('detalhe-farmer-avatar');
        avatarFermierDetailEl.innerHTML = (fermier && fermier.photo)
            ? `<img src="${fermier.photo}" alt="${agriculteur}">`
            : (fermier ? fermier.avatar : '👤');
        document.getElementById('detalhe-farmer-nome').textContent = agriculteur;
        document.getElementById('detalhe-farmer').dataset.agricultor = agriculteur;

        document.getElementById('detalhe-quantidade').textContent = quantiteDetail;
        document.getElementById('detalhe-unidade-option').textContent = unite;

        document.getElementById('detalhe-tab-categoria').textContent = categorie;
        document.getElementById('detalhe-tab-regiao').textContent = region;
        document.getElementById('detalhe-tab-colheita').textContent = recolte;
        document.getElementById('detalhe-tab-certificacao').textContent = certification;

        // Produits similaires : même catégorie, sans le produit actuel (4 maximum)
        const conteneurSimilaires = document.getElementById('detalhe-relacionados');
        conteneurSimilaires.innerHTML = '';

        const similaires = Array.from(produits)
            .filter(p => p !== produitEl && p.dataset.categoria === produitEl.dataset.categoria)
            .slice(0, 4);

        similaires.forEach(p => {
            const clone = p.cloneNode(true);
            conteneurSimilaires.appendChild(clone);
        });

        allerALaPage('produto-detalhe');
    }

    // Boutons « ← Retour » (profil de l'agriculteur et panier)
    document.querySelectorAll('.back-link[data-target]').forEach(btn => {
        btn.addEventListener('click', () => {
            allerALaPage(btn.dataset.target);
        });
    });


    // =========================
    // DONNÉES DU PANNEAU D'ADMINISTRATION
    // =========================

    let commandes = [];       // Commandes validées au paiement
    let leadsB2B = [];        // Demandes de partenariat B2B
    let prochainIdCommande = 10045;

    // Séquence des statuts d'une commande (un clic sur le badge fait avancer).
    // Ces valeurs sont aussi celles enregistrées dans la base de données.
    const SUITE_STATUTS = ['En attente', 'Confirmée', 'En cours', 'Terminée'];

    // =========================
    // COMMANDE (FINALISER LA COMMANDE)
    // =========================

    const formulaireCommande = document.getElementById('checkout-form');

    if (formulaireCommande) {
        formulaireCommande.addEventListener('submit', async (e) => {
            e.preventDefault();

            if (articlesPanier.length === 0) {
                document.getElementById('checkout-feedback').textContent =
                    'Votre panier est vide. Ajoutez des produits avant de finaliser la commande.';
                return;
            }

            // Dernière chance de détecter le serveur avant de décider
            await verifierBackend();

            // Il faut un compte pour commander (quand le serveur est connecté)
            if (backendEnLigne && !clientConnecte) {
                await verifierSessionClient();
                if (!clientConnecte) {
                    document.getElementById('checkout-feedback').textContent =
                        '🔒 Connectez-vous ou créez un compte pour finaliser votre commande.';
                    const retourConnexion = document.getElementById('login-feedback');
                    if (retourConnexion) retourConnexion.textContent = 'Connectez-vous ou créez un compte pour commander.';
                    ouvrirModaleConnexion();
                    return;
                }
            }

            // Les noms des champs (nome, email, telefone, tipo, morada, notas) sont ceux de index.html
            const donneesFormulaire = new FormData(formulaireCommande);
            const total = articlesPanier.reduce((somme, article) => somme + article.prix * article.quantite, 0);
            const articlesCopie = articlesPanier.map(article => ({ ...article }));

            const donneesCommande = {
                nom: donneesFormulaire.get('nome'),
                email: donneesFormulaire.get('email'),
                telephone: donneesFormulaire.get('telefone'),
                type_client: donneesFormulaire.get('tipo'),
                adresse: donneesFormulaire.get('morada'),
                notes: donneesFormulaire.get('notas'),
                total,
                articles: articlesCopie
            };

            let nouvelleCommande = null;

            // Tente d'enregistrer dans le backend (vraie base + e-mail au propriétaire)
            if (backendEnLigne) {
                try {
                    const res = await fetch(`${API_URL}/commandes`, {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify(donneesCommande)
                    });
                    if (res.status === 401) {
                        clientConnecte = null;
                        mettreAJourCompte();
                        document.getElementById('checkout-feedback').textContent =
                            '🔒 Votre session a expiré. Reconnectez-vous pour finaliser la commande.';
                        ouvrirModaleConnexion();
                        return;
                    }
                    if (res.ok) {
                        const data = await res.json();
                        nouvelleCommande = {
                            id: data.commande.id,
                            nom: data.commande.nom,
                            type: data.commande.type_client,
                            nombreArticles: articlesCopie.reduce((somme, i) => somme + i.quantite, 0),
                            total: data.commande.total,
                            statut: data.commande.statut,
                            articles: articlesCopie
                        };
                    }
                } catch (err) {
                    console.warn('Impossible de joindre le backend, enregistrement local :', err);
                }
            }

            // Si le backend n'a pas répondu (ou hors ligne), on garde seulement en local
            if (!nouvelleCommande) {
                nouvelleCommande = {
                    id: prochainIdCommande++,
                    nom: donneesCommande.nom,
                    type: donneesCommande.type_client,
                    nombreArticles: articlesCopie.reduce((somme, i) => somme + i.quantite, 0),
                    total,
                    statut: 'En attente',
                    articles: articlesCopie
                };
            }

            commandes.push(nouvelleCommande);

            const retour = document.getElementById('checkout-feedback');
            retour.textContent = backendEnLigne
                ? '✔ Commande envoyée avec succès ! Le propriétaire du site a été notifié par e-mail.'
                : '✔ Commande envoyée avec succès ! Nous vous contacterons pour confirmer la livraison.';

            formulaireCommande.reset();
            articlesPanier = [];
            mettreAJourCompteurPanier();
            afficherPanier();
            afficherTableauDeBordAdmin();
            afficherCommandesAdmin();

            setTimeout(() => {
                retour.textContent = '';
            }, 5000);
        });
    }


    // =========================
    // FORMULAIRES : CONTACT ET B2B
    // =========================

    const formulaireContact = document.getElementById('contact-form');

    if (formulaireContact) {
        formulaireContact.addEventListener('submit', (e) => {
            e.preventDefault();

            const retour = formulaireContact.querySelector('.form-feedback');
            retour.textContent = 'Message envoyé avec succès ! Nous vous répondrons très bientôt.';

            formulaireContact.reset();

            setTimeout(() => {
                retour.textContent = '';
            }, 4000);
        });
    }

    const formulaireB2B = document.getElementById('b2b-form');

    if (formulaireB2B) {
        formulaireB2B.addEventListener('submit', async (e) => {
            e.preventDefault();

            await verifierBackend();

            // Les noms des champs (empresa, tipo, contacto...) sont ceux de index.html
            const donneesFormulaire = new FormData(formulaireB2B);
            const donneesLead = {
                entreprise: donneesFormulaire.get('empresa'),
                type: donneesFormulaire.get('tipo'),
                contact: donneesFormulaire.get('contacto'),
                email: donneesFormulaire.get('email'),
                telephone: donneesFormulaire.get('telefone'),
                localisation: donneesFormulaire.get('localizacao'),
                message: donneesFormulaire.get('mensagem')
            };

            let nouveauLead = null;

            if (backendEnLigne) {
                try {
                    const res = await fetch(`${API_URL}/b2b`, {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify(donneesLead)
                    });
                    if (res.ok) {
                        const data = await res.json();
                        nouveauLead = data.lead;
                    }
                } catch (err) {
                    console.warn('Impossible de joindre le backend, enregistrement local :', err);
                }
            }

            if (!nouveauLead) {
                nouveauLead = donneesLead;
            }

            leadsB2B.push(nouveauLead);

            const retour = document.getElementById('b2b-feedback');
            retour.textContent = backendEnLigne
                ? '✔ Demande de partenariat envoyée ! Le propriétaire du site a été notifié par e-mail.'
                : '✔ Demande de partenariat envoyée ! Notre équipe B2B vous contactera.';

            formulaireB2B.reset();
            afficherAcheteursAdmin();

            setTimeout(() => {
                retour.textContent = '';
            }, 5000);
        });
    }


    // =========================
    // PANNEAU D'ADMINISTRATION
    // =========================

    const liensAdmin = document.querySelectorAll('.admin-link[data-panel]');
    const panneauxAdmin = document.querySelectorAll('.admin-panel');

    function allerAuPanneauAdmin(idPanneau) {
        liensAdmin.forEach(l => l.classList.toggle('active', l.dataset.panel === idPanneau));
        panneauxAdmin.forEach(p => p.classList.toggle('active', p.id === `panel-${idPanneau}`));
    }

    liensAdmin.forEach(lien => {
        lien.addEventListener('click', (e) => {
            e.preventDefault();
            allerAuPanneauAdmin(lien.dataset.panel);
        });
    });

    // Les actions rapides et « Voir toutes les commandes → » utilisent la même navigation
    document.querySelectorAll('.quick-action-card[data-panel], .quick-action-link[data-panel]').forEach(el => {
        el.addEventListener('click', (e) => {
            e.preventDefault();
            allerAuPanneauAdmin(el.dataset.panel);
        });
    });

    // Classes CSS (dans style.css) associées à chaque statut
    function classeStatut(statut) {
        const correspondance = {
            'En attente': 'pendente',
            'Confirmée': 'confirmado',
            'En cours': 'em-curso',
            'Terminée': 'concluido'
        };
        return correspondance[statut] || 'pendente';
    }

    function iconeStatut(statut) {
        const correspondance = {
            'En attente': '⏱',
            'Confirmée': '✔',
            'En cours': '🚚',
            'Terminée': '📦'
        };
        return correspondance[statut] || '⏱';
    }

    function badgeStatut(commande) {
        return `<span class="status-badge ${classeStatut(commande.statut)}" data-order-id="${commande.id}" title="Cliquez pour faire avancer le statut">${iconeStatut(commande.statut)} ${commande.statut}</span>`;
    }

    function faireAvancerStatutCommande(idCommande) {
        const commande = commandes.find(o => o.id === idCommande);
        if (!commande) return;

        const indexActuel = SUITE_STATUTS.indexOf(commande.statut);
        commande.statut = SUITE_STATUTS[(indexActuel + 1) % SUITE_STATUTS.length];

        afficherTableauDeBordAdmin();
        afficherCommandesAdmin();

        // Synchronise le nouveau statut avec le backend, s'il est connecté
        if (backendEnLigne) {
            fetch(`${API_URL}/commandes/${idCommande}/statut`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ statut: commande.statut })
            }).then(res => {
                if (res && res.status === 401) sessionAdminExpiree();
            }).catch(err => console.warn('Impossible de mettre à jour le statut dans le backend :', err));
        }
    }

    function afficherGraphiqueCategories() {
        const conteneur = document.getElementById('admin-categoria-chart');
        if (!conteneur) return;

        // Additionne les quantités vendues par catégorie, à partir des articles de toutes les commandes
        const totaux = {};

        commandes.forEach(commande => {
            (commande.articles || []).forEach(article => {
                const produitEl = Array.from(produits).find(p => p.querySelector('h3').textContent.trim() === article.nom);
                const categorie = produitEl ? libelleCategorie(produitEl.dataset.categoria) : 'Autres';
                totaux[categorie] = (totaux[categorie] || 0) + article.quantite;
            });
        });

        const entrees = Object.entries(totaux).sort((a, b) => b[1] - a[1]);

        if (entrees.length === 0) {
            conteneur.innerHTML = '<p class="admin-empty-inline">Aucune vente enregistrée pour le moment.</p>';
            return;
        }

        const max = entrees[0][1];

        conteneur.innerHTML = entrees.map(([categorie, qte]) => `
            <div class="categoria-bar-row">
                <div class="categoria-bar-label">
                    <span>${categorie}</span>
                    <span>${qte}</span>
                </div>
                <div class="categoria-bar-track">
                    <div class="categoria-bar-fill" style="width:${Math.round((qte / max) * 100)}%"></div>
                </div>
            </div>
        `).join('');
    }

    function afficherTableauDeBordAdmin() {
        const statCommandes = document.getElementById('stat-pedidos');
        if (statCommandes) {
            statCommandes.textContent = commandes.filter(o => o.statut === 'En attente').length;
        }

        const statProduits = document.getElementById('stat-produtos');
        if (statProduits && backendEnLigne && produitsBackend.length > 0) {
            statProduits.textContent = produitsBackend.length;
        }

        const statAgriculteurs = document.getElementById('stat-agricultores');
        if (statAgriculteurs && backendEnLigne && agriculteursBackend.length > 0) {
            statAgriculteurs.textContent = agriculteursBackend.length;
        }

        const corps = document.getElementById('admin-pedidos-body');
        if (corps) {
            if (commandes.length === 0) {
                corps.innerHTML = '<tr><td colspan="4" class="admin-empty">Aucune commande enregistrée pour le moment.</td></tr>';
            } else {
                corps.innerHTML = commandes.slice(-5).reverse().map(o => `
                    <tr>
                        <td>#CMD-${o.id}</td>
                        <td>${echapperHtml(o.nom)}</td>
                        <td>${formaterPrix(o.total)}</td>
                        <td>${badgeStatut(o)}</td>
                    </tr>
                `).join('');
            }
        }

        afficherGraphiqueCategories();
    }

    // Dernières listes reçues du backend (pour remplir la liste d'agriculteurs
    // du formulaire produit et pré-remplir les formulaires « Modifier »)
    let agriculteursBackend = [];
    let produitsBackend = [];

    function afficherAgriculteursAdmin() {
        const corps = document.getElementById('admin-agricultores-body');
        if (!corps) return;

        const noteHorsLigne = document.getElementById('agricultores-offline-note');
        if (noteHorsLigne) noteHorsLigne.style.display = backendEnLigne ? 'none' : 'block';

        if (backendEnLigne && agriculteursBackend.length > 0) {
            corps.innerHTML = agriculteursBackend.map(a => {
                const nombre = Array.from(produits).filter(p => p.dataset.agricultor === a.nom).length;
                const avatarHtml = a.photo
                    ? `<img class="table-avatar" src="${a.photo}" alt="${a.nom}">`
                    : '👤';
                return `
                    <tr>
                        <td>${avatarHtml} ${a.nom}</td>
                        <td>${a.localisation || '—'}</td>
                        <td>${nombre}</td>
                        <td>★ ${Number(a.note || 0).toFixed(1)}</td>
                        <td>
                            <button type="button" class="admin-action-btn" data-edit-agricultor="${a.id}">✏️ Modifier</button>
                            <button type="button" class="admin-action-btn danger" data-delete-agricultor="${a.id}">🗑 Supprimer</button>
                        </td>
                    </tr>
                `;
            }).join('');
        } else {
            // Sans backend : affiche les données fixes du site, sans modification possible
            corps.innerHTML = Object.keys(donneesAgriculteurs).map(nom => {
                const f = donneesAgriculteurs[nom];
                const nombre = Array.from(produits).filter(p => p.dataset.agricultor === nom).length;
                const avatarHtml = f.photo
                    ? `<img class="table-avatar" src="${f.photo}" alt="${nom}">`
                    : f.avatar;
                return `
                    <tr>
                        <td>${avatarHtml} ${nom}</td>
                        <td>${f.localisation}</td>
                        <td>${nombre}</td>
                        <td>★ ${f.note.toFixed(1)}</td>
                        <td>—</td>
                    </tr>
                `;
            }).join('');
        }

        // Remplit la liste d'agriculteurs du formulaire Nouveau / Modifier un produit
        const select = document.getElementById('produto-agricultor');
        if (select) {
            const noms = backendEnLigne && agriculteursBackend.length > 0
                ? agriculteursBackend.map(a => a.nom)
                : Object.keys(donneesAgriculteurs);
            select.innerHTML = noms.map(n => `<option value="${n}">${n}</option>`).join('');
        }
    }

    function afficherProduitsAdmin() {
        const corps = document.getElementById('admin-produtos-body');
        if (!corps) return;

        const noteHorsLigne = document.getElementById('produtos-offline-note');
        if (noteHorsLigne) noteHorsLigne.style.display = backendEnLigne ? 'none' : 'block';

        if (backendEnLigne && produitsBackend.length > 0) {
            corps.innerHTML = produitsBackend.map(p => `
                <tr>
                    <td>${p.nom}</td>
                    <td>${libelleCategorie(p.categorie) || '—'}</td>
                    <td>${p.agriculteur || '—'}</td>
                    <td>${formaterPrix(p.prix)} / ${p.unite || 'un'}</td>
                    <td>${p.stock ?? 0} ${p.unite || ''}</td>
                    <td>
                        <button type="button" class="admin-action-btn" data-edit-produto="${p.id}">✏️ Modifier</button>
                        <button type="button" class="admin-action-btn danger" data-delete-produto="${p.id}">🗑 Supprimer</button>
                    </td>
                </tr>
            `).join('');
        } else {
            // Sans backend : affiche le catalogue statique du site, sans modification possible
            corps.innerHTML = Array.from(produits).map(p => `
                <tr>
                    <td>${p.querySelector('h3').textContent.trim()}</td>
                    <td>${libelleCategorie(p.dataset.categoria)}</td>
                    <td>${p.dataset.agricultor}</td>
                    <td>${formaterPrix(parseFloat(p.dataset.preco))} / ${p.dataset.unidade}</td>
                    <td>${p.dataset.stock} ${p.dataset.unidade}</td>
                    <td>—</td>
                </tr>
            `).join('');
        }
    }

    function afficherCommandesAdmin() {
        const corps = document.getElementById('admin-pedidos-full-body');
        if (!corps) return;

        if (commandes.length === 0) {
            corps.innerHTML = '<tr><td colspan="6" class="admin-empty">Aucune commande enregistrée pour le moment. Finalisez une commande sur le site pour la voir ici.</td></tr>';
            return;
        }

        corps.innerHTML = commandes.slice().reverse().map(o => `
            <tr>
                <td>#CMD-${o.id}</td>
                <td>${echapperHtml(o.nom)}</td>
                <td>${echapperHtml(o.type) || '—'}</td>
                <td>${o.nombreArticles}</td>
                <td>${formaterPrix(o.total)}</td>
                <td>${badgeStatut(o)}</td>
            </tr>
        `).join('');
    }

    function afficherAcheteursAdmin() {
        const corps = document.getElementById('admin-compradores-body');
        if (!corps) return;

        if (leadsB2B.length === 0) {
            corps.innerHTML = '<tr><td colspan="4" class="admin-empty">Aucune demande de partenariat B2B enregistrée pour le moment.</td></tr>';
            return;
        }

        corps.innerHTML = leadsB2B.slice().reverse().map(l => `
            <tr>
                <td>${echapperHtml(l.entreprise)}</td>
                <td>${echapperHtml(l.type)}</td>
                <td>${echapperHtml(l.contact)}</td>
                <td>${echapperHtml(l.email)}</td>
            </tr>
        `).join('');
    }

    // Convertit une commande reçue du backend vers le format utilisé par l'affichage
    function convertirCommandeBackend(c) {
        return {
            id: c.id,
            nom: c.nom,
            type: c.type_client,
            nombreArticles: (c.articles || []).reduce((somme, i) => somme + i.quantite, 0),
            total: c.total,
            statut: c.statut,
            articles: (c.articles || []).map(i => ({
                nom: i.nom_produit,
                agriculteur: i.agriculteur,
                prix: i.prix,
                unite: i.unite,
                quantite: i.quantite
            }))
        };
    }

    async function afficherToutAdmin() {
        // Si le backend est connecté, la vraie base de données fait foi :
        // on récupère toujours les données les plus récentes.
        if (backendEnLigne) {
            try {
                const [commandesRes, leadsRes, produitsRes, agriculteursRes] = await Promise.all([
                    fetch(`${API_URL}/commandes`),
                    fetch(`${API_URL}/b2b`),
                    fetch(`${API_URL}/produits`),
                    fetch(`${API_URL}/agriculteurs`)
                ]);
                if (commandesRes.status === 401 || leadsRes.status === 401) {
                    sessionAdminExpiree();
                    return;
                }
                if (commandesRes.ok) commandes = (await commandesRes.json()).map(convertirCommandeBackend);
                if (leadsRes.ok) leadsB2B = await leadsRes.json();
                if (produitsRes.ok) produitsBackend = await produitsRes.json();
                if (agriculteursRes.ok) agriculteursBackend = await agriculteursRes.json();
            } catch (err) {
                console.warn('Synchronisation avec le backend impossible, utilisation des données locales :', err);
            }
        }

        afficherTableauDeBordAdmin();
        afficherAgriculteursAdmin();
        afficherProduitsAdmin();
        afficherCommandesAdmin();
        afficherAcheteursAdmin();
    }

    // Un clic sur un badge de statut (tableau de bord ou liste des commandes) fait avancer la commande
    document.addEventListener('click', (e) => {
        const badge = e.target.closest('.status-badge[data-order-id]');
        if (badge) {
            faireAvancerStatutCommande(parseInt(badge.dataset.orderId, 10));
        }
    });

    // Bouton « Enregistrer les modifications » des paramètres (démonstratif, sans backend)
    const boutonSauvegarderConfig = document.getElementById('config-save-btn');
    if (boutonSauvegarderConfig) {
        boutonSauvegarderConfig.addEventListener('click', () => {
            const retour = document.getElementById('config-feedback');
            retour.textContent = '✔ Paramètres enregistrés avec succès.';
            setTimeout(() => { retour.textContent = ''; }, 3000);
        });
    }


    // =========================
    // CRUD DES PRODUITS (Admin)
    // =========================

    const modaleProduit = document.getElementById('produto-modal');
    const formulaireProduit = document.getElementById('produto-form');

    function ouvrirModaleProduit(produit = null) {
        if (!backendEnLigne) {
            alert('Le serveur (backend) doit être démarré pour ajouter ou modifier des produits.\nConsultez le README du dossier backend.');
            return;
        }

        document.getElementById('produto-modal-title').textContent = produit ? 'Modifier le produit' : 'Nouveau produit';
        document.getElementById('produto-id').value = produit ? produit.id : '';
        document.getElementById('produto-nome').value = produit ? produit.nom : '';
        document.getElementById('produto-categoria').value = produit ? categorieVersFormulaire(produit.categorie || '') : 'Frutas';
        document.getElementById('produto-regiao').value = produit ? produit.region || '' : 'Niayes';
        document.getElementById('produto-agricultor').value = produit ? produit.agriculteur || '' : '';
        document.getElementById('produto-preco').value = produit ? produit.prix : '';
        document.getElementById('produto-unidade').value = produit ? produit.unite || '' : 'kg';
        document.getElementById('produto-stock').value = produit ? produit.stock : 0;
        document.getElementById('produto-colheita').value = produit ? produit.recolte || '' : '';
        document.getElementById('produto-certificacao').value = produit ? produit.certification || '' : '';
        document.getElementById('produto-imagem').value = produit ? produit.image || '' : '';
        document.getElementById('produto-descricao').value = produit ? produit.description || '' : '';
        document.getElementById('produto-feedback').textContent = '';

        modaleProduit.classList.add('active');
    }

    function fermerModaleProduit() {
        modaleProduit.classList.remove('active');
    }

    const boutonNouveauProduit = document.getElementById('novo-produto-btn');
    if (boutonNouveauProduit) boutonNouveauProduit.addEventListener('click', () => ouvrirModaleProduit());

    const boutonFermerModaleProduit = document.getElementById('produto-modal-close');
    if (boutonFermerModaleProduit) boutonFermerModaleProduit.addEventListener('click', fermerModaleProduit);

    if (modaleProduit) {
        modaleProduit.addEventListener('click', (e) => {
            if (e.target === modaleProduit) fermerModaleProduit();
        });
    }

    if (formulaireProduit) {
        formulaireProduit.addEventListener('submit', async (e) => {
            e.preventDefault();

            const id = document.getElementById('produto-id').value;
            const donnees = {
                nom: document.getElementById('produto-nome').value,
                categorie: categorieDepuisFormulaire(document.getElementById('produto-categoria').value),
                region: document.getElementById('produto-regiao').value,
                agriculteur: document.getElementById('produto-agricultor').value,
                prix: parseFloat(document.getElementById('produto-preco').value),
                unite: document.getElementById('produto-unidade').value,
                stock: parseInt(document.getElementById('produto-stock').value, 10) || 0,
                recolte: document.getElementById('produto-colheita').value,
                certification: document.getElementById('produto-certificacao').value,
                image: document.getElementById('produto-imagem').value,
                description: document.getElementById('produto-descricao').value
            };

            const retour = document.getElementById('produto-feedback');

            try {
                const res = await fetch(`${API_URL}/produits${id ? '/' + id : ''}`, {
                    method: id ? 'PUT' : 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(donnees)
                });

                if (res.status === 401) { sessionAdminExpiree(); return; }
                if (!res.ok) throw new Error('Échec de l\'enregistrement');

                retour.textContent = '✔ Produit enregistré avec succès !';
                await afficherToutAdmin();

                setTimeout(fermerModaleProduit, 800);
            } catch (err) {
                retour.textContent = '❌ Erreur lors de l\'enregistrement du produit. Vérifiez que le serveur est démarré.';
                console.error(err);
            }
        });
    }

    // Délégation : boutons Modifier / Supprimer de chaque ligne du tableau des produits
    document.addEventListener('click', async (e) => {
        const boutonModifier = e.target.closest('[data-edit-produto]');
        if (boutonModifier) {
            const produit = produitsBackend.find(p => p.id === Number(boutonModifier.dataset.editProduto));
            if (produit) ouvrirModaleProduit(produit);
            return;
        }

        const boutonSupprimer = e.target.closest('[data-delete-produto]');
        if (boutonSupprimer) {
            const id = Number(boutonSupprimer.dataset.deleteProduto);
            const produit = produitsBackend.find(p => p.id === id);
            if (!confirm(`Supprimer le produit « ${produit ? produit.nom : id} » ? Cette action est irréversible.`)) return;

            try {
                const res = await fetch(`${API_URL}/produits/${id}`, { method: 'DELETE' });
                if (res.status === 401) { sessionAdminExpiree(); return; }
                if (!res.ok) throw new Error('Échec de la suppression');
                await afficherToutAdmin();
            } catch (err) {
                alert('Impossible de supprimer le produit. Vérifiez que le serveur est démarré.');
                console.error(err);
            }
        }
    });


    // =========================
    // CRUD DES AGRICULTEURS (Admin)
    // =========================

    const modaleAgriculteur = document.getElementById('agricultor-modal');
    const formulaireAgriculteur = document.getElementById('agricultor-form');

    function ouvrirModaleAgriculteur(agriculteur = null) {
        if (!backendEnLigne) {
            alert('Le serveur (backend) doit être démarré pour ajouter ou modifier des agriculteurs.\nConsultez le README du dossier backend.');
            return;
        }

        document.getElementById('agricultor-modal-title').textContent = agriculteur ? 'Modifier l\'agriculteur' : 'Nouvel agriculteur';
        document.getElementById('agricultor-id').value = agriculteur ? agriculteur.id : '';
        document.getElementById('agricultor-nome').value = agriculteur ? agriculteur.nom : '';
        document.getElementById('agricultor-quinta').value = agriculteur ? agriculteur.ferme || '' : '';
        document.getElementById('agricultor-localizacao').value = agriculteur ? agriculteur.localisation || '' : '';
        document.getElementById('agricultor-rating').value = agriculteur ? agriculteur.note : 5;
        document.getElementById('agricultor-reviews').value = agriculteur ? agriculteur.avis : 0;
        document.getElementById('agricultor-bio').value = agriculteur ? agriculteur.bio || '' : '';
        document.getElementById('agricultor-certificacoes').value = agriculteur ? agriculteur.certifications || '' : '';
        document.getElementById('agricultor-telefone').value = agriculteur ? agriculteur.telephone || '' : '';
        document.getElementById('agricultor-email').value = agriculteur ? agriculteur.email || '' : '';
        document.getElementById('agricultor-morada').value = agriculteur ? agriculteur.adresse || '' : '';
        document.getElementById('agricultor-foto').value = agriculteur ? agriculteur.photo || '' : '';
        document.getElementById('agricultor-banner').value = agriculteur ? agriculteur.banniere || '' : '';
        document.getElementById('agricultor-feedback').textContent = '';

        modaleAgriculteur.classList.add('active');
    }

    function fermerModaleAgriculteur() {
        modaleAgriculteur.classList.remove('active');
    }

    const boutonNouvelAgriculteur = document.getElementById('novo-agricultor-btn');
    if (boutonNouvelAgriculteur) boutonNouvelAgriculteur.addEventListener('click', () => ouvrirModaleAgriculteur());

    const boutonFermerModaleAgriculteur = document.getElementById('agricultor-modal-close');
    if (boutonFermerModaleAgriculteur) boutonFermerModaleAgriculteur.addEventListener('click', fermerModaleAgriculteur);

    if (modaleAgriculteur) {
        modaleAgriculteur.addEventListener('click', (e) => {
            if (e.target === modaleAgriculteur) fermerModaleAgriculteur();
        });
    }

    if (formulaireAgriculteur) {
        formulaireAgriculteur.addEventListener('submit', async (e) => {
            e.preventDefault();

            const id = document.getElementById('agricultor-id').value;
            const donnees = {
                nom: document.getElementById('agricultor-nome').value,
                ferme: document.getElementById('agricultor-quinta').value,
                localisation: document.getElementById('agricultor-localizacao').value,
                note: parseFloat(document.getElementById('agricultor-rating').value) || 5,
                avis: parseInt(document.getElementById('agricultor-reviews').value, 10) || 0,
                bio: document.getElementById('agricultor-bio').value,
                certifications: document.getElementById('agricultor-certificacoes').value,
                telephone: document.getElementById('agricultor-telefone').value,
                email: document.getElementById('agricultor-email').value,
                adresse: document.getElementById('agricultor-morada').value,
                photo: document.getElementById('agricultor-foto').value,
                banniere: document.getElementById('agricultor-banner').value
            };

            const retour = document.getElementById('agricultor-feedback');

            try {
                const res = await fetch(`${API_URL}/agriculteurs${id ? '/' + id : ''}`, {
                    method: id ? 'PUT' : 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(donnees)
                });

                if (res.status === 401) { sessionAdminExpiree(); return; }
                if (!res.ok) throw new Error('Échec de l\'enregistrement');

                retour.textContent = '✔ Agriculteur enregistré avec succès !';
                await afficherToutAdmin();

                setTimeout(fermerModaleAgriculteur, 800);
            } catch (err) {
                retour.textContent = '❌ Erreur lors de l\'enregistrement de l\'agriculteur. Vérifiez que le serveur est démarré.';
                console.error(err);
            }
        });
    }

    // Délégation : boutons Modifier / Supprimer de chaque ligne du tableau des agriculteurs
    document.addEventListener('click', async (e) => {
        const boutonModifier = e.target.closest('[data-edit-agricultor]');
        if (boutonModifier) {
            const agriculteur = agriculteursBackend.find(a => a.id === Number(boutonModifier.dataset.editAgricultor));
            if (agriculteur) ouvrirModaleAgriculteur(agriculteur);
            return;
        }

        const boutonSupprimer = e.target.closest('[data-delete-agricultor]');
        if (boutonSupprimer) {
            const id = Number(boutonSupprimer.dataset.deleteAgricultor);
            const agriculteur = agriculteursBackend.find(a => a.id === id);
            if (!confirm(`Supprimer l'agriculteur « ${agriculteur ? agriculteur.nom : id} » ? Cette action est irréversible.`)) return;

            try {
                const res = await fetch(`${API_URL}/agriculteurs/${id}`, { method: 'DELETE' });
                if (res.status === 401) { sessionAdminExpiree(); return; }
                if (!res.ok) throw new Error('Échec de la suppression');
                await afficherToutAdmin();
            } catch (err) {
                alert('Impossible de supprimer l\'agriculteur. Vérifiez que le serveur est démarré.');
                console.error(err);
            }
        }
    });


    // État initial du panier (vide)
    mettreAJourBoutonDeconnexion();
    verifierSessionClient();
    afficherPanier();
    afficherToutAdmin();

});