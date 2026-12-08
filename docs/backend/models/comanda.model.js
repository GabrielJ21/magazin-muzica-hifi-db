const METODE_PLATA_VALIDE = ['CARD', 'RAMBURS', 'TRANSFER'];

export class ComandaSumar {
  constructor(row) {
    this.id_comanda = row.id_comanda;
    this.client = row.client;
    this.data_comenzii = row.data_comenzii;
    this.status_comanda = row.status_comanda;
    this.metoda_plata = row.metoda_plata;
    this.total_articole = Number(row.total_articole);
    this.total_comanda_ron = Number(row.total_comanda_ron);
    this.marja_profit_ron = Number(row.marja_profit_ron);
  }
}

export function valideazaComandaNoua(body) {
  const { id_utilizator, metoda_plata, adresa_livrare, articole } = body || {};

  if (!Number.isInteger(Number(id_utilizator)) || Number(id_utilizator) <= 0) {
    return 'id_utilizator trebuie să fie un număr întreg pozitiv.';
  }

  const metoda = typeof metoda_plata === 'string' ? metoda_plata.toUpperCase() : '';
  if (!METODE_PLATA_VALIDE.includes(metoda)) {
    return `metoda_plata invalidă. Valori permise: ${METODE_PLATA_VALIDE.join(', ')}.`;
  }

  if (!adresa_livrare || typeof adresa_livrare !== 'string' || adresa_livrare.trim().length < 5) {
    return 'adresa_livrare este obligatorie (minim 5 caractere).';
  }

  if (!Array.isArray(articole) || articole.length === 0) {
    return 'Comanda trebuie să conțină cel puțin un articol.';
  }

  const vazute = new Set();
  for (const item of articole) {
    const idEx = Number(item.id_exemplar);
    const cant = Number(item.cantitate_comandata);

    if (!Number.isInteger(idEx) || idEx <= 0) {
      return 'Fiecare articol trebuie să aibă un id_exemplar întreg pozitiv.';
    }
    if (!Number.isInteger(cant) || cant <= 0) {
      return 'cantitate_comandata trebuie să fie un număr întreg pozitiv.';
    }
    if (vazute.has(idEx)) {
      return `Exemplarul ${idEx} apare de mai multe ori în aceeași comandă.`;
    }
    vazute.add(idEx);
  }

  return null;
}