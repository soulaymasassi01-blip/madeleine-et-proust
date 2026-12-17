/** Libellés partagés, sans dépendance : importables par les composants publics sans alourdir la page. */
export const TONS = ["cacao", "drape", "pistache", "caramel", "vanille", "framboise", "rose", "noisette", "praline", "mousse", "amande", "orange", "ivoire", "brun"] as const;
export const STATUTS = { draft: "Brouillon", published: "Publié", archived: "Archivé" } as const;
export const VERIFS = { verified: "Vérifié", to_verify: "À vérifier" } as const;
export const DISPOS = {
  available: "Disponible",
  preorder: "En précommande",
  ask: "Disponibilité à confirmer",
  off_season: "Hors saison",
  unavailable: "Indisponible",
} as const;
export const FORMATS = { individual: "Individuel", share: "À partager", log: "Bûche", plate: "À l’assiette", jar: "En pot" } as const;
export const DROITS = { granted: "Autorisé", requested: "Autorisation demandée", unknown: "À clarifier", placeholder: "Visuel provisoire" } as const;
export const THEMES = { creation: "Nouvelle création", collection: "Collection", actualite: "Actualité", portrait: "Portrait", collaboration: "Collaboration", evenement: "Événement" } as const;
export const FONCTIONS = {
  selection: "Ma sélection gourmande", reservation: "Demandes de réservation", events: "Événements et pièces montées",
  journal: "Journal de la maison", instagram: "Galerie Instagram", glovo: "Lien Glovo", whatsapp: "Bouton WhatsApp",
} as const;
export const REQUETES = { contact: "Contact", disponibilite: "Disponibilité", reservation: "Réservation", selection: "Sélection gourmande", personnalisation: "Personnalisation", evenement: "Événement" } as const;
export const SUIVIS = { new: "Nouveau", in_progress: "En cours", contacted: "Contacté", done: "Traité", archived: "Archivé" } as const;
