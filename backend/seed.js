// seed.js
// Remplit la base de données avec les agriculteurs et les produits de départ
// (pour pouvoir les gérer ensuite depuis le panneau d'administration).
//
// À lancer une fois avec : node seed.js
// Sans danger si lancé plusieurs fois : s'il y a déjà des données, rien n'est dupliqué.
//
// AgroMercado ne vend que des FRUITS et des LÉGUMES du Sénégal.
// Régions = zones agricoles : Niayes, Vallée du fleuve, Bassin arachidier,
//   Casamance, Sénégal oriental, Petite Côte, Sine-Saloum
// Catégories : "Fruits" et "Legumes" (Légumes, écrit sans accent)
// Prix en francs CFA (FCFA / XOF). Les prix sont indicatifs.
// Les numéros de téléphone et e-mails sont fictifs (à remplacer par les vrais).
// Les noms des fichiers images (dossier frontend/images) ne changent pas.

const db = require('./database');

const agriculteurs = [
    {
        nom: "Mamadou Diop",
        ferme: "Ferme Diop et Fils",
        localisation: "Niayes, Mboro",
        note: 4.8,
        avis: 128,
        bio: "Exploitation maraîchère familiale installée dans la zone des Niayes, entre Mboro et Kayar. Nous cultivons oignons, tomates, choux et carottes toute l'année, avec une irrigation raisonnée et un grand respect des sols.",
        certifications: "Production durable",
        telephone: "+221 77 000 00 01",
        email: "mamadou.diop@agromercado.sn",
        adresse: "Ferme Diop et Fils, Mboro, Thiès, Sénégal",
        photo: "images/mamadou-diop.jpg",
        banniere: "images/Cebola.jpg"
    },
    {
        nom: "Aïssatou Ba",
        ferme: "Ferme du Delta",
        localisation: "Vallée du fleuve, Richard-Toll",
        note: 4.6,
        avis: 94,
        bio: "Production de légumes et de melons dans la vallée du fleuve Sénégal, avec des récoltes régulières toute l'année grâce à l'irrigation du fleuve.",
        certifications: "",
        telephone: "+221 77 000 00 02",
        email: "aissatou.ba@agromercado.sn",
        adresse: "Ferme du Delta, Richard-Toll, Saint-Louis, Sénégal",
        photo: "images/aissatou-ba.jpg",
        banniere: "images/melon.jpg"
    },
    {
        nom: "Ibrahima Ndiaye",
        ferme: "Ferme Ndiaye",
        localisation: "Bassin arachidier, Kaolack",
        note: 4.9,
        avis: 156,
        bio: "Culture traditionnelle de gombo, de diakhatou, de manioc et de pastèque dans le bassin arachidier, avec des méthodes transmises de génération en génération et une production à petite échelle.",
        certifications: "Production durable",
        telephone: "+221 77 000 00 03",
        email: "ibrahima.ndiaye@agromercado.sn",
        adresse: "Ferme Ndiaye, Kaolack, Sénégal",
        photo: "images/ibrahima-ndiaye.jpg",
        banniere: "images/melancia.jpg"
    },
    {
        nom: "Mariama Sané",
        ferme: "Verger de Bignona",
        localisation: "Casamance, Bignona",
        note: 4.7,
        avis: 87,
        bio: "Vergers de manguiers, de bananiers, d'orangers et de papayers en Casamance. Les récoltes sont suivies de près pour garantir fraîcheur et douceur des fruits.",
        certifications: "Agriculture biologique (BIO)",
        telephone: "+221 77 000 00 04",
        email: "mariama.sane@agromercado.sn",
        adresse: "Verger de Bignona, Bignona, Ziguinchor, Sénégal",
        photo: "images/mariama-sane.jpg",
        banniere: "images/mangue.jpg"
    },
    {
        nom: "Moussa Camara",
        ferme: "Coopérative de Kédougou",
        localisation: "Sénégal oriental, Tambacounda",
        note: 4.8,
        avis: 63,
        bio: "Coopérative de producteurs du Sénégal oriental : citrons, tamarins, goyaves et aubergines, cultivés selon des méthodes traditionnelles et en petites quantités.",
        certifications: "Agriculture biologique (BIO)",
        telephone: "+221 77 000 00 05",
        email: "moussa.camara@agromercado.sn",
        adresse: "Coopérative de Kédougou, Tambacounda, Sénégal",
        photo: "images/moussa-camara.jpg",
        banniere: "images/citron.jpg"
    },
    {
        nom: "Fatou Faye",
        ferme: "Ferme de Mbour",
        localisation: "Petite Côte, Mbour",
        note: 4.9,
        avis: 102,
        bio: "Exploitation fruitière de la Petite Côte : noix de coco, ananas et corossol, récoltés à maturité et vendus tout frais sur les marchés de Mbour et de Dakar.",
        certifications: "",
        telephone: "+221 77 000 00 06",
        email: "fatou.faye@agromercado.sn",
        adresse: "Ferme de Mbour, Mbour, Thiès, Sénégal",
        photo: "images/fatou-faye.jpg",
        banniere: "images/noix-de-coco.jpg"
    },
    {
        nom: "Abdoulaye Sarr",
        ferme: "Ferme des îles du Saloum",
        localisation: "Sine-Saloum, Foundiougne",
        note: 4.8,
        avis: 71,
        bio: "Maraîchage sur les terres du delta du Saloum : piments et haricots verts cultivés avec soin, dans le respect de l'écosystème.",
        certifications: "Production durable",
        telephone: "+221 77 000 00 07",
        email: "abdoulaye.sarr@agromercado.sn",
        adresse: "Ferme des îles du Saloum, Foundiougne, Fatick, Sénégal",
        photo: "images/abdoulaye-sarr.jpg",
        banniere: "images/piment.jpg"
    }
];

