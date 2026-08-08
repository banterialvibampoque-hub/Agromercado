// seed.js
// Popula a base de dados com os agricultores e produtos que já existem
// no site (para os poderes gerir a partir do Painel de Administração).
//
// Corre uma vez com: node seed.js
// É seguro correr mais do que uma vez — se já houver dados, não duplica.

const db = require('./database');

const agricultores = [
    {
        "nome": "João Martins",
        "quinta": "Herdade das Oliveiras",
        "localizacao": "Alentejo, Évora",
        "rating": 4.8,
        "reviews": 128,
        "bio": "A nossa exploração familiar está localizada no coração do Alentejo, em Évora. Cultivamos com respeito pela natureza, privilegiando práticas sustentáveis e produtos de alta qualidade.",
        "certificacoes": "BIO, DOP",
        "telefone": "+351 912 345 678",
        "email": "joao.martins@agromercado.pt",
        "morada": "Herdade das Oliveiras, 7000-999 Évora, Portugal",
        "foto": "images/joao-martins.jpg",
        "banner": "images/Azeite.jpg"
    },
    {
        "nome": "Maria do Carmo",
        "quinta": "Quinta das Hortas",
        "localizacao": "Ribatejo, Santarém",
        "rating": 4.6,
        "reviews": 94,
        "bio": "Produção familiar de hortícolas no Ribatejo, com colheitas frescas semanais e um cuidado especial pela sazonalidade dos produtos.",
        "certificacoes": "BIO",
        "telefone": "+351 913 222 111",
        "email": "maria.carmo@agromercado.pt",
        "morada": "Quinta das Hortas, 2000-123 Santarém, Portugal",
        "foto": "images/maria-carmo.jpg",
        "banner": "images/Alface.jpg"
    },
    {
        "nome": "António Mendes",
        "quinta": "Queijaria da Serra",
        "localizacao": "Beira Interior, Guarda",
        "rating": 4.9,
        "reviews": 156,
        "bio": "Queijaria e apicultura tradicionais da Beira Interior, com receitas passadas de geração em geração e produção em pequena escala.",
        "certificacoes": "DOP, IGP",
        "telefone": "+351 914 555 222",
        "email": "antonio.mendes@agromercado.pt",
        "morada": "Queijaria da Serra, 6300-045 Guarda, Portugal",
        "foto": "images/antonio-mendes.jpg",
        "banner": "images/queijo.jpg"
    },
    {
        "nome": "Sofia Guerreiro",
        "quinta": "Herdade do Pomar",
        "localizacao": "Algarve, Faro",
        "rating": 4.7,
        "reviews": 87,
        "bio": "Pomares de citrinos e morangais no Algarve, com colheitas sazonais cuidadosamente geridas para garantir doçura e frescura.",
        "certificacoes": "Produção Integrada",
        "telefone": "+351 915 888 333",
        "email": "sofia.guerreiro@agromercado.pt",
        "morada": "Herdade do Pomar, 8000-321 Faro, Portugal",
        "foto": "images/sofia-mendes.jpg",
        "banner": "images/Laranja.jpg"
    },
    {
        "nome": "Carlos Ribeiro",
        "quinta": "Quinta do Barroso",
        "localizacao": "Trás-os-Montes, Bragança",
        "rating": 4.8,
        "reviews": 63,
        "bio": "Criação extensiva de gado barrosão e cultivo de leguminosas nas serras de Trás-os-Montes, seguindo métodos tradicionais transmontanos.",
        "certificacoes": "IGP",
        "telefone": "+351 917 456 321",
        "email": "carlos.ribeiro@agromercado.pt",
        "morada": "Quinta do Barroso, 5300-101 Bragança, Portugal",
        "foto": "images/carlos-ribeiro.jpg",
        "banner": "images/Novilho.jpg"
    },
    {
        "nome": "Rita Fonseca",
        "quinta": "Pomar do Oeste",
        "localizacao": "Estremadura, Torres Vedras",
        "rating": 4.9,
        "reviews": 102,
        "bio": "Pomares de pereiras na região do Oeste, produtores da tradicional Pêra Rocha com Denominação de Origem Protegida.",
        "certificacoes": "DOP",
        "telefone": "+351 918 654 987",
        "email": "rita.fonseca@agromercado.pt",
        "morada": "Pomar do Oeste, 2560-321 Torres Vedras, Portugal",
        "foto": "images/rita-fonseca.jpg",
        "banner": "images/Pera.jpg"
    },
    {
        "nome": "Miguel Tavares",
        "quinta": "Quinta do Socalco",
        "localizacao": "Douro, Peso da Régua",
        "rating": 4.8,
        "reviews": 71,
        "bio": "Vinhas em socalcos nas encostas do Douro, com uvas de mesa cultivadas ao lado das castas tradicionais de vinho do Porto.",
        "certificacoes": "Produção Integrada",
        "telefone": "+351 919 321 654",
        "email": "miguel.tavares@agromercado.pt",
        "morada": "Quinta do Socalco, 5050-201 Peso da Régua, Portugal",
        "foto": "images/miguel-tavares.jpg",
        "banner": "images/Uvas.jpg"
    }
];

