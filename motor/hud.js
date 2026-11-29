"use strict";
/* Ruta Neón · el HUD (dinero, corazones, escudo, estrellas, minimapa, objetivo,
   barra del jefe), los anuncios grandes y los efectos (chispas, textos que
   flotan, sacudidas). */

function flotar(x, y, texto, color) {
	if (!nivel) return;
	nivel.textos.push({ x, y, texto, color: color || "#ffffff", vida: 1.3, max: 1.3 });
	if (nivel.textos.length > 24) nivel.textos.shift();
}
function chispas(x, y, n, colores) {
	if (!nivel) return;
	for (let i = 0; i < n; i++) {
		const a = Math.random() * TAU, v = 80 + Math.random() * 220;
		nivel.fx.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v + 80, vida: 0.4 + Math.random() * 0.4, max: 0.8, color: colores[i % colores.length], tam: 2 + Math.random() * 3 });
	}
	if (nivel.fx.length > 400) nivel.fx.splice(0, nivel.fx.length - 400);
}
function sacudir(f) { cam.sac = Math.max(cam.sac, f); }
function anunciar(titulo, sub, color, dur) {
	J.anuncios.push({ titulo, sub: sub || "", color: color || "#ffffff", t: 0, dur: dur || 2 });
	if (J.anuncios.length > 3) J.anuncios.splice(1, 1);
}

function actualizarEfectos(dt) {
	const N = nivel;
	for (const p of N.fx) { p.vida -= dt; p.vy -= 600 * dt; p.x += p.vx * dt; p.y += p.vy * dt; }
	N.fx = N.fx.filter((p) => p.vida > 0);
	for (const f of N.textos) { f.vida -= dt; }
	N.textos = N.textos.filter((f) => f.vida > 0);
	for (const p of N.fuegos) { p.vida -= dt; p.vy -= 80 * dt; p.vx *= 0.985; p.x += p.vx * dt; p.y += p.vy * dt; }
	N.fuegos = N.fuegos.filter((p) => p.vida > 0);
}
function actualizarAnuncios(dt) {
	const a = J.anuncios[0];
	if (a && (a.t += dt) >= a.dur) J.anuncios.shift();
	if (cam.sac > 0) cam.sac = Math.max(0, cam.sac - dt * 30);
	if (J.destello > 0) J.destello = Math.max(0, J.destello - dt * 2);
}

// ---------- Anuncios grandes (centrados, sobre una franja) ----------
function dibujarAnuncios() {
	const a = J.anuncios[0];
	if (!a) return;
	const entra = clamp(a.t / 0.2, 0, 1), sale = clamp((a.dur - a.t) / 0.3, 0, 1);
	const k = Math.min(entra, sale);
	const y = ALTO_L * 0.3;
	ctx.save();
	ctx.globalAlpha = k;
	ctx.fillStyle = "rgba(8,4,20,0.72)";
	ctx.beginPath();
	ctx.moveTo(0, y - 46);
	ctx.lineTo(ANCHO_L, y - 54);
	ctx.lineTo(ANCHO_L, y + (a.sub ? 40 : 26));
	ctx.lineTo(0, y + (a.sub ? 48 : 34));
	ctx.fill();
	ctx.fillStyle = a.color;
	ctx.fillRect(0, y + (a.sub ? 44 : 30), ANCHO_L * k, 3);
	const tam = Math.min(54, ANCHO_L / Math.max(8, a.titulo.length * 0.75));
	ctx.translate((1 - entra) * -80, 0);
	brillo(a.color, 22);
	escribir(a.titulo, ANCHO_L / 2, y - 6, tam, a.color, "center", FUENTE_T, "900 italic");
	sinBrillo();
	if (a.sub) escribir(a.sub, ANCHO_L / 2, y + 28, 16, "#ffffff", "center", FUENTE, "800");
	ctx.restore();
}

