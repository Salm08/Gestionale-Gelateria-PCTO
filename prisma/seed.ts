/**
 * Script di seed: popola il database con dati demo per il prototipo PCTO.
 * Esegui con: npm run db:seed
 */
import { PrismaClient } from "@prisma/client";

const prisma = new PrismaClient();

async function main() {
  console.log("🍦 Seeding database gelateria...");

  const buildDemoImage = (label: string, background: string, foreground = "#ffffff") => {
    const svg = `
      <svg xmlns="http://www.w3.org/2000/svg" width="512" height="512" viewBox="0 0 512 512">
        <defs>
          <linearGradient id="g" x1="0" x2="1" y1="0" y2="1">
            <stop offset="0%" stop-color="${background}"/>
            <stop offset="100%" stop-color="#111827"/>
          </linearGradient>
        </defs>
        <rect width="512" height="512" rx="48" fill="url(#g)"/>
        <circle cx="392" cy="128" r="64" fill="rgba(255,255,255,0.14)"/>
        <circle cx="120" cy="376" r="88" fill="rgba(255,255,255,0.08)"/>
        <text x="50%" y="50%" dominant-baseline="middle" text-anchor="middle" font-family="Arial, Helvetica, sans-serif" font-size="42" font-weight="700" fill="${foreground}">
          ${label}
        </text>
      </svg>
    `.trim();

    return `data:image/svg+xml;charset=UTF-8,${encodeURIComponent(svg)}`;
  };

  // Pulizia dati esistenti (ordine rispetta le foreign key)
  await prisma.saleItem.deleteMany();
  await prisma.sale.deleteMany();
  await prisma.activityLog.deleteMany();
  await prisma.product.deleteMany();
  await prisma.category.deleteMany();
  await prisma.user.deleteMany();

  // --- UTENTI (login simulato RBAC) ---
  const users = await Promise.all([
    prisma.user.create({
      data: {
        username: "cassiere",
        password: "cassiere123",
        name: "Marco Rossi",
        role: "CASHIER",
      },
    }),
    prisma.user.create({
      data: {
        username: "manager",
        password: "manager123",
        name: "Laura Bianchi",
        role: "MANAGER",
      },
    }),
  ]);
  console.log(`✓ Creati ${users.length} utenti (cassiere / manager)`);

  // --- CATEGORIE ---
  const categories = await Promise.all([
    prisma.category.create({ data: { name: "Gelati", color: "#f472b6" } }),
    prisma.category.create({ data: { name: "Bevande", color: "#60a5fa" } }),
    prisma.category.create({ data: { name: "Dolci", color: "#fbbf24" } }),
    prisma.category.create({ data: { name: "Semifreddi", color: "#a78bfa" } }),
  ]);
  const [gelati, bevande, dolci, semifreddi] = categories;

  // --- PRODOTTI ---
  const products = [
    // Gelati — alcuni sotto soglia per testare gli alert
    { name: "Coppetta 2 Gusti", price: 3.5, quantity: 50, minQuantity: 10, categoryId: gelati.id, imageUrl: buildDemoImage("2G", "#f472b6") },
    { name: "Coppetta 3 Gusti", price: 4.0, quantity: 45, minQuantity: 10, categoryId: gelati.id, imageUrl: buildDemoImage("3G", "#ec4899") },
    { name: "Cono Piccolo", price: 2.5, quantity: 3, minQuantity: 15, categoryId: gelati.id, description: "⚠️ Sotto soglia riordino", expiresAt: new Date(Date.now() + 12 * 60 * 60 * 1000), inventoryDate: new Date(Date.now() - 24 * 60 * 60 * 1000), imageUrl: buildDemoImage("CP", "#fb7185") },
    { name: "Cono Grande", price: 3.0, quantity: 2, minQuantity: 12, categoryId: gelati.id, expiresAt: new Date(Date.now() + 18 * 60 * 60 * 1000), inventoryDate: new Date(Date.now() - 24 * 60 * 60 * 1000), imageUrl: buildDemoImage("CG", "#f59e0b") },
    { name: "Gusto Pistacchio (100g)", price: 5.5, quantity: 20, minQuantity: 8, categoryId: gelati.id, imageUrl: buildDemoImage("PI", "#22c55e") },
    { name: "Gusto Stracciatella (100g)", price: 4.5, quantity: 25, minQuantity: 8, categoryId: gelati.id, imageUrl: buildDemoImage("ST", "#60a5fa") },
    { name: "Gusto Cioccolato (100g)", price: 4.5, quantity: 4, minQuantity: 10, categoryId: gelati.id, imageUrl: buildDemoImage("CI", "#8b5cf6") },
    // Bevande
    { name: "Acqua Naturale", price: 1.0, quantity: 100, minQuantity: 20, categoryId: bevande.id, imageUrl: buildDemoImage("AN", "#38bdf8") },
    { name: "Acqua Frizzante", price: 1.2, quantity: 80, minQuantity: 20, categoryId: bevande.id, imageUrl: buildDemoImage("AF", "#0ea5e9") },
    { name: "Caffè Espresso", price: 1.5, quantity: 60, minQuantity: 15, categoryId: bevande.id, imageUrl: buildDemoImage("CE", "#a16207") },
    { name: "Cappuccino", price: 2.0, quantity: 40, minQuantity: 10, categoryId: bevande.id, imageUrl: buildDemoImage("CA", "#d97706") },
    { name: "Granita Limone", price: 2.5, quantity: 30, minQuantity: 8, categoryId: bevande.id, imageUrl: buildDemoImage("GL", "#fde047") },
    // Dolci
    { name: "Cornetto Vuoto", price: 1.2, quantity: 35, minQuantity: 10, categoryId: dolci.id, imageUrl: buildDemoImage("CV", "#f59e0b") },
    { name: "Cornetto Crema", price: 1.5, quantity: 30, minQuantity: 10, categoryId: dolci.id, imageUrl: buildDemoImage("CC", "#f97316") },
    { name: "Tiramisù", price: 4.0, quantity: 15, minQuantity: 5, categoryId: dolci.id, imageUrl: buildDemoImage("TI", "#92400e") },
    // Semifreddi
    { name: "Torta Gelato M", price: 18.0, quantity: 8, minQuantity: 3, categoryId: semifreddi.id, imageUrl: buildDemoImage("TM", "#a78bfa") },
    { name: "Torta Gelato L", price: 28.0, quantity: 5, minQuantity: 2, categoryId: semifreddi.id, imageUrl: buildDemoImage("TL", "#8b5cf6") },
    { name: "Profiteroles", price: 5.0, quantity: 12, minQuantity: 4, categoryId: semifreddi.id, imageUrl: buildDemoImage("PR", "#7c3aed") },
  ];

  await prisma.product.createMany({
    data: products.map((product) => ({
      ...product,
      basePrice: product.price,
      wasteZeroDiscountPercent: 0,
      wasteZeroDiscountActive: false,
    })),
  });
  console.log(`✓ Creati ${products.length} prodotti`);

  // --- VENDITE DEMO (per grafici BI) ---
  const cashier = users[0];
  const allProducts = await prisma.product.findMany();

  // Genera vendite negli ultimi 7 giorni con pattern orario realistico
  const now = new Date();
  for (let dayOffset = 6; dayOffset >= 0; dayOffset--) {
    const salesCount = 8 + Math.floor(Math.random() * 12); // 8-19 vendite/giorno

    for (let s = 0; s < salesCount; s++) {
      const saleDate = new Date(now);
      saleDate.setDate(saleDate.getDate() - dayOffset);
      // Picchi: 11-13 e 17-20
      const peakHours = [11, 12, 13, 17, 18, 19, 20];
      const hour = peakHours[Math.floor(Math.random() * peakHours.length)];
      saleDate.setHours(hour, Math.floor(Math.random() * 60), 0, 0);

      const itemCount = 1 + Math.floor(Math.random() * 4);
      const selectedProducts = [...allProducts]
        .sort(() => Math.random() - 0.5)
        .slice(0, itemCount);

      let total = 0;
      const items = selectedProducts.map((p) => {
        const qty = 1 + Math.floor(Math.random() * 2);
        total += p.price * qty;
        return { productId: p.id, quantity: qty, unitPrice: p.price };
      });

      await prisma.sale.create({
        data: {
          total: Math.round(total * 100) / 100,
          paymentMethod: Math.random() > 0.4 ? "CARD" : "CASH",
          cashierId: cashier.id,
          createdAt: saleDate,
          items: { create: items },
        },
      });
    }
  }
  console.log("✓ Vendite demo generate (ultimi 7 giorni)");

  console.log("\n🎉 Seed completato!");
  console.log("   Login cassiere: cassiere / cassiere123");
  console.log("   Login manager:  manager  / manager123");
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