const produtos = [
    {
        "nome": "Tomate Coração de Boi",
        "categoria": "Legumes",
        "regiao": "Alentejo",
        "agricultor": "João Martins",
        "preco": 2.2,
        "unidade": "kg",
        "stock": 45,
        "colheita": "Colhido em Junho 2026",
        "certificacao": "Produção Integrada",
        "descricao": "Tomate tradicional de polpa carnuda e sabor intenso, cultivado ao ar livre sem pesticidas sintéticos. Ideal para saladas e molhos caseiros.",
        "imagem": "images/Tomate.jpg"
    },
    {
        "nome": "Alface Frisada Biológica",
        "categoria": "Legumes",
        "regiao": "Ribatejo",
        "agricultor": "Maria do Carmo",
        "preco": 1.5,
        "unidade": "kg",
        "stock": 60,
        "colheita": "Colhida esta semana",
        "certificacao": "Agricultura Biológica (BIO)",
        "descricao": "Alface frisada cultivada em modo biológico certificado, colhida diariamente para garantir frescura máxima.",
        "imagem": "images/Alface.jpg"
    },
    {
        "nome": "Queijo de Ovelha Curado",
        "categoria": "Laticínios",
        "regiao": "Beira Interior",
        "agricultor": "António Mendes",
        "preco": 16.5,
        "unidade": "kg",
        "stock": 18,
        "colheita": "Cura de 60 dias",
        "certificacao": "Denominação de Origem Protegida (DOP)",
        "descricao": "Queijo curado de leite de ovelha, produzido de forma artesanal segundo receita tradicional da Serra da Estrela.",
        "imagem": "images/queijo.jpg"
    },
    {
        "nome": "Laranja do Algarve",
        "categoria": "Frutas",
        "regiao": "Algarve",
        "agricultor": "Sofia Guerreiro",
        "preco": 1.8,
        "unidade": "kg",
        "stock": 80,
        "colheita": "Colhida em Fevereiro 2026",
        "certificacao": "Produção Integrada",
        "descricao": "Laranjas doces e sumarentas, colhidas nos pomares do Algarve durante a época alta de citrinos.",
        "imagem": "images/Laranja.jpg"
    },
    {
        "nome": "Batata Nova",
        "categoria": "Legumes",
        "regiao": "Ribatejo",
        "agricultor": "Maria do Carmo",
        "preco": 0.9,
        "unidade": "kg",
        "stock": 120,
        "colheita": "Colhida em Abril 2026",
        "certificacao": "Sem certificação específica",
        "descricao": "Batata nova de casca fina e polpa macia, ideal para cozer ou assar, colhida ainda jovem.",
        "imagem": "images/Batata.jpg"
    },
    {
        "nome": "Mel de Rosmaninho",
        "categoria": "Mel",
        "regiao": "Beira Interior",
        "agricultor": "António Mendes",
        "preco": 6.5,
        "unidade": "500g",
        "stock": 35,
        "colheita": "Extração de Maio 2026",
        "certificacao": "Denominação de Origem Protegida (DOP)",
        "descricao": "Mel monofloral de rosmaninho, com aroma intenso e sabor característico das serras da Beira Interior.",
        "imagem": "images/Mel.jpg"
    },
    {
        "nome": "Novilho Barrosão",
        "categoria": "Carnes",
        "regiao": "Trás-os-Montes",
        "agricultor": "Carlos Ribeiro",
        "preco": 14.9,
        "unidade": "kg",
        "stock": 25,
        "colheita": "Abate certificado",
        "certificacao": "Indicação Geográfica Protegida (IGP)",
        "descricao": "Carne de novilho barrosão criado em regime extensivo nas serras de Trás-os-Montes, com maturação controlada para garantir maciez e sabor.",
        "imagem": "images/Novilho.jpg"
    },
    {
        "nome": "Azeite Extra Virgem",
        "categoria": "Azeite",
        "regiao": "Alentejo",
        "agricultor": "João Martins",
        "preco": 8.9,
        "unidade": "L",
        "stock": 50,
        "colheita": "Prensado em Novembro 2025",
        "certificacao": "Agricultura Biológica (BIO)",
        "descricao": "Azeite extra virgem de extração a frio, com acidez inferior a 0,5%, prensado a partir de azeitonas selecionadas.",
        "imagem": "images/Azeite.jpg"
    },
    {
        "nome": "Abóbora Menina",
        "categoria": "Legumes",
        "regiao": "Ribatejo",
        "agricultor": "Maria do Carmo",
        "preco": 1.2,
        "unidade": "kg",
        "stock": 55,
        "colheita": "Colhida em Outubro 2025",
        "certificacao": "Sem certificação específica",
        "descricao": "Abóbora menina de polpa doce e firme, ideal para sopas, cremes e assados.",
        "imagem": "images/Abobora.jpg"
    },
    {
        "nome": "Arroz Carolino",
        "categoria": "Cereais",
        "regiao": "Ribatejo",
        "agricultor": "Maria do Carmo",
        "preco": 2.3,
        "unidade": "kg",
        "stock": 90,
        "colheita": "Colhido em Setembro 2025",
        "certificacao": "Produção Integrada",
        "descricao": "Arroz carolino tradicional da lezíria do Ribatejo, ideal para arroz de peixe, malandrinho e doces.",
        "imagem": "images/Arroz.jpg"
    },
    {
        "nome": "Cebola Doce",
        "categoria": "Legumes",
        "regiao": "Alentejo",
        "agricultor": "João Martins",
        "preco": 0.95,
        "unidade": "kg",
        "stock": 70,
        "colheita": "Colhida em Agosto 2025",
        "certificacao": "Produção Integrada",
        "descricao": "Cebola doce alentejana, suave e ideal para consumo cru em saladas ou refogados.",
        "imagem": "images/Cebola.jpg"
    },
    {
        "nome": "Cenoura Biológica",
        "categoria": "Legumes",
        "regiao": "Ribatejo",
        "agricultor": "Maria do Carmo",
        "preco": 1.1,
        "unidade": "kg",
        "stock": 65,
        "colheita": "Colhida em Março 2026",
        "certificacao": "Agricultura Biológica (BIO)",
        "descricao": "Cenoura biológica, doce e estaladiça, cultivada sem pesticidas sintéticos.",
        "imagem": "images/cenoura.jpg"
    },
    {
        "nome": "Courgette Biológica",
        "categoria": "Legumes",
        "regiao": "Alentejo",
        "agricultor": "João Martins",
        "preco": 1.4,
        "unidade": "kg",
        "stock": 40,
        "colheita": "Colhida em Junho 2026",
        "certificacao": "Agricultura Biológica (BIO)",
        "descricao": "Courgette biológica de casca fina, colhida ainda jovem para máxima suculência.",
        "imagem": "images/Courgette Biológica.jpg"
    },
    {
        "nome": "Feijão Manteiga",
        "categoria": "Cereais",
        "regiao": "Trás-os-Montes",
        "agricultor": "Carlos Ribeiro",
        "preco": 3.2,
        "unidade": "kg",
        "stock": 38,
        "colheita": "Colhido em Setembro 2025",
        "certificacao": "Sem certificação específica",
        "descricao": "Feijão manteiga seco, de textura cremosa, ideal para feijoadas e guisados tradicionais.",
        "imagem": "images/Feijão.jpg"
    },
    {
        "nome": "Hortelã Fresca",
        "categoria": "Ervas",
        "regiao": "Beira Interior",
        "agricultor": "António Mendes",
        "preco": 0.9,
        "unidade": "molho",
        "stock": 48,
        "colheita": "Colhida esta semana",
        "certificacao": "Agricultura Biológica (BIO)",
        "descricao": "Hortelã fresca de aroma intenso, ideal para chás, marinadas e pratos tradicionais.",
        "imagem": "images/Hortela.jpg"
    },
    {
        "nome": "Maçã Reineta",
        "categoria": "Frutas",
        "regiao": "Beira Interior",
        "agricultor": "António Mendes",
        "preco": 1.7,
        "unidade": "kg",
        "stock": 52,
        "colheita": "Colhida em Outubro 2025",
        "certificacao": "Produção Integrada",
        "descricao": "Maçã reineta de sabor ácido e aromático, tradicional das terras altas da Beira.",
        "imagem": "images/Maçã.jpg"
    },
    {
        "nome": "Morangos do Algarve",
        "categoria": "Frutas",
        "regiao": "Algarve",
        "agricultor": "Sofia Guerreiro",
        "preco": 3.5,
        "unidade": "kg",
        "stock": 60,
        "colheita": "Colhidos em Abril 2026",
        "certificacao": "Produção Integrada",
        "descricao": "Morangos doces e perfumados do Algarve, colhidos no pico da época.",
        "imagem": "images/Morangos.jpg"
    },
    {
        "nome": "Pêra Rocha",
        "categoria": "Frutas",
        "regiao": "Estremadura",
        "agricultor": "Rita Fonseca",
        "preco": 1.6,
        "unidade": "kg",
        "stock": 58,
        "colheita": "Colhida em Agosto 2025",
        "certificacao": "Denominação de Origem Protegida (DOP)",
        "descricao": "Pêra rocha suculenta e crocante, cultivada na região do Oeste com Denominação de Origem Protegida.",
        "imagem": "images/Pera.jpg"
    },
    {
        "nome": "Queijo Fresco",
        "categoria": "Laticínios",
        "regiao": "Beira Interior",
        "agricultor": "António Mendes",
        "preco": 4.5,
        "unidade": "un",
        "stock": 22,
        "colheita": "Produzido esta semana",
        "certificacao": "Sem certificação específica",
        "descricao": "Queijo fresco de leite de ovelha, cremoso e suave, ideal para barrar ou acompanhar fruta.",
        "imagem": "images/Queijo fresco.jpg"
    },
    {
        "nome": "Uvas de Mesa",
        "categoria": "Frutas",
        "regiao": "Douro",
        "agricultor": "Miguel Tavares",
        "preco": 2.8,
        "unidade": "kg",
        "stock": 44,
        "colheita": "Colhidas em Setembro 2025",
        "certificacao": "Produção Integrada",
        "descricao": "Uvas de mesa doces e sumarentas, colhidas nas encostas socalcadas do Douro.",
        "imagem": "images/Uvas.jpg"
    },
    {
        "nome": "Ananás",
        "categoria": "Frutas",
        "regiao": "Algarve",
        "agricultor": "Sofia Guerreiro",
        "preco": 3.9,
        "unidade": "kg",
        "stock": 36,
        "colheita": "Colhido em Julho 2026",
        "certificacao": "Produção Integrada",
        "descricao": "Ananás cultivado em estufa no Algarve, doce e aromático, colhido no ponto ideal de maturação.",
        "imagem": "images/ananas.jpg"
    },
    {
        "nome": "Goiaba",
        "categoria": "Frutas",
        "regiao": "Estremadura",
        "agricultor": "Rita Fonseca",
        "preco": 4.5,
        "unidade": "kg",
        "stock": 28,
        "colheita": "Colhida em Agosto 2025",
        "certificacao": "Sem certificação específica",
        "descricao": "Goiaba fresca de polpa doce e perfumada, cultivada em pomar experimental da região Oeste.",
        "imagem": "images/goiaba.jpg"
    },
    {
        "nome": "Melancia",
        "categoria": "Frutas",
        "regiao": "Ribatejo",
        "agricultor": "Maria do Carmo",
        "preco": 0.8,
        "unidade": "kg",
        "stock": 95,
        "colheita": "Colhida em Julho 2025",
        "certificacao": "Produção Integrada",
        "descricao": "Melancia doce e sumarenta, cultivada nas terras férteis do Ribatejo durante o verão.",
        "imagem": "images/melancia.jpg"
    },
    {
        "nome": "Papaia",
        "categoria": "Frutas",
        "regiao": "Algarve",
        "agricultor": "Sofia Guerreiro",
        "preco": 5.2,
        "unidade": "kg",
        "stock": 20,
        "colheita": "Colhida em Junho 2026",
        "certificacao": "Sem certificação específica",
        "descricao": "Papaia cultivada em microclima protegido no Algarve, polpa macia e doce, rica em vitaminas.",
        "imagem": "images/papaia.jpg"
    }
];

function seed() {
    const agricultoresExistentes = db.listarAgricultores();
    if (agricultoresExistentes.length === 0) {
        agricultores.forEach(a => db.criarAgricultor(a));
        console.log(`✔ ${agricultores.length} agricultores adicionados à base de dados.`);
    } else {
        console.log(`ℹ️  Já existem ${agricultoresExistentes.length} agricultores na base de dados — não adicionei duplicados.`);
    }

    const produtosExistentes = db.listarProdutos();
    if (produtosExistentes.length === 0) {
        produtos.forEach(p => db.criarProduto(p));
        console.log(`✔ ${produtos.length} produtos adicionados à base de dados.`);
    } else {
        console.log(`ℹ️  Já existem ${produtosExistentes.length} produtos na base de dados — não adicionei duplicados.`);
    }
}

seed();