// ---------- HUD ----------
function corazon(x, y, r, lleno, color) {
	ctx.beginPath();
	ctx.moveTo(x, y + r * 0.9);
	ctx.bezierCurveTo(x - r * 1.6, y - r * 0.2, x - r * 0.7, y - r * 1.3, x, y - r * 0.45);
	ctx.bezierCurveTo(x + r * 0.7, y - r * 1.3, x + r * 1.6, y - r * 0.2, x, y + r * 0.9);
	if (lleno) { ctx.fillStyle = color; ctx.fill(); }
	ctx.lineWidth = 1.6;
	ctx.strokeStyle = lleno ? "rgba(0,0,0,0.5)" : "rgba(255,255,255,0.45)";
	ctx.stroke();
}
function estrella(x, y, r, llena, color) {
	ctx.beginPath();
	for (let i = 0; i < 10; i++) {
		const a = -Math.PI / 2 + (i * Math.PI) / 5, rr2 = i % 2 ? r * 0.45 : r;
		const px = x + Math.cos(a) * rr2, py = y + Math.sin(a) * rr2;
		i ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
	}
	ctx.closePath();
	ctx.fillStyle = llena ? color : "rgba(255,255,255,0.12)";
	ctx.fill();
	ctx.strokeStyle = "rgba(0,0,0,0.6)";
	ctx.lineWidth = 1.2;
	ctx.stroke();
}
function textoHud(t, x, y, tam, color, alin) {
	ctx.font = `900 italic ${tam}px ${FUENTE_T}`;
	ctx.textAlign = alin || "left";
	ctx.textBaseline = "middle";
	ctx.lineWidth = Math.max(3, tam * 0.16);
	ctx.lineJoin = "round";
	ctx.strokeStyle = "rgba(6,3,14,0.9)";
	ctx.strokeText(t, x, y);
	ctx.fillStyle = color;
	ctx.fillText(t, x, y);
}

function dibujarHud(t, objetivo) {
	const N = nivel, C = CONFIG.colores, d = N.d;
	// arriba a la izquierda: distrito y objetivo (debajo del botón del mapa)
	const etiqueta = (d.final ? "FINAL" : d.extra ? "EXTRA" : `DISTRITO ${N.indice + 1}`) + "  ·  " + d.nombre.toUpperCase();
	textoHud(etiqueta, 16, 66, 13, d.color || C.rosa);
	if (objetivo && !N.terminado) textoHud("▸ " + objetivo.texto, 16, 88, 15, "#ffffff");
	// arriba a la derecha: dinero, corazones, escudo y estrellas
	const xr = ANCHO_L - 16;
	textoHud(dineroTexto(progreso.dinero), xr, 26, 26, C.dinero, "right");
	const max = vidasMax();
	for (let i = 0; i < max; i++) corazon(xr - 10 - (max - 1 - i) * 24, 58, 9, i < heroe.vidas, C.peligro);
	for (let i = 0; i < heroe.doradas; i++) corazon(xr - 10 - (max + i) * 24, 58, 9, true, C.amarillo);
	const bw = 120, bx = xr - bw, by = 76;
	ctx.fillStyle = "rgba(6,3,14,0.8)";
	rr(ctx, bx - 2, by - 2, bw + 4, 10, 4);
	ctx.fill();
	const carga = heroe.estamina / CB.estamina;
	ctx.fillStyle = heroe.roto > 0 ? alfa(C.peligro, 0.5 + 0.5 * Math.sin(t * 20)) : C.escudo;
	rr(ctx, bx, by, Math.max(2, bw * (heroe.roto > 0 ? 1 - heroe.roto / CB.roto : carga)), 6, 3);
	ctx.fill();
	textoHud(heroe.roto > 0 ? "SIN ESCUDO" : "ESCUDO", bx - 8, by + 3, 10, heroe.roto > 0 ? C.peligro : C.escudo, "right");
	const principales = DISTRITOS.filter((x) => !x.extra && !x.final);
	principales.forEach((x, i) => estrella(xr - 8 - (principales.length - 1 - i) * 19, 102, 7.5, !!progreso.completos[x.id], C.amarillo));
	// casetes del distrito
	if (N.casetes.length) {
		const n = N.casetes.filter((c) => c.tomado).length;
		textoHud(`CASETES ${n}/${N.casetes.length}`, xr, 124, 11, n === N.casetes.length ? C.rosa : "rgba(255,255,255,0.75)", "right");
	}
	// barra del jefe
	const jefe = N.jefe;
	if (jefe && jefe.vivo) {
		const w = Math.min(420, ANCHO_L - 340), x0 = ANCHO_L / 2 - w / 2, y0 = 30;
		textoHud(jefe.def.nombre.toUpperCase(), ANCHO_L / 2, y0 - 12, 15, jefe.def.acento, "center");
		ctx.fillStyle = "rgba(6,3,14,0.85)";
		rr(ctx, x0 - 3, y0 - 3, w + 6, 16, 6);
		ctx.fill();
		ctx.fillStyle = jefe.flash > 0 ? "#ffffff" : jefe.def.acento;
		rr(ctx, x0, y0, Math.max(0, (w * jefe.hp) / jefe.hpMax), 10, 4);
		ctx.fill();
		const fases = jefe.def.fases || 2;
		ctx.fillStyle = "rgba(6,3,14,0.9)";
		for (let i = 1; i < fases; i++) ctx.fillRect(x0 + (w * i) / fases - 1, y0 - 2, 2, 14);
	}
	dibujarInfoArena(t);
	if (!esTactil) dibujarMinimapa(t, objetivo);
	// ayuda de controles al empezar (a la derecha del minimapa)
	if (N.t < 14 && !esTactil) {
		ctx.globalAlpha = clamp(14 - N.t, 0, 1);
		textoHud("← → mover · ↑ saltar · J golpe · K escudo · Shift correr · E hablar", (ANCHO_L + 200) / 2, ALTO_L - 24, ANCHO_L < 900 ? 10 : 12, "rgba(255,255,255,0.85)", "center");
		ctx.globalAlpha = 1;
	}
}

