"use strict";
/* Ruta Neón · arma cada nivel a partir de su distrito (distritos.js).
   Coordenadas del mundo: x hacia la derecha, y hacia ARRIBA, el suelo en y = 0. */

let nivel = null;

// Ropa para la gente que no trae colores propios en distritos.js
const ROPAS = [
	{ camisa: "#ffd166", pantalon: "#2d3a6b", piel: "#c98b62", pelo: "#20142b", peinado: "corto" },
	{ camisa: "#21d4c9", pantalon: "#3b2452", piel: "#8d5a3b", pelo: "#120c10", peinado: "largo" },
	{ camisa: "#ff8a3d", pantalon: "#1f2c4a", piel: "#e6b48e", pelo: "#6b3a1f", peinado: "gorra" },
	{ camisa: "#b98cff", pantalon: "#2a2238", piel: "#a8714f", pelo: "#0f0b14", peinado: "rizos" },
	{ camisa: "#7dff8a", pantalon: "#263046", piel: "#d9a07a", pelo: "#3a2418", peinado: "corto", lentes: true },
	{ camisa: "#ff5ec8", pantalon: "#1b2a3a", piel: "#7a4a30", pelo: "#1a1010", peinado: "largo" },
	{ camisa: "#f4f4f4", pantalon: "#3a2f5b", piel: "#c48a66", pelo: "#d8b25a", peinado: "corto", chaqueta: "#2b6cff" },
];
const ropa = (i, extra) => Object.assign({}, ROPAS[((i % ROPAS.length) + ROPAS.length) % ROPAS.length], extra || {});
const PIELES = ["#c98b62", "#8d5a3b", "#e6b48e", "#a8714f", "#7a4a30", "#d9a07a"];

function nivelVacio(d, indice) {
	return {
		d, indice, tipo: d.tipo,
		largo: 3000, minX: 30, maxX: 2970, vertical: false, alto: 0,
		huecos: [], plataformas: [], cajas: [], npcs: [], peligros: [], bandas: [],
		casetes: [], estaciones: [], altos: [], fachadas: [], banderas: [], sacos: [],
		encuentros: [], enemigos: [], barreras: [], proyectiles: [], ondas: [],
		inicio: { x: 110, y: 0 }, control: { x: 110, y: 0 }, salida: null, arena: null,
		zonas: [], etapa: 0, luz: 1, t: 0, terminado: false, final: 0, pelea: null,
		fx: [], textos: [], tareas: [], fuegos: [],
	};
}

function construirNivel(d, indice) {
	const N = nivelVacio(d, indice);
	const armar = { calle: armarCalle, bulevar: armarZonas, puerto: armarZonas, torre: armarTorre, azotea: armarAzotea, playa: armarPlaya, club: armarClub, final: armarFinal }[d.tipo];
	if (!armar) throw new Error("Tipo de distrito desconocido: " + d.tipo);
	armar(N, d);
	repartirCasetes(N, d);
	prepararPeleas(N); // combate.js: la primera oleada de cada pelea ya espera en su tramo
	N.control = { x: N.inicio.x, y: N.inicio.y };
	N.maxXOriginal = N.maxX;
	return N;
}

function agregarNpc(N, x, y, datos, tipo, i) {
	N.npcs.push({
		x, y, tipo,
		rol: datos.rol || "Contacto",
		dialogo: datos.dialogo && datos.dialogo.length ? datos.dialogo : ["¡Hola!"],
		colores: ropa(i, datos.colores),
		hablado: false,
		auto: tipo !== "gente", // la gente del club no habla sola: se le habla con E
		clave: `${N.d.id}:${tipo}:${i}`,
	});
}

// Una pelea: al entrar a su tramo se cierra el paso (a los dos lados) hasta vencer
// a todos. Puede tener varias oleadas, un jefe y una barrera que se levanta al final.
function agregarEncuentro(N, o) {
	const E = {
		x0: o.x0, x1: o.x1, y: o.y || 0,
		nombre: o.nombre || "", tipo: o.tipo || "pelea",
		bloquea: o.bloquea !== false, etapa: o.etapa,
		oleadas: (o.oleadas || [o.pelea && o.pelea.length ? o.pelea : ["maton"]]).map((l) => l.slice()),
		oleada: 0, jefe: o.jefe || null,
		atacantes: o.atacantes || CONFIG.combate.atacantes,
		activo: false, hecho: false, enemigos: [], barrera: null,
		alOleada: o.alOleada || null, alHecho: o.alHecho || null,
	};
	if (o.barrera) {
		E.barrera = { x: o.barrera, y: E.y, estilo: o.estiloBarrera || "reten", abierta: false, giro: 0 };
		N.barreras.push(E.barrera);
	}
	N.encuentros.push(E);
	return E;
}