const produits = [
    {
        nom: "Oignon des Niayes",
        categorie: "Legumes",
        region: "Niayes",
        agriculteur: "Mamadou Diop",
        prix: 600,
        unite: "kg",
        stock: 200,
        recolte: "Récolté cette semaine",
        certification: "Production durable",
        description: "Oignon ferme et savoureux de la zone des Niayes, idéal pour le thiéboudiène, les sauces et les marinades.",
        image: "images/Cebola.jpg"
    },
    {
        nom: "Tomate fraîche",
        categorie: "Legumes",
        region: "Niayes",
        agriculteur: "Mamadou Diop",
        prix: 700,
        unite: "kg",
        stock: 90,
        recolte: "Récoltée cette semaine",
        certification: "Production durable",
        description: "Tomate charnue et parfumée, cultivée en plein champ, parfaite pour les sauces, les salades et les plats mijotés.",
        image: "images/Tomate.jpg"
    },
    {
        nom: "Chou pommé",
        categorie: "Legumes",
        region: "Niayes",
        agriculteur: "Mamadou Diop",
        prix: 500,
        unite: "kg",
        stock: 80,
        recolte: "Récolté cette semaine",
        certification: "Sans certification spécifique",
        description: "Chou pommé compact et croquant, indispensable dans les plats traditionnels comme le thiéboudiène et le mafé.",
        image: "images/chou.jpg"
    },
    {
        nom: "Carotte",
        categorie: "Legumes",
        region: "Niayes",
        agriculteur: "Mamadou Diop",
        prix: 600,
        unite: "kg",
        stock: 90,
        recolte: "Récoltée cette semaine",
        certification: "Production durable",
        description: "Carotte croquante et sucrée des Niayes, idéale crue en salade, râpée ou cuite dans les ragoûts.",
        image: "images/cenoura.jpg"
    },
    {
        nom: "Patate douce",
        categorie: "Legumes",
        region: "Vallée du fleuve",
        agriculteur: "Aïssatou Ba",
        prix: 400,
        unite: "kg",
        stock: 110,
        recolte: "Récoltée cette semaine",
        certification: "Sans certification spécifique",
        description: "Patate douce à chair tendre et sucrée, délicieuse bouillie, rôtie ou en purée.",
        image: "images/patate-douce.jpg"
    },
    {
        nom: "Poivron",
        categorie: "Legumes",
        region: "Vallée du fleuve",
        agriculteur: "Aïssatou Ba",
        prix: 1000,
        unite: "kg",
        stock: 60,
        recolte: "Récolté cette semaine",
        certification: "Sans certification spécifique",
        description: "Poivron croquant et parfumé, parfait pour farcir, griller ou parfumer les sauces.",
        image: "images/poivron.jpg"
    },
    {
        nom: "Melon",
        categorie: "Fruits",
        region: "Vallée du fleuve",
        agriculteur: "Aïssatou Ba",
        prix: 450,
        unite: "kg",
        stock: 70,
        recolte: "Récolté cette semaine",
        certification: "Sans certification spécifique",
        description: "Melon sucré et parfumé de la vallée du fleuve, à déguster frais en dessert ou en jus.",
        image: "images/melon.jpg"
    },
    {
        nom: "Gombo",
        categorie: "Legumes",
        region: "Bassin arachidier",
        agriculteur: "Ibrahima Ndiaye",
        prix: 1000,
        unite: "kg",
        stock: 70,
        recolte: "Récolté cette semaine",
        certification: "Production durable",
        description: "Gombo frais et tendre, à la base de la soupe kandia et de nombreux ragoûts sénégalais.",
        image: "images/gombo.jpg"
    },
    {
        nom: "Diakhatou (aubergine amère)",
        categorie: "Legumes",
        region: "Bassin arachidier",
        agriculteur: "Ibrahima Ndiaye",
        prix: 700,
        unite: "kg",
        stock: 45,
        recolte: "Récolté cette semaine",
        certification: "Sans certification spécifique",
        description: "Petite aubergine amère très appréciée dans la cuisine sénégalaise, idéale pour les sauces et les ragoûts.",
        image: "images/diakhatou.jpg"
    },
    {
        nom: "Manioc",
        categorie: "Legumes",
        region: "Bassin arachidier",
        agriculteur: "Ibrahima Ndiaye",
        prix: 300,
        unite: "kg",
        stock: 150,
        recolte: "Récolté cette semaine",
        certification: "Sans certification spécifique",
        description: "Racine de manioc à chair blanche et ferme, à cuire à l'eau, à frire ou à transformer.",
        image: "images/manioc.jpg"
    },
    {
        nom: "Pastèque",
        categorie: "Fruits",
        region: "Bassin arachidier",
        agriculteur: "Ibrahima Ndiaye",
        prix: 250,
        unite: "kg",
        stock: 180,
        recolte: "Récoltée cette semaine",
        certification: "Sans certification spécifique",
        description: "Pastèque juteuse à chair rouge, rafraîchissante, cultivée dans le bassin arachidier.",
        image: "images/melancia.jpg"
    },
    {
        nom: "Mangue de Casamance",
        categorie: "Fruits",
        region: "Casamance",
        agriculteur: "Mariama Sané",
        prix: 500,
        unite: "kg",
        stock: 150,
        recolte: "Récoltée cette semaine",
        certification: "Agriculture biologique (BIO)",
        description: "Mangues juteuses et sucrées, récoltées dans les vergers de Casamance pendant la haute saison.",
        image: "images/mangue.jpg"
    },
    {
        nom: "Banane",
        categorie: "Fruits",
        region: "Casamance",
        agriculteur: "Mariama Sané",
        prix: 400,
        unite: "kg",
        stock: 100,
        recolte: "Récoltée cette semaine",
        certification: "Sans certification spécifique",
        description: "Bananes douces et fondantes de Casamance, cueillies à bonne maturité.",
        image: "images/banane.jpg"
    },
    {
        nom: "Orange",
        categorie: "Fruits",
        region: "Casamance",
        agriculteur: "Mariama Sané",
        prix: 500,
        unite: "kg",
        stock: 110,
        recolte: "Récoltée cette semaine",
        certification: "Agriculture biologique (BIO)",
        description: "Oranges douces et juteuses, à presser en jus ou à croquer, récoltées dans les vergers de Casamance.",
        image: "images/Laranja.jpg"
    },
    {
        nom: "Papaye",
        categorie: "Fruits",
        region: "Casamance",
        agriculteur: "Mariama Sané",
        prix: 350,
        unite: "kg",
        stock: 70,
        recolte: "Récoltée cette semaine",
        certification: "Sans certification spécifique",
        description: "Papaye à chair tendre et sucrée, riche en vitamines, délicieuse au petit-déjeuner ou en jus.",
        image: "images/papaia.jpg"
    },
    {
        nom: "Citron",
        categorie: "Fruits",
        region: "Sénégal oriental",
        agriculteur: "Moussa Camara",
        prix: 800,
        unite: "kg",
        stock: 60,
        recolte: "Récolté cette semaine",
        certification: "Agriculture biologique (BIO)",
        description: "Citron très parfumé et acidulé, indispensable pour le yassa, les jus et les marinades.",
        image: "images/citron.jpg"
    },
    {
        nom: "Tamarin",
        categorie: "Fruits",
        region: "Sénégal oriental",
        agriculteur: "Moussa Camara",
        prix: 1000,
        unite: "kg",
        stock: 40,
        recolte: "Récolté cette semaine",
        certification: "Agriculture biologique (BIO)",
        description: "Fruit du tamarinier au goût acidulé, utilisé pour le jus de dakhar et les confitures.",
        image: "images/tamarin.jpg"
    },
    {
        nom: "Goyave",
        categorie: "Fruits",
        region: "Sénégal oriental",
        agriculteur: "Moussa Camara",
        prix: 700,
        unite: "kg",
        stock: 45,
        recolte: "Récoltée cette semaine",
        certification: "Agriculture biologique (BIO)",
        description: "Goyave parfumée à la chair douce, riche en vitamine C, à croquer ou en jus.",
        image: "images/goiaba.jpg"
    },
    {
        nom: "Aubergine",
        categorie: "Legumes",
        region: "Sénégal oriental",
        agriculteur: "Moussa Camara",
        prix: 600,
        unite: "kg",
        stock: 65,
        recolte: "Récoltée cette semaine",
        certification: "Agriculture biologique (BIO)",
        description: "Aubergine violette lisse et brillante, à la chair tendre, idéale grillée, farcie ou en ragoût.",
        image: "images/aubergine.jpg"
    },
    {
        nom: "Noix de coco",
        categorie: "Fruits",
        region: "Petite Côte",
        agriculteur: "Fatou Faye",
        prix: 300,
        unite: "un",
        stock: 120,
        recolte: "Récoltée cette semaine",
        certification: "Sans certification spécifique",
        description: "Noix de coco fraîche de la côte, avec son eau rafraîchissante et sa chair parfumée.",
        image: "images/noix-de-coco.jpg"
    },
    {
        nom: "Ananas",
        categorie: "Fruits",
        region: "Petite Côte",
        agriculteur: "Fatou Faye",
        prix: 700,
        unite: "kg",
        stock: 50,
        recolte: "Récolté cette semaine",
        certification: "Sans certification spécifique",
        description: "Ananas doux et parfumé de la Petite Côte, récolté à bonne maturité.",
        image: "images/ananas.jpg"
    },
    {
        nom: "Corossol",
        categorie: "Fruits",
        region: "Petite Côte",
        agriculteur: "Fatou Faye",
        prix: 1500,
        unite: "kg",
        stock: 25,
        recolte: "Récolté cette semaine",
        certification: "Sans certification spécifique",
        description: "Corossol à chair blanche crémeuse et légèrement acidulée, parfait en jus ou en dessert glacé.",
        image: "images/corossol.jpg"
    },
    {
        nom: "Piment frais",
        categorie: "Legumes",
        region: "Sine-Saloum",
        agriculteur: "Abdoulaye Sarr",
        prix: 1500,
        unite: "kg",
        stock: 40,
        recolte: "Récolté cette semaine",
        certification: "Production durable",
        description: "Piment frais et très fort, indispensable pour relever les sauces et les marinades.",
        image: "images/piment.jpg"
    },
    {
        nom: "Haricots verts",
        categorie: "Legumes",
        region: "Sine-Saloum",
        agriculteur: "Abdoulaye Sarr",
        prix: 1200,
        unite: "kg",
        stock: 50,
        recolte: "Récoltés cette semaine",
        certification: "Production durable",
        description: "Haricots verts fins et tendres, cueillis jeunes, délicieux sautés, à la vapeur ou en salade.",
        image: "images/haricots-verts.jpg"
    }
];

function seed() {
    const agriculteursExistants = db.listerAgriculteurs();
    if (agriculteursExistants.length === 0) {
        agriculteurs.forEach(a => db.creerAgriculteur(a));
        console.log(`✔ ${agriculteurs.length} agriculteurs ajoutés à la base de données.`);
    } else {
        console.log(`ℹ️  Il y a déjà ${agriculteursExistants.length} agriculteurs dans la base de données — aucun doublon ajouté.`);
    }

    const produitsExistants = db.listerProduits();
    if (produitsExistants.length === 0) {
        produits.forEach(p => db.creerProduit(p));
        console.log(`✔ ${produits.length} produits ajoutés à la base de données.`);
    } else {
        console.log(`ℹ️  Il y a déjà ${produitsExistants.length} produits dans la base de données — aucun doublon ajouté.`);
    }
}

seed();