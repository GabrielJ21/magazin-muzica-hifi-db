export class ProdusCatalog {
  constructor(row) {
    this.id_produs = row.id_produs;
    this.cod_sku = row.cod_sku;
    this.denumire_comerciala = row.denumire_comerciala;
    this.tip_produs = row.tip_produs;
    this.descriere = row.descriere;
    this.bucati_disponibile = Number(row.bucati_disponibile);
    this.pret_minim = row.pret_minim !== null ? Number(row.pret_minim) : null;
  }
}

export class ExemplarStoc {
  constructor(row) {
    this.id_exemplar = row.id_exemplar;
    this.cod_bare_unic = row.cod_bare_unic;
    this.este_second_hand = row.este_second_hand;
    this.cantitate_stoc = Number(row.cantitate_stoc);
    this.grad_stare_media = row.grad_stare_media;
    this.grad_stare_coperta = row.grad_stare_coperta;
    this.status_stoc = row.status_stoc;
    this.pret_vanzare = Number(row.pret_vanzare);
    this.locatie_raft = row.locatie_raft;
  }
}