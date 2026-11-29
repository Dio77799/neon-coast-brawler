"use strict";
/* Ruta Neón · el personaje y la física: caminar, correr, saltar, plataformas,
   huecos y golpes recibidos; y lo que se mueve: plataformas, peligros, bandas y
   las dos zonas especiales (esquivar en la azotea y el dron de la playa).
   El golpe y el escudo del personaje están en combate.js. */

const heroe = {
	x: 0, y: 0, vx: 0, vy: 0, dir: 1, enSuelo: true, agachado: false,
	coyote: 0, buffer: 0, invul: 0, golpe: 0, paso: 0,
	vidas: 3, doradas: 0, sobre: null, paquete: false, oculto: false, turbo: 0, baile: false,
	// combate
	escudo: false, escudoT: 9, estamina: 100, recargaT: 0, roto: 0, atk: null, combo: 0, comboT: 0, cd: 0,
};
const MEDIO_H = 15; // medio ancho del personaje
const ALTO_H = 90; // alto parado
const ALTO_AG = 56; // alto agachado

const vidasMax = () => Math.min(CONFIG.vidasMaximas, CONFIG.vidasBase + (progreso.vidasExtra || 0));
const altoHeroe = () => (heroe.agachado ? ALTO_AG : ALTO_H);
const impulsoSalto = () => CONFIG.salto * (progreso.facil ? 1.18 : 1) * (heroe.turbo > 0 ? 1.14 : 1);

function colocarHeroe(x, y) {
	Object.assign(heroe, { x, y, vx: 0, vy: 0, enSuelo: true, sobre: null, golpe: 0, agachado: false, atk: null, escudo: false, roto: 0, estamina: CONFIG.combate.estamina });
}

function enHueco(x) {
	for (const h of nivel.huecos) if (x > h[0] + 6 && x < h[1] - 6) return true;
	return false;
}
const plataformaVisible = (p) => p.etapa === undefined || p.etapa <= nivel.etapa;

// La superficie más alta entre y0 (antes) y y1 (después) bajo los pies
function pisoBajo(x, y0, y1) {
	let top = -Infinity, sobre = null;
	if (!enHueco(x) && y0 >= -0.5 && y1 <= 0) top = 0;
	for (const p of nivel.plataformas) {
		if (!plataformaVisible(p) || x < p.x - 8 || x > p.x + p.w + 8) continue;
		if (p.y <= y0 + 0.5 && p.y >= y1 && p.y > top) { top = p.y; sobre = p; }
	}
	for (const c of nivel.cajas) {
		if (x < c.x - 10 || x > c.x + c.w + 10) continue;
		if (c.h <= y0 + 0.5 && c.h >= y1 && c.h > top) { top = c.h; sobre = c; }
	}
	return top === -Infinity ? null : { y: top, sobre };
}

// Lo que no se puede atravesar caminando: cajas y barreras cerradas
function muros() {
	const m = [];
	for (const c of nivel.cajas) m.push([c.x, c.x + c.w, 0, c.h]);
	for (const b of nivel.barreras) if (!b.abierta) m.push([b.x - 22, b.x + 22, b.y - 10, b.y + 420]);
	return m;
}
function moverX(x0, x1, y) {
	const alto = altoHeroe();
	for (const [a, b, c, d] of muros()) {
		if (y >= d - 1 || y + alto <= c) continue;
		if (x1 > x0 && x0 + MEDIO_H <= a + 0.5 && x1 + MEDIO_H > a) x1 = a - MEDIO_H;
		if (x1 < x0 && x0 - MEDIO_H >= b - 0.5 && x1 - MEDIO_H < b) x1 = b + MEDIO_H;
	}
	return x1;
}
function bandaEn(x, y) {
	if (y > 0.5) return 0;
	for (const b of nivel.bandas) if (x > b.x0 && x < b.x1) return b.vel;
	return 0;
}
// ¿El personaje toca este rectángulo?
function choca(a, b, c, d) {
	const h = altoHeroe();
	return !heroe.oculto && heroe.x + MEDIO_H > a && heroe.x - MEDIO_H < b && heroe.y + h > c && heroe.y < d;
}

