/**
 * Utility export PDF lato client (AVANZATO).
 * Usa jspdf + jspdf-autotable per generare report scaricabili.
 */
import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

/** Formatta data per header PDF */
function pdfDate(): string {
  return new Date().toLocaleDateString("it-IT", {
    day: "2-digit",
    month: "long",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

/**
 * Genera PDF inventario con tabella prodotti.
 */
export async function exportInventoryPDF(
  products: {
    name: string;
    category: { name: string };
    price: number;
    quantity: number;
    minQuantity: number;
  }[]
) {
  const doc = new jsPDF();

  doc.setFontSize(18);
  doc.text("Report Inventario — Gelateria PCTO", 14, 20);
  doc.setFontSize(10);
  doc.setTextColor(100);
  doc.text(`Generato il ${pdfDate()}`, 14, 28);

  autoTable(doc, {
    startY: 35,
    head: [["Prodotto", "Categoria", "Prezzo", "Quantità", "Soglia Min."]],
    body: products.map((p) => [
      p.name,
      p.category.name,
      `€ ${p.price.toFixed(2)}`,
      String(p.quantity),
      String(p.minQuantity),
    ]),
    styles: { fontSize: 9 },
    headStyles: { fillColor: [192, 38, 211] },
    alternateRowStyles: { fillColor: [250, 245, 255] },
  });

  doc.save("inventario-gelateria.pdf");
}

/**
 * Genera PDF storico vendite.
 */
export async function exportSalesPDF(
  sales: {
    id: string;
    total: number;
    paymentMethod: string;
    cashier: { name: string };
    createdAt: string;
    items: { product: { name: string }; quantity: number }[];
  }[]
) {
  const doc = new jsPDF();

  doc.setFontSize(18);
  doc.text("Report Vendite — Gelateria PCTO", 14, 20);
  doc.setFontSize(10);
  doc.setTextColor(100);
  doc.text(`Generato il ${pdfDate()}`, 14, 28);

  const methodLabels: Record<string, string> = {
    CASH: "Contanti",
    CARD: "Carta",
  };

  autoTable(doc, {
    startY: 35,
    head: [["Data", "Cassiere", "Totale", "Pagamento", "Articoli"]],
    body: sales.map((s) => [
      new Date(s.createdAt).toLocaleString("it-IT"),
      s.cashier.name,
      `€ ${s.total.toFixed(2)}`,
      methodLabels[s.paymentMethod] || s.paymentMethod,
      s.items.map((i) => `${i.product.name} x${i.quantity}`).join(", "),
    ]),
    styles: { fontSize: 8 },
    headStyles: { fillColor: [192, 38, 211] },
    alternateRowStyles: { fillColor: [250, 245, 255] },
  });

  doc.save("vendite-gelateria.pdf");
}