// ---------- 1 · Calle: el muelle (de apagado a neón) y el túnel con su jefe ----------
function armarCalle(N, d) {
	const neones = [CONFIG.colores.rosa, CONFIG.colores.turquesa, CONFIG.colores.amarillo, CONFIG.colores.violeta];
	N.luz = 0;
	let x = 420;
	(d.contactos || []).forEach((c, i) => {
		N.cajas.push({ x, w: 44, h: 42, estilo: "valla" });
		const px = x + 470;
		N.fachadas.push({ x: px - 340, w: 540, alto: 430, letrero: c.letrero || "", color: neones[i % neones.length], encendida: false });
		N.plataformas.push({ x: px - 275, y: 100, w: 120, estilo: "balcon" });
		N.plataformas.push({ x: px - 95, y: 195, w: 200, estilo: "balcon" });
		agregarNpc(N, px + 30, 195, c, "contacto", i);
		N.altos.push({ x: px - 40, y: 195 + 195 });
		x = px + 430;
	});
	N.finCalle = x + 80;
	N.tunel = x + 320; // aquí empieza el túnel
	let t = N.tunel + 360;
	(d.rivales || []).forEach((r, i) => {
		const ancho = 140 + (i % 2) * 30;
		N.huecos.push([t, t + ancho]);
		if (i % 2 === 0) {
			N.plataformas.push({ x: t + ancho / 2 - 45, y: 130, w: 90, estilo: "viga" });
			N.altos.push({ x: t + ancho / 2, y: 130 + 190 });
		}
		t += ancho + 140;
		agregarEncuentro(N, { x0: t, x1: t + 600, nombre: r.rol, pelea: r.pelea, atacantes: r.atacantes });
		t += 600 + 140;
	});
	N.huecos.push([t, t + 170]);
	t += 170 + 160;
	if (d.jefe) {
		agregarEncuentro(N, { x0: t, x1: t + 860, nombre: d.jefe.rol || "Jefe", oleadas: [["jefe"]], jefe: d.jefe, atacantes: 1 });
		t += 860 + 120;
	}
	N.salida = { x: t + 80, y: 0, texto: "SALIDA", lista: () => N.encuentros.every((E) => E.hecho) };
	N.largo = t + 340;
	N.maxX = t + 260;
}

// ---------- 2 y 3 · Tramos: bulevar (patinadores y tablas) y puerto (grúa y bandas) ----------
function armarZonas(N, d) {
	const puerto = d.tipo === "puerto";
	const tonos = ["#d94f70", "#2f9bd6", "#e8a33d", "#4bb37a", "#8a5ad6"];
	let x = 260;
	(d.zonas || []).forEach((z, k) => {
		const x0 = x;
		N.zonas.push({ x0, x1: x0 + 1600, titulo: z.titulo || `Tramo ${k + 1}`, n: k + 1 });
		agregarNpc(N, x0 + 180, 0, z.guia || {}, "guia", k);
		const ox = x0 + 500;
		let alto;
		if (!puerto) {
			if (k % 2 === 0) {
				N.peligros.push({ tipo: "patinador", x: ox, x0: ox - 170, x1: ox + 170, vel: 150 + k * 18, dir: 1, colores: ropa(k + 2, { peinado: "gorra" }) });
			} else {
				N.huecos.push([ox - 130, ox + 130]);
				N.plataformas.push({ x: ox - 125, y: 0, w: 90, estilo: "tabla", mov: { desde: ox - 125, hasta: ox + 35, vel: 1.25, t: 0 } });
			}
			N.plataformas.push({ x: x0 + 730, y: 105, w: 120, estilo: "toldo", color: tonos[k % 5] });
			N.plataformas.push({ x: x0 + 860, y: 205, w: 110, estilo: "toldo", color: tonos[(k + 2) % 5] });
			alto = 205;
		} else {
			if (k % 2 === 0) N.peligros.push({ tipo: "grua", x: ox, w: 120, t: k * 0.6, alto: 200, color: tonos[k % 5] });
			else N.bandas.push({ x0: ox - 210, x1: ox + 210, vel: k === 3 ? -190 : 170 });
			N.cajas.push({ x: x0 + 720, w: 120, h: 70, estilo: "contenedor", color: tonos[(k + 1) % 5] });
			N.plataformas.push({ x: x0 + 860, y: 160, w: 120, estilo: "rack", color: tonos[(k + 3) % 5] });
			alto = 160;
		}
		N.altos.push({ x: x0 + 915, y: alto + 190 });
		const r = z.reten || {};
		agregarEncuentro(N, { x0: x0 + 1010, x1: x0 + 1580, nombre: r.nombre, pelea: r.pelea, atacantes: r.atacantes, barrera: x0 + 1560, estiloBarrera: puerto ? "aduana" : "reten" });
		x = x0 + 1600;
	});
	N.finalX = x + 150;
	N.salida = { x: x + 380, y: 0, texto: "META", lista: () => N.encuentros.every((E) => E.hecho) };
	N.largo = x + 640;
	N.maxX = x + 560;
}