function actualizarHeroe(dt) {
	const libre = J.modo === "jugar" && !heroe.oculto;
	let dir = 0;
	if (libre) {
		if (teclas.izq) dir--;
		if (teclas.der) dir++;
	}
	if (dir) heroe.baile = false;
	heroe.agachado = libre && !!teclas.agachar && heroe.enSuelo && !heroe.atk;
	let tope = heroe.agachado ? CONFIG.velocidad * 0.4 : teclas.correr ? CONFIG.velocidadCorriendo : CONFIG.velocidad;
	if (heroe.escudo) tope *= 0.35;
	if (heroe.atk) tope *= 0.3;
	if (heroe.roto > 0) tope *= 0.5;
	if (heroe.golpe > 0) heroe.golpe -= dt;
	else heroe.vx = lerp(heroe.vx, dir * tope, 1 - Math.exp(-dt * (heroe.enSuelo ? 16 : 7)));
	if (dir && !heroe.atk) heroe.dir = dir;

	// Salto con margen: vale un instante después de salir del borde (coyote)
	// y si lo presionas justo antes de aterrizar (buffer)
	if (libre && tomar("saltar")) heroe.buffer = 0.14;
	heroe.buffer -= dt;
	heroe.coyote = heroe.enSuelo ? 0.1 : heroe.coyote - dt;
	if (heroe.buffer > 0 && heroe.coyote > 0) {
		heroe.vy = impulsoSalto();
		heroe.enSuelo = false;
		heroe.coyote = heroe.buffer = 0;
		heroe.sobre = null;
		heroe.baile = false;
		Sonido.efecto("salto");
	}
	let g = CONFIG.gravedad;
	if (heroe.vy > 0 && !teclas.saltar) g *= 1.9; // soltar el salto lo corta
	else if (heroe.vy < 0) g *= 1.15;
	heroe.vy = Math.max(heroe.vy - g * dt, -1500);

	// Lo que te lleva: una plataforma que se mueve o una banda
	if (heroe.sobre && heroe.sobre.dx) heroe.x += heroe.sobre.dx;
	const banda = heroe.enSuelo ? bandaEn(heroe.x, heroe.y) : 0;
	heroe.x = clamp(moverX(heroe.x, heroe.x + (heroe.vx + banda) * dt, heroe.y), nivel.minX, nivel.maxX);

	const y0 = heroe.y, y1 = heroe.y + heroe.vy * dt;
	const piso = heroe.vy <= 0 ? pisoBajo(heroe.x, y0, y1) : null;
	heroe.enSuelo = !!piso;
	heroe.sobre = piso ? piso.sobre : null;
	if (piso) { heroe.y = piso.y; heroe.vy = 0; }
	else heroe.y = y1;

	if (heroe.enSuelo && Math.abs(heroe.vx) > 20) heroe.paso += (dt * Math.abs(heroe.vx)) / 34;
	if (heroe.invul > 0) heroe.invul -= dt;
	if (heroe.turbo > 0) heroe.turbo -= dt;
	if (heroe.y < -320) caerEnHueco();
}

// Caer en un hueco no quita corazones: vuelves justo antes
function caerEnHueco() {
	const h = nivel.huecos.find((h) => heroe.x > h[0] - 30 && heroe.x < h[1] + 30) || [heroe.x, heroe.x];
	colocarHeroe(h[0] - 55, 0);
	heroe.invul = 1;
	Sonido.efecto("caida");
	J.destello = 0.5;
	flotar(heroe.x, 130, "¡De vuelta!", "#ffffff");
}

