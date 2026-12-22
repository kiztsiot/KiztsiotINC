/* =============================================
   EGOLOCKE 5 — CONTENIDO DE LAS RULETAS (solo Kanto)

   · Hay 10 ruletas por nivel, una por gimnasio (GYMS: Inicio, 1° a 8° y Rojo).
   · Hay 3 niveles (menos beneficios / equilibrada / más beneficios).
   · La ruleta Wipe es una sola y no se divide por nivel ni por gimnasio.

   Por ahora los 3 niveles usan el mismo contenido (el de Egolocke 4).
   Para darle contenido propio a un nivel, cambia "gyms: BASE" por un
   objeto con las claves 1 a 10 (una lista de opciones por gimnasio).
   ============================================= */

// Los 10 gimnasios con ruleta propia (el id es la clave en LEVELS[n].gyms)
const GYMS = [
  { id: 1, label: "Inicio", short: "Inicio" },
  { id: 2, label: "1° — Roca", short: "1°" },
  { id: 3, label: "2° — Agua", short: "2°" },
  { id: 4, label: "3° — Eléctrico", short: "3°" },
  { id: 5, label: "4° — Planta", short: "4°" },
  { id: 6, label: "5° — Veneno", short: "5°" },
  { id: 7, label: "6° — Psíquico", short: "6°" },
  { id: 8, label: "7° — Fuego", short: "7°" },
  { id: 9, label: "8° — Tierra", short: "8°" },
  { id: 10, label: "Rojo", short: "Rojo" },
];

// Wipe: ruleta única
const WIPE_GYM = { id: 11, label: "Wipe", short: "Wipe" };
const WIPE = {
  options: ["Tira de nuevo.", "PERDISTE", "Recuperas todas las vidas, pero empiezas de nuevo", "Obtienes 5 vidas extras", "Recuperas todas las vidas"],
  palette: [["#60603f","#959461"],["#6d6c47","#a2a171"],["#585739","#8c8b5c"],["#77764e","#aead83"],["#666543","#9d9b68"],["#6e6e48","#a8a77a"],["#5b5a3c","#908f5e"],["#74734c","#aaa97e"]],
};

// Colores de los segmentos [oscuro, claro] por gimnasio
const PALETTES = {
  1: [["#5b4045","#7a555c"],["#2d6b44","#3e8f5d"],["#1b3a6b","#254f94"],["#6b2020","#8f3535"],["#3d5c2b","#527a3a"],["#5c3d6b","#7a529a"],["#1e5868","#297a8f"]],
  2: [["#847328","#c1a83b"],["#93802d","#c8b14c"],["#796a25","#b49d37"],["#9e8a30","#ccb758"],["#8c7a2b","#c6ad42"],["#97832e","#cab351"],["#817027","#b8a038"],["#a69032","#ceb95e"]],
  3: [["#1652e1","#789cf2"],["#2962ea","#97b3f5"],["#154bcf","#628bef"],["#3c70ec","#adc3f7"],["#1d59e9","#87a7f3"],["#3067ea","#a0b9f6"],["#1650db","#6890f0"],["#4979ed","#b6caf8"]],
  4: [["#cea607","#f8d33e"],["#e5b908","#f9da5b"],["#bd9806","#f8cf2a"],["#f6c708","#fade6f"],["#dab007","#f9d74d"],["#ebbd08","#fadc64"],["#c8a207","#f8d030"],["#f7c913","#fae078"]],
  5: [["#539930","#80cb5b"],["#5daa36","#91d270"],["#4c8d2c","#75c74c"],["#63b73a","#9cd77f"],["#58a233","#88cf65"],["#5faf37","#96d476"],["#51952f","#78c850"],["#68c03c","#a1d985"]],
  6: [["#732e73","#a843a8"],["#803380","#b74bb7"],["#6a2a6a","#9d3f9d"],["#8a378a","#bb56bb"],["#7a317a","#b046b0"],["#833483","#b950b9"],["#702d70","#a040a0"],["#903a90","#bd5bbd"]],
  7: [["#e80a4c","#f96893"],["#f5185a","#fa88aa"],["#d50946","#f85283"],["#f62b68","#fb9fbb"],["#f50b51","#f9789f"],["#f61e5f","#fa92b1"],["#e2094a","#f85888"],["#f73871","#fba9c1"]],
  8: [["#c1590e","#f1883d"],["#d76310","#f39958"],["#b1510d","#f07d2b"],["#e76a11","#f4a46b"],["#cc5e0f","#f2904b"],["#dc6510","#f49e60"],["#bc560e","#f08030"],["#ee7015","#f5a973"]],
  9: [["#c49a28","#e3c676"],["#d5a932","#e8d191"],["#b48e25","#dfbe63"],["#d8b042","#ecd9a4"],["#cfa32a","#e6cb83"],["#d6ac37","#ead499"],["#be9627","#e0c068"],["#dab54d","#eedcac"]],
  10: [["#7a0000","#b00000"],["#5a0000","#8a0000"],["#4a0000","#7a0000"],["#600000","#9a0000"],["#500000","#800000"],["#6a0000","#a00000"],["#3e0000","#6e0000"]],
};

// Opciones de la ruleta de cada gimnasio (contenido base)
const BASE = {
  1: ["2 vidas adicionales", "Una vida más.", "Tira de nuevo.", "Tira de nuevo.", "No puedes usar objetos."],
  2: ["Se termina la ruleta.", "Solo puedes usar 4 pokemones", "No puedes usar pokémones doble tipo.", "Tira de nuevo.", "Tira de nuevo."],
  3: ["Se termina la ruleta.", "Solo puedes usar 4 pokemones", "No puedes usar pokémones doble tipo.", "Tira de nuevo.", "Tira de nuevo."],
  4: ["Se termina la ruleta.", "Tira de nuevo.", "Una vida más.", "Ningún pokemon muere.", "Solo puedes usar pokémons con 2 niveles menos del líder.", "Tira de nuevo."],
  5: ["Se termina la ruleta.", "Tira de nuevo.", "Una vida más.", "Ningún pokemon muere.", "Solo puedes usar pokémons con 2 niveles menos del líder.", "Solo puedes usar pokémons de una sola región.", "Tira de nuevo."],
  6: ["Se termina la ruleta.", "No puedes usar MO.", "No puedes usar pokémons con buenas estadísticas", "2 vidas más.", "1 vida más.", "Tira de nuevo.", "Tira de nuevo."],
  7: ["Se termina la ruleta.", "No puedes usar MO.", "No puedes usar pokémons con buenas estadísticas", "2 vidas más.", "1 vida más.", "Tira de nuevo.", "Tira de nuevo."],
  8: ["Se termina la ruleta.", "Solo puedes usar ataques físicos.", "Solo puedes usar ataques especiales.", "Tira de nuevo.", "Tira de nuevo."],
  9: ["Se termina la ruleta.", "Solo puedes usar ataques físicos.", "Solo puedes usar ataques especiales.", "Tira de nuevo.", "Tira de nuevo."],
  10: ["Usa 3 pokémons en las batallas.", "Se termina la ruleta.", "Tienes vidas 3 extra..", "Tira de nuevo.", "Tira de nuevo.", "Cambia todo el equipo."],
};

const LEVELS = {
  1: { name: 'Menos beneficios', gyms: BASE },
  2: { name: 'Equilibrada',      gyms: BASE },
  3: { name: 'Más beneficios',   gyms: BASE },
};