// ---------- 4 · Torre: subir por andamios con el paquete (vertical) ----------
const ALTO_ETAPA = 660;
function armarTorre(N, d) {
	N.vertical = true;
	N.largo = 900;
	N.minX = 40;
	N.maxX = 860;
	N.etapa = -1; // los andamios aparecen al tomar el paquete
	agregarNpc(N, 260, 0, d.guia || {}, "guia", 0);
	N.estaciones.push({
		tipo: "paquete", x: 640, y: 0, rango: 40, auto: true, hecho: false, objetivo: "Toma el paquete",
		pendiente() { return !this.hecho; },
		usar() { tomarPaquete(this); },
	});
	const etapas = d.etapas || [];
	etapas.forEach((e, s) => {
		const B = s * ALTO_ETAPA;
		const xs = s % 2 === 0 ? [620, 420, 640, 400, 620] : [280, 480, 260, 500, 280];
		xs.forEach((cx, j) => N.plataformas.push({ x: cx - 75, y: B + 110 * (j + 1), w: 150, estilo: "andamio", etapa: s }));
		N.plataformas.push({ x: 300, y: B + ALTO_ETAPA, w: 300, estilo: "cubierta", etapa: s });
		const lx = s % 2 === 0 ? 210 : 690;
		N.plataformas.push({ x: lx - 40, y: B + 500, w: 80, estilo: "lateral", etapa: s });
		N.altos.push({ x: lx, y: B + 500 + 180, etapa: s });
		N.banderas.push({ x: 450, y: B + ALTO_ETAPA, etapa: s, izada: 0 });
		agregarEncuentro(N, { x0: 300, x1: 600, y: B + ALTO_ETAPA, bloquea: false, etapa: s, tipo: "bandera", nombre: `Bandera ${s + 1}`, pelea: e.pelea, atacantes: e.atacantes, alHecho: () => izarBandera(s) });
		if (s >= 1) N.peligros.push({ tipo: "gaviota", y: B + 285, x: 100, x0: 70, x1: 830, vel: 140 + 40 * s, dir: 1, etapa: s });
		if (s >= 2) N.peligros.push({ tipo: "gaviota", y: B + 505, x: 700, x0: 70, x1: 830, vel: 170 + 30 * s, dir: -1, etapa: s });
	});
	const n = etapas.length;
	const yh = n * ALTO_ETAPA + 110;
	N.plataformas.push({ x: 200, y: yh, w: 500, estilo: "helipuerto", etapa: n });
	N.estaciones.push({
		tipo: "entrega", x: 450, y: yh, rango: 120, auto: true, hecho: false, objetivo: "Entrega el paquete en el helipuerto", despegue: 0,
		pendiente() { return !this.hecho && N.etapa >= n; },
		usar() { if (heroe.paquete) entregarPaquete(this); },
	});
	N.alto = yh + 320;
}

// ---------- 5 · Azotea: esquivar y después defender el taller ----------
function armarAzotea(N, d) {
	agregarNpc(N, 300, 0, d.guia || {}, "guia", 1);
	N.cajas.push({ x: 470, w: 90, h: 60, estilo: "aire" });
	N.plataformas.push({ x: 590, y: 150, w: 110, estilo: "tanque" });
	N.altos.push({ x: 645, y: 150 + 190 });
	const a0 = 820;
	N.arena = {
		tipo: "esquiva", x0: a0, ancho: 900, objetivo: "Cruza la azotea sin que te alcancen",
		fases: (d.esquiva && d.esquiva.fases) || [{ duracion: 15, cada: 1.2, reflectores: 0, texto: "¡ESQUIVA!" }],
		fase: -1, t: 0, reloj: 0, activa: false, hecha: false, objetos: [], focos: [],
	};
	const ax = a0 + 900 + 140;
	N.cajas.push({ x: ax, w: 90, h: 60, estilo: "aire" });
	N.plataformas.push({ x: ax + 140, y: 160, w: 100, estilo: "tanque" });
	N.altos.push({ x: ax + 190, y: 160 + 190 });
	N.cajas.push({ x: ax + 300, w: 70, h: 110, estilo: "aire" });
	N.altos.push({ x: ax + 335, y: 110 + 190 });
	const tx = ax + 900;
	const partes = (d.taller && d.taller.partes) || [];
	const taller = { tipo: "taller", x: tx, y: 0, partes, hechas: 0, listo: false, objetivo: "", pendiente() { return false; } };
	N.estaciones.push(taller);
	agregarEncuentro(N, {
		x0: tx - 480, x1: tx + 230, nombre: "El taller", tipo: "taller",
		oleadas: partes.length ? partes.map((p) => p.pelea || ["maton"]) : [["maton"]],
		atacantes: 2,
		alOleada: (k) => armarParte(taller, k),
		alHecho: () => autoListo(taller),
	});
	N.largo = tx + 760;
	N.maxX = tx + 260;
}

