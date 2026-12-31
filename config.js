/* Réglages du site */
window.CONFIG = {
  /* Adresse de votre tableau de suivi (voir suivi-whatsapp/google-sheets.gs).
     Tant qu'elle est vide, les numéros ne sont PAS transmis : ils attendent sur l'appareil du fidèle. */
  adresseSuivi: "https://script.google.com/macros/s/AKfycbyZtb4jkFDEEqGLfWhPPkBNA96laX0VH3S7j8b_YqoUqwi4tqni-q-CR0pGZuOXZ3ms/exec",

  /* true : le numéro devient obligatoire pour tirer un verset */
  numeroObligatoire: false,

  /* Pays proposé quand celui de l'appareil n'est pas reconnu */
  indicatifParDefaut: "225",
};
