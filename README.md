# 🍦 Gelateria Gestionale — PCTO

Web app full-stack per la gestione di un'attività commerciale (gelateria/negozio).
Progetto scolastico PCTO — traccia **"Gestione Attività Commerciale"**.

## Stack Tecnologico

| Layer | Tecnologia | Motivazione |
|-------|-----------|-------------|
| **Frontend** | Next.js 14 + React 18 + TypeScript | Full-stack in un unico progetto, App Router, SSR |
| **Styling** | Tailwind CSS + next-themes | Design moderno, dark/light mode nativo |
| **Backend** | Next.js API Routes | Zero configurazione server separato |
| **Database** | SQLite + Prisma ORM | Leggero, zero setup, ideale per prototipi |
| **Grafici** | Recharts | Grafici React nativi, responsive |
| **Export PDF** | jsPDF + jspdf-autotable | Generazione PDF lato client |
| **Icone** | Lucide React | Set iconografico coerente e leggero |

## Funzionalità

### Core (Proof of Concept)
- **POS / Cassa**: griglia prodotti per categoria, carrello laterale, totale in tempo reale, pagamento simulato (Contanti/Carta)
- **Inventario CRUD**: aggiungi, modifica, elimina prodotti (nome, categoria, prezzo, quantità)
- **Scarico Magazzino**: decremento automatico stock al completamento vendita

### Avanzate (Espansioni)
- **Soglie Riordino**: alert visivi quando quantità ≤ soglia minima
- **Dashboard BI**: grafici vendite giornaliere, top prodotti, picchi orari, breakdown pagamenti
- **Export Dati**: download CSV/PDF di inventario e vendite
- **RBAC**: login simulato con ruoli Cassiere (solo POS) e Manager (accesso completo)

## Avvio Rapido

```bash
# 1. Installa dipendenze
npm install

# 2. Crea database e popola dati demo
npm run db:setup

# 3. Avvia in development
npm run dev
```

Apri [http://localhost:3000](http://localhost:3000)

### Credenziali Demo

| Ruolo | Username | Password | Accesso |
|-------|----------|----------|---------|
| Cassiere | `cassiere` | `cassiere123` | Solo POS |
| Manager | `manager` | `manager123` | POS + Inventario + Analytics |

## Struttura Progetto

```
gelateria-gestionale/
├── prisma/
│   ├── schema.prisma      # Schema database (User, Product, Sale, etc.)
│   └── seed.ts            # Dati demo (prodotti, vendite, utenti)
├── src/
│   ├── app/
│   │   ├── (dashboard)/   # Pagine autenticate (POS, Inventario, Analytics)
│   │   ├── login/         # Pagina login RBAC
│   │   └── api/           # API Routes (auth, products, sales, analytics, export)
│   ├── components/
│   │   ├── ui/            # Design system (Button, Card, Modal, etc.)
│   │   ├── layout/        # Sidebar, ThemeToggle, ThemeProvider
│   │   └── pos/           # ProductGrid, CartPanel
│   ├── lib/               # Prisma client, auth, utils, export PDF
│   └── types/             # TypeScript interfaces condivise
├── package.json
├── tailwind.config.ts
└── .env                   # DATABASE_URL, AUTH_SECRET
```

## Script Disponibili

| Comando | Descrizione |
|---------|-------------|
| `npm run dev` | Avvia server development |
| `npm run build` | Build produzione |
| `npm run db:setup` | Crea DB + seed dati demo |
| `npm run db:seed` | Ripopola solo i dati demo |
| `npm run db:push` | Sincronizza schema Prisma → SQLite |

## Note PCTO

- I pagamenti sono **simulati**: nessuna transazione reale avviene
- Le password sono in chiaro nel DB per semplicità didattica
- In produzione: bcrypt, JWT/NextAuth, PostgreSQL