// ---------- 6 · Playa: el dron de las piezas y los tres vehículos tomados ----------
function armarPlaya(N, d) {
	agregarNpc(N, 300, 0, d.guia || {}, "guia", 4);
	N.plataformas.push({ x: 500, y: 125, w: 120, estilo: "salvavidas" });
	N.altos.push({ x: 560, y: 125 + 190 });
	const a0 = 780;
	N.arena = {
		tipo: "dron", x0: a0, ancho: 900, objetivo: "Atrapa las piezas que suelta el dron",
		rondas: d.rondas || [], piezas: d.piezas || ["Mapa", "Llave", "Radio", "Gasolina"],
		ronda: 0, activa: false, hecha: false, cartas: [], tengo: [], reloj: 0, pausa: 0, motivo: null, dron: { x: a0 + 450, meta: a0 + 450 },
	};
	let x = a0 + 900 + 160;
	N.plataformas.push({ x, y: 110, w: 280, estilo: "muelle" });
	N.altos.push({ x: x + 140, y: 110 + 190 });
	N.plataformas.push({ x: x + 330, y: 200, w: 70, estilo: "poste" });
	N.altos.push({ x: x + 365, y: 200 + 180 });
	x += 560;
	const vehiculos = d.vehiculos || [];
	vehiculos.forEach((v, i) => {
		const vx = x + 300 + i * 680;
		const V = { tipo: "vehiculo", modelo: v.modelo, nombre: v.nombre || v.modelo, x: vx, y: 0, listo: false, brillo: 0, objetivo: "", pendiente() { return false; } };
		N.estaciones.push(V);
		agregarEncuentro(N, { x0: vx - 330, x1: vx + 230, nombre: V.nombre, pelea: v.pelea, atacantes: v.atacantes, alHecho: () => vehiculoListo(V) });
	});
	x += 300 + vehiculos.length * 680;
	N.finalX = x;
	N.largo = x + 420;
	N.maxX = x + 200;
}

// ---------- Extra · Club de playa ----------
function armarClub(N, d) {
	N.estaciones.push({
		tipo: "barra", x: 560, y: 0, rango: 90, usado: false, objetivo: "", datos: d.barra || {},
		pendiente() { return false; },
		usar() { beberBatido(this); },
	});
	N.plataformas.push({ x: 470, y: 160, w: 180, estilo: "letrero" });
	N.altos.push({ x: 560, y: 160 + 180 });
	N.sacos.push({ x: 860, giro: 0, vel: 0, combo: 0, comboT: 0, mejor: 0 });
	const pos = [1120, 1330, 1960, 2200];
	(d.gente || []).forEach((g, i) => agregarNpc(N, pos[i % pos.length] + Math.floor(i / pos.length) * 90, 0, g, "gente", i + 1));
	N.estaciones.push({
		tipo: "dj", x: 1640, y: 0, rango: 120, objetivo: "",
		pendiente() { return false; },
		usar() { bailar(); },
	});
	N.plataformas.push({ x: 1540, y: 125, w: 200, estilo: "cabina" });
	N.altos.push({ x: 1640, y: 125 + 190 });
	N.salida = { x: 2480, y: 0, texto: "SALIDA", lista: () => true };
	N.largo = 2720;
	N.maxX = 2620;
}

// ---------- Desafío final: oleadas y el último jefe ----------
function armarFinal(N, d) {
	agregarNpc(N, 320, 0, d.guia || {}, "guia", 0);
	const x0 = 640;
	const oleadas = (d.oleadas || []).map((l) => l.slice());
	if (d.jefe) oleadas.push(["jefe"]);
	agregarEncuentro(N, {
		x0, x1: x0 + 900, nombre: (d.jefe && d.jefe.rol) || "Jefe", tipo: "final",
		oleadas: oleadas.length ? oleadas : [["maton"]], jefe: d.jefe || null, atacantes: 2,
		alHecho: () => finalVencido(),
	});
	N.largo = x0 + 1200;
	N.maxX = x0 + 880;
}

// ---------- Casetes escondidos (en los puntos altos de cada nivel) ----------
function repartirCasetes(N, d) {
	const n = Math.min(d.casetes || 0, N.altos.length);
	const encontrados = progreso.casetes[d.id] || [];
	for (let i = 0; i < n; i++) {
		const a = N.altos[Math.floor(((i + 0.5) * N.altos.length) / n)];
		N.casetes.push({ x: a.x, y: a.y, i, etapa: a.etapa, tomado: encontrados.includes(i) });
	}
}
