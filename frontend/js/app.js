
document.addEventListener('DOMContentLoaded', () => {
 
    // =========================
    // LIGAÇÃO AO BACKEND (base de dados real)
    // =========================
    // Se o servidor (pasta agromercado-backend, "npm start") estiver a
    // correr, o site guarda os pedidos numa base de dados real e o dono
    // recebe notificação por email. Se o servidor não estiver a correr,
    // o site continua a funcionar normalmente, só que os dados ficam
    // apenas na memória do browser (como antes).
    // Usa o MESMO hostname de onde o site foi aberto (127.0.0.1, localhost, etc.)
    // — misturar "localhost" e "127.0.0.1" é tratado como origens diferentes por
    // alguns browsers (nomeadamente o Safari), o que bloqueava a ligação.
    const API_HOST = window.location.hostname || 'localhost';
    const API_URL = `http://${API_HOST}:3000/api`;
    let backendOnline = false;
 
    async function checkBackend() {
        try {
            const res = await fetch(`${API_URL}/health`, { signal: AbortSignal.timeout(2500) });
            backendOnline = res.ok;
        } catch (err) {
            backendOnline = false;
            console.warn('Backend não acessível em', API_URL, err);
        }
        updateBackendStatusUI();
        return backendOnline;
    }
 
    function updateBackendStatusUI() {
        const el = document.getElementById('backend-status');
        if (!el) return;
        el.textContent = backendOnline
            ? '🟢 Servidor ligado — os pedidos ficam guardados na base de dados'
            : '🟡 Servidor offline — os pedidos ficam só nesta sessão do browser';
        el.className = backendOnline ? 'backend-status online' : 'backend-status offline';
    }
 
    checkBackend();
 
    // Volta a verificar sempre que se entra no Painel de Administração
    // (cobre o caso de teres ligado o servidor depois de abrires a página)
    window.recheckBackend = checkBackend;
 
 
    // =========================
    // NAVEGAÇÃO ENTRE PÁGINAS (MENU)
    // =========================
 
    const navLinks = document.querySelectorAll('.menu a[data-target]');
    const pages = document.querySelectorAll('.page');
 
    function goToPage(targetId) {
        // Esconde todas as páginas, mostra apenas a pretendida
        pages.forEach(page => {
            page.classList.toggle('active', page.id === targetId);
        });
 
        // Actualiza o estado "active" do link do menu correspondente
        navLinks.forEach(link => {
            link.classList.toggle('active', link.dataset.target === targetId);
        });
 
        // Ao entrar no Admin: reverifica se o servidor está ligado (pode ter
        // sido ligado depois da página abrir) e só depois carrega os dados
        if (targetId === 'admin' && typeof renderAdminAll === 'function') {
            checkBackend().then(() => renderAdminAll());
        }
 
        // Volta ao topo ao trocar de página
        window.scrollTo({ top: 0, behavior: 'smooth' });
    }
 
    navLinks.forEach(link => {
        link.addEventListener('click', (e) => {
            e.preventDefault();
            goToPage(link.dataset.target);
            closeMobileMenu();
        });
    });
 
    // Botão "Explorar Produtos" na página Início leva ao Catálogo
    const ctaButton = document.querySelector('.cta-btn[data-target]');
    if (ctaButton) {
        ctaButton.addEventListener('click', () => {
            goToPage(ctaButton.dataset.target);
        });
    }
 
 
    // =========================
    // MENU HAMBURGER (Mobile)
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
    // DRAWER DE FILTROS (Mobile)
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
    // CARRINHO
    // =========================
 
    const cartCountEl = document.querySelector('.cart b');
    const cartIcon = document.querySelector('.cart[data-target]');
 
    // Estado real do carrinho: lista de itens com quantidade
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
 
    function formatEuro(value) {
        return '€' + value.toFixed(2).replace('.', ',');
    }
 
    function renderCart() {
        const tbody = document.getElementById('carrinho-itens');
        const table = document.getElementById('carrinho-table');
        const emptyEl = document.getElementById('carrinho-vazio');
        if (!tbody) return; // página do carrinho ainda não está no DOM
 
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
                <td>${formatEuro(item.price)}</td>
                <td class="cart-item-subtotal">${formatEuro(itemSubtotal)}</td>
                <td><button type="button" class="cart-remove" data-name="${item.name}" title="Remover">🗑</button></td>
            `;
            tbody.appendChild(tr);
        });
 
        document.getElementById('carrinho-subtotal').textContent = formatEuro(subtotal);
        document.getElementById('carrinho-total').textContent = formatEuro(subtotal);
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
    // MODAL: ENTRAR / CRIAR CONTA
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
        // Fecha ao clicar fora da caixa (no fundo escurecido)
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
            feedback.textContent = '✔ Sessão iniciada com sucesso!';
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
            feedback.textContent = '✔ Conta criada com sucesso! Já pode fazer login.';
            setTimeout(() => {
                feedback.textContent = '';
                closeLoginModal();
                signupForm.reset();
            }, 1500);
        });
    }
 
    // Delegação de eventos: funciona também para produtos clonados
    // dinamicamente (ex: grelha de produtos no Perfil do Agricultor)
    document.addEventListener('click', (e) => {
        // Links do rodapé (Início, Catálogo, Sobre Nós, Contacto, Parceiros Logísticos...)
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
 
        // Nome do agricultor clicado (card de produto, Início, banner do detalhe...)
        const farmerLink = e.target.closest('.farmer-link');
        if (farmerLink) {
            const name = farmerLink.dataset.agricultor;
            if (name) showFarmerProfile(name);
            return;
        }
 
        // Clique na imagem ou no nome de um produto abre o Detalhe do Produto
        const productOpener = e.target.closest('.product-image, .product-info h3');
        if (productOpener) {
            const productEl = productOpener.closest('.product');
            if (productEl) {
                showProductDetail(productEl);
                return;
            }
        }
 
        // Botão "Adicionar ao Carrinho" da página de Detalhe do Produto
        const detalheAddBtn = e.target.closest('#detalhe-add-btn');
        if (detalheAddBtn) {
            if (currentDetailProduct) {
                addToCart(currentDetailProduct, detalheQtd);
            }
 
            const originalText = detalheAddBtn.innerHTML;
            detalheAddBtn.innerHTML = '✔ Adicionado ao Carrinho';
            detalheAddBtn.disabled = true;
 
            setTimeout(() => {
                detalheAddBtn.innerHTML = originalText;
                detalheAddBtn.disabled = false;
            }, 1000);
            return;
        }
 
        // Seletor de quantidade na página de Detalhe do Produto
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
            addBtn.innerHTML = '✔ Adicionado';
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
    // FILTROS, PESQUISA E ORDENAÇÃO (CATÁLOGO)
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
            resultCountEl.textContent = `— ${visibleCount} produto${visibleCount !== 1 ? 's' : ''} disponíve${visibleCount !== 1 ? 'is' : 'l'}`;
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
        // 'recentes' mantém a ordem original do HTML
 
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
    // PERFIL DO AGRICULTOR
    // =========================
 
    // Informação editorial de cada agricultor (não vem do catálogo, é fixa aqui).
    // Os produtos são obtidos automaticamente a partir dos cards do Catálogo,
    // por isso ficam sempre sincronizados.
    const farmersData = {
        'João Martins': {
            banner: 'images/Azeite.jpg',
            foto: 'images/joao-martins.jpg',
            avatar: '👨🏻',
            quinta: 'Herdade das Oliveiras',
            localizacao: 'Alentejo, Évora',
            rating: 4.8,
            reviews: 128,
            bio: 'A nossa exploração familiar está localizada no coração do Alentejo, em Évora. Cultivamos com respeito pela natureza, privilegiando práticas sustentáveis e produtos de alta qualidade.',
            certificacoes: ['BIO', 'DOP'],
            telefone: '+351 912 345 678',
            email: 'joao.martins@agromercado.pt',
            morada: 'Herdade das Oliveiras, 7000-999 Évora, Portugal'
        },
        'Maria do Carmo': {
            banner: 'images/Alface.jpg',
            foto: 'images/maria-carmo.jpg',
            avatar: '👩🏻',
            quinta: 'Quinta das Hortas',
            localizacao: 'Ribatejo, Santarém',
            rating: 4.6,
            reviews: 94,
            bio: 'Produção familiar de hortícolas no Ribatejo, com colheitas frescas semanais e um cuidado especial pela sazonalidade dos produtos.',
            certificacoes: ['BIO'],
            telefone: '+351 913 222 111',
            email: 'maria.carmo@agromercado.pt',
            morada: 'Quinta das Hortas, 2000-123 Santarém, Portugal'
        },
        'António Mendes': {
            banner: 'images/queijo.jpg',
            foto: 'images/antonio-mendes.jpg',
            avatar: '👨🏻',
            quinta: 'Queijaria da Serra',
            localizacao: 'Beira Interior, Guarda',
            rating: 4.9,
            reviews: 156,
            bio: 'Queijaria e apicultura tradicionais da Beira Interior, com receitas passadas de geração em geração e produção em pequena escala.',
            certificacoes: ['DOP', 'IGP'],
            telefone: '+351 914 555 222',
            email: 'antonio.mendes@agromercado.pt',
            morada: 'Queijaria da Serra, 6300-045 Guarda, Portugal'
        },
        'Sofia Guerreiro': {
            banner: 'images/Laranja.jpg',
            foto: 'images/sofia-mendes.jpg',
            avatar: '👩🏻',
            quinta: 'Herdade do Pomar',
            localizacao: 'Algarve, Faro',
            rating: 4.7,
            reviews: 87,
            bio: 'Pomares de citrinos e morangais no Algarve, com colheitas sazonais cuidadosamente geridas para garantir doçura e frescura.',
            certificacoes: ['Produção Integrada'],
            telefone: '+351 915 888 333',
            email: 'sofia.guerreiro@agromercado.pt',
            morada: 'Herdade do Pomar, 8000-321 Faro, Portugal'
        },
        'Carlos Ribeiro': {
            banner: 'images/Novilho.jpg',
            foto: 'images/carlos-ribeiro.jpg',
            avatar: '👨🏾',
            quinta: 'Quinta do Barroso',
            localizacao: 'Trás-os-Montes, Bragança',
            rating: 4.8,
            reviews: 63,
            bio: 'Criação extensiva de gado barrosão e cultivo de leguminosas nas serras de Trás-os-Montes, seguindo métodos tradicionais transmontanos.',
            certificacoes: ['IGP'],
            telefone: '+351 917 456 321',
            email: 'carlos.ribeiro@agromercado.pt',
            morada: 'Quinta do Barroso, 5300-101 Bragança, Portugal'
        },
        'Rita Fonseca': {
            banner: 'images/Pera.jpg',
            foto: 'images/rita-fonseca.jpg',
            avatar: '👩🏼',
            quinta: 'Pomar do Oeste',
            localizacao: 'Estremadura, Torres Vedras',
            rating: 4.9,
            reviews: 102,
            bio: 'Pomares de pereiras na região do Oeste, produtores da tradicional Pêra Rocha com Denominação de Origem Protegida.',
            certificacoes: ['DOP'],
            telefone: '+351 918 654 987',
            email: 'rita.fonseca@agromercado.pt',
            morada: 'Pomar do Oeste, 2560-321 Torres Vedras, Portugal'
        },
        'Miguel Tavares': {
            banner: 'images/Uvas.jpg',
            foto: 'images/miguel-tavares.jpg',
            avatar: '👨🏻',
            quinta: 'Quinta do Socalco',
            localizacao: 'Douro, Peso da Régua',
            rating: 4.8,
            reviews: 71,
            bio: 'Vinhas em socalcos nas encostas do Douro, com uvas de mesa cultivadas ao lado das castas tradicionais de vinho do Porto.',
            certificacoes: ['Produção Integrada'],
            telefone: '+351 919 321 654',
            email: 'miguel.tavares@agromercado.pt',
            morada: 'Quinta do Socalco, 5050-201 Peso da Régua, Portugal'
        }
    };
 
    // Guarda a lista de agricultores vinda do backend (se estiver ligado),
    // para os cards do site poderem mostrar também os agricultores criados
    // no Painel de Administração (que não estão no farmersData fixo).
    let liveAgricultores = [];
 
    // Devolve os dados de um agricultor, dando prioridade ao backend
    // (mais recente) e usando farmersData como reserva/valores por defeito.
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
 
        // Banner de fundo: foto temática por cima de um gradiente escuro (legibilidade do texto)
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
        document.getElementById('perfil-rating-text').textContent = `${data.rating.toFixed(1)} (${data.reviews} avaliações)`;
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
 
        // Produtos deste agricultor, obtidos directamente do Catálogo
        const productsContainer = document.getElementById('perfil-products');
        productsContainer.innerHTML = '';
 
        const farmerProducts = Array.from(products).filter(p => p.dataset.agricultor === name);
 
        document.getElementById('perfil-produtos-count').textContent =
            `— ${farmerProducts.length} produto${farmerProducts.length !== 1 ? 's' : ''} disponíve${farmerProducts.length !== 1 ? 'is' : 'l'}`;
 
        farmerProducts.forEach(product => {
            const clone = product.cloneNode(true);
            clone.querySelector('.favorite')?.remove();
            productsContainer.appendChild(clone);
        });
 
        goToPage('perfil-agricultor');
    }
 
    // =========================
    // DETALHE DO PRODUTO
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
        const categoria = productEl.dataset.categoria || '';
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
        document.getElementById('detalhe-preco').textContent = formatEuro(price);
        document.getElementById('detalhe-preco-unidade').textContent = `/ ${unidade}`;
        document.getElementById('detalhe-stock').textContent = `✔ ${stock} ${unidade} disponíveis em stock`;
 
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
 
        // Produtos relacionados: mesma categoria, excluindo o produto actual (máx. 4)
        const relatedContainer = document.getElementById('detalhe-relacionados');
        relatedContainer.innerHTML = '';
 
        const related = Array.from(products)
            .filter(p => p !== productEl && p.dataset.categoria === categoria)
            .slice(0, 4);
 
        related.forEach(p => {
            const clone = p.cloneNode(true);
            relatedContainer.appendChild(clone);
        });
 
        goToPage('produto-detalhe');
    }
 
    // Botões "← Voltar" (existem no Perfil do Agricultor e no Carrinho)
    document.querySelectorAll('.back-link[data-target]').forEach(btn => {
        btn.addEventListener('click', () => {
            goToPage(btn.dataset.target);
        });
    });
 
 
    // =========================
    // DADOS PARA O PAINEL DE ADMINISTRAÇÃO
    // =========================
 
    let orders = [];       // Encomendas confirmadas no Checkout
    let b2bLeads = [];      // Pedidos de parceria B2B
    let nextOrderId = 10045;
 
    // =========================
    // CHECKOUT (FINALIZAR ENCOMENDA)
    // =========================
 
    const checkoutForm = document.getElementById('checkout-form');
 
    if (checkoutForm) {
        checkoutForm.addEventListener('submit', async (e) => {
            e.preventDefault();
 
            if (cartItems.length === 0) {
                document.getElementById('checkout-feedback').textContent =
                    'O seu carrinho está vazio. Adicione produtos antes de finalizar a encomenda.';
                return;
            }
 
            // Dá sempre uma última hipótese de detetar o servidor antes de decidir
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
 
            // Tenta guardar no backend (base de dados real + email ao dono do site)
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
                    console.warn('Não foi possível contactar o backend, a guardar localmente:', err);
                }
            }
 
            // Se o backend não respondeu (ou está offline), guarda só localmente nesta sessão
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
                ? '✔ Encomenda enviada com sucesso! O dono da loja foi notificado por email.'
                : '✔ Encomenda enviada com sucesso! Entraremos em contacto para confirmar a entrega.';
 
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
    // FORMULÁRIOS: CONTACTO E B2B
    // =========================
 
    const contactForm = document.getElementById('contact-form');
 
    if (contactForm) {
        contactForm.addEventListener('submit', (e) => {
            e.preventDefault();
 
            const feedback = contactForm.querySelector('.form-feedback');
            feedback.textContent = 'Mensagem enviada com sucesso! Entraremos em contacto brevemente.';
 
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
                    console.warn('Não foi possível contactar o backend, a guardar localmente:', err);
                }
            }
 
            if (!novoLead) {
                novoLead = dadosLead;
            }
 
            b2bLeads.push(novoLead);
 
            const feedback = document.getElementById('b2b-feedback');
            feedback.textContent = backendOnline
                ? '✔ Pedido de parceria enviado! O dono da loja foi notificado por email.'
                : '✔ Pedido de parceria enviado! A nossa equipa B2B entrará em contacto.';
 
            b2bForm.reset();
            renderAdminCompradores();
 
            setTimeout(() => {
                feedback.textContent = '';
            }, 5000);
        });
    }
 
 
    // =========================
    // PAINEL DE ADMINISTRAÇÃO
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
 
    // Ações Rápidas e "Ver todos os pedidos →" usam a mesma navegação
    document.querySelectorAll('.quick-action-card[data-panel], .quick-action-link[data-panel]').forEach(el => {
        el.addEventListener('click', (e) => {
            e.preventDefault();
            goToAdminPanel(el.dataset.panel);
        });
    });
 
    // Sequência de estados possíveis para um pedido (clicar no badge avança)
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
        return `<span class="status-badge ${statusClass(order.estado)}" data-order-id="${order.id}" title="Clique para avançar o estado">${statusIcon(order.estado)} ${order.estado}</span>`;
    }
 
    function cycleOrderStatus(orderId) {
        const order = orders.find(o => o.id === orderId);
        if (!order) return;
 
        const currentIndex = orderStatusFlow.indexOf(order.estado);
        order.estado = orderStatusFlow[(currentIndex + 1) % orderStatusFlow.length];
 
        renderAdminDashboard();
        renderAdminPedidos();
 
        // Sincroniza o novo estado com o backend, se estiver ligado
        if (backendOnline) {
            fetch(`${API_URL}/pedidos/${orderId}/estado`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ estado: order.estado })
            }).catch(err => console.warn('Não foi possível atualizar o estado no backend:', err));
        }
    }
 
    function renderCategoriaChart() {
        const container = document.getElementById('admin-categoria-chart');
        if (!container) return;
 
        // Agrega a quantidade vendida por categoria, a partir dos itens de todas as encomendas
        const totals = {};
 
        orders.forEach(order => {
            (order.items || []).forEach(item => {
                const productEl = Array.from(products).find(p => p.querySelector('h3').textContent.trim() === item.name);
                const categoria = productEl ? productEl.dataset.categoria : 'Outros';
                totals[categoria] = (totals[categoria] || 0) + item.quantity;
            });
        });
 
        const entries = Object.entries(totals).sort((a, b) => b[1] - a[1]);
 
        if (entries.length === 0) {
            container.innerHTML = '<p class="admin-empty-inline">Ainda sem vendas registadas.</p>';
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
                body.innerHTML = '<tr><td colspan="4" class="admin-empty">Ainda não há pedidos registados.</td></tr>';
            } else {
                body.innerHTML = orders.slice(-5).reverse().map(o => `
                    <tr>
                        <td>#PED-${o.id}</td>
                        <td>${o.nome}</td>
                        <td>${formatEuro(o.total)}</td>
                        <td>${statusBadge(o)}</td>
                    </tr>
                `).join('');
            }
        }
 
        renderCategoriaChart();
    }
 
    // Guarda a última lista vinda do backend (para preencher o <select> de
    // agricultor no formulário de produto, e para os botões Editar saberem
    // que dados pré-preencher)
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
                            <button type="button" class="admin-action-btn" data-edit-agricultor="${a.id}">✏️ Editar</button>
                            <button type="button" class="admin-action-btn danger" data-delete-agricultor="${a.id}">🗑 Apagar</button>
                        </td>
                    </tr>
                `;
            }).join('');
        } else {
            // Sem backend: mostra os dados fixos do site, sem possibilidade de editar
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
 
        // Preenche o <select> de agricultor no formulário de Novo/Editar Produto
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
                    <td>${p.categoria || '—'}</td>
                    <td>${p.agricultor || '—'}</td>
                    <td>${formatEuro(p.preco)} / ${p.unidade || 'un'}</td>
                    <td>${p.stock ?? 0} ${p.unidade || ''}</td>
                    <td>
                        <button type="button" class="admin-action-btn" data-edit-produto="${p.id}">✏️ Editar</button>
                        <button type="button" class="admin-action-btn danger" data-delete-produto="${p.id}">🗑 Apagar</button>
                    </td>
                </tr>
            `).join('');
        } else {
            // Sem backend: mostra o catálogo estático do site, sem possibilidade de editar
            body.innerHTML = Array.from(products).map(p => `
                <tr>
                    <td>${p.querySelector('h3').textContent.trim()}</td>
                    <td>${p.dataset.categoria}</td>
                    <td>${p.dataset.agricultor}</td>
                    <td>${formatEuro(parseFloat(p.dataset.preco))} / ${p.dataset.unidade}</td>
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
            body.innerHTML = '<tr><td colspan="6" class="admin-empty">Ainda não há pedidos registados. Finalize uma encomenda no site para a ver aqui.</td></tr>';
            return;
        }
 
        body.innerHTML = orders.slice().reverse().map(o => `
            <tr>
                <td>#PED-${o.id}</td>
                <td>${o.nome}</td>
                <td>${o.tipo || '—'}</td>
                <td>${o.itens}</td>
                <td>${formatEuro(o.total)}</td>
                <td>${statusBadge(o)}</td>
            </tr>
        `).join('');
    }
 
    function renderAdminCompradores() {
        const body = document.getElementById('admin-compradores-body');
        if (!body) return;
 
        if (b2bLeads.length === 0) {
            body.innerHTML = '<tr><td colspan="4" class="admin-empty">Ainda não há pedidos de parceria B2B registados.</td></tr>';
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
        // Se o backend estiver ligado, a base de dados real é a fonte
        // de verdade — traz sempre os dados mais recentes (de qualquer
        // browser/computador que tenha feito encomendas).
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
                console.warn('Não foi possível sincronizar com o backend, a usar dados locais:', err);
            }
        }
 
        renderAdminDashboard();
        renderAdminAgricultores();
        renderAdminProdutos();
        renderAdminPedidos();
        renderAdminCompradores();
    }
 
    // Clique num badge de estado (Dashboard ou lista completa de Pedidos) avança o estado do pedido
    document.addEventListener('click', (e) => {
        const badge = e.target.closest('.status-badge[data-order-id]');
        if (badge) {
            cycleOrderStatus(parseInt(badge.dataset.orderId, 10));
        }
    });
 
    // Botão "Guardar Alterações" em Configurações (demonstrativo, sem backend)
    const configSaveBtn = document.getElementById('config-save-btn');
    if (configSaveBtn) {
        configSaveBtn.addEventListener('click', () => {
            const feedback = document.getElementById('config-feedback');
            feedback.textContent = '✔ Definições guardadas com sucesso.';
            setTimeout(() => { feedback.textContent = ''; }, 3000);
        });
    }
 
 
    // =========================
    // CRUD DE PRODUTOS (Admin)
    // =========================
 
    const produtoModal = document.getElementById('produto-modal');
    const produtoForm = document.getElementById('produto-form');
 
    function openProdutoModal(produto = null) {
        if (!backendOnline) {
            alert('É preciso o servidor (backend) estar ligado para adicionar ou editar produtos.\nConsulta o README do agromercado-backend.');
            return;
        }
 
        document.getElementById('produto-modal-title').textContent = produto ? 'Editar Produto' : 'Novo Produto';
        document.getElementById('produto-id').value = produto ? produto.id : '';
        document.getElementById('produto-nome').value = produto ? produto.nome : '';
        document.getElementById('produto-categoria').value = produto ? produto.categoria || '' : 'Frutas';
        document.getElementById('produto-regiao').value = produto ? produto.regiao || '' : 'Alentejo';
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
 
                if (!res.ok) throw new Error('Falha ao guardar');
 
                feedback.textContent = '✔ Produto guardado com sucesso!';
                await renderAdminAll();
 
                setTimeout(closeProdutoModal, 800);
            } catch (err) {
                feedback.textContent = '❌ Erro ao guardar o produto. Confirma que o servidor está ligado.';
                console.error(err);
            }
        });
    }
 
    // Delegação: botões Editar/Apagar de cada linha da tabela de Produtos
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
            if (!confirm(`Apagar o produto "${produto ? produto.nome : id}"? Esta ação não pode ser desfeita.`)) return;
 
            try {
                const res = await fetch(`${API_URL}/produtos/${id}`, { method: 'DELETE' });
                if (!res.ok) throw new Error('Falha ao apagar');
                await renderAdminAll();
            } catch (err) {
                alert('Não foi possível apagar o produto. Confirma que o servidor está ligado.');
                console.error(err);
            }
        }
    });
 
 
    // =========================
    // CRUD DE AGRICULTORES (Admin)
    // =========================
 
    const agricultorModal = document.getElementById('agricultor-modal');
    const agricultorForm = document.getElementById('agricultor-form');
 
    function openAgricultorModal(agricultor = null) {
        if (!backendOnline) {
            alert('É preciso o servidor (backend) estar ligado para adicionar ou editar agricultores.\nConsulta o README do agromercado-backend.');
            return;
        }
 
        document.getElementById('agricultor-modal-title').textContent = agricultor ? 'Editar Agricultor' : 'Novo Agricultor';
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
 
                if (!res.ok) throw new Error('Falha ao guardar');
 
                feedback.textContent = '✔ Agricultor guardado com sucesso!';
                await renderAdminAll();
 
                setTimeout(closeAgricultorModal, 800);
            } catch (err) {
                feedback.textContent = '❌ Erro ao guardar o agricultor. Confirma que o servidor está ligado.';
                console.error(err);
            }
        });
    }
 
    // Delegação: botões Editar/Apagar de cada linha da tabela de Agricultores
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
            if (!confirm(`Apagar o agricultor "${agricultor ? agricultor.nome : id}"? Esta ação não pode ser desfeita.`)) return;
 
            try {
                const res = await fetch(`${API_URL}/agricultores/${id}`, { method: 'DELETE' });
                if (!res.ok) throw new Error('Falha ao apagar');
                await renderAdminAll();
            } catch (err) {
                alert('Não foi possível apagar o agricultor. Confirma que o servidor está ligado.');
                console.error(err);
            }
        }
    });
 
 
    // Estado inicial do carrinho (vazio)
    renderCart();
    renderAdminAll();
 
});