// Un golpe que sí entra: quita corazones, empuja y deja un momento invulnerable
function golpear(desdeX, dano, empuje) {
	if (heroe.invul > 0 || !nivel || nivel.terminado || J.modo !== "jugar") return false;
	heroe.invul = 1.2;
	heroe.golpe = 0.3;
	heroe.atk = null;
	heroe.vx = (heroe.x < desdeX ? -1 : 1) * (empuje || 360);
	heroe.vy = Math.max(heroe.vy, 380);
	heroe.enSuelo = false;
	heroe.sobre = null;
	Sonido.efecto("golpe");
	sacudir(7);
	chispas(heroe.x, heroe.y + 55, 10, ["#ffffff", CONFIG.colores.peligro]);
	quitarVida(dano || 1);
	return true;
}
// Quita corazones (primero los dorados). Devuelve true si te quedaste sin energía.
function quitarVida(dano) {
	if (progreso.facil) { flotar(heroe.x, heroe.y + 130, "Modo fácil: sin daño", "#ffffff"); return false; }
	for (let i = 0; i < (dano || 1); i++) {
		if (heroe.doradas > 0) heroe.doradas--;
		else heroe.vidas--;
	}
	if (heroe.vidas <= 0) { heroe.vidas = 0; sinEnergia(); return true; }
	return false;
}

// ---------- Lo que se mueve ----------
function actualizarPlataformas(dt) {
	for (const p of nivel.plataformas) {
		if (p.aparece !== undefined && p.aparece < 1) p.aparece = Math.min(1, p.aparece + dt * 2.2);
		if (!p.mov) continue;
		p.mov.t += dt;
		const nx = lerp(p.mov.desde, p.mov.hasta, (Math.sin(p.mov.t * p.mov.vel - Math.PI / 2) + 1) / 2);
		p.dx = nx - p.x;
		p.x = nx;
	}
}

function actualizarPeligros(dt) {
	for (const z of nivel.peligros) {
		if (z.etapa !== undefined && z.etapa > nivel.etapa) continue;
		if (z.tipo === "patinador" || z.tipo === "gaviota") {
			z.x += z.dir * z.vel * dt;
			if (z.x > z.x1) { z.x = z.x1; z.dir = -1; }
			if (z.x < z.x0) { z.x = z.x0; z.dir = 1; }
			if (z.tipo === "patinador" && choca(z.x - 16, z.x + 16, 0, 76)) golpear(z.x);
			if (z.tipo === "gaviota" && choca(z.x - 20, z.x + 20, z.y, z.y + 26)) golpear(z.x);
		} else if (z.tipo === "grua") {
			// arriba 1.5 s · tiembla 0.55 · baja 0.22 · abajo 0.6 · sube 0.5
			z.t += dt;
			const f = z.t % 3.37;
			const antes = z.alto;
			if (f < 2.05) z.alto = 200;
			else if (f < 2.27) z.alto = 200 * (1 - (f - 2.05) / 0.22);
			else if (f < 2.87) z.alto = 0;
			else z.alto = 200 * ((f - 2.87) / 0.5);
			z.tiembla = f >= 1.5 && f < 2.05;
			if (antes > 0 && z.alto === 0 && Math.abs(z.x - heroe.x) < ANCHO_L) { Sonido.efecto("golpeSeco"); sacudir(3); }
			if (z.alto < ALTO_H + 6 && choca(z.x - z.w / 2, z.x + z.w / 2, z.alto, z.alto + 80)) golpear(z.x);
		}
	}
}

// ---------- Zonas especiales (la cámara se queda quieta mientras duran) ----------
function actualizarArena(dt) {
	const A = nivel.arena;
	if (!A || A.hecha) return;
	if (!A.activa) {
		if (J.modo === "jugar" && heroe.x > A.x0 + 70) iniciarArena(A);
		return;
	}
	if (J.modo !== "jugar") return;
	if (A.tipo === "esquiva") actualizarEsquiva(A, dt);
	else actualizarDron(A, dt);
}

