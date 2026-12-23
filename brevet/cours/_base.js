// Aides d'écriture pour les cours + registre des matières.
// Une leçon rédigée : {id,t,min,but,fig?,c:[[titre,html]],ex:[énoncé,[étapes]],piege,cartes:[[recto,verso]],quiz:[[question,[BONNE réponse, fausses...],explication]]}
// La bonne réponse est toujours écrite en premier : l'application mélange l'ordre à l'affichage.
// Un chapitre pas encore rédigé : {id,t} seulement.
const MATIERES = [];
const F = (a, b) => `<span class="fr"><span>${a}</span><span>${b}</span></span>`;
const R = x => `√<span class="rac">${x}</span>`;