function dibujarInfoArena(t) {
	const A = nivel.arena;
	if (!A || !A.activa) return;
	const C = CONFIG.colores;
	if (A.tipo === "esquiva") {
		const F = A.fases[A.fase];
		if (!F) return;
		const w = 260, x0 = ANCHO_L / 2 - w / 2, y0 = 34;
		textoHud(`FASE ${A.fase + 1}/${A.fases.length}`, ANCHO_L / 2, y0 - 14, 13, C.rosa, "center");
		ctx.fillStyle = "rgba(6,3,14,0.8)";
		rr(ctx, x0 - 2, y0 - 2, w + 4, 12, 5);
		ctx.fill();
		ctx.fillStyle = C.rosa;
		rr(ctx, x0, y0, (w * clamp(A.t / F.duracion, 0, 1)), 8, 4);
		ctx.fill();
	} else {
		const R = A.rondas[A.ronda] || {};
		const piezas = piezasRonda(A);
		const w = Math.min(440, ANCHO_L - 300), x0 = ANCHO_L / 2 - w / 2, y0 = 22;
		ctx.fillStyle = "rgba(6,3,14,0.75)";
		rr(ctx, x0, y0, w, 62, 10);
		ctx.fill();
		textoHud(R.reto || "", ANCHO_L / 2, y0 + 14, 12, "#ffffff", "center");
		const sw = (w - 20) / piezas.length;
		piezas.forEach((p, i) => {
			const ok = A.tengo.includes(p);
			const px = x0 + 10 + i * sw;
			ctx.fillStyle = ok ? alfa(C.turquesa, 0.85) : "rgba(255,255,255,0.08)";
			rr(ctx, px + 3, y0 + 28, sw - 6, 26, 6);
			ctx.fill();
			escribir((ok ? "✓ " : "") + p, px + sw / 2, y0 + 41, 12, ok ? "#062028" : "rgba(255,255,255,0.6)", "center", FUENTE, "900");
		});
		if (A.motivo) {
			const mw = Math.min(420, ANCHO_L - 40), mx = ANCHO_L / 2 - mw / 2, my = y0 + 72;
			ctx.fillStyle = "rgba(40,12,6,0.9)";
			rr(ctx, mx, my, mw, 40, 10);
			ctx.fill();
			ctx.strokeStyle = C.naranja;
			ctx.lineWidth = 2;
			ctx.stroke();
			escribir(`⚠ ${A.motivo.texto}: ${A.motivo.porque}`, ANCHO_L / 2, my + 20, 13, "#ffe0cc", "center", FUENTE, "800");
		}
	}
	void t;
}