function iniciarArena(A) {
	A.activa = true;
	A.ancho = Math.min(900, ANCHO_L - 40);
	nivel.minX = A.x0 + 25;
	nivel.maxX = A.x0 + A.ancho - 25;
	nivel.control = { x: A.x0 + 90, y: 0 };
	if (A.tipo === "esquiva") {
		A.fase = 0; A.t = 0; A.reloj = 1.4; A.objetos = []; A.focos = [];
		anunciar(A.fases[0].texto || "¡ESQUIVA!", "Salta (↑) lo que rueda · Agáchate (↓) o cúbrete (K) con lo que vuela", CONFIG.colores.rosa, 2.8);
	} else {
		A.ronda = 0;
		iniciarRonda(A);
	}
}
function reiniciarArena(A) {
	if (A.tipo === "esquiva") { A.fase = 0; A.t = 0; A.reloj = 1.4; A.objetos = []; A.focos = []; }
	else { A.cartas = []; A.tengo = []; A.reloj = 1.4; A.motivo = null; A.pausa = 0; }
	colocarHeroe(A.x0 + 90, 0);
}
function terminarArena(A) {
	A.hecha = true;
	A.activa = false;
	nivel.minX = 30;
	nivel.maxX = nivel.maxXOriginal;
	nivel.control = { x: A.x0 + A.ancho + 60, y: 0 };
	ganarDinero(CONFIG.premios.distrito / 5, heroe.x, heroe.y + 150);
	Sonido.efecto("victoria");
	anunciar(A.tipo === "esquiva" ? "¡ZONA LIMPIA!" : "¡PLANES LISTOS!", CONFIG.textos.sigue, CONFIG.colores.dinero, 2.4);
}

function actualizarEsquiva(A, dt) {
	const F = A.fases[A.fase];
	const facil = progreso.facil;
	A.t += dt;
	A.reloj -= dt;
	const x1 = A.x0 + A.ancho;
	if (A.reloj <= 0 && A.t < F.duracion - 1.6) {
		A.reloj = (F.cada || 1.2) * (0.7 + Math.random() * 0.6) * (facil ? 1.3 : 1);
		const arriba = Math.random() < 0.45;
		A.objetos.push({ x: x1 + 30, y: arriba ? 66 : 0, w: arriba ? 46 : 40, h: arriba ? 28 : 40, arriba, vel: (330 + Math.random() * 110 + A.fase * 30) * (facil ? 0.8 : 1), giro: 0 });
	}
	for (const o of A.objetos) {
		o.x -= o.vel * dt;
		o.giro += (dt * o.vel) / 20;
		if (o.toco || !choca(o.x - o.w / 2, o.x + o.w / 2, o.y, o.y + o.h)) continue;
		o.toco = true;
		// lo que vuela se puede parar con el escudo (de frente); lo que rueda, no
		if (o.arriba && intentarBloqueo(o.x, 20)) { o.roto = true; chispas(o.x, o.y + 14, 12, [CONFIG.colores.escudo, "#ffffff"]); }
		else golpear(o.x + 60);
	}
	A.objetos = A.objetos.filter((o) => o.x > A.x0 - 80 && !o.roto);
	while (A.focos.length < (F.reflectores || 0)) A.focos.push({ fase: A.focos.length * Math.PI + 0.6, vel: 0.55 + A.focos.length * 0.22, r: 64, x: A.x0 });
	for (const f of A.focos) {
		f.fase += dt * f.vel * (facil ? 0.75 : 1);
		f.x = A.x0 + A.ancho / 2 + Math.sin(f.fase) * (A.ancho / 2 - 90);
		if (Math.abs(heroe.x - f.x) < f.r - 12 && heroe.y < 50) golpear(f.x);
	}
	if (A.t >= F.duracion) {
		A.fase++;
		A.t = 0;
		A.reloj = 1.4;
		A.focos = [];
		if (A.fase >= A.fases.length) terminarArena(A);
		else anunciar(A.fases[A.fase].texto || "¡SIGUE!", A.fases[A.fase].reflectores ? "Que el reflector no te alcance" : "", CONFIG.colores.turquesa, 2.4);
	}
}

const ALTO_DRON = 330; // a qué altura vuela el dron de la playa
const piezasRonda = (A) => ((A.rondas[A.ronda] || {}).piezas || A.piezas);
function iniciarRonda(A) {
	const R = A.rondas[A.ronda] || {};
	A.tengo = [];
	A.cartas = [];
	A.reloj = 1.6;
	A.motivo = null;
	A.pausa = 0;
	anunciar(`RONDA ${A.ronda + 1} DE ${A.rondas.length}`, R.reto || "", CONFIG.colores.turquesa, 2.6);
}
function actualizarDron(A, dt) {
	if (!A.rondas.length) { terminarArena(A); return; }
	if (A.motivo) { A.motivo.t -= dt; if (A.motivo.t <= 0) A.motivo = null; }
	if (A.pausa > 0) {
		A.pausa -= dt;
		if (A.pausa <= 0) {
			A.ronda++;
			if (A.ronda >= A.rondas.length) terminarArena(A);
			else iniciarRonda(A);
		}
		return;
	}
	const R = A.rondas[A.ronda];
	const piezas = piezasRonda(A);
	const k = Math.min(A.ronda, 2);
	const facil = progreso.facil;
	const D = A.dron;
	if (Math.abs(D.x - D.meta) < 6) D.meta = A.x0 + 90 + Math.random() * (A.ancho - 180);
	D.x += Math.sign(D.meta - D.x) * Math.min(Math.abs(D.meta - D.x), 380 * dt);
	A.reloj -= dt;
	if (A.reloj <= 0 && A.cartas.filter((c) => !c.enPiso).length < 4) {
		A.reloj = [2.3, 2.0, 1.75][k] * (facil ? 1.3 : 1);
		const faltan = piezas.filter((p) => !A.tengo.includes(p));
		const libres = faltan.filter((p) => !A.cartas.some((c) => c.texto === p));
		const trampas = R.trampas || [];
		if (trampas.length && Math.random() < [0.3, 0.38, 0.45][k]) {
			const tr = trampas[Math.floor(Math.random() * trampas.length)];
			A.cartas.push({ x: D.x, y: ALTO_DRON - 30, texto: tr.texto, porque: tr.porque, trampa: true, enPiso: false, vida: 0.6 });
		} else if (faltan.length) {
			const de = libres.length ? libres : faltan;
			A.cartas.push({ x: D.x, y: ALTO_DRON - 30, texto: de[Math.floor(Math.random() * de.length)], trampa: false, enPiso: false, vida: 2.6 });
		}
	}
	const caida = [95, 110, 125][k] * (facil ? 0.75 : 1);
	for (const c of A.cartas) {
		if (!c.enPiso) {
			c.y -= caida * dt;
			if (c.y <= 0) { c.y = 0; c.enPiso = true; }
		} else if ((c.vida -= dt) <= 0) c.fuera = true;
		if (c.fuera || !choca(c.x - 46, c.x + 46, c.y, c.y + 48)) continue;
		c.fuera = true;
		if (c.trampa) {
			A.motivo = { texto: c.texto, porque: c.porque || "Eso no sirve.", t: 4 };
			golpear(c.x);
		} else if (!A.tengo.includes(c.texto)) {
			A.tengo.push(c.texto);
			Sonido.efecto("pieza");
			chispas(c.x, c.y + 30, 14, [CONFIG.colores.turquesa, "#ffffff"]);
			ganarDinero(CONFIG.premios.pieza, c.x, c.y + 70);
			if (A.tengo.length >= piezas.length) {
				A.cartas = [];
				A.pausa = 2.2;
				Sonido.efecto("acierto");
				anunciar(R.resultado || "¡Plan listo!", "", CONFIG.colores.dinero, 2);
				return;
			}
		}
	}
	A.cartas = A.cartas.filter((c) => !c.fuera);
}
