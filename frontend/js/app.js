document.addEventListener('DOMContentLoaded', () => {
 
    // =========================
    // CONNEXION AU BACKEND (vraie base de données)
    // =========================
    // Si le serveur (dossier backend, "npm start") tourne, le site enregistre
    // les commandes dans une vraie base de données et le propriétaire est
    // notifié par e-mail. Sinon, le site fonctionne quand même, mais les
    // données restent seulement en mémoire dans le navigateur.
    // On utilise le MÊME nom d'hôte que celui de la page (127.0.0.1, localhost...),
    // car certains navigateurs (Safari) traitent les deux comme des origines différentes.
    const API_HOST = window.location.hostname || 'localhost';
    const API_URL = `http://${API_HOST}:3000/api`;
    let backendOnline = false;
 
    // Valeurs internes (stockées en base) -> libellés affichés en français.
    // Les valeurs internes ne changent pas pour rester compatibles avec le backend.
    const CATEGORY_LABELS = {
        'Frutas': 'Fruits',
        'Legumes': 'Légumes'
    };
    const STATUS_LABELS = {
        'Pendente': 'En attente',
        'Confirmado': 'Confirmée',
        'Em Curso': 'En cours',
        'Concluído': 'Terminée'
    };
 
    function categoryLabel(cat) { return CATEGORY_LABELS[cat] || cat || ''; }
    function statusLabel(st) { return STATUS_LABELS[st] || st; }
    function plural(n, singular, pluralForm) { return n !== 1 ? pluralForm : singular; }
 
    // Prix en francs CFA (FCFA / XOF), sans décimales : 1 450 FCFA
    function formatPrix(value) {
        return Math.round(Number(value) || 0).toLocaleString('fr-FR') + ' FCFA';
    }
 
    async function checkBackend() {
        try {
            const res = await fetch(`${API_URL}/health`, { signal: AbortSignal.timeout(2500) });
            backendOnline = res.ok;
        } catch (err) {
            backendOnline = false;
            console.warn('Backend inaccessible à', API_URL, err);
        }
        updateBackendStatusUI();
        return backendOnline;
    }
 
    function updateBackendStatusUI() {
        const el = document.getElementById('backend-status');
        if (!el) return;
        el.textContent = backendOnline
            ? '🟢 Serveur connecté — les commandes sont enregistrées dans la base de données'
            : '🟡 Serveur hors ligne — les commandes ne sont conservées que pendant cette session du navigateur';
        el.className = backendOnline ? 'backend-status online' : 'backend-status offline';
    }
 
    checkBackend();
 
    // Revérifie à chaque entrée dans le panneau d'administration
    // (au cas où le serveur a été démarré après l'ouverture de la page)
    window.recheckBackend = checkBackend;
 
 
    // =========================
    // NAVIGATION ENTRE LES PAGES (MENU)
    // =========================
 
    const navLinks = document.querySelectorAll('.menu a[data-target]');
    const pages = document.querySelectorAll('.page');
 
    function goToPage(targetId) {
        // Masque toutes les pages, affiche seulement celle demandée
        pages.forEach(page => {
            page.classList.toggle('active', page.id === targetId);
        });
 
        // Met à jour le lien actif du menu
        navLinks.forEach(link => {
            link.classList.toggle('active', link.dataset.target === targetId);
        });
 
        // En entrant dans l'admin : revérifie le serveur puis charge les données
        if (targetId === 'admin' && typeof renderAdminAll === 'function') {
            checkBackend().then(() => renderAdminAll());
        }
 
        // Retour en haut de page
        window.scrollTo({ top: 0, behavior: 'smooth' });
    }
 
    navLinks.forEach(link => {
        link.addEventListener('click', (e) => {
            e.preventDefault();
            goToPage(link.dataset.target);
            closeMobileMenu();
        });
    });
 
    // Bouton « Découvrir les produits » de l'accueil -> Catalogue
    const ctaButton = document.querySelector('.cta-btn[data-target]');
    if (ctaButton) {
        ctaButton.addEventListener('click', () => {
            goToPage(ctaButton.dataset.target);
        });
    }
 
 
    // =========================
    // MENU HAMBURGER (mobile)
    // =========================
 
    const hamburgerBtn = document.getElementById('hamburger-btn');
    const mainMenu = document.getElementById('main-menu');
    const menuOverlay = document.getElementById('menu-overlay');
 
    function openMobileMenu() {
        mainMenu.classList.add('mobile-open');
        menuOverlay.classList.add('mobile-open');
    }
 
    function closeMobileMenu() {
        mainMenu.classList.remove('mobile-open');
        menuOverlay.classList.remove('mobile-open');
    }
 
    if (hamburgerBtn) {
        hamburgerBtn.addEventListener('click', () => {
            mainMenu.classList.contains('mobile-open') ? closeMobileMenu() : openMobileMenu();
        });
    }
 
    if (menuOverlay) {
        menuOverlay.addEventListener('click', closeMobileMenu);
    }
 
 
    // =========================
    // TIROIR DES FILTRES (mobile)
    // =========================
 
    const filtersToggleBtn = document.getElementById('filters-toggle-btn');
    const filtersCloseBtn = document.getElementById('filters-close-btn');
    const filtersPanel = document.getElementById('filters-panel');
    const filtersOverlay = document.getElementById('filters-overlay');
 
    function openFiltersDrawer() {
        filtersPanel.classList.add('drawer-open');
        filtersOverlay.classList.add('drawer-open');
    }
 
    function closeFiltersDrawer() {
        filtersPanel.classList.remove('drawer-open');
        filtersOverlay.classList.remove('drawer-open');
    }
 
    if (filtersToggleBtn) filtersToggleBtn.addEventListener('click', openFiltersDrawer);
    if (filtersCloseBtn) filtersCloseBtn.addEventListener('click', closeFiltersDrawer);
    if (filtersOverlay) filtersOverlay.addEventListener('click', closeFiltersDrawer);
 
 
    // =========================
    // PANIER
    // =========================
 
    const cartCountEl = document.querySelector('.cart b');
    const cartIcon = document.querySelector('.cart[data-target]');
 
    // État réel du panier : liste d'articles avec quantité
    let cartItems = [];
 
    function updateCartCount() {
        const total = cartItems.reduce((sum, item) => sum + item.quantity, 0);
        cartCountEl.textContent = total;
    }
 
    function addToCart(productEl, qty = 1) {
        const name = productEl.querySelector('h3').textContent.trim();
        const price = parseFloat(productEl.dataset.preco) || 0;
        const unidade = productEl.dataset.unidade || 'un';
        const agricultor = productEl.dataset.agricultor || '';
        const regiao = productEl.dataset.regiao || '';
        const image = productEl.querySelector('img')?.getAttribute('src') || '';
 
        const existing = cartItems.find(item => item.name === name);
 
        if (existing) {
            existing.quantity += qty;
        } else {
            cartItems.push({ name, price, unidade, agricultor, regiao, image, quantity: qty });
        }
 
        updateCartCount();
        renderCart();
    }
 
    function renderCart() {
        const tbody = document.getElementById('carrinho-itens');
        const table = document.getElementById('carrinho-table');
        const emptyEl = document.getElementById('carrinho-vazio');
        if (!tbody) return; // la page du panier n'est pas encore dans le DOM
 
        tbody.innerHTML = '';
 
        if (cartItems.length === 0) {
            table.style.display = 'none';
            emptyEl.style.display = 'block';
        } else {
            table.style.display = '';
            emptyEl.style.display = 'none';
        }
 
        let subtotal = 0;
 
        cartItems.forEach(item => {
            const itemSubtotal = item.price * item.quantity;
            subtotal += itemSubtotal;
 
            const farmer = farmersData[item.agricultor];
            const quinta = farmer ? farmer.quinta : item.agricultor;
            const localizacao = farmer ? farmer.localizacao : item.regiao;
 
            const tr = document.createElement('tr');
            tr.innerHTML = `
                <td>
                    <div class="cart-item-produto">
                        <img src="${item.image}" alt="${item.name}">
                        <div>
                            <span class="nome">${item.name}</span>
                            <span class="qtd-label">${item.quantity} ${item.unidade}</span>
                        </div>
                    </div>
                </td>
                <td>
                    <div class="cart-item-produtor">
                        <span class="avatar">${farmer && farmer.foto ? `<img src="${farmer.foto}" alt="${quinta}">` : (farmer ? farmer.avatar : '👤')}</span>
                        <div>
                            <span>${quinta}</span>
                            <span class="local">${localizacao}</span>
                        </div>
                    </div>
                </td>
                <td>
                    <div class="qty-control">
                        <button type="button" class="qty-minus" data-name="${item.name}">−</button>
                        <span>${item.quantity}</span>
                        <button type="button" class="qty-plus" data-name="${item.name}">+</button>
                    </div>
                </td>
                <td>${formatPrix(item.price)}</td>
                <td class="cart-item-subtotal">${formatPrix(itemSubtotal)}</td>
                <td><button type="button" class="cart-remove" data-name="${item.name}" title="Supprimer">🗑</button></td>
            `;
            tbody.appendChild(tr);
        });
 
        document.getElementById('carrinho-subtotal').textContent = formatPrix(subtotal);
        document.getElementById('carrinho-total').textContent = formatPrix(subtotal);
    }
 
    if (cartIcon) {
        cartIcon.addEventListener('click', () => {
            goToPage(cartIcon.dataset.target);
        });
    }
 
    const adminQuickIcon = document.querySelector('.admin-quick-icon[data-target]');
    if (adminQuickIcon) {
        adminQuickIcon.addEventListener('click', () => {
            goToPage(adminQuickIcon.dataset.target);
        });
    }
 
 
    // =========================
    // MODALE : SE CONNECTER / CRÉER UN COMPTE
    // =========================
 
    const loginModal = document.getElementById('login-modal');
    const accountIcon = document.getElementById('account-icon');
    const loginModalClose = document.getElementById('login-modal-close');
    const modalTabs = document.querySelectorAll('.modal-tab[data-tab]');
    const modalPanels = document.querySelectorAll('.modal-panel[data-panel]');
 
    function openLoginModal() {
        loginModal.classList.add('active');
    }
 
    function closeLoginModal() {
        loginModal.classList.remove('active');
    }
 
    if (accountIcon) {
        accountIcon.addEventListener('click', openLoginModal);
    }
 
    if (loginModalClose) {
        loginModalClose.addEventListener('click', closeLoginModal);
    }
 
    if (loginModal) {
        // Ferme en cliquant en dehors de la boîte (sur le fond assombri)
        loginModal.addEventListener('click', (e) => {
            if (e.target === loginModal) closeLoginModal();
        });
    }
 
    modalTabs.forEach(tab => {
        tab.addEventListener('click', () => {
            modalTabs.forEach(t => t.classList.toggle('active', t === tab));
            modalPanels.forEach(p => p.classList.toggle('active', p.dataset.panel === tab.dataset.tab));
        });
    });
 
    const loginForm = document.getElementById('login-form');
    if (loginForm) {
        loginForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const feedback = document.getElementById('login-feedback');
            feedback.textContent = '✔ Connexion réussie !';
            setTimeout(() => {
                feedback.textContent = '';
                closeLoginModal();
                loginForm.reset();
            }, 1200);
        });
    }
 
    const signupForm = document.getElementById('signup-form');
    if (signupForm) {
        signupForm.addEventListener('submit', (e) => {
            e.preventDefault();
            const feedback = document.getElementById('signup-feedback');
            feedback.textContent = '✔ Compte créé avec succès ! Vous pouvez maintenant vous connecter.';
            setTimeout(() => {
                feedback.textContent = '';
                closeLoginModal();
                signupForm.reset();
            }, 1500);
        });
    }
 
    // Délégation d'événements : fonctionne aussi pour les produits clonés
    // dynamiquement (ex. : grille de produits du profil d'un agriculteur)
    document.addEventListener('click', (e) => {
        // Liens du pied de page (Accueil, Catalogue, À propos, Contact, Partenaires...)
        const footerNavLink = e.target.closest('.footer a[data-target]');
        if (footerNavLink) {
            e.preventDefault();
            goToPage(footerNavLink.dataset.target);
            return;
        }
 
        const favBtn = e.target.closest('.favorite');
        if (favBtn) {
            favBtn.classList.toggle('active');
            favBtn.textContent = favBtn.classList.contains('active') ? '♥' : '♡';
            return;
        }
 
        // Clic sur un agriculteur (carte produit, accueil, bannière du détail...)
        const farmerLink = e.target.closest('.farmer-link');
        if (farmerLink) {
            const name = farmerLink.dataset.agricultor;
            if (name) showFarmerProfile(name);
            return;
        }
 
        // Clic sur l'image ou le nom d'un produit -> page de détail
        const productOpener = e.target.closest('.product-image, .product-info h3');
        if (productOpener) {
            const productEl = productOpener.closest('.product');
            if (productEl) {
                showProductDetail(productEl);
                return;
            }
        }
 
        // Bouton « Ajouter au panier » de la page de détail
        const detalheAddBtn = e.target.closest('#detalhe-add-btn');
        if (detalheAddBtn) {
            if (currentDetailProduct) {
                addToCart(currentDetailProduct, detalheQtd);
            }
 
            const originalText = detalheAddBtn.innerHTML;
            detalheAddBtn.innerHTML = '✔ Ajouté au panier';
            detalheAddBtn.disabled = true;
 
            setTimeout(() => {
                detalheAddBtn.innerHTML = originalText;
                detalheAddBtn.disabled = false;
            }, 1000);
            return;
        }
 
        // Sélecteur de quantité de la page de détail
        const dQtyPlus = e.target.closest('.detail-qty-plus');
        if (dQtyPlus) {
            detalheQtd++;
            document.getElementById('detalhe-quantidade').textContent = detalheQtd;
            return;
        }
 
        const dQtyMinus = e.target.closest('.detail-qty-minus');
        if (dQtyMinus) {
            if (detalheQtd > 1) detalheQtd--;
            document.getElementById('detalhe-quantidade').textContent = detalheQtd;
            return;
        }
 
        const addBtn = e.target.closest('.add');
        if (addBtn) {
            const productEl = addBtn.closest('.product');
            if (productEl) addToCart(productEl);
 
            const originalText = addBtn.innerHTML;
            addBtn.innerHTML = '✔ Ajouté';
            addBtn.disabled = true;
 
            setTimeout(() => {
                addBtn.innerHTML = originalText;
                addBtn.disabled = false;
            }, 1000);
            return;
        }
 
        const plusBtn = e.target.closest('.qty-plus');
        if (plusBtn) {
            const item = cartItems.find(i => i.name === plusBtn.dataset.name);
            if (item) item.quantity++;
            updateCartCount();
            renderCart();
            return;
        }
 
        const minusBtn = e.target.closest('.qty-minus');
        if (minusBtn) {
            const item = cartItems.find(i => i.name === minusBtn.dataset.name);
            if (item) {
                item.quantity--;
                if (item.quantity <= 0) {
                    cartItems = cartItems.filter(i => i.name !== minusBtn.dataset.name);
                }
            }
            updateCartCount();
            renderCart();
            return;
        }
 
        const removeBtn = e.target.closest('.cart-remove');
        if (removeBtn) {
            cartItems = cartItems.filter(i => i.name !== removeBtn.dataset.name);
            updateCartCount();
            renderCart();
            return;
        }
 
        const linkBtn = e.target.closest('.link-btn[data-target]');
        if (linkBtn) {
            goToPage(linkBtn.dataset.target);
        }
    });
 
 
    // =========================
    // FILTRES, RECHERCHE ET TRI (CATALOGUE)
    // =========================
 
    const productsGrid = document.querySelector('.products');
    let products = document.querySelectorAll('.product');
    const categoriaCheckboxes = document.querySelectorAll('.filter-categoria');
    const regiaoCheckboxes = document.querySelectorAll('.filter-regiao');
    const agricultorSelect = document.querySelector('.filter-agricultor');
    const searchInput = document.querySelector('.search-input');
    const sortSelect = document.querySelector('.sort-select');
    const clearButton = document.getElementById('clear-filters-btn');
    const resultCountEl = document.querySelector('.title span');
    let noResultsEl = document.querySelector('.no-results');
 
    function applyFilters() {
        const categoriasSelecionadas = Array.from(categoriaCheckboxes)
            .filter(cb => cb.checked)
            .map(cb => cb.value);
 
        const regioesSelecionadas = Array.from(regiaoCheckboxes)
            .filter(cb => cb.checked)
            .map(cb => cb.value);
 
        const agricultorSelecionado = agricultorSelect ? agricultorSelect.value : '';
        const termo = searchInput ? searchInput.value.trim().toLowerCase() : '';
 
        let visibleCount = 0;
 
        products.forEach(product => {
            const categoria = product.dataset.categoria;
            const regiao = product.dataset.regiao;
            const agricultor = product.dataset.agricultor;
            const nomeProduto = product.querySelector('h3').textContent.toLowerCase();
 
            const matchCategoria = categoriasSelecionadas.length === 0 || categoriasSelecionadas.includes(categoria);
            const matchRegiao = regioesSelecionadas.length === 0 || regioesSelecionadas.includes(regiao);
            const matchAgricultor = !agricultorSelecionado || agricultor === agricultorSelecionado;
            const matchTermo = !termo || nomeProduto.includes(termo);
 
            if (matchCategoria && matchRegiao && matchAgricultor && matchTermo) {
                product.style.display = '';
                visibleCount++;
            } else {
                product.style.display = 'none';
            }
        });
 
        if (resultCountEl) {
            resultCountEl.textContent = `— ${visibleCount} ${plural(visibleCount, 'produit disponible', 'produits disponibles')}`;
        }
 
        if (noResultsEl) {
            noResultsEl.style.display = visibleCount === 0 ? 'block' : 'none';
        }
    }
 
    function applySort() {
        if (!sortSelect || !productsGrid) return;
 
        const value = sortSelect.value;
        const sorted = Array.from(products);
 
        if (value === 'preco-asc') {
            sorted.sort((a, b) => parseFloat(a.dataset.preco) - parseFloat(b.dataset.preco));
        } else if (value === 'preco-desc') {
            sorted.sort((a, b) => parseFloat(b.dataset.preco) - parseFloat(a.dataset.preco));
        }
        // 'recentes' conserve l'ordre d'origine du HTML
 
        sorted.forEach(product => productsGrid.appendChild(product));
 
        if (noResultsEl) {
            productsGrid.appendChild(noResultsEl);
        }
    }
 
    categoriaCheckboxes.forEach(cb => cb.addEventListener('change', applyFilters));
    regiaoCheckboxes.forEach(cb => cb.addEventListener('change', applyFilters));
 
    if (agricultorSelect) {
        agricultorSelect.addEventListener('change', applyFilters);
    }
 
    if (searchInput) {
        searchInput.addEventListener('input', applyFilters);
    }
 
    if (sortSelect) {
        sortSelect.addEventListener('change', applySort);
    }
 
    if (clearButton) {
        clearButton.addEventListener('click', () => {
            categoriaCheckboxes.forEach(cb => cb.checked = false);
            regiaoCheckboxes.forEach(cb => cb.checked = false);
            if (agricultorSelect) agricultorSelect.value = '';
            if (searchInput) searchInput.value = '';
            applyFilters();
        });
    }
 
 
    // =========================
    // PROFIL DE L'AGRICULTEUR
    // =========================
 
    // Informations éditoriales de chaque agriculteur (fixes ici).
    // Les produits sont lus automatiquement depuis les cartes du Catalogue,
    // ils restent donc toujours synchronisés.
    const farmersData = {
        "Mamadou Diop": {
            "banner": "images/Cebola.jpg",
            "foto": "images/mamadou-diop.jpg",
            "avatar": "👨🏿",
            "quinta": "Ferme Diop et Fils",
            "localizacao": "Niayes, Mboro",
            "rating": 4.8,
            "reviews": 128,
            "bio": "Exploitation maraîchère familiale installée dans la zone des Niayes, entre Mboro et Kayar. Nous cultivons oignons, tomates, choux et carottes toute l'année, avec une irrigation raisonnée et un grand respect des sols.",
            "certificacoes": [
                "Production durable"
            ],
            "telefone": "+221 77 000 00 01",
            "email": "mamadou.diop@agromercado.sn",
            "morada": "Ferme Diop et Fils, Mboro, Thiès, Sénégal"
        },
        "Aïssatou Ba": {
            "banner": "images/melon.jpg",
            "foto": "images/aissatou-ba.jpg",
            "avatar": "👩🏿",
            "quinta": "Ferme du Delta",
            "localizacao": "Vallée du fleuve, Richard-Toll",
            "rating": 4.6,
            "reviews": 94,
            "bio": "Production de légumes et de melons dans la vallée du fleuve Sénégal, avec des récoltes régulières toute l'année grâce à l'irrigation du fleuve.",
            "certificacoes": [],
            "telefone": "+221 77 000 00 02",
            "email": "aissatou.ba@agromercado.sn",
            "morada": "Ferme du Delta, Richard-Toll, Saint-Louis, Sénégal"
        },
        "Ibrahima Ndiaye": {
            "banner": "images/melancia.jpg",
            "foto": "images/ibrahima-ndiaye.jpg",
            "avatar": "👨🏿",
            "quinta": "Ferme Ndiaye",
            "localizacao": "Bassin arachidier, Kaolack",
            "rating": 4.9,
            "reviews": 156,
            "bio": "Culture traditionnelle de gombo, de diakhatou, de manioc et de pastèque dans le bassin arachidier, avec des méthodes transmises de génération en génération et une production à petite échelle.",
            "certificacoes": [
                "Production durable"
            ],
            "telefone": "+221 77 000 00 03",
            "email": "ibrahima.ndiaye@agromercado.sn",
            "morada": "Ferme Ndiaye, Kaolack, Sénégal"
        },
        "Mariama Sané": {
            "banner": "images/mangue.jpg",
            "foto": "images/mariama-sane.jpg",
            "avatar": "👩🏿",
            "quinta": "Verger de Bignona",
            "localizacao": "Casamance, Bignona",
            "rating": 4.7,
            "reviews": 87,
            "bio": "Vergers de manguiers, de bananiers, d'orangers et de papayers en Casamance. Les récoltes sont suivies de près pour garantir fraîcheur et douceur des fruits.",
            "certificacoes": [
                "Agriculture biologique (BIO)"
            ],
            "telefone": "+221 77 000 00 04",
            "email": "mariama.sane@agromercado.sn",
            "morada": "Verger de Bignona, Bignona, Ziguinchor, Sénégal"
        },
        "Moussa Camara": {
            "banner": "images/citron.jpg",
            "foto": "images/moussa-camara.jpg",
            "avatar": "👨🏿",
            "quinta": "Coopérative de Kédougou",
            "localizacao": "Sénégal oriental, Tambacounda",
            "rating": 4.8,
            "reviews": 63,
            "bio": "Coopérative de producteurs du Sénégal oriental : citrons, tamarins, goyaves et aubergines, cultivés selon des méthodes traditionnelles et en petites quantités.",
            "certificacoes": [
                "Agriculture biologique (BIO)"
            ],
            "telefone": "+221 77 000 00 05",
            "email": "moussa.camara@agromercado.sn",
            "morada": "Coopérative de Kédougou, Tambacounda, Sénégal"
        },
        "Fatou Faye": {
            "banner": "images/noix-de-coco.jpg",
            "foto": "images/fatou-faye.jpg",
            "avatar": "👩🏿",
            "quinta": "Ferme de Mbour",
            "localizacao": "Petite Côte, Mbour",
            "rating": 4.9,
            "reviews": 102,
            "bio": "Exploitation fruitière de la Petite Côte : noix de coco, ananas et corossol, récoltés à maturité et vendus tout frais sur les marchés de Mbour et de Dakar.",
            "certificacoes": [],
            "telefone": "+221 77 000 00 06",
            "email": "fatou.faye@agromercado.sn",
            "morada": "Ferme de Mbour, Mbour, Thiès, Sénégal"
        },
        "Abdoulaye Sarr": {
            "banner": "images/piment.jpg",
            "foto": "images/abdoulaye-sarr.jpg",
            "avatar": "👨🏿",
            "quinta": "Ferme des îles du Saloum",
            "localizacao": "Sine-Saloum, Foundiougne",
            "rating": 4.8,
            "reviews": 71,
            "bio": "Maraîchage sur les terres du delta du Saloum : piments et haricots verts cultivés avec soin, dans le respect de l'écosystème.",
            "certificacoes": [
                "Production durable"
            ],
            "telefone": "+221 77 000 00 07",
            "email": "abdoulaye.sarr@agromercado.sn",
            "morada": "Ferme des îles du Saloum, Foundiougne, Fatick, Sénégal"
        }
    };
 
    // Liste des agriculteurs venant du backend (si connecté)
    let liveAgricultores = [];
 
    // Renvoie les données d'un agriculteur : le backend est prioritaire (plus récent),
    // farmersData sert de valeur de secours.
    function getFarmerData(name) {
        const fromBackend = liveAgricultores.find(a => a.nome === name);
        const fromStatic = farmersData[name];
 
        if (!fromBackend && !fromStatic) return null;
 
        return {
            avatar: (fromStatic && fromStatic.avatar) || '👤',
            foto: (fromBackend && fromBackend.foto) || (fromStatic && fromStatic.foto) || '',
            banner: (fromBackend && fromBackend.banner) || (fromStatic && fromStatic.banner) || '',
            quinta: (fromBackend && fromBackend.quinta) || (fromStatic && fromStatic.quinta) || '',
            localizacao: (fromBackend && fromBackend.localizacao) || (fromStatic && fromStatic.localizacao) || '',
            rating: (fromBackend && fromBackend.rating) || (fromStatic && fromStatic.rating) || 5,
            reviews: (fromBackend && fromBackend.reviews) || (fromStatic && fromStatic.reviews) || 0,
            bio: (fromBackend && fromBackend.bio) || (fromStatic && fromStatic.bio) || '',
            certificacoes: fromBackend && fromBackend.certificacoes
                ? fromBackend.certificacoes.split(',').map(c => c.trim()).filter(Boolean)
                : (fromStatic ? fromStatic.certificacoes : []),
            telefone: (fromBackend && fromBackend.telefone) || (fromStatic && fromStatic.telefone) || '',
            email: (fromBackend && fromBackend.email) || (fromStatic && fromStatic.email) || '',
            morada: (fromBackend && fromBackend.morada) || (fromStatic && fromStatic.morada) || ''
        };
    }
 
    function renderStars(rating) {
        const fullStars = Math.round(rating);
        return '★★★★★'.slice(0, fullStars) + '☆☆☆☆☆'.slice(0, 5 - fullStars);
    }
 
    function showFarmerProfile(name) {
        const data = farmersData[name];
        if (!data) return;
 
        // Bannière : photo thématique sur un dégradé foncé (lisibilité du texte)
        const bannerEl = document.querySelector('.farmer-banner');
        if (bannerEl) {
            bannerEl.style.backgroundImage = data.banner
                ? `linear-gradient(120deg, rgba(40, 91, 53, 0.75), rgba(74, 138, 86, 0.75)), url('${data.banner}')`
                : '';
        }
 
        const perfilAvatarEl = document.getElementById('perfil-avatar');
        perfilAvatarEl.innerHTML = data.foto
            ? `<img src="${data.foto}" alt="${name}">`
            : data.avatar;
        document.getElementById('perfil-nome').textContent = name;
        document.getElementById('perfil-localizacao').textContent = data.localizacao;
        document.getElementById('perfil-rating').firstChild.textContent = renderStars(data.rating) + ' ';
        document.getElementById('perfil-rating-text').textContent = `${data.rating.toFixed(1)} (${data.reviews} avis)`;
        document.getElementById('perfil-bio').textContent = data.bio;
 
        document.getElementById('perfil-email').href = `mailto:${data.email}`;
        document.getElementById('perfil-telefone').href = `tel:${data.telefone.replace(/\s/g, '')}`;
        document.getElementById('perfil-whatsapp').href = `https://wa.me/${data.telefone.replace(/\D/g, '')}`;
 
        document.getElementById('perfil-contacto-tel').textContent = data.telefone;
        document.getElementById('perfil-contacto-email').textContent = data.email;
        document.getElementById('perfil-contacto-morada').textContent = data.morada;
 
        const certsContainer = document.getElementById('perfil-certs');
        certsContainer.innerHTML = '';
        data.certificacoes.forEach(cert => {
            const badge = document.createElement('span');
            badge.className = 'cert-badge';
            badge.textContent = cert;
            certsContainer.appendChild(badge);
        });
 
        // Produits de cet agriculteur, lus directement dans le Catalogue
        const productsContainer = document.getElementById('perfil-products');
        productsContainer.innerHTML = '';
 
        const farmerProducts = Array.from(products).filter(p => p.dataset.agricultor === name);
 
        document.getElementById('perfil-produtos-count').textContent =
            `— ${farmerProducts.length} ${plural(farmerProducts.length, 'produit disponible', 'produits disponibles')}`;
 
        farmerProducts.forEach(product => {
            const clone = product.cloneNode(true);
            clone.querySelector('.favorite')?.remove();
            productsContainer.appendChild(clone);
        });
 
        goToPage('perfil-agricultor');
    }
 
    // =========================
    // DÉTAIL DU PRODUIT
    // =========================
 
    let currentDetailProduct = null;
    let detalheQtd = 1;
 
    function showProductDetail(productEl) {
        currentDetailProduct = productEl;
        detalheQtd = 1;
 
        const name = productEl.querySelector('h3').textContent.trim();
        const image = productEl.querySelector('img')?.getAttribute('src') || '';
        const price = parseFloat(productEl.dataset.preco) || 0;
        const unidade = productEl.dataset.unidade || 'un';
        const categoria = categoryLabel(productEl.dataset.categoria);
        const regiao = productEl.dataset.regiao || '';
        const agricultor = productEl.dataset.agricultor || '';
        const stock = productEl.dataset.stock || '—';
        const colheita = productEl.dataset.colheita || '—';
        const certificacao = productEl.dataset.certificacao || '—';
        const descricao = productEl.dataset.descricao || '';
 
        const farmer = farmersData[agricultor];
 
        document.getElementById('detalhe-imagem').src = image;
        document.getElementById('detalhe-imagem').alt = name;
        document.getElementById('detalhe-categoria-badge').textContent = categoria;
        document.getElementById('detalhe-nome').textContent = name;
        document.getElementById('detalhe-descricao').textContent = descricao;
        document.getElementById('detalhe-preco').textContent = formatPrix(price);
        document.getElementById('detalhe-preco-unidade').textContent = `/ ${unidade}`;
        document.getElementById('detalhe-stock').textContent = `✔ ${stock} ${unidade} disponibles en stock`;
 
        const detalheFarmerAvatarEl = document.getElementById('detalhe-farmer-avatar');
        detalheFarmerAvatarEl.innerHTML = (farmer && farmer.foto)
            ? `<img src="${farmer.foto}" alt="${agricultor}">`
            : (farmer ? farmer.avatar : '👤');
        document.getElementById('detalhe-farmer-nome').textContent = agricultor;
        document.getElementById('detalhe-farmer').dataset.agricultor = agricultor;
 
        document.getElementById('detalhe-quantidade').textContent = detalheQtd;
        document.getElementById('detalhe-unidade-option').textContent = unidade;
 
        document.getElementById('detalhe-tab-categoria').textContent = categoria;
        document.getElementById('detalhe-tab-regiao').textContent = regiao;
        document.getElementById('detalhe-tab-colheita').textContent = colheita;
        document.getElementById('detalhe-tab-certificacao').textContent = certificacao;
 
        // Produits similaires : même catégorie, sans le produit actuel (4 maximum)
        const relatedContainer = document.getElementById('detalhe-relacionados');
        relatedContainer.innerHTML = '';
 
        const related = Array.from(products)
            .filter(p => p !== productEl && p.dataset.categoria === productEl.dataset.categoria)
            .slice(0, 4);
 
        related.forEach(p => {
            const clone = p.cloneNode(true);
            relatedContainer.appendChild(clone);
        });
 
        goToPage('produto-detalhe');
    }
 
    // Boutons « ← Retour » (profil de l'agriculteur et panier)
    document.querySelectorAll('.back-link[data-target]').forEach(btn => {
        btn.addEventListener('click', () => {
            goToPage(btn.dataset.target);
        });
    });
 
 
    // =========================
    // DONNÉES DU PANNEAU D'ADMINISTRATION
    // =========================
 
    let orders = [];       // Commandes validées au paiement
    let b2bLeads = [];     // Demandes de partenariat B2B
    let nextOrderId = 10045;
 
    // =========================
    // COMMANDE (FINALISER LA COMMANDE)
    // =========================
 
    const checkoutForm = document.getElementById('checkout-form');
 
    if (checkoutForm) {
        checkoutForm.addEventListener('submit', async (e) => {
            e.preventDefault();
 
            if (cartItems.length === 0) {
                document.getElementById('checkout-feedback').textContent =
                    'Votre panier est vide. Ajoutez des produits avant de finaliser la commande.';
                return;
            }
 
            // Dernière chance de détecter le serveur avant de décider
            await checkBackend();
 
            const formData = new FormData(checkoutForm);
            const total = cartItems.reduce((sum, item) => sum + item.price * item.quantity, 0);
            const itensSnapshot = cartItems.map(item => ({ ...item }));
 
            const dadosPedido = {
                nome: formData.get('nome'),
                email: formData.get('email'),
                telefone: formData.get('telefone'),
                tipo_cliente: formData.get('tipo'),
                morada: formData.get('morada'),
                notas: formData.get('notas'),
                total,
                itens: itensSnapshot
            };
 
            let novoPedido = null;
 
            // Tente d'enregistrer dans le backend (vraie base + e-mail au propriétaire)
            if (backendOnline) {
                try {
                    const res = await fetch(`${API_URL}/pedidos`, {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify(dadosPedido)
                    });
                    if (res.ok) {
                        const data = await res.json();
                        novoPedido = {
                            id: data.pedido.id,
                            nome: data.pedido.nome,
                            tipo: data.pedido.tipo_cliente,
                            itens: itensSnapshot.reduce((sum, i) => sum + i.quantity, 0),
                            total: data.pedido.total,
                            estado: data.pedido.estado,
                            items: itensSnapshot
                        };
                    }
                } catch (err) {
                    console.warn('Impossible de joindre le backend, enregistrement local :', err);
                }
            }
 
            // Si le backend n'a pas répondu (ou hors ligne), on garde seulement en local
            if (!novoPedido) {
                novoPedido = {
                    id: nextOrderId++,
                    nome: dadosPedido.nome,
                    tipo: dadosPedido.tipo_cliente,
                    itens: itensSnapshot.reduce((sum, i) => sum + i.quantity, 0),
                    total,
                    estado: 'Pendente',
                    items: itensSnapshot
                };
            }
 
            orders.push(novoPedido);
 
            const feedback = document.getElementById('checkout-feedback');
            feedback.textContent = backendOnline
                ? '✔ Commande envoyée avec succès ! Le propriétaire du site a été notifié par e-mail.'
                : '✔ Commande envoyée avec succès ! Nous vous contacterons pour confirmer la livraison.';
 
            checkoutForm.reset();
            cartItems = [];
            updateCartCount();
            renderCart();
            renderAdminDashboard();
            renderAdminPedidos();
 
            setTimeout(() => {
                feedback.textContent = '';
            }, 5000);
        });
    }
 
 
    // =========================
    // FORMULAIRES : CONTACT ET B2B
    // =========================
 
    const contactForm = document.getElementById('contact-form');
 
    if (contactForm) {
        contactForm.addEventListener('submit', (e) => {
            e.preventDefault();
 
            const feedback = contactForm.querySelector('.form-feedback');
            feedback.textContent = 'Message envoyé avec succès ! Nous vous répondrons très bientôt.';
 
            contactForm.reset();
 
            setTimeout(() => {
                feedback.textContent = '';
            }, 4000);
        });
    }
 
    const b2bForm = document.getElementById('b2b-form');
 
    if (b2bForm) {
        b2bForm.addEventListener('submit', async (e) => {
            e.preventDefault();
 
            await checkBackend();
 
            const formData = new FormData(b2bForm);
            const dadosLead = {
                empresa: formData.get('empresa'),
                tipo: formData.get('tipo'),
                contacto: formData.get('contacto'),
                email: formData.get('email'),
                telefone: formData.get('telefone'),
                localizacao: formData.get('localizacao'),
                mensagem: formData.get('mensagem')
            };
 
            let novoLead = null;
 
            if (backendOnline) {
                try {
                    const res = await fetch(`${API_URL}/b2b`, {
                        method: 'POST',
                        headers: { 'Content-Type': 'application/json' },
                        body: JSON.stringify(dadosLead)
                    });
                    if (res.ok) {
                        const data = await res.json();
                        novoLead = data.lead;
                    }
                } catch (err) {
                    console.warn('Impossible de joindre le backend, enregistrement local :', err);
                }
            }
 
            if (!novoLead) {
                novoLead = dadosLead;
            }
 
            b2bLeads.push(novoLead);
 
            const feedback = document.getElementById('b2b-feedback');
            feedback.textContent = backendOnline
                ? '✔ Demande de partenariat envoyée ! Le propriétaire du site a été notifié par e-mail.'
                : '✔ Demande de partenariat envoyée ! Notre équipe B2B vous contactera.';
 
            b2bForm.reset();
            renderAdminCompradores();
 
            setTimeout(() => {
                feedback.textContent = '';
            }, 5000);
        });
    }
 
 
    // =========================
    // PANNEAU D'ADMINISTRATION
    // =========================
 
    const adminLinks = document.querySelectorAll('.admin-link[data-panel]');
    const adminPanels = document.querySelectorAll('.admin-panel');
 
    function goToAdminPanel(panelId) {
        adminLinks.forEach(l => l.classList.toggle('active', l.dataset.panel === panelId));
        adminPanels.forEach(p => p.classList.toggle('active', p.id === `panel-${panelId}`));
    }
 
    adminLinks.forEach(link => {
        link.addEventListener('click', (e) => {
            e.preventDefault();
            goToAdminPanel(link.dataset.panel);
        });
    });
 
    // Les actions rapides et « Voir toutes les commandes → » utilisent la même navigation
    document.querySelectorAll('.quick-action-card[data-panel], .quick-action-link[data-panel]').forEach(el => {
        el.addEventListener('click', (e) => {
            e.preventDefault();
            goToAdminPanel(el.dataset.panel);
        });
    });
 
    // Séquence des statuts d'une commande (un clic sur le badge fait avancer).
    // Les valeurs internes restent celles de la base de données ; seul l'affichage est en français.
    const orderStatusFlow = ['Pendente', 'Confirmado', 'Em Curso', 'Concluído'];
 
    function statusClass(estado) {
        const map = {
            'Pendente': 'pendente',
            'Confirmado': 'confirmado',
            'Em Curso': 'em-curso',
            'Concluído': 'concluido'
        };
        return map[estado] || 'pendente';
    }
 
    function statusIcon(estado) {
        const map = {
            'Pendente': '⏱',
            'Confirmado': '✔',
            'Em Curso': '🚚',
            'Concluído': '📦'
        };
        return map[estado] || '⏱';
    }
 
    function statusBadge(order) {
        return `<span class="status-badge ${statusClass(order.estado)}" data-order-id="${order.id}" title="Cliquez pour faire avancer le statut">${statusIcon(order.estado)} ${statusLabel(order.estado)}</span>`;
    }
 
    function cycleOrderStatus(orderId) {
        const order = orders.find(o => o.id === orderId);
        if (!order) return;
 
        const currentIndex = orderStatusFlow.indexOf(order.estado);
        order.estado = orderStatusFlow[(currentIndex + 1) % orderStatusFlow.length];
 
        renderAdminDashboard();
        renderAdminPedidos();
 
        // Synchronise le nouveau statut avec le backend, s'il est connecté
        if (backendOnline) {
            fetch(`${API_URL}/pedidos/${orderId}/estado`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ estado: order.estado })
            }).catch(err => console.warn('Impossible de mettre à jour le statut dans le backend :', err));
        }
    }
 
    function renderCategoriaChart() {
        const container = document.getElementById('admin-categoria-chart');
        if (!container) return;
 
        // Additionne les quantités vendues par catégorie, à partir des articles de toutes les commandes
        const totals = {};
 
        orders.forEach(order => {
            (order.items || []).forEach(item => {
                const productEl = Array.from(products).find(p => p.querySelector('h3').textContent.trim() === item.name);
                const categoria = productEl ? categoryLabel(productEl.dataset.categoria) : 'Autres';
                totals[categoria] = (totals[categoria] || 0) + item.quantity;
            });
        });
 
        const entries = Object.entries(totals).sort((a, b) => b[1] - a[1]);
 
        if (entries.length === 0) {
            container.innerHTML = '<p class="admin-empty-inline">Aucune vente enregistrée pour le moment.</p>';
            return;
        }
 
        const max = entries[0][1];
 
        container.innerHTML = entries.map(([categoria, qty]) => `
            <div class="categoria-bar-row">
                <div class="categoria-bar-label">
                    <span>${categoria}</span>
                    <span>${qty}</span>
                </div>
                <div class="categoria-bar-track">
                    <div class="categoria-bar-fill" style="width:${Math.round((qty / max) * 100)}%"></div>
                </div>
            </div>
        `).join('');
    }
 
    function renderAdminDashboard() {
        const statPedidos = document.getElementById('stat-pedidos');
        if (statPedidos) {
            statPedidos.textContent = orders.filter(o => o.estado === 'Pendente').length;
        }
 
        const statProdutos = document.getElementById('stat-produtos');
        if (statProdutos && backendOnline && backendProdutos.length > 0) {
            statProdutos.textContent = backendProdutos.length;
        }
 
        const statAgricultores = document.getElementById('stat-agricultores');
        if (statAgricultores && backendOnline && backendAgricultores.length > 0) {
            statAgricultores.textContent = backendAgricultores.length;
        }
 
        const body = document.getElementById('admin-pedidos-body');
        if (body) {
            if (orders.length === 0) {
                body.innerHTML = '<tr><td colspan="4" class="admin-empty">Aucune commande enregistrée pour le moment.</td></tr>';
            } else {
                body.innerHTML = orders.slice(-5).reverse().map(o => `
                    <tr>
                        <td>#CMD-${o.id}</td>
                        <td>${o.nome}</td>
                        <td>${formatPrix(o.total)}</td>
                        <td>${statusBadge(o)}</td>
                    </tr>
                `).join('');
            }
        }
 
        renderCategoriaChart();
    }
 
    // Dernières listes reçues du backend (pour remplir la liste d'agriculteurs
    // du formulaire produit et pré-remplir les formulaires « Modifier »)
    let backendAgricultores = [];
    let backendProdutos = [];
 
    function renderAdminAgricultores() {
        const body = document.getElementById('admin-agricultores-body');
        if (!body) return;
 
        const offlineNote = document.getElementById('agricultores-offline-note');
        if (offlineNote) offlineNote.style.display = backendOnline ? 'none' : 'block';
 
        if (backendOnline && backendAgricultores.length > 0) {
            body.innerHTML = backendAgricultores.map(a => {
                const count = Array.from(products).filter(p => p.dataset.agricultor === a.nome).length;
                const avatarHtml = a.foto
                    ? `<img class="table-avatar" src="${a.foto}" alt="${a.nome}">`
                    : '👤';
                return `
                    <tr>
                        <td>${avatarHtml} ${a.nome}</td>
                        <td>${a.localizacao || '—'}</td>
                        <td>${count}</td>
                        <td>★ ${Number(a.rating || 0).toFixed(1)}</td>
                        <td>
                            <button type="button" class="admin-action-btn" data-edit-agricultor="${a.id}">✏️ Modifier</button>
                            <button type="button" class="admin-action-btn danger" data-delete-agricultor="${a.id}">🗑 Supprimer</button>
                        </td>
                    </tr>
                `;
            }).join('');
        } else {
            // Sans backend : affiche les données fixes du site, sans modification possible
            body.innerHTML = Object.keys(farmersData).map(name => {
                const f = farmersData[name];
                const count = Array.from(products).filter(p => p.dataset.agricultor === name).length;
                const avatarHtml = f.foto
                    ? `<img class="table-avatar" src="${f.foto}" alt="${name}">`
                    : f.avatar;
                return `
                    <tr>
                        <td>${avatarHtml} ${name}</td>
                        <td>${f.localizacao}</td>
                        <td>${count}</td>
                        <td>★ ${f.rating.toFixed(1)}</td>
                        <td>—</td>
                    </tr>
                `;
            }).join('');
        }
 
        // Remplit la liste d'agriculteurs du formulaire Nouveau / Modifier un produit
        const select = document.getElementById('produto-agricultor');
        if (select) {
            const nomes = backendOnline && backendAgricultores.length > 0
                ? backendAgricultores.map(a => a.nome)
                : Object.keys(farmersData);
            select.innerHTML = nomes.map(n => `<option value="${n}">${n}</option>`).join('');
        }
    }
 
    function renderAdminProdutos() {
        const body = document.getElementById('admin-produtos-body');
        if (!body) return;
 
        const offlineNote = document.getElementById('produtos-offline-note');
        if (offlineNote) offlineNote.style.display = backendOnline ? 'none' : 'block';
 
        if (backendOnline && backendProdutos.length > 0) {
            body.innerHTML = backendProdutos.map(p => `
                <tr>
                    <td>${p.nome}</td>
                    <td>${categoryLabel(p.categoria) || '—'}</td>
                    <td>${p.agricultor || '—'}</td>
                    <td>${formatPrix(p.preco)} / ${p.unidade || 'un'}</td>
                    <td>${p.stock ?? 0} ${p.unidade || ''}</td>
                    <td>
                        <button type="button" class="admin-action-btn" data-edit-produto="${p.id}">✏️ Modifier</button>
                        <button type="button" class="admin-action-btn danger" data-delete-produto="${p.id}">🗑 Supprimer</button>
                    </td>
                </tr>
            `).join('');
        } else {
            // Sans backend : affiche le catalogue statique du site, sans modification possible
            body.innerHTML = Array.from(products).map(p => `
                <tr>
                    <td>${p.querySelector('h3').textContent.trim()}</td>
                    <td>${categoryLabel(p.dataset.categoria)}</td>
                    <td>${p.dataset.agricultor}</td>
                    <td>${formatPrix(parseFloat(p.dataset.preco))} / ${p.dataset.unidade}</td>
                    <td>${p.dataset.stock} ${p.dataset.unidade}</td>
                    <td>—</td>
                </tr>
            `).join('');
        }
    }
 
    function renderAdminPedidos() {
        const body = document.getElementById('admin-pedidos-full-body');
        if (!body) return;
 
        if (orders.length === 0) {
            body.innerHTML = '<tr><td colspan="6" class="admin-empty">Aucune commande enregistrée pour le moment. Finalisez une commande sur le site pour la voir ici.</td></tr>';
            return;
        }
 
        body.innerHTML = orders.slice().reverse().map(o => `
            <tr>
                <td>#CMD-${o.id}</td>
                <td>${o.nome}</td>
                <td>${o.tipo || '—'}</td>
                <td>${o.itens}</td>
                <td>${formatPrix(o.total)}</td>
                <td>${statusBadge(o)}</td>
            </tr>
        `).join('');
    }
 
    function renderAdminCompradores() {
        const body = document.getElementById('admin-compradores-body');
        if (!body) return;
 
        if (b2bLeads.length === 0) {
            body.innerHTML = '<tr><td colspan="4" class="admin-empty">Aucune demande de partenariat B2B enregistrée pour le moment.</td></tr>';
            return;
        }
 
        body.innerHTML = b2bLeads.slice().reverse().map(l => `
            <tr>
                <td>${l.empresa}</td>
                <td>${l.tipo}</td>
                <td>${l.contacto}</td>
                <td>${l.email}</td>
            </tr>
        `).join('');
    }
 
    function mapBackendPedido(p) {
        return {
            id: p.id,
            nome: p.nome,
            tipo: p.tipo_cliente,
            itens: (p.itens || []).reduce((sum, i) => sum + i.quantidade, 0),
            total: p.total,
            estado: p.estado,
            items: (p.itens || []).map(i => ({
                name: i.nome_produto,
                agricultor: i.agricultor,
                price: i.preco,
                unidade: i.unidade,
                quantity: i.quantidade
            }))
        };
    }
 
    async function renderAdminAll() {
        // Si le backend est connecté, la vraie base de données fait foi :
        // on récupère toujours les données les plus récentes.
        if (backendOnline) {
            try {
                const [pedidosRes, leadsRes, produtosRes, agricultoresRes] = await Promise.all([
                    fetch(`${API_URL}/pedidos`),
                    fetch(`${API_URL}/b2b`),
                    fetch(`${API_URL}/produtos`),
                    fetch(`${API_URL}/agricultores`)
                ]);
                if (pedidosRes.ok) orders = (await pedidosRes.json()).map(mapBackendPedido);
                if (leadsRes.ok) b2bLeads = await leadsRes.json();
                if (produtosRes.ok) backendProdutos = await produtosRes.json();
                if (agricultoresRes.ok) backendAgricultores = await agricultoresRes.json();
            } catch (err) {
                console.warn('Synchronisation avec le backend impossible, utilisation des données locales :', err);
            }
        }
 
        renderAdminDashboard();
        renderAdminAgricultores();
        renderAdminProdutos();
        renderAdminPedidos();
        renderAdminCompradores();
    }
 
    // Un clic sur un badge de statut (tableau de bord ou liste des commandes) fait avancer la commande
    document.addEventListener('click', (e) => {
        const badge = e.target.closest('.status-badge[data-order-id]');
        if (badge) {
            cycleOrderStatus(parseInt(badge.dataset.orderId, 10));
        }
    });
 
    // Bouton « Enregistrer les modifications » des paramètres (démonstratif, sans backend)
    const configSaveBtn = document.getElementById('config-save-btn');
    if (configSaveBtn) {
        configSaveBtn.addEventListener('click', () => {
            const feedback = document.getElementById('config-feedback');
            feedback.textContent = '✔ Paramètres enregistrés avec succès.';
            setTimeout(() => { feedback.textContent = ''; }, 3000);
        });
    }
 
 
    // =========================
    // CRUD DES PRODUITS (Admin)
    // =========================
 
    const produtoModal = document.getElementById('produto-modal');
    const produtoForm = document.getElementById('produto-form');
 
    function openProdutoModal(produto = null) {
        if (!backendOnline) {
            alert('Le serveur (backend) doit être démarré pour ajouter ou modifier des produits.\nConsultez le README du dossier backend.');
            return;
        }
 
        document.getElementById('produto-modal-title').textContent = produto ? 'Modifier le produit' : 'Nouveau produit';
        document.getElementById('produto-id').value = produto ? produto.id : '';
        document.getElementById('produto-nome').value = produto ? produto.nome : '';
        document.getElementById('produto-categoria').value = produto ? produto.categoria || '' : 'Frutas';
        document.getElementById('produto-regiao').value = produto ? produto.regiao || '' : 'Niayes';
        document.getElementById('produto-agricultor').value = produto ? produto.agricultor || '' : '';
        document.getElementById('produto-preco').value = produto ? produto.preco : '';
        document.getElementById('produto-unidade').value = produto ? produto.unidade || '' : 'kg';
        document.getElementById('produto-stock').value = produto ? produto.stock : 0;
        document.getElementById('produto-colheita').value = produto ? produto.colheita || '' : '';
        document.getElementById('produto-certificacao').value = produto ? produto.certificacao || '' : '';
        document.getElementById('produto-imagem').value = produto ? produto.imagem || '' : '';
        document.getElementById('produto-descricao').value = produto ? produto.descricao || '' : '';
        document.getElementById('produto-feedback').textContent = '';
 
        produtoModal.classList.add('active');
    }
 
    function closeProdutoModal() {
        produtoModal.classList.remove('active');
    }
 
    const novoProdutoBtn = document.getElementById('novo-produto-btn');
    if (novoProdutoBtn) novoProdutoBtn.addEventListener('click', () => openProdutoModal());
 
    const produtoModalClose = document.getElementById('produto-modal-close');
    if (produtoModalClose) produtoModalClose.addEventListener('click', closeProdutoModal);
 
    if (produtoModal) {
        produtoModal.addEventListener('click', (e) => {
            if (e.target === produtoModal) closeProdutoModal();
        });
    }
 
    if (produtoForm) {
        produtoForm.addEventListener('submit', async (e) => {
            e.preventDefault();
 
            const id = document.getElementById('produto-id').value;
            const dados = {
                nome: document.getElementById('produto-nome').value,
                categoria: document.getElementById('produto-categoria').value,
                regiao: document.getElementById('produto-regiao').value,
                agricultor: document.getElementById('produto-agricultor').value,
                preco: parseFloat(document.getElementById('produto-preco').value),
                unidade: document.getElementById('produto-unidade').value,
                stock: parseInt(document.getElementById('produto-stock').value, 10) || 0,
                colheita: document.getElementById('produto-colheita').value,
                certificacao: document.getElementById('produto-certificacao').value,
                imagem: document.getElementById('produto-imagem').value,
                descricao: document.getElementById('produto-descricao').value
            };
 
            const feedback = document.getElementById('produto-feedback');
 
            try {
                const res = await fetch(`${API_URL}/produtos${id ? '/' + id : ''}`, {
                    method: id ? 'PUT' : 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(dados)
                });
 
                if (!res.ok) throw new Error('Échec de l\'enregistrement');
 
                feedback.textContent = '✔ Produit enregistré avec succès !';
                await renderAdminAll();
 
                setTimeout(closeProdutoModal, 800);
            } catch (err) {
                feedback.textContent = '❌ Erreur lors de l\'enregistrement du produit. Vérifiez que le serveur est démarré.';
                console.error(err);
            }
        });
    }
 
    // Délégation : boutons Modifier / Supprimer de chaque ligne du tableau des produits
    document.addEventListener('click', async (e) => {
        const editBtn = e.target.closest('[data-edit-produto]');
        if (editBtn) {
            const produto = backendProdutos.find(p => p.id === Number(editBtn.dataset.editProduto));
            if (produto) openProdutoModal(produto);
            return;
        }
 
        const delBtn = e.target.closest('[data-delete-produto]');
        if (delBtn) {
            const id = Number(delBtn.dataset.deleteProduto);
            const produto = backendProdutos.find(p => p.id === id);
            if (!confirm(`Supprimer le produit « ${produto ? produto.nome : id} » ? Cette action est irréversible.`)) return;
 
            try {
                const res = await fetch(`${API_URL}/produtos/${id}`, { method: 'DELETE' });
                if (!res.ok) throw new Error('Échec de la suppression');
                await renderAdminAll();
            } catch (err) {
                alert('Impossible de supprimer le produit. Vérifiez que le serveur est démarré.');
                console.error(err);
            }
        }
    });
 
 
    // =========================
    // CRUD DES AGRICULTEURS (Admin)
    // =========================
 
    const agricultorModal = document.getElementById('agricultor-modal');
    const agricultorForm = document.getElementById('agricultor-form');
 
    function openAgricultorModal(agricultor = null) {
        if (!backendOnline) {
            alert('Le serveur (backend) doit être démarré pour ajouter ou modifier des agriculteurs.\nConsultez le README du dossier backend.');
            return;
        }
 
        document.getElementById('agricultor-modal-title').textContent = agricultor ? 'Modifier l\'agriculteur' : 'Nouvel agriculteur';
        document.getElementById('agricultor-id').value = agricultor ? agricultor.id : '';
        document.getElementById('agricultor-nome').value = agricultor ? agricultor.nome : '';
        document.getElementById('agricultor-quinta').value = agricultor ? agricultor.quinta || '' : '';
        document.getElementById('agricultor-localizacao').value = agricultor ? agricultor.localizacao || '' : '';
        document.getElementById('agricultor-rating').value = agricultor ? agricultor.rating : 5;
        document.getElementById('agricultor-reviews').value = agricultor ? agricultor.reviews : 0;
        document.getElementById('agricultor-bio').value = agricultor ? agricultor.bio || '' : '';
        document.getElementById('agricultor-certificacoes').value = agricultor ? agricultor.certificacoes || '' : '';
        document.getElementById('agricultor-telefone').value = agricultor ? agricultor.telefone || '' : '';
        document.getElementById('agricultor-email').value = agricultor ? agricultor.email || '' : '';
        document.getElementById('agricultor-morada').value = agricultor ? agricultor.morada || '' : '';
        document.getElementById('agricultor-foto').value = agricultor ? agricultor.foto || '' : '';
        document.getElementById('agricultor-banner').value = agricultor ? agricultor.banner || '' : '';
        document.getElementById('agricultor-feedback').textContent = '';
 
        agricultorModal.classList.add('active');
    }
 
    function closeAgricultorModal() {
        agricultorModal.classList.remove('active');
    }
 
    const novoAgricultorBtn = document.getElementById('novo-agricultor-btn');
    if (novoAgricultorBtn) novoAgricultorBtn.addEventListener('click', () => openAgricultorModal());
 
    const agricultorModalClose = document.getElementById('agricultor-modal-close');
    if (agricultorModalClose) agricultorModalClose.addEventListener('click', closeAgricultorModal);
 
    if (agricultorModal) {
        agricultorModal.addEventListener('click', (e) => {
            if (e.target === agricultorModal) closeAgricultorModal();
        });
    }
 
    if (agricultorForm) {
        agricultorForm.addEventListener('submit', async (e) => {
            e.preventDefault();
 
            const id = document.getElementById('agricultor-id').value;
            const dados = {
                nome: document.getElementById('agricultor-nome').value,
                quinta: document.getElementById('agricultor-quinta').value,
                localizacao: document.getElementById('agricultor-localizacao').value,
                rating: parseFloat(document.getElementById('agricultor-rating').value) || 5,
                reviews: parseInt(document.getElementById('agricultor-reviews').value, 10) || 0,
                bio: document.getElementById('agricultor-bio').value,
                certificacoes: document.getElementById('agricultor-certificacoes').value,
                telefone: document.getElementById('agricultor-telefone').value,
                email: document.getElementById('agricultor-email').value,
                morada: document.getElementById('agricultor-morada').value,
                foto: document.getElementById('agricultor-foto').value,
                banner: document.getElementById('agricultor-banner').value
            };
 
            const feedback = document.getElementById('agricultor-feedback');
 
            try {
                const res = await fetch(`${API_URL}/agricultores${id ? '/' + id : ''}`, {
                    method: id ? 'PUT' : 'POST',
                    headers: { 'Content-Type': 'application/json' },
                    body: JSON.stringify(dados)
                });
 
                if (!res.ok) throw new Error('Échec de l\'enregistrement');
 
                feedback.textContent = '✔ Agriculteur enregistré avec succès !';
                await renderAdminAll();
 
                setTimeout(closeAgricultorModal, 800);
            } catch (err) {
                feedback.textContent = '❌ Erreur lors de l\'enregistrement de l\'agriculteur. Vérifiez que le serveur est démarré.';
                console.error(err);
            }
        });
    }
 
    // Délégation : boutons Modifier / Supprimer de chaque ligne du tableau des agriculteurs
    document.addEventListener('click', async (e) => {
        const editBtn = e.target.closest('[data-edit-agricultor]');
        if (editBtn) {
            const agricultor = backendAgricultores.find(a => a.id === Number(editBtn.dataset.editAgricultor));
            if (agricultor) openAgricultorModal(agricultor);
            return;
        }
 
        const delBtn = e.target.closest('[data-delete-agricultor]');
        if (delBtn) {
            const id = Number(delBtn.dataset.deleteAgricultor);
            const agricultor = backendAgricultores.find(a => a.id === id);
            if (!confirm(`Supprimer l'agriculteur « ${agricultor ? agricultor.nome : id} » ? Cette action est irréversible.`)) return;
 
            try {
                const res = await fetch(`${API_URL}/agricultores/${id}`, { method: 'DELETE' });
                if (!res.ok) throw new Error('Échec de la suppression');
                await renderAdminAll();
            } catch (err) {
                alert('Impossible de supprimer l\'agriculteur. Vérifiez que le serveur est démarré.');
                console.error(err);
            }
        }
    });
 
 
    // État initial du panier (vide)
    renderCart();
    renderAdminAll();
 
});