function dibujarMinimapa(t, objetivo) {
	const N = nivel, C = CONFIG.colores;
	const w = 168, h = 72, x0 = 14, y0 = ALTO_L - h - 9; // en la franja del suelo: no tapa al personaje
	ctx.save();
	ctx.fillStyle = "rgba(6,3,14,0.72)";
	rr(ctx, x0, y0, w, h, 14);
	ctx.fill();
	ctx.strokeStyle = alfa(C.turquesa, 0.5);
	ctx.lineWidth = 1.5;
	ctx.stroke();
	ctx.beginPath();
	rr(ctx, x0, y0, w, h, 14);
	ctx.clip();
	ctx.strokeStyle = "rgba(255,255,255,0.05)";
	for (let i = 1; i < 6; i++) { ctx.beginPath(); ctx.moveTo(x0 + (i * w) / 6, y0); ctx.lineTo(x0 + (i * w) / 6, y0 + h); ctx.stroke(); }
	let mapa;
	if (N.vertical) {
		const altoT = Math.max(1, N.alto);
		mapa = (x, y) => [x0 + w / 2 + ((x - N.largo / 2) / N.largo) * 60, y0 + h - 10 - (y / altoT) * (h - 20)];
		ctx.strokeStyle = alfa(C.turquesa, 0.6);
		ctx.lineWidth = 3;
		ctx.beginPath();
		ctx.moveTo(x0 + w / 2, y0 + h - 10);
		ctx.lineTo(x0 + w / 2, y0 + 10);
		ctx.stroke();
	} else {
		const ventana = 2600; // el minimapa muestra lo que está cerca, como un GPS
		const cx = heroe.x;
		mapa = (x, y) => [x0 + w / 2 + ((x - cx) / ventana) * w, y0 + h * 0.62 - y * 0.06];
		ctx.strokeStyle = alfa(C.turquesa, 0.6);
		ctx.lineWidth = 3;
		ctx.beginPath();
		const [a] = mapa(0, 0), [b] = mapa(N.largo, 0);
		ctx.moveTo(Math.max(x0, a), y0 + h * 0.62);
		ctx.lineTo(Math.min(x0 + w, b), y0 + h * 0.62);
		ctx.stroke();
		ctx.strokeStyle = alfa(C.peligro, 0.7);
		for (const hh of N.huecos) {
			const [p] = mapa(hh[0], 0), [q] = mapa(hh[1], 0);
			ctx.beginPath(); ctx.moveTo(p, y0 + h * 0.62); ctx.lineTo(q, y0 + h * 0.62); ctx.stroke();
		}
	}
	for (const n of N.npcs) if (!n.hablado && n.auto) { const [x, y] = mapa(n.x, n.y); circulo(ctx, x, y, 3.5, C.amarillo); }
	for (const E of N.encuentros) {
		if (E.hecho || (E.etapa !== undefined && E.etapa > N.etapa)) continue;
		const [x, y] = mapa((E.x0 + E.x1) / 2, E.y);
		circulo(ctx, x, y, 4.5, E.jefe ? C.naranja : C.peligro);
	}
	if (N.salida) { const [x, y] = mapa(N.salida.x, N.salida.y); estrella(x, y, 6, N.salida.lista(), C.dinero); }
	if (objetivo) {
		const [x, y] = mapa(objetivo.x, objetivo.y);
		ctx.strokeStyle = alfa(C.amarillo, 0.6 + 0.4 * Math.sin(t * 5));
		ctx.lineWidth = 2;
		ctx.beginPath(); ctx.arc(clamp(x, x0 + 8, x0 + w - 8), clamp(y, y0 + 8, y0 + h - 8), 7, 0, TAU); ctx.stroke();
	}
	const [hx, hy] = mapa(heroe.x, heroe.y);
	ctx.fillStyle = "#ffffff";
	ctx.beginPath();
	ctx.moveTo(hx + heroe.dir * 7, hy);
	ctx.lineTo(hx - heroe.dir * 5, hy - 5);
	ctx.lineTo(hx - heroe.dir * 5, hy + 5);
	ctx.fill();
	ctx.restore();
	textoHud(CONFIG.ciudad.toUpperCase(), x0 + 10, y0 + 11, 8, "rgba(255,255,255,0.55)");
}
