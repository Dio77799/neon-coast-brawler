"use strict";
/* Ruta Neón · el dibujo de los niveles: fondos de cada distrito, suelo,
   plataformas, personas, enemigos y efectos. Todo con <canvas>: sin imágenes. */

const FUENTE_T = '"Arial Black","Segoe UI Black","Helvetica Neue",Impact,sans-serif';
const FUENTE = '"Segoe UI",system-ui,-apple-system,Roboto,Arial,sans-serif';

const sx = (x) => x - cam.x;
const sy = (y) => SUELO_P - (y - cam.y);

// ---------- Formas ----------
function rr(k, x, y, w, h, r) {
	r = Math.max(0, Math.min(r, w / 2, h / 2));
	k.beginPath();
	k.moveTo(x + r, y);
	k.arcTo(x + w, y, x + w, y + h, r);
	k.arcTo(x + w, y + h, x, y + h, r);
	k.arcTo(x, y + h, x, y, r);
	k.arcTo(x, y, x + w, y, r);
	k.closePath();
}
function circulo(k, x, y, r, c) {
	k.fillStyle = c;
	k.beginPath();
	k.arc(x, y, Math.max(0.1, r), 0, TAU);
	k.fill();
}
function degradado(y0, y1, paradas, k) {
	const g = (k || ctx).createLinearGradient(0, y0, 0, y1);
	for (const [p, c] of paradas) g.addColorStop(p, c);
	return g;
}
function escribir(t, x, y, tam, color, alin, fuente, peso) {
	ctx.font = `${peso || "900"} ${tam}px ${fuente || FUENTE_T}`;
	ctx.textAlign = alin || "center";
	ctx.textBaseline = "middle";
	ctx.fillStyle = color;
	ctx.fillText(t, x, y);
}
function brillo(color, desenfoque) {
	ctx.shadowColor = color;
	ctx.shadowBlur = desenfoque * escala;
}
const sinBrillo = () => { ctx.shadowBlur = 0; };
const hash = (a, b, c) => (((a * 73856093) ^ (b * 19349663) ^ (c * 83492791)) >>> 0) % 1000;

// ---------- Recursos que se dibujan una vez (sol neón) ----------
const cacheLienzos = new Map();
function lienzoCache(clave, w, h, pintar) {
	let c = cacheLienzos.get(clave);
	if (!c) {
		c = document.createElement("canvas");
		c.width = w;
		c.height = h;
		pintar(c.getContext("2d"), w, h);
		cacheLienzos.set(clave, c);
	}
	return c;
}
function solNeon(x, y, r, arriba, abajo, rayas) {
	const halo = ctx.createRadialGradient(x, y, r * 0.6, x, y, r * 2.6);
	halo.addColorStop(0, alfa(arriba, 0.45));
	halo.addColorStop(1, alfa(arriba, 0));
	ctx.fillStyle = halo;
	ctx.fillRect(x - r * 2.6, y - r * 2.6, r * 5.2, r * 5.2);
	const img = lienzoCache(`sol:${arriba}:${abajo}:${rayas}`, 400, 400, (k, w, h) => {
		k.fillStyle = degradado(0, h, [[0, arriba], [1, abajo]], k);
		k.beginPath();
		k.arc(w / 2, h / 2, w / 2, 0, TAU);
		k.fill();
		if (rayas) {
			k.globalCompositeOperation = "destination-out";
			for (let i = 0; i < 7; i++) {
				const yy = h * 0.52 + i * h * 0.068;
				k.fillRect(0, yy, w, 3 + i * 2.6);
			}
		}
	});
	ctx.drawImage(img, x - r, y - r, r * 2, r * 2);
}

// ---------- Capas de fondo ----------
const capas = new Map();
function capaEdificios(semilla, anchoMin, anchoMax, altoMin, altoMax, tile) {
	const clave = `${semilla}:${anchoMin}:${altoMax}`;
	if (capas.has(clave)) return capas.get(clave);
	const r = azar(semilla);
	const lista = [];
	let x = 0;
	while (x < tile) {
		const w = anchoMin + r() * (anchoMax - anchoMin);
		lista.push({ x, w, h: altoMin + r() * (altoMax - altoMin), antena: r() < 0.22, s: Math.floor(r() * 9999), techo: r() < 0.3 });
		x += w + 2 + r() * 12;
	}
	const capa = { lista, tile: x };
	capas.set(clave, capa);
	return capa;
}
function dibujarEdificios(capa, factor, base, color, ventanas, prob, t) {
	const off = (((cam.x * factor) % capa.tile) + capa.tile) % capa.tile;
	for (let k = 0; k * capa.tile - off < ANCHO_L; k++) {
		for (const b of capa.lista) {
			const x = b.x + k * capa.tile - off;
			if (x > ANCHO_L || x + b.w < 0) continue;
			ctx.fillStyle = color;
			ctx.fillRect(x, base - b.h, b.w, b.h + 600);
			if (b.techo) ctx.fillRect(x + b.w * 0.3, base - b.h - 8, b.w * 0.4, 8);
			if (b.antena) {
				ctx.fillRect(x + b.w / 2 - 1, base - b.h - 26, 2, 26);
				if (Math.sin((t || 0) * 3 + b.s) > 0.2) circulo(ctx, x + b.w / 2, base - b.h - 27, 2.2, "#ff4d4d");
			}
			if (!ventanas) continue;
			const cols = Math.floor((b.w - 6) / 9), filas = Math.floor((b.h - 12) / 13);
			for (let i = 0; i < cols; i++) {
				for (let j = 0; j < filas; j++) {
					const hsh = hash(b.s, i, j);
					if (hsh > prob * 1000) continue;
					ctx.fillStyle = ventanas[hsh % ventanas.length];
					ctx.fillRect(x + 5 + i * 9, base - b.h + 8 + j * 13, 4, 6);
				}
			}
		}
	}
}
function palmera(k, x, base, alto, inclin, color, t) {
	const topX = x + inclin * alto * 0.32, topY = base - alto;
	k.strokeStyle = color;
	k.lineCap = "round";
	k.lineWidth = Math.max(2, alto * 0.055);
	k.beginPath();
	k.moveTo(x, base);
	k.quadraticCurveTo(x + inclin * alto * 0.02, base - alto * 0.55, topX, topY);
	k.stroke();
	k.fillStyle = color;
	const n = 8, L = alto * 0.42;
	for (let i = 0; i < n; i++) {
		const a = -Math.PI + ((i + 0.5) * Math.PI) / n + Math.sin(t * 1.3 + i + x * 0.01) * 0.05;
		const dx = Math.cos(a) * L, dy = Math.sin(a) * L * 0.5;
		const px = topX + dx, py = topY + dy + L * 0.42;
		const cx = topX + dx * 0.55, cy = topY + dy * 0.9 - L * 0.12;
		k.beginPath();
		k.moveTo(topX, topY);
		k.quadraticCurveTo(cx, cy - L * 0.07, px, py);
		k.quadraticCurveTo(cx, cy + L * 0.1, topX, topY);
		k.fill();
	}
	circulo(k, topX, topY + 2, alto * 0.035, color);
}
function filaPalmeras(semilla, factor, base, color, separacion, altoMin, altoMax, t) {
	const r = azar(semilla);
	const datos = [];
	for (let i = 0; i < 12; i++) datos.push([r() * separacion * 0.5, altoMin + r() * (altoMax - altoMin), r() * 0.8 - 0.4]);
	const tile = separacion * 12;
	const off = (((cam.x * factor) % tile) + tile) % tile;
	for (let k = 0; k * tile - off < ANCHO_L + 200; k++) {
		datos.forEach(([d, h, inc], i) => {
			const x = i * separacion + d + k * tile - off;
			if (x > -120 && x < ANCHO_L + 120) palmera(ctx, x, base, h, inc, color, t);
		});
	}
}
function estrellas(semilla, n, alto, opacidad, t) {
	if (opacidad <= 0) return;
	const r = azar(semilla);
	for (let i = 0; i < n; i++) {
		const x = r() * ANCHO_L, y = r() * alto, tw = 0.5 + 0.5 * Math.sin(t * (1 + r() * 2) + i);
		ctx.fillStyle = `rgba(255,255,255,${opacidad * (0.3 + tw * 0.7)})`;
		ctx.fillRect(x, y, 1.6, 1.6);
	}
}
function luna(x, y, r) {
	const h = ctx.createRadialGradient(x, y, r * 0.8, x, y, r * 4);
	h.addColorStop(0, "rgba(255,240,220,0.35)");
	h.addColorStop(1, "rgba(255,240,220,0)");
	ctx.fillStyle = h;
	ctx.fillRect(x - r * 4, y - r * 4, r * 8, r * 8);
	circulo(ctx, x, y, r, "#fff3dc");
	circulo(ctx, x - r * 0.3, y - r * 0.2, r * 0.18, "#eadcc2");
	circulo(ctx, x + r * 0.25, y + r * 0.3, r * 0.12, "#eadcc2");
}
function mar(y0, y1, arriba, abajo, reflejoX, reflejoColor, t) {
	ctx.fillStyle = degradado(y0, y1, [[0, arriba], [1, abajo]]);
	ctx.fillRect(0, y0, ANCHO_L, y1 - y0);
	if (reflejoX === null) return;
	for (let i = 0; i < 14; i++) {
		const yy = y0 + 4 + i * ((y1 - y0 - 6) / 14);
		const w = (70 - i * 3) * (0.7 + 0.3 * Math.sin(t * 2 + i * 1.7));
		ctx.fillStyle = alfa(reflejoColor, 0.5 - i * 0.025);
		ctx.fillRect(reflejoX - w / 2 + Math.sin(t + i) * 6, yy, w, 2);
	}
}
// Autos que pasan a lo lejos: solo sus luces
function trafico(semilla, factor, y, n, t, escalaAuto) {
	const r = azar(semilla);
	const tile = 1800;
	for (let i = 0; i < n; i++) {
		const dir = r() < 0.5 ? 1 : -1, vel = 60 + r() * 80, x0 = r() * tile, color = ["#ff3d8b", "#21d4c9", "#ffd166", "#f4f4f4", "#b98cff"][i % 5];
		let x = (((x0 + dir * vel * t - cam.x * factor) % tile) + tile) % tile - 100;
		const s = escalaAuto || 1;
		ctx.fillStyle = "#120b1f";
		rr(ctx, x, y - 9 * s, 34 * s, 9 * s, 3 * s);
		ctx.fill();
		ctx.fillStyle = color;
		ctx.fillRect(x + 6 * s, y - 13 * s, 18 * s, 5 * s);
		circulo(ctx, dir > 0 ? x + 34 * s : x, y - 5 * s, 2.4 * s, "#fff6c8");
		circulo(ctx, dir > 0 ? x : x + 34 * s, y - 5 * s, 2 * s, "#ff3b3b");
		ctx.fillStyle = alfa("#fff6c8", 0.12);
		ctx.beginPath();
		const fx = dir > 0 ? x + 34 * s : x;
		ctx.moveTo(fx, y - 5 * s);
		ctx.lineTo(fx + dir * 60 * s, y - 14 * s);
		ctx.lineTo(fx + dir * 60 * s, y + 4 * s);
		ctx.fill();
	}
}

// ---------- Fondos de cada distrito ----------
function fondoCalle(t) {
	const N = nivel;
	ctx.fillStyle = degradado(0, SUELO_P, [[0, "#07051a"], [0.55, "#1d0f3a"], [1, "#4a1752"]]);
	ctx.fillRect(0, 0, ANCHO_L, ALTO_L);
	estrellas(11, 50, SUELO_P * 0.5, N.luz * 0.8, t);
	dibujarEdificios(capaEdificios(21, 40, 90, 120, 260, 1600), 0.1, SUELO_P - 40, "#150c2b", ["#ffcf6b", "#ff8fd0"], 0.06 + N.luz * 0.14, t);
	dibujarEdificios(capaEdificios(37, 60, 120, 90, 200, 1800), 0.25, SUELO_P - 10, "#1d1238", ["#7ff0ff", "#ff8fd0", "#ffd166"], 0.05 + N.luz * 0.2, t);
	// paso elevado con tráfico
	const yP = SUELO_P - 175;
	ctx.fillStyle = "#24163f";
	ctx.fillRect(0, yP, ANCHO_L, 12);
	const offP = (cam.x * 0.5) % 260;
	for (let x = -offP; x < ANCHO_L; x += 260) ctx.fillRect(x, yP + 12, 14, 200);
	trafico(5, 0.5, yP, 9, t, 0.8);
	ctx.fillStyle = alfa(CONFIG.colores.rosa, 0.25 + 0.5 * N.luz);
	ctx.fillRect(0, yP + 11, ANCHO_L, 2);
	// fachadas de la calle, con su letrero de neón
	for (const f of N.fachadas) {
		const x = sx(f.x);
		if (x > ANCHO_L || x + f.w < 0) continue;
		const top = sy(f.alto);
		ctx.fillStyle = "#211538";
		ctx.fillRect(x, top, f.w, sy(0) - top);
		ctx.fillStyle = "#2b1c47";
		ctx.fillRect(x, top, f.w, 8);
		for (let i = 0; i < 6; i++) {
			for (let j = 0; j < 5; j++) {
				const lit = hash(Math.floor(f.x), i, j) < (f.encendida ? 560 : 140);
				ctx.fillStyle = lit ? (j % 2 ? "#ffcf6b" : "#ff9ad5") : "#170f29";
				ctx.fillRect(x + 30 + i * 82, top + 40 + j * 64, 40, 34);
			}
		}
	}
	// el túnel
	if (sx(N.tunel - 60) < ANCHO_L) fondoTunel(t);
}
function fondoTunel(t) {
	const N = nivel;
	const x0 = Math.max(0, sx(N.tunel - 60));
	ctx.save();
	ctx.beginPath();
	ctx.rect(x0, 0, ANCHO_L - x0, ALTO_L);
	ctx.clip();
	ctx.fillStyle = degradado(0, SUELO_P, [[0, "#0b0817"], [0.4, "#171127"], [1, "#221735"]]);
	ctx.fillRect(x0, 0, ANCHO_L - x0, ALTO_L);
	// azulejos
	ctx.strokeStyle = "rgba(255,255,255,0.04)";
	ctx.lineWidth = 1;
	const offT = cam.x % 40;
	for (let x = x0 - offT; x < ANCHO_L; x += 40) { ctx.beginPath(); ctx.moveTo(x, SUELO_P - 300); ctx.lineTo(x, SUELO_P); ctx.stroke(); }
	for (let y = SUELO_P - 300; y < SUELO_P; y += 30) { ctx.beginPath(); ctx.moveTo(x0, y); ctx.lineTo(ANCHO_L, y); ctx.stroke(); }
	// techo y tubos de neón
	ctx.fillStyle = "#0a0712";
	ctx.fillRect(x0, 0, ANCHO_L - x0, SUELO_P - 330);
	for (let wx = Math.floor((cam.x - 200) / 300) * 300; wx < cam.x + ANCHO_L + 300; wx += 300) {
		if (wx < N.tunel) continue;
		const x = sx(wx);
		const c = (wx / 300) % 2 ? CONFIG.colores.turquesa : CONFIG.colores.rosa;
		brillo(c, 14);
		ctx.fillStyle = c;
		ctx.fillRect(x + 40, SUELO_P - 336, 160, 5);
		sinBrillo();
		ctx.fillStyle = "#120d20";
		ctx.fillRect(x, SUELO_P - 330, 26, 330);
		ctx.fillStyle = alfa(c, 0.07);
		ctx.fillRect(x + 40, SUELO_P - 330, 160, 330);
		// carteles
		ctx.strokeStyle = alfa(c, 0.5);
		ctx.lineWidth = 2;
		ctx.strokeRect(x + 70, SUELO_P - 250, 100, 60);
	}
	ctx.restore();
	// boca del túnel
	const bx = sx(N.tunel - 60);
	if (bx > -200 && bx < ANCHO_L + 40) {
		ctx.fillStyle = "#2a2140";
		ctx.fillRect(bx - 40, 0, 50, SUELO_P);
		brillo(CONFIG.colores.amarillo, 12);
		ctx.fillStyle = "#1a1328";
		rr(ctx, bx - 120, SUELO_P - 290, 120, 44, 8);
		ctx.fill();
		escribir("METRO ▶", bx - 60, SUELO_P - 268, 20, CONFIG.colores.amarillo);
		sinBrillo();
	}
}

function fondoBulevar(t) {
	const N = nivel;
	const hz = SUELO_P - 150;
	ctx.fillStyle = degradado(0, hz, [[0, "#2b0f4d"], [0.45, "#a52f6d"], [0.78, "#ff7a59"], [1, "#ffc46b"]]);
	ctx.fillRect(0, 0, ANCHO_L, hz + 2);
	const solX = ANCHO_L * 0.7 - cam.x * 0.02;
	solNeon(solX, hz - 8, 118, "#ffe27a", "#ff3d8b", true);
	// el hotel enciende sus pisos con el avance
	const hechos = N.encuentros.filter((E) => E.hecho).length, total = Math.max(1, N.encuentros.length);
	const hx = ANCHO_L * 0.18 - cam.x * 0.04;
	ctx.fillStyle = "#3a1747";
	ctx.fillRect(hx, hz - 300, 120, 300);
	ctx.fillRect(hx + 30, hz - 330, 60, 30);
	const pisos = 14;
	for (let p = 0; p < pisos; p++) {
		const lit = p < Math.round((hechos / total) * pisos);
		for (let v = 0; v < 5; v++) {
			ctx.fillStyle = lit ? (v % 2 ? "#ffe27a" : "#ff9ad5") : "#2a1036";
			ctx.fillRect(hx + 10 + v * 22, hz - 290 + p * 20, 14, 10);
		}
	}
	if (hechos >= total) { brillo(CONFIG.colores.rosa, 16); escribir("HOTEL", hx + 60, hz - 342, 18, CONFIG.colores.rosa); sinBrillo(); }
	dibujarEdificios(capaEdificios(53, 30, 70, 30, 110, 1500), 0.12, hz, "#4a1c55", ["#ffd166"], 0.08, t);
	mar(hz, SUELO_P - 46, "#5a1f7a", "#ff6f91", solX, "#ffe08a", t);
	filaPalmeras(71, 0.45, SUELO_P - 46, "#2a0f37", 210, 150, 240, t);
	// avenida con tráfico
	ctx.fillStyle = "#2a1236";
	ctx.fillRect(0, SUELO_P - 46, ANCHO_L, 46);
	ctx.fillStyle = "rgba(255,255,255,0.35)";
	const offA = (cam.x * 0.85) % 80;
	for (let x = -offA; x < ANCHO_L; x += 80) ctx.fillRect(x, SUELO_P - 24, 38, 3);
	trafico(9, 0.85, SUELO_P - 8, 6, t, 1.1);
	if (N.final > 0) dibujarFuegos(t);
}

function fondoPuerto(t) {
	const N = nivel;
	const hz = SUELO_P - 130;
	ctx.fillStyle = degradado(0, hz, [[0, "#2c1846"], [0.4, "#c2477a"], [0.78, "#ff9a4a"], [1, "#ffd27a"]]);
	ctx.fillRect(0, 0, ANCHO_L, hz + 2);
	const solX = ANCHO_L * 0.35 - cam.x * 0.02;
	solNeon(solX, hz - 4, 90, "#fff0a0", "#ff7a3d", false);
	mar(hz, SUELO_P - 60, "#7a3a6e", "#e07a5f", solX, "#ffe08a", t);
	// barco y grúas de pórtico a lo lejos
	const bx = ANCHO_L * 0.6 - cam.x * 0.08;
	ctx.fillStyle = "#3a1c45";
	ctx.beginPath();
	ctx.moveTo(bx, hz - 6);
	ctx.lineTo(bx + 520, hz - 6);
	ctx.lineTo(bx + 490, hz + 22);
	ctx.lineTo(bx + 30, hz + 22);
	ctx.fill();
	ctx.fillRect(bx + 400, hz - 60, 70, 56);
	for (let i = 0; i < 8; i++) {
		ctx.fillStyle = ["#7a3350", "#3c5a80", "#8a6430", "#3f6b55"][i % 4];
		ctx.fillRect(bx + 40 + i * 44, hz - 26 - (i % 3) * 12, 40, 20 + (i % 3) * 12);
	}
	if (N.final > 0) for (let i = 0; i < 9; i++) circulo(ctx, bx + 30 + i * 56, hz - 8, 2.5, i % 2 ? "#fff6c8" : CONFIG.colores.rosa);
	const offG = (cam.x * 0.2) % 520;
	for (let x = -offG; x < ANCHO_L + 520; x += 520) {
		ctx.fillStyle = "#3a1c45";
		ctx.fillRect(x + 60, hz - 210, 10, 210);
		ctx.fillRect(x + 160, hz - 210, 10, 210);
		ctx.fillRect(x + 20, hz - 220, 260, 12);
		ctx.fillRect(x + 240, hz - 250, 8, 40);
		if (Math.sin(t * 2.5 + x) > 0) circulo(ctx, x + 276, hz - 222, 3, "#ff4d4d");
	}
	// el muelle de carga (franja entre el agua y el suelo)
	ctx.fillStyle = "#2a2140";
	ctx.fillRect(0, SUELO_P - 62, ANCHO_L, 62);
	ctx.fillStyle = "#4a3b66";
	ctx.fillRect(0, SUELO_P - 62, ANCHO_L, 3);
	// pilas de contenedores
	const offC = (cam.x * 0.45) % 700;
	for (let x = -offC; x < ANCHO_L + 700; x += 700) {
		for (let c = 0; c < 6; c++) {
			for (let f = 0; f < 1 + ((c * 7) % 3); f++) {
				ctx.fillStyle = mezclar(["#d94f70", "#2f9bd6", "#e8a33d", "#4bb37a", "#8a5ad6"][(c + f) % 5], "#3a1c45", 0.55);
				ctx.fillRect(x + c * 96, SUELO_P - 60 - (f + 1) * 34, 92, 32);
			}
		}
	}
}

function fondoTorre(t) {
	const N = nivel;
	const k = clamp(cam.y / Math.max(1, N.alto - 300), 0, 1);
	ctx.fillStyle = degradado(0, ALTO_L, [[0, mezclar("#3a1650", "#04030c", k)], [0.6, mezclar("#c2477a", "#170c35", k)], [1, mezclar("#ffb36b", "#3e1a58", k)]]);
	ctx.fillRect(0, 0, ANCHO_L, ALTO_L);
	estrellas(91, 70, ALTO_L * 0.8, k, t);
	// la ciudad abajo, que se aleja al subir
	const base = SUELO_P + cam.y * 0.4;
	if (base < ALTO_L + 300) {
		dibujarEdificios(capaEdificios(61, 40, 80, 60, 180, 1500), 0.1, base, "#2a1240", ["#ffd166", "#ff8fd0"], 0.25, t);
		mar(base, base + 60, "#5a2a78", "#2a1450", null, null, t);
	}
	// la fachada de vidrio
	const fx = sx(0), fw = N.largo;
	ctx.fillStyle = degradado(0, ALTO_L, [[0, "#1a2350"], [1, "#0e1330"]]);
	ctx.fillRect(fx, 0, fw, ALTO_L);
	ctx.strokeStyle = "rgba(120,200,255,0.10)";
	ctx.lineWidth = 2;
	for (let x = 0; x <= fw; x += 75) { ctx.beginPath(); ctx.moveTo(fx + x, 0); ctx.lineTo(fx + x, ALTO_L); ctx.stroke(); }
	const offY = (cam.y % 55);
	for (let y = -55 + offY; y < ALTO_L; y += 55) { ctx.beginPath(); ctx.moveTo(fx, y); ctx.lineTo(fx + fw, y); ctx.stroke(); }
	for (let i = 0; i < 3; i++) {
		const bx = fx + ((t * 25 + i * 340) % (fw + 300)) - 150;
		ctx.fillStyle = "rgba(160,220,255,0.05)";
		ctx.beginPath();
		ctx.moveTo(bx, 0);
		ctx.lineTo(bx + 90, 0);
		ctx.lineTo(bx - 110, ALTO_L);
		ctx.lineTo(bx - 200, ALTO_L);
		ctx.fill();
	}
	ctx.fillStyle = "#0a0d22";
	ctx.fillRect(fx - 14, 0, 14, ALTO_L);
	ctx.fillRect(fx + fw, 0, 14, ALTO_L);
}

function fondoAzotea(t) {
	ctx.fillStyle = degradado(0, SUELO_P, [[0, "#05040f"], [0.55, "#140b33"], [1, "#3b1a5c"]]);
	ctx.fillRect(0, 0, ANCHO_L, ALTO_L);
	estrellas(33, 90, SUELO_P * 0.6, 0.9, t);
	luna(ANCHO_L * 0.8 - cam.x * 0.01, 92, 30);
	dibujarEdificios(capaEdificios(77, 30, 70, 100, 260, 1700), 0.06, SUELO_P - 20, "#120a28", ["#ffd166", "#7ff0ff", "#ff8fd0"], 0.3, t);
	dibujarEdificios(capaEdificios(79, 70, 140, 60, 160, 1900), 0.22, SUELO_P - 20, "#1a1036", ["#ffd166", "#ff8fd0"], 0.22, t);
	ctx.fillStyle = "#1c1530";
	ctx.fillRect(0, SUELO_P - 26, ANCHO_L, 26);
	ctx.fillStyle = alfa(CONFIG.colores.violeta, 0.7);
	ctx.fillRect(0, SUELO_P - 27, ANCHO_L, 2);
}

function fondoPlaya(t) {
	const N = nivel;
	const hz = SUELO_P - 140;
	ctx.fillStyle = degradado(0, hz, [[0, "#060726"], [0.6, "#1c1350"], [1, "#5a2a78"]]);
	ctx.fillRect(0, 0, ANCHO_L, hz + 2);
	estrellas(45, 90, hz * 0.8, 0.9, t);
	const lx = ANCHO_L * 0.25 - cam.x * 0.015;
	luna(lx, 96, 34);
	// rueda de la feria
	const rx = ANCHO_L * 0.78 - cam.x * 0.08, ry = hz - 120, R = 96;
	ctx.strokeStyle = "#2a1a55";
	ctx.lineWidth = 3;
	ctx.beginPath();
	ctx.arc(rx, ry, R, 0, TAU);
	ctx.stroke();
	ctx.beginPath();
	ctx.moveTo(rx - 50, hz);
	ctx.lineTo(rx, ry);
	ctx.lineTo(rx + 50, hz);
	ctx.stroke();
	for (let i = 0; i < 16; i++) {
		const a = (i / 16) * TAU + t * 0.25;
		ctx.strokeStyle = "rgba(60,40,110,0.8)";
		ctx.lineWidth = 1.2;
		ctx.beginPath();
		ctx.moveTo(rx, ry);
		ctx.lineTo(rx + Math.cos(a) * R, ry + Math.sin(a) * R);
		ctx.stroke();
		circulo(ctx, rx + Math.cos(a) * R, ry + Math.sin(a) * R, 3.4, ["#ff3d8b", "#21d4c9", "#ffd166", "#b98cff"][i % 4]);
	}
	mar(hz, SUELO_P - 22, "#141356", "#2e1a62", lx, "#fff3dc", t);
	ctx.fillStyle = "#3a2b52"; // arena mojada
	ctx.fillRect(0, SUELO_P - 22, ANCHO_L, 22);
	// espuma de las olas
	ctx.strokeStyle = "rgba(255,255,255,0.35)";
	ctx.lineWidth = 2;
	ctx.beginPath();
	for (let x = 0; x <= ANCHO_L; x += 12) ctx.lineTo(x, SUELO_P - 22 + Math.sin(x * 0.05 + t * 2 + cam.x * 0.01) * 3);
	ctx.stroke();
	filaPalmeras(83, 0.6, SUELO_P - 18, "#150c2c", 300, 170, 260, t);
	if (N.final > 0) dibujarFuegos(t);
}

function fondoClub(t) {
	const hz = SUELO_P - 150;
	ctx.fillStyle = degradado(0, hz, [[0, "#0a0620"], [0.7, "#2a0f45"], [1, "#6a1f6a"]]);
	ctx.fillRect(0, 0, ANCHO_L, hz + 2);
	estrellas(55, 60, hz * 0.7, 0.8, t);
	mar(hz, SUELO_P - 30, "#2a1052", "#4a1a6a", ANCHO_L * 0.5, "#ff5ec8", t);
	ctx.fillStyle = "#24163a"; // la terraza de madera
	ctx.fillRect(0, SUELO_P - 30, ANCHO_L, 30);
	ctx.fillStyle = "rgba(0,0,0,0.25)";
	const offT = (cam.x * 0.35) % 60;
	for (let x = -offT; x < ANCHO_L; x += 60) ctx.fillRect(x, SUELO_P - 30, 2, 30);
	filaPalmeras(91, 0.35, SUELO_P - 30, "#1a0b2c", 260, 150, 230, t);
	// rayos de luz del escenario
	for (let i = 0; i < 4; i++) {
		const a = Math.sin(t * 0.8 + i * 1.6) * 0.5;
		const bx = sx(1640) + (i - 1.5) * 60;
		ctx.fillStyle = alfa(["#ff3d8b", "#21d4c9", "#ffd166", "#b98cff"][i], 0.08);
		ctx.beginPath();
		ctx.moveTo(bx, SUELO_P - 150);
		ctx.lineTo(bx + Math.sin(a) * 600 - 60, 0);
		ctx.lineTo(bx + Math.sin(a) * 600 + 60, 0);
		ctx.fill();
	}
	// guirnaldas de focos
	const off = cam.x % 320;
	for (let x = -off; x < ANCHO_L + 320; x += 320) {
		ctx.fillStyle = "#24163a";
		ctx.fillRect(x, SUELO_P - 250, 6, 250);
		for (let i = 0; i <= 10; i++) {
			const px = x + 3 + i * 32, py = SUELO_P - 245 + Math.sin((i / 10) * Math.PI) * 36;
			circulo(ctx, px, py, 3.2, ["#ffd166", "#ff5ec8", "#21d4c9"][i % 3]);
		}
	}
}

function fondoFinal(t) {
	ctx.fillStyle = degradado(0, SUELO_P, [[0, "#03020b"], [0.6, "#1a0b33"], [1, "#4a1350"]]);
	ctx.fillRect(0, 0, ANCHO_L, ALTO_L);
	estrellas(99, 110, SUELO_P * 0.7, 1, t);
	for (let i = 0; i < 5; i++) {
		const a = Math.sin(t * 0.5 + i * 1.3) * 0.6;
		const bx = ANCHO_L * (0.1 + i * 0.2);
		ctx.fillStyle = "rgba(200,220,255,0.05)";
		ctx.beginPath();
		ctx.moveTo(bx, SUELO_P - 100);
		ctx.lineTo(bx + Math.sin(a) * 500 - 50, 0);
		ctx.lineTo(bx + Math.sin(a) * 500 + 50, 0);
		ctx.fill();
	}
	dibujarEdificios(capaEdificios(13, 40, 90, 150, 320, 1700), 0.08, SUELO_P - 30, "#140a2c", ["#ffd166", "#7ff0ff", "#ff8fd0", "#7dff8a"], 0.45, t);
	dibujarEdificios(capaEdificios(17, 80, 150, 80, 200, 1900), 0.25, SUELO_P - 30, "#1c1038", ["#ffd166", "#ff8fd0"], 0.3, t);
	ctx.fillStyle = "#1a1030";
	ctx.fillRect(0, SUELO_P - 30, ANCHO_L, 30);
	dibujarFuegos(t);
}

// ---------- El suelo (con sus huecos) ----------
const SUELOS = {
	calle: ["#16111f", "#3a2f55"], bulevar: ["#d9879a", "#ffd1d8"], puerto: ["#3b3350", "#6a5d86"],
	torre: ["#272033", "#4b3f63"], azotea: ["#221a33", "#3d3157"], playa: ["#5a4566", "#8a6b8f"],
	club: ["#1b1230", "#3a2a5a"], final: ["#160f26", "#3a2a5a"],
};
function dibujarSuelo(t) {
	const N = nivel;
	const y0 = sy(0);
	if (y0 > ALTO_L + 4) return;
	let [cuerpo, borde] = SUELOS[N.tipo] || SUELOS.calle;
	const desde = cam.x - 60, hasta = cam.x + ANCHO_L + 60;
	const hs = N.huecos.filter((h) => h[1] > desde && h[0] < hasta).sort((p, q) => p[0] - q[0]);
	const tramos = [];
	let a = desde;
	for (const h of hs) { if (h[0] > a) tramos.push([a, h[0]]); a = Math.max(a, h[1]); }
	if (a < hasta) tramos.push([a, hasta]);
	for (const [p, q] of tramos) {
		const x = sx(p), w = q - p;
		ctx.fillStyle = cuerpo;
		ctx.fillRect(x, y0, w, ALTO_L - y0 + 2);
		ctx.fillStyle = borde;
		ctx.fillRect(x, y0, w, 5);
		patronSuelo(N, p, q, y0, t);
	}
	for (const h of hs) {
		const x = sx(h[0]), w = h[1] - h[0];
		ctx.fillStyle = degradado(y0, ALTO_L, [[0, "#05030a"], [1, "#2a0612"]]);
		ctx.fillRect(x, y0, w, ALTO_L - y0 + 2);
		ctx.fillStyle = alfa(CONFIG.colores.peligro, 0.25 + 0.15 * Math.sin(t * 4));
		ctx.fillRect(x, ALTO_L - 8, w, 8);
	}
}
function patronSuelo(N, p, q, y0, t) {
	const desde = Math.floor(p / 80) * 80;
	if (N.tipo === "calle") {
		const enTunel = (wx) => wx > N.tunel - 60;
		for (let wx = desde; wx < q; wx += 80) {
			if (wx < p) continue;
			const x = sx(wx);
			if (enTunel(wx)) { ctx.fillStyle = "#e8c23a"; ctx.fillRect(x, y0 + 5, 40, 4); ctx.fillStyle = "#1a1426"; ctx.fillRect(x + 40, y0 + 5, 40, 4); }
			else { ctx.fillStyle = "rgba(255,255,255,0.18)"; ctx.fillRect(x + 10, y0 + 40, 40, 3); }
		}
		if (N.luz > 0.05) {
			for (const f of N.fachadas) {
				if (!f.encendida) continue;
				const x = sx(f.x + f.w / 2);
				ctx.fillStyle = degradado(y0, ALTO_L, [[0, alfa(f.color, 0.35)], [1, alfa(f.color, 0)]]);
				ctx.fillRect(x - 60, y0 + 6, 120, ALTO_L - y0);
			}
		}
	} else if (N.tipo === "bulevar") {
		for (let wx = desde; wx < q; wx += 80) {
			if (wx < p) continue;
			ctx.fillStyle = (wx / 80) % 2 ? "#e595a6" : "#d07d92";
			ctx.fillRect(sx(wx), y0 + 5, 80, 40);
		}
		ctx.fillStyle = CONFIG.colores.turquesa;
		ctx.fillRect(sx(p), y0 + 44, q - p, 3);
	} else if (N.tipo === "puerto") {
		ctx.fillStyle = "#e8c23a";
		ctx.fillRect(sx(p), y0 + 14, q - p, 3);
		for (let wx = desde; wx < q; wx += 160) if (wx >= p) { ctx.fillStyle = "rgba(0,0,0,0.25)"; ctx.fillRect(sx(wx), y0 + 30, 3, 60); }
	} else if (N.tipo === "playa") {
		ctx.fillStyle = "rgba(255,255,255,0.06)";
		for (let wx = desde; wx < q; wx += 40) if (wx >= p) ctx.fillRect(sx(wx) + ((wx * 7) % 23), y0 + 14 + ((wx * 13) % 30), 3, 2);
	} else if (N.tipo === "club") {
		for (let wx = desde; wx < q; wx += 80) {
			if (wx < p) continue;
			const pista = wx > 1300 && wx < 2000;
			ctx.fillStyle = pista ? alfa(["#ff3d8b", "#21d4c9", "#ffd166", "#7b3fe4"][((wx / 80) + Math.floor(t * 4)) % 4], 0.55) : (wx / 80) % 2 ? "#22163a" : "#1b1230";
			ctx.fillRect(sx(wx) + 1, y0 + 5, 78, 50);
		}
	} else if (N.tipo === "torre") {
		for (let wx = desde; wx < q; wx += 120) if (wx >= p) { ctx.fillStyle = "rgba(255,255,255,0.05)"; ctx.fillRect(sx(wx), y0 + 5, 60, 60); }
	} else if (N.tipo === "final") {
		ctx.fillStyle = alfa("#ffffff", 0.08);
		for (let wx = desde; wx < q; wx += 100) if (wx >= p) ctx.fillRect(sx(wx), y0 + 5, 2, 80);
		brillo(CONFIG.colores.rosa, 12);
		ctx.fillStyle = CONFIG.colores.rosa;
		ctx.fillRect(sx(p), y0, q - p, 3);
		sinBrillo();
	}
}

// ---------- Plataformas, cajas y barreras ----------
function dibujarPlataforma(p, t) {
	if (!plataformaVisible(p)) return;
	const x = sx(p.x), y = sy(p.y), w = p.w;
	if (x > ANCHO_L + 40 || x + w < -40 || y < -80 || y > ALTO_L + 300) return;
	ctx.save();
	if (p.aparece !== undefined && p.aparece < 1) {
		ctx.globalAlpha = p.aparece;
		ctx.translate(0, (1 - p.aparece) * 30);
	}
	const suelo = sy(0);
	switch (p.estilo) {
		case "balcon":
			ctx.fillStyle = "#3a2d55";
			ctx.fillRect(x, y, w, 7);
			ctx.strokeStyle = "#6b5a92";
			ctx.lineWidth = 2;
			ctx.strokeRect(x + 1, y - 26, w - 2, 26);
			for (let i = 10; i < w; i += 12) { ctx.beginPath(); ctx.moveTo(x + i, y - 26); ctx.lineTo(x + i, y); ctx.stroke(); }
			ctx.fillStyle = alfa(CONFIG.colores.rosa, 0.6);
			ctx.fillRect(x, y + 6, w, 2);
			break;
		case "viga":
			ctx.fillStyle = "#5a4a72";
			ctx.fillRect(x, y, w, 12);
			ctx.fillStyle = "#3a2d52";
			for (let i = 6; i < w; i += 16) circulo(ctx, x + i, y + 6, 2, "#8a7aa8");
			ctx.fillRect(x + w / 2 - 3, 0, 6, y);
			break;
		case "tabla":
			brillo(CONFIG.colores.turquesa, 10);
			ctx.fillStyle = "#2a1a3a";
			rr(ctx, x, y, w, 12, 4);
			ctx.fill();
			sinBrillo();
			ctx.fillStyle = CONFIG.colores.turquesa;
			ctx.fillRect(x + 4, y + 2, w - 8, 3);
			break;
		case "toldo":
			ctx.fillStyle = "#3a2a3e";
			ctx.fillRect(x + 6, y, 5, suelo - y);
			ctx.fillRect(x + w - 11, y, 5, suelo - y);
			for (let i = 0; i < w; i += 20) {
				ctx.fillStyle = (i / 20) % 2 ? "#fff2e0" : p.color || CONFIG.colores.rosa;
				ctx.beginPath();
				ctx.moveTo(x + i, y);
				ctx.lineTo(x + i + 20, y);
				ctx.lineTo(x + i + 20, y + 14);
				ctx.quadraticCurveTo(x + i + 10, y + 22, x + i, y + 14);
				ctx.fill();
			}
			break;
		case "rack":
			ctx.fillStyle = "#4a3f62";
			ctx.fillRect(x + 8, y, 6, suelo - y);
			ctx.fillRect(x + w - 14, y, 6, suelo - y);
			ctx.fillStyle = p.color || "#2f9bd6";
			ctx.fillRect(x, y, w, Math.min(60, suelo - y));
			ctx.fillStyle = "rgba(0,0,0,0.2)";
			for (let i = 8; i < w; i += 12) ctx.fillRect(x + i, y + 4, 3, Math.min(52, suelo - y - 8));
			break;
		case "andamio":
		case "lateral":
			ctx.strokeStyle = "rgba(200,220,255,0.35)";
			ctx.lineWidth = 1.5;
			ctx.beginPath();
			ctx.moveTo(x + 8, y);
			ctx.lineTo(x + 8, y - 600);
			ctx.moveTo(x + w - 8, y);
			ctx.lineTo(x + w - 8, y - 600);
			ctx.stroke();
			ctx.fillStyle = "#c9cfe6";
			ctx.fillRect(x, y, w, 8);
			ctx.fillStyle = "#6b7396";
			ctx.fillRect(x, y + 8, w, 6);
			ctx.strokeStyle = "#c9cfe6";
			ctx.strokeRect(x + 2, y - 22, w - 4, 22);
			ctx.fillStyle = alfa(CONFIG.colores.turquesa, 0.7);
			ctx.fillRect(x, y + 13, w, 2);
			break;
		case "cubierta":
			ctx.fillStyle = "#2d3357";
			ctx.fillRect(x, y, w, 16);
			ctx.fillStyle = "#e8c23a";
			for (let i = 0; i < w; i += 24) ctx.fillRect(x + i, y + 4, 12, 5);
			ctx.strokeStyle = "#9aa3c9";
			ctx.lineWidth = 2;
			ctx.strokeRect(x + 2, y - 26, w - 4, 26);
			break;
		case "helipuerto":
			ctx.fillStyle = "#23283f";
			ctx.fillRect(x, y, w, 20);
			ctx.strokeStyle = "#e8c23a";
			ctx.lineWidth = 3;
			ctx.beginPath();
			ctx.ellipse(x + w / 2, y + 4, 80, 10, 0, 0, TAU);
			ctx.stroke();
			for (let i = 0; i < 8; i++) circulo(ctx, x + 10 + i * ((w - 20) / 7), y + 2, 3, Math.sin(t * 4 + i) > 0 ? "#7dff8a" : "#2b5a3a");
			break;
		case "tanque":
			ctx.fillStyle = "#3a3152";
			ctx.fillRect(x + 12, y, 6, suelo - y);
			ctx.fillRect(x + w - 18, y, 6, suelo - y);
			ctx.fillStyle = "#4b4068";
			rr(ctx, x, y - 60, w, 62, 12);
			ctx.fill();
			ctx.fillStyle = "#5c5080";
			ctx.fillRect(x, y - 2, w, 6);
			break;
		case "antena":
			break;
		case "salvavidas":
			ctx.fillStyle = "#6b4a3a";
			ctx.fillRect(x + 10, y, 7, suelo - y);
			ctx.fillRect(x + w - 17, y, 7, suelo - y);
			ctx.fillStyle = "#ff5a4a";
			ctx.fillRect(x, y - 50, w, 50);
			ctx.fillStyle = "#fff2e0";
			ctx.fillRect(x + 10, y - 40, w - 20, 22);
			ctx.fillStyle = "#3a2a3e";
			ctx.beginPath();
			ctx.moveTo(x - 10, y - 50);
			ctx.lineTo(x + w / 2, y - 74);
			ctx.lineTo(x + w + 10, y - 50);
			ctx.fill();
			ctx.fillStyle = "#8a6a5a";
			ctx.fillRect(x, y, w, 6);
			break;
		case "muelle":
			ctx.fillStyle = "#5a4050";
			for (let i = 10; i < w; i += 60) ctx.fillRect(x + i, y, 9, suelo - y + 30);
			ctx.fillStyle = "#8a6a6a";
			ctx.fillRect(x, y, w, 10);
			for (let i = 0; i < w; i += 70) circulo(ctx, x + i + 30, y - 30, 4, "#fff3c8");
			ctx.fillStyle = "#3a2a3e";
			for (let i = 0; i < w; i += 70) ctx.fillRect(x + i + 29, y - 28, 3, 28);
			break;
		case "poste":
			ctx.fillStyle = "#5a4050";
			ctx.fillRect(x + w / 2 - 6, y, 12, suelo - y);
			ctx.fillStyle = "#8a6a6a";
			ctx.fillRect(x, y, w, 8);
			break;
		case "letrero":
			brillo(CONFIG.colores.rosa, 14);
			ctx.fillStyle = "#1d1030";
			rr(ctx, x, y - 4, w, 40, 8);
			ctx.fill();
			ctx.strokeStyle = CONFIG.colores.rosa;
			ctx.lineWidth = 3;
			ctx.stroke();
			escribir("BATIDOS", x + w / 2, y + 16, 20, "#ffe6f3");
			sinBrillo();
			ctx.fillStyle = "#3a2a5a";
			ctx.fillRect(x + w / 2 - 3, y + 36, 6, suelo - y - 36);
			break;
		case "cabina":
			ctx.fillStyle = "#1f1535";
			ctx.fillRect(x, y, w, suelo - y);
			brillo(CONFIG.colores.turquesa, 12);
			ctx.fillStyle = CONFIG.colores.turquesa;
			ctx.fillRect(x, y, w, 4);
			sinBrillo();
			for (let i = 0; i < 2; i++) {
				const bx = x + 20 + i * (w - 80);
				ctx.fillStyle = "#120c20";
				ctx.fillRect(bx, y + 14, 40, suelo - y - 14);
				const pulso = 1 + 0.12 * Math.abs(Math.sin(t * 8));
				circulo(ctx, bx + 20, y + 44, 13 * pulso, "#2a2045");
				circulo(ctx, bx + 20, y + 44, 6, "#3a2f60");
			}
			escribir("DJ", x + w / 2, y + 40, 22, CONFIG.colores.turquesa);
			break;
		default:
			ctx.fillStyle = "#4a3f62";
			ctx.fillRect(x, y, w, 10);
	}
	ctx.restore();
}

function dibujarCaja(c) {
	const x = sx(c.x), top = sy(c.h), y0 = sy(0);
	if (x > ANCHO_L + 20 || x + c.w < -20) return;
	if (c.estilo === "valla") {
		ctx.fillStyle = "#3a3048";
		ctx.fillRect(x + 4, top + 8, 5, c.h - 8);
		ctx.fillRect(x + c.w - 9, top + 8, 5, c.h - 8);
		for (let i = 0; i < 4; i++) {
			ctx.fillStyle = i % 2 ? "#f4f4f4" : CONFIG.colores.naranja;
			ctx.fillRect(x + (i * c.w) / 4, top, c.w / 4, 14);
		}
		if (Math.sin(nivel.t * 5 + c.x) > 0) circulo(ctx, x + c.w / 2, top - 4, 3, CONFIG.colores.naranja);
	} else if (c.estilo === "contenedor") {
		ctx.fillStyle = c.color || "#2f9bd6";
		ctx.fillRect(x, top, c.w, c.h);
		ctx.fillStyle = "rgba(0,0,0,0.22)";
		for (let i = 8; i < c.w; i += 12) ctx.fillRect(x + i, top + 5, 3, c.h - 10);
		ctx.fillStyle = "rgba(255,255,255,0.25)";
		ctx.fillRect(x, top, c.w, 3);
	} else if (c.estilo === "aire") {
		ctx.fillStyle = "#4a4466";
		rr(ctx, x, top, c.w, c.h, 6);
		ctx.fill();
		ctx.fillStyle = "#2a2440";
		const r = Math.min(c.w, c.h) * 0.32;
		circulo(ctx, x + c.w / 2, top + c.h / 2, r, "#2a2440");
		ctx.strokeStyle = "#6a6290";
		ctx.lineWidth = 2;
		const a = nivel.t * 9;
		for (let i = 0; i < 3; i++) {
			ctx.beginPath();
			ctx.moveTo(x + c.w / 2, top + c.h / 2);
			ctx.lineTo(x + c.w / 2 + Math.cos(a + (i * TAU) / 3) * r, top + c.h / 2 + Math.sin(a + (i * TAU) / 3) * r);
			ctx.stroke();
		}
	}
	void y0;
}

function dibujarBarrera(b, t) {
	const x = sx(b.x), y = sy(b.y);
	if (x < -200 || x > ANCHO_L + 200) return;
	const aduana = b.estilo === "aduana";
	b.giro = lerp(b.giro, b.abierta ? -1.35 : 0, 0.08);
	ctx.fillStyle = aduana ? "#3a3152" : "#2a2238";
	ctx.fillRect(x + 12, y - 110, 26, 110);
	ctx.fillStyle = aduana ? "#e8c23a" : CONFIG.colores.rosa;
	ctx.fillRect(x + 12, y - 110, 26, 6);
	if (!b.abierta) {
		circulo(ctx, x + 25, y - 118, 5, Math.sin(t * 8) > 0 ? "#ff3b3b" : "#3b7bff");
	} else circulo(ctx, x + 25, y - 118, 5, "#7dff8a");
	ctx.save();
	ctx.translate(x + 25, y - 70);
	ctx.rotate(b.giro);
	for (let i = 0; i < 6; i++) {
		ctx.fillStyle = i % 2 ? (aduana ? "#111018" : "#f4f4f4") : aduana ? "#e8c23a" : "#ff3b3b";
		ctx.fillRect(-150 + i * 25, -5, 25, 10);
	}
	ctx.restore();
}

function dibujarBandera(B, t) {
	if (B.etapa > nivel.etapa) return;
	const x = sx(B.x), y = sy(B.y);
	if (y < -200 || y > ALTO_L + 200) return;
	ctx.fillStyle = "#c9cfe6";
	ctx.fillRect(x - 2, y - 130, 4, 130);
	const lista = B.izada > 0;
	if (lista) B.izada = Math.min(1, B.izada + 0.02);
	const fy = y - 50 - (lista ? B.izada * 70 : 0);
	const color = lista ? "#7dff8a" : CONFIG.colores.peligro;
	ctx.fillStyle = color;
	ctx.beginPath();
	ctx.moveTo(x + 2, fy - 22);
	for (let i = 0; i <= 10; i++) ctx.lineTo(x + 2 + i * 5, fy - 22 + Math.sin(t * 5 + i * 0.6) * 3);
	for (let i = 10; i >= 0; i--) ctx.lineTo(x + 2 + i * 5, fy + Math.sin(t * 5 + i * 0.6) * 3);
	ctx.fill();
	escribir(lista ? "✓" : "!", x + 26, fy - 11, 14, "#140c22");
}

// ---------- Personas ----------
const oscurecer = (c) => mezclar(c, "#000000", 0.3);
function pierna(k, x, y, a, l1, color, zapato, alSuelo) {
	const kx = x + Math.sin(a) * l1, ky = y + Math.cos(a) * l1;
	let fx, fy;
	if (alSuelo) { fx = kx - Math.sin(a) * 4; fy = 0; }
	else { const b = a - 0.9; fx = kx + Math.sin(b) * l1; fy = ky + Math.cos(b) * l1; }
	k.strokeStyle = color;
	k.lineWidth = 8.5;
	k.lineCap = "round";
	k.lineJoin = "round";
	k.beginPath();
	k.moveTo(x, y);
	k.lineTo(kx, ky);
	k.lineTo(fx, fy);
	k.stroke();
	k.fillStyle = zapato;
	rr(k, fx - 4, fy - 4, 12, 6, 3);
	k.fill();
}
function brazo(k, x, y, a, largo, manga, piel, codo) {
	const mx = x + Math.sin(a) * largo * 0.5, my = y + Math.cos(a) * largo * 0.5;
	const b = a + (codo || 0);
	const ex = mx + Math.sin(b) * largo * 0.5, ey = my + Math.cos(b) * largo * 0.5;
	k.strokeStyle = manga;
	k.lineWidth = 7;
	k.lineCap = "round";
	k.lineJoin = "round";
	k.beginPath();
	k.moveTo(x, y);
	k.lineTo(mx, my);
	k.lineTo(ex, ey);
	k.stroke();
	circulo(k, ex, ey, 3.8, piel);
	return [ex, ey];
}
function cabeza(k, x, y, r, o) {
	const capucha = r.peinado === "capucha";
	if (r.peinado === "largo") { k.fillStyle = r.pelo; rr(k, x - 13, y - 6, 15, 26, 7); k.fill(); }
	if (capucha) circulo(k, x - 1, y, 14.5, r.camisa);
	circulo(k, x + (capucha ? 1.5 : 0), y, capucha ? 10 : 11, r.piel);
	k.fillStyle = r.pelo;
	switch (r.peinado) {
		case "corto": case "largo":
			k.beginPath(); k.arc(x, y - 1, 11.6, Math.PI * 1.02, Math.PI * 2.02); k.fill();
			k.fillRect(x - 11.6, y - 3, 6, 7);
			break;
		case "rizos":
			for (let i = 0; i < 6; i++) circulo(k, x - 9 + i * 3.6, y - 9 - Math.sin(i) * 2, 4.6, r.pelo);
			circulo(k, x - 9, y - 2, 4, r.pelo);
			break;
		case "gorra":
			k.fillStyle = r.acento || r.camisa;
			k.beginPath(); k.arc(x, y - 2, 11.8, Math.PI, TAU); k.fill();
			k.fillRect(x + 2, y - 5, 14, 4);
			break;
		case "gorro":
			k.fillStyle = r.acento || "#7b3fe4";
			k.beginPath(); k.arc(x, y - 3, 12, Math.PI, TAU); k.fill();
			k.fillStyle = oscurecer(r.acento || "#7b3fe4");
			k.fillRect(x - 12, y - 5, 24, 4);
			break;
		case "rapado":
			k.strokeStyle = r.pelo; k.lineWidth = 2.5;
			k.beginPath(); k.arc(x, y, 10.5, Math.PI * 1.05, Math.PI * 1.95); k.stroke();
			break;
		case "capucha":
			k.fillStyle = oscurecer(r.camisa);
			k.beginPath(); k.arc(x - 1, y - 2, 13, Math.PI * 1.1, Math.PI * 1.9); k.lineWidth = 3; k.strokeStyle = oscurecer(r.camisa); k.stroke();
			break;
	}
	if (o.aturdido) {
		k.strokeStyle = "#1a1020"; k.lineWidth = 1.6;
		k.beginPath(); k.moveTo(x + 3.5, y - 3); k.lineTo(x + 7.5, y + 1); k.moveTo(x + 7.5, y - 3); k.lineTo(x + 3.5, y + 1); k.stroke();
	} else circulo(k, x + 5.5, y - 1, 1.7, "#1a1020");
	if (r.lentes) {
		k.fillStyle = "#0d0b14"; rr(k, x + 1, y - 4.5, 11.5, 5, 2); k.fill();
		k.fillStyle = "rgba(255,255,255,0.6)"; k.fillRect(x + 3, y - 4, 3, 1.4);
	}
	if (o.visor) {
		k.fillStyle = o.visor; rr(k, x + 1.5, y - 4, 11, 4, 2); k.fill();
	}
	if (o.boca) { circulo(k, x + 7, y + 5, 1.8, "#3a1020"); }
}

// o: dir, paso, camina, aire, agachado, escala, baile, t, pose (golpe|fuerte|escudo|prepara|aturdido|carga|cae), caido, alfa, visor
function persona(k, x, y, r, o) {
	o = o || {};
	const e = o.escala || 1;
	k.save();
	k.translate(x, y);
	if (o.alfa !== undefined) k.globalAlpha *= clamp(o.alfa, 0, 1);
	if (!o.sinSombra) {
		k.fillStyle = "rgba(0,0,0,0.35)";
		k.beginPath();
		k.ellipse(0, 1, 17 * e, 4.5 * e, 0, 0, TAU);
		k.fill();
	}
	k.scale((o.dir || 1) * e, e);
	if (o.caido) k.rotate(-o.caido * 1.4);
	const pose = o.pose || "";
	const ag = !!o.agachado;
	const t = o.t || 0;
	const paso = o.paso || 0;
	const baile = !!o.baile;
	const cadera = ag ? -22 : -36;
	let bob = o.camina ? Math.abs(Math.sin(paso)) * 2 : baile ? Math.abs(Math.sin(t * 8)) * 4 : Math.sin(t * 2) * 0.6;
	if (pose === "prepara") k.rotate(-0.12);
	if (pose === "golpe" || pose === "fuerte") k.translate(3, 0);
	k.translate(0, -bob);
	let a1 = 0, a2 = 0;
	if (o.aire) { a1 = 0.6; a2 = -0.3; }
	else if (o.camina) { a1 = Math.sin(paso) * 0.6; a2 = -a1; }
	else if (baile) { a1 = Math.sin(t * 8) * 0.3; a2 = -a1; }
	else if (pose === "golpe" || pose === "fuerte" || pose === "escudo") { a1 = 0.35; a2 = -0.3; }
	if (ag) { a1 = 1.2; a2 = 0.5; }
	const suelo = !o.aire;
	// pierna y brazo de atrás
	pierna(k, -2, cadera, a2, 18, oscurecer(r.pantalon), oscurecer(r.zapatos), suelo);
	const alto = ag ? 26 : 34;
	const top = cadera - alto;
	const hombro = top + 6;
	const manga = r.chaqueta || r.camisa;
	let ab = o.camina ? -Math.sin(paso) * 0.6 : 0.15;
	if (baile) ab = Math.PI - 0.5 + Math.sin(t * 8) * 0.4;
	if (pose === "golpe") ab = -0.5;
	if (pose === "fuerte") ab = 0.9;
	if (pose === "escudo" || pose === "carga") ab = 1.1;
	if (pose === "prepara") ab = -1.1;
	if (pose === "aturdido") ab = 0.25 + Math.sin(t * 6) * 0.15;
	brazo(k, -1, hombro, ab, 30, oscurecer(manga), r.piel, pose === "prepara" ? 0.6 : 0);
	pierna(k, 2, cadera, a1, 18, r.pantalon, r.zapatos, suelo);
	// torso
	k.fillStyle = r.camisa;
	rr(k, -11, top, 22, alto + 3, 7);
	k.fill();
	if (r.chaqueta) {
		k.fillStyle = r.chaqueta;
		rr(k, -12, top, 10, alto + 3, 5); k.fill();
		rr(k, 4, top, 8, alto + 3, 4); k.fill();
	}
	if (r.acento) { k.fillStyle = r.acento; k.fillRect(-11, top + alto * 0.42, 22, 3); }
	if (r.cadena) {
		k.strokeStyle = "#ffd166"; k.lineWidth = 2;
		k.beginPath(); k.arc(1, top + 2, 8, 0.3, Math.PI - 0.3); k.stroke();
	}
	k.fillStyle = r.piel;
	k.fillRect(-3, top - 5, 6, 7);
	cabeza(k, 1, top - 12, r, { visor: o.visor, aturdido: pose === "aturdido", boca: o.boca });
	// brazo de adelante
	let af = o.camina ? Math.sin(paso) * 0.6 : -0.1;
	let codo = 0;
	let largo = 30;
	if (baile) af = Math.PI + 0.4 + Math.cos(t * 8) * 0.4;
	if (o.aire) af = 2.2;
	if (pose === "golpe") { af = Math.PI / 2; largo = 36; }
	if (pose === "fuerte") { af = Math.PI / 2 - 0.25; largo = 40; }
	if (pose === "escudo") { af = 1.35; codo = 0.5; }
	if (pose === "carga") { af = 1.2; codo = 0.4; }
	if (pose === "prepara") { af = -1.2; codo = 0.9; }
	if (pose === "aturdido") af = 0.1 + Math.sin(t * 6 + 1) * 0.15;
	const [mx, my] = brazo(k, 2, hombro, af, largo, manga, r.piel, codo);
	if (pose === "golpe" || pose === "fuerte") circulo(k, mx, my, pose === "fuerte" ? 5.5 : 4.8, r.piel);
	if (pose === "carga") {
		k.fillStyle = "#b07a4a"; rr(k, mx - 6, my - 18, 24, 18, 3); k.fill();
		k.fillStyle = CONFIG.colores.turquesa; k.fillRect(mx - 6, my - 11, 24, 3);
	}
	k.restore();
	return { cabezaY: y - (cadera - alto - 12 - bob) * -e, mano: null };
}

// ---------- El personaje ----------
function poseHeroe() {
	if (heroe.atk) return heroe.atk.fuerte ? "fuerte" : "golpe";
	if (heroe.escudo) return "escudo";
	if (heroe.roto > 0) return "aturdido";
	if (heroe.paquete) return "carga";
	return "";
}
function dibujarHeroe(t) {
	if (heroe.oculto) return;
	const x = sx(heroe.x), y = sy(heroe.y);
	if (heroe.invul > 0 && Math.floor(heroe.invul * 14) % 2 === 0 && heroe.golpe <= 0 && J.modo === "jugar") return;
	const r = CONFIG.estilos[progreso.estilo] || CONFIG.estilos[0];
	const pose = poseHeroe();
	if (heroe.turbo > 0) {
		ctx.fillStyle = alfa(CONFIG.colores.amarillo, 0.25 + 0.1 * Math.sin(t * 10));
		ctx.beginPath(); ctx.ellipse(x, y - 45, 30, 52, 0, 0, TAU); ctx.fill();
	}
	persona(ctx, x, y, r, {
		dir: heroe.dir, paso: heroe.paso, camina: heroe.enSuelo && Math.abs(heroe.vx) > 25 && !heroe.atk,
		aire: !heroe.enSuelo, agachado: heroe.agachado, t, baile: heroe.baile, pose, boca: heroe.golpe > 0,
	});
	const a = heroe.atk;
	if (a && a.t > 0.03 && a.t < 0.05 + (a.fuerte ? 0.16 : 0.12)) {
		const k = clamp((a.t - 0.03) / 0.12, 0, 1);
		const cx = x + heroe.dir * 14, cy = y - 58;
		ctx.strokeStyle = a.fuerte ? alfa(CONFIG.colores.amarillo, 0.9 - k * 0.7) : alfa("#ffffff", 0.8 - k * 0.7);
		ctx.lineWidth = a.fuerte ? 7 : 4;
		ctx.beginPath();
		const R = CB.alcance * (a.fuerte ? 0.95 : 0.8);
		if (heroe.dir > 0) ctx.arc(cx, cy, R, -0.9 + k * 0.4, 0.7);
		else ctx.arc(cx, cy, R, Math.PI - 0.7, Math.PI + 0.9 - k * 0.4);
		ctx.stroke();
	}
	if (heroe.escudo || heroe.brilloEscudo > 0) {
		const carga = heroe.estamina / CB.estamina;
		const parpadeo = carga < 0.3 ? 0.5 + 0.5 * Math.sin(t * 30) : 1;
		const bx = x + heroe.dir * 24, by = y - 50 + (heroe.agachado ? 18 : 0);
		const luz = clamp((heroe.brilloEscudo || 0) * 3, 0, 1);
		brillo(CONFIG.colores.escudo, 14 + luz * 20);
		ctx.fillStyle = alfa(CONFIG.colores.escudo, (0.18 + 0.25 * carga + luz * 0.4) * parpadeo);
		ctx.strokeStyle = alfa(luz > 0.6 ? "#ffffff" : CONFIG.colores.escudo, 0.9 * parpadeo);
		ctx.lineWidth = 3;
		ctx.beginPath();
		for (let i = 0; i < 6; i++) {
			const ang = (i / 6) * TAU + Math.PI / 6;
			const px = bx + Math.cos(ang) * 16, py = by + Math.sin(ang) * 38;
			i ? ctx.lineTo(px, py) : ctx.moveTo(px, py);
		}
		ctx.closePath();
		ctx.fill();
		ctx.stroke();
		sinBrillo();
	}
	if (heroe.roto > 0) estrellasMareo(x, y - 100, t);
}
function estrellasMareo(x, y, t) {
	for (let i = 0; i < 3; i++) {
		const a = t * 5 + (i * TAU) / 3;
		escribir("✦", x + Math.cos(a) * 16, y + Math.sin(a) * 5, 12, CONFIG.colores.amarillo, "center", FUENTE, "700");
	}
}

// ---------- NPC ----------
function dibujarNpc(n, t) {
	const x = sx(n.x), y = sy(n.y);
	if (x < -60 || x > ANCHO_L + 60 || y < -40 || y > ALTO_L + 120) return;
	const dir = heroe.x < n.x ? -1 : 1;
	persona(ctx, x, y, n.colores, { dir, t: t + n.x, baile: n.tipo === "gente" && (n.x > 1300 && n.x < 2000) });
	if (!n.hablado && n.auto) {
		const by = y - 118 + Math.sin(t * 4) * 4;
		brillo(CONFIG.colores.amarillo, 10);
		ctx.fillStyle = CONFIG.colores.amarillo;
		ctx.beginPath(); ctx.moveTo(x, by - 12); ctx.lineTo(x + 10, by); ctx.lineTo(x, by + 12); ctx.lineTo(x - 10, by); ctx.fill();
		sinBrillo();
		escribir("!", x, by + 1, 14, "#140c22");
	}
	if (Math.abs(heroe.x - n.x) < 160 && Math.abs(heroe.y - n.y) < 60) {
		const ly = !n.hablado && n.auto ? y - 158 : y - 130; // sobre el aviso «!» si todavía no hablaron
		ctx.font = `800 12px ${FUENTE}`;
		const w = ctx.measureText(n.rol).width + 16;
		ctx.fillStyle = "rgba(10,6,22,0.8)";
		rr(ctx, x - w / 2, ly - 10, w, 20, 10);
		ctx.fill();
		escribir(n.rol, x, ly, 12, "#ffffff", "center", FUENTE, "800");
	}
}

// ---------- Enemigos ----------
function dibujarEnemigo(e, t) {
	if (e.E && e.E.etapa !== undefined && e.E.etapa > nivel.etapa) return; // su plataforma aún no aparece
	const x = sx(e.x), y = sy(e.y);
	if (x < -120 || x > ANCHO_L + 120 || y < -60 || y > ALTO_L + 200) return;
	const def = e.def;
	let alfaE = 1, caido = 0;
	if (!e.vivo) { caido = Math.min(1, e.cae * 1.8); alfaE = 1 - clamp((e.cae - 0.55) / 0.7, 0, 1); }
	if (e.aparece !== undefined && e.aparece < 1) {
		alfaE = e.aparece;
		ctx.fillStyle = alfa(def.acento, 0.35 * (1 - e.aparece));
		ctx.fillRect(x - 24 * e.esc, 0, 48 * e.esc, y);
	}
	const prepara = e.estado === "preparar";
	const especial = prepara && e.ataque !== "golpe" && e.ataque !== "lanzar";
	if (prepara && e.vivo) {
		const p = 0.5 + 0.5 * Math.sin(t * 30);
		ctx.fillStyle = alfa(especial ? CONFIG.colores.peligro : "#ffffff", 0.18 + 0.2 * p);
		ctx.beginPath(); ctx.ellipse(x, y - 46 * e.esc, 30 * e.esc, 56 * e.esc, 0, 0, TAU); ctx.fill();
	}
	let pose = "";
	if (e.vivo) {
		if (prepara) pose = "prepara";
		else if (e.estado === "atacar") pose = e.ataque === "golpe" || e.ataque === "embestida" ? "fuerte" : "golpe";
		else if (e.estado === "aturdido") pose = "aturdido";
		else if (e.guardia && def.guardia) pose = "escudo";
	}
	const flash = e.flash > 0;
	const ropaE = flash ? Object.assign({}, e.colores, { camisa: "#ffffff", chaqueta: e.colores.chaqueta ? "#ffffff" : "", pantalon: "#e8e8ff" }) : e.colores;
	persona(ctx, x, y, ropaE, {
		dir: e.dir, paso: e.paso, camina: e.vivo && e.activo && e.estado === "acercar" && J.modo === "jugar", t: t + e.id, escala: e.esc,
		pose, caido, alfa: alfaE, visor: def.jefe ? null : alfa(def.acento, 0.95), agachado: e.ataque === "onda" && prepara,
	});
	// la tabla del pesado
	if (def.guardia && e.vivo) {
		const arriba = e.guardia && e.estado !== "aturdido";
		ctx.save();
		ctx.translate(x + e.dir * 22 * e.esc, y - 48 * e.esc);
		ctx.rotate(arriba ? 0 : e.dir * 0.9);
		ctx.fillStyle = "#3a3f58";
		rr(ctx, -6 * e.esc, -36 * e.esc, 12 * e.esc, 72 * e.esc, 3);
		ctx.fill();
		ctx.strokeStyle = def.acento;
		ctx.lineWidth = 2;
		ctx.stroke();
		ctx.restore();
	}
	if (def.distancia && prepara) circulo(ctx, x - e.dir * 14, y - 82, 8, def.acento);
	if (e.estado === "aturdido" && e.vivo) estrellasMareo(x, y - 104 * e.esc, t);
	if (prepara && e.vivo) {
		const by = y - 112 * e.esc - 8;
		escribir(especial ? "!!" : "!", x, by, especial ? 22 : 18, especial ? CONFIG.colores.peligro : CONFIG.colores.amarillo);
	}
	if (e.vivo && !def.jefe) {
		const w = 36, h = 5, bx = x - w / 2, by = y - 100 * e.esc - 8;
		ctx.fillStyle = "rgba(0,0,0,0.6)";
		ctx.fillRect(bx - 1, by - 1, w + 2, h + 2);
		ctx.fillStyle = def.acento;
		ctx.fillRect(bx, by, (w * Math.max(0, e.hp)) / e.hpMax, h);
	}
}

function dibujarProyectiles(t) {
	for (const p of nivel.proyectiles) {
		const x = sx(p.x), y = sy(p.y);
		brillo(p.color, 10);
		ctx.save();
		ctx.translate(x, y);
		ctx.rotate(p.giro);
		ctx.fillStyle = p.color;
		ctx.beginPath(); ctx.ellipse(0, 0, 11, 5, 0, 0, TAU); ctx.fill();
		ctx.fillStyle = "#ffffff";
		ctx.fillRect(-3, -1, 6, 2);
		ctx.restore();
		sinBrillo();
	}
	for (const o of nivel.ondas) {
		const x = sx(o.x), y = sy(o.y);
		brillo(o.color, 14);
		ctx.fillStyle = alfa(o.color, 0.85);
		ctx.beginPath();
		ctx.moveTo(x - 18 * o.dir, y);
		ctx.quadraticCurveTo(x, y - 46, x + 14 * o.dir, y);
		ctx.fill();
		ctx.fillStyle = alfa("#ffffff", 0.7);
		ctx.fillRect(x - 3, y - 18, 6, 18);
		sinBrillo();
	}
	void t;
}

// Las paredes de luz de una pelea
function dibujarParedesPelea(t) {
	const E = nivel.pelea;
	if (!E || !E.bloquea) return;
	for (const wx of [E.x0 + 5, E.x1 - 5]) {
		const x = sx(wx);
		if (x < -10 || x > ANCHO_L + 10) continue;
		brillo(CONFIG.colores.rosa, 16);
		ctx.fillStyle = alfa(CONFIG.colores.rosa, 0.6 + 0.3 * Math.sin(t * 12 + wx));
		ctx.fillRect(x - 2, sy(E.y + 260), 4, 260);
		sinBrillo();
		for (let i = 0; i < 6; i++) {
			const yy = sy(E.y) - ((t * 120 + i * 45) % 260);
			ctx.fillStyle = alfa("#ffffff", 0.6);
			ctx.fillRect(x - 5, yy, 10, 3);
		}
	}
}

// ---------- Peligros ----------
function dibujarPeligros(t) {
	for (const z of nivel.peligros) {
		if (z.etapa !== undefined && z.etapa > nivel.etapa) continue;
		if (z.tipo === "patinador") {
			const x = sx(z.x), y = sy(0);
			if (x < -80 || x > ANCHO_L + 80) continue;
			ctx.fillStyle = "#1a1426";
			rr(ctx, x - 22, y - 9, 44, 6, 3);
			ctx.fill();
			circulo(ctx, x - 14, y - 2, 3.5, CONFIG.colores.turquesa);
			circulo(ctx, x + 14, y - 2, 3.5, CONFIG.colores.turquesa);
			persona(ctx, x, y - 8, z.colores, { dir: z.dir, t, sinSombra: true, pose: "", camina: false });
		} else if (z.tipo === "gaviota") {
			const x = sx(z.x), y = sy(z.y + 12);
			if (y < -40 || y > ALTO_L + 40) continue;
			const ala = Math.sin(t * 14 + z.x * 0.05) * 10;
			ctx.strokeStyle = "#f4f4f4";
			ctx.lineWidth = 4;
			ctx.lineCap = "round";
			ctx.beginPath();
			ctx.moveTo(x - 20, y - ala);
			ctx.quadraticCurveTo(x - 8, y - 6, x, y);
			ctx.quadraticCurveTo(x + 8, y - 6, x + 20, y - ala);
			ctx.stroke();
			circulo(ctx, x + z.dir * 4, y + 1, 5, "#f4f4f4");
			ctx.fillStyle = "#ffb238";
			ctx.fillRect(x + z.dir * 9 - (z.dir < 0 ? 6 : 0), y, 6, 2.5);
		} else if (z.tipo === "grua") {
			const x = sx(z.x);
			if (x < -200 || x > ANCHO_L + 200) continue;
			const top = sy(330);
			ctx.fillStyle = "#3d2f55";
			ctx.fillRect(x - 110, top, 12, sy(0) - top);
			ctx.fillRect(x + 98, top, 12, sy(0) - top);
			ctx.fillStyle = "#e8c23a";
			ctx.fillRect(x - 118, top - 14, 236, 16);
			for (let i = -110; i < 110; i += 18) { ctx.fillStyle = "#2a2038"; ctx.fillRect(x + i, top - 10, 9, 8); }
			const temblor = z.tiembla ? Math.sin(t * 60) * 2 : 0;
			const cy = sy(z.alto + 80);
			ctx.strokeStyle = "#c9cfe6";
			ctx.lineWidth = 2;
			ctx.beginPath();
			ctx.moveTo(x - 30, top + 2); ctx.lineTo(x - 40 + temblor, cy);
			ctx.moveTo(x + 30, top + 2); ctx.lineTo(x + 40 + temblor, cy);
			ctx.stroke();
			ctx.fillStyle = z.color;
			ctx.fillRect(x - z.w / 2 + temblor, cy, z.w, 80);
			ctx.fillStyle = "rgba(0,0,0,0.25)";
			for (let i = 6; i < z.w; i += 12) ctx.fillRect(x - z.w / 2 + i + temblor, cy + 5, 3, 70);
			if (z.tiembla) escribir("!", x + temblor, cy - 16, 22, CONFIG.colores.peligro);
			ctx.fillStyle = alfa("#000000", 0.25 + 0.4 * (1 - z.alto / 200));
			ctx.beginPath(); ctx.ellipse(x, sy(0) + 2, z.w / 2, 6, 0, 0, TAU); ctx.fill();
		}
	}
	for (const b of nivel.bandas) {
		const x = sx(b.x0), w = b.x1 - b.x0, y = sy(0);
		if (x > ANCHO_L || x + w < 0) continue;
		ctx.fillStyle = "#1f1a2c";
		ctx.fillRect(x, y - 2, w, 16);
		ctx.fillStyle = "#4a3f62";
		const off = ((nivel.t * b.vel) % 24 + 24) % 24;
		for (let i = -24; i < w; i += 24) ctx.fillRect(x + i + off, y + 1, 10, 4);
		ctx.fillStyle = b.vel > 0 ? CONFIG.colores.turquesa : CONFIG.colores.naranja;
		for (let i = 30; i < w; i += 90) escribir(b.vel > 0 ? "▶" : "◀", x + i, y + 24, 12, alfa(b.vel > 0 ? CONFIG.colores.turquesa : CONFIG.colores.naranja, 0.8));
	}
}

// ---------- Estaciones (paquete, helipuerto, taller, vehículos, barra, cabina) ----------
function dibujarEstaciones(t) {
	for (const s of nivel.estaciones) {
		const x = sx(s.x), y = sy(s.y);
		if (x < -300 || x > ANCHO_L + 300 || y < -200 || y > ALTO_L + 300) continue;
		if (s.tipo === "paquete" && !s.hecho) {
			const by = y - 12 + Math.sin(t * 3) * 3;
			brillo(CONFIG.colores.turquesa, 14);
			ctx.fillStyle = "#b07a4a";
			rr(ctx, x - 16, by - 14, 32, 26, 4);
			ctx.fill();
			sinBrillo();
			ctx.fillStyle = CONFIG.colores.turquesa;
			ctx.fillRect(x - 16, by - 4, 32, 4);
		} else if (s.tipo === "entrega") {
			const hy = y - (s.despegue || 0) * 300;
			helicoptero(x + 150, hy, t, 1, s.hecho ? 1 : 0.5);
		} else if (s.tipo === "taller") {
			ctx.fillStyle = "#1c1530";
			ctx.fillRect(x - 170, y - 190, 340, 190);
			brillo(CONFIG.colores.violeta, 16);
			ctx.strokeStyle = CONFIG.colores.violeta;
			ctx.lineWidth = 3;
			ctx.strokeRect(x - 170, y - 190, 340, 190);
			escribir("TALLER", x, y - 172, 20, "#e9dcff");
			sinBrillo();
			ctx.fillStyle = "#3a3152";
			ctx.fillRect(x - 110, y - 18, 220, 8);
			const partes = s.partes.length || 1;
			const k = Math.round((s.hechas / partes) * 4);
			autoNeon(s.conduce ? sx(s.conduce.x) : x, y - 22, k, t);
			if (!s.conduce) {
				s.partes.forEach((p, i) => {
					const hecha = i < s.hechas;
					escribir((hecha ? "✓ " : "· ") + p.nombre, x - 150 + i * 100, y - 140, 11, hecha ? "#7dff8a" : "rgba(255,255,255,0.5)", "left", FUENTE, "800");
				});
			}
		} else if (s.tipo === "vehiculo") {
			s.brillo = s.listo ? Math.min(1, (s.brillo || 0) + 0.02) : 0;
			ctx.fillStyle = "#2a1f3e";
			ctx.fillRect(x - 70, y - 6, 140, 6);
			const listo = s.listo;
			if (s.modelo === "lancha") lancha(x, y - 6, t, listo);
			else if (s.modelo === "helicoptero") helicoptero(x, y - 6, t, 0.9, listo ? 1 : 0.35);
			else moto(x, y - 6, t, listo);
			escribir(listo ? "✓ " + s.nombre : s.nombre, x, y - 110, 13, listo ? "#7dff8a" : "#ffffff", "center", FUENTE, "800");
		} else if (s.tipo === "barra") {
			ctx.fillStyle = "#2a1a40";
			ctx.fillRect(x - 90, y - 52, 180, 52);
			ctx.fillStyle = CONFIG.colores.rosa;
			ctx.fillRect(x - 90, y - 52, 180, 4);
			for (let i = 0; i < 4; i++) {
				const cx = x - 60 + i * 40;
				ctx.fillStyle = ["#ff5ec8", "#ffd166", "#21d4c9", "#7dff8a"][i];
				rr(ctx, cx - 7, y - 72, 14, 20, 3);
				ctx.fill();
			}
		} else if (s.tipo === "dj") {
			// la cabina es una plataforma: aquí solo las notas que flotan
			for (let i = 0; i < 3; i++) {
				const ny = y - 140 - ((t * 40 + i * 30) % 90);
				escribir("♪", x - 40 + i * 40, ny, 18, alfa(["#ff5ec8", "#21d4c9", "#ffd166"][i], 1 - ((t * 40 + i * 30) % 90) / 90), "center", FUENTE, "700");
			}
		}
	}
	for (const s of nivel.sacos) {
		const x = sx(s.x), y = sy(0);
		if (x < -60 || x > ANCHO_L + 60) continue;
		ctx.fillStyle = "#3a2a5a";
		ctx.fillRect(x - 40, y - 210, 80, 6);
		ctx.save();
		ctx.translate(x, y - 205);
		ctx.rotate(s.giro);
		ctx.strokeStyle = "#c9cfe6";
		ctx.lineWidth = 2;
		ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, 50); ctx.stroke();
		ctx.fillStyle = "#c2304e";
		rr(ctx, -18, 50, 36, 100, 14);
		ctx.fill();
		ctx.fillStyle = "#ffd166";
		ctx.fillRect(-18, 92, 36, 6);
		ctx.restore();
		if (s.mejor > 1) escribir(`Mejor combo: x${s.mejor}`, x, y - 230, 12, CONFIG.colores.amarillo, "center", FUENTE, "800");
	}
}
function autoNeon(x, y, partes, t) {
	ctx.save();
	ctx.translate(x, y);
	if (partes >= 4) {
		brillo(CONFIG.colores.rosa, 18);
		ctx.fillStyle = alfa(CONFIG.colores.rosa, 0.6 + 0.3 * Math.sin(t * 6));
		ctx.fillRect(-80, -4, 160, 6);
		sinBrillo();
	}
	if (partes >= 2) {
		ctx.fillStyle = "#ff3d8b";
		ctx.beginPath();
		ctx.moveTo(-95, -14); ctx.lineTo(-90, -38); ctx.lineTo(-40, -42); ctx.lineTo(-15, -66);
		ctx.lineTo(45, -66); ctx.lineTo(70, -42); ctx.lineTo(98, -36); ctx.lineTo(100, -14);
		ctx.closePath();
		ctx.fill();
		ctx.fillStyle = "#1a1030";
		ctx.beginPath(); ctx.moveTo(-8, -60); ctx.lineTo(40, -60); ctx.lineTo(60, -42); ctx.lineTo(-30, -42); ctx.fill();
		ctx.fillStyle = "rgba(255,255,255,0.3)";
		ctx.fillRect(-90, -30, 190, 3);
	} else {
		ctx.strokeStyle = "rgba(255,255,255,0.25)";
		ctx.setLineDash([6, 6]);
		ctx.lineWidth = 2;
		ctx.strokeRect(-95, -64, 195, 52);
		ctx.setLineDash([]);
	}
	if (partes >= 3) {
		circulo(ctx, 96, -24, 5, "#fff6c8");
		circulo(ctx, -92, -24, 4, "#ff3b3b");
	}
	if (partes >= 1) {
		for (const wx of [-58, 62]) {
			circulo(ctx, wx, -10, 15, "#121018");
			circulo(ctx, wx, -10, 7, "#9aa3c9");
		}
	}
	ctx.restore();
}
function helicoptero(x, y, t, e, opacidad) {
	ctx.save();
	ctx.translate(x, y);
	ctx.scale(e, e);
	ctx.globalAlpha *= opacidad;
	ctx.fillStyle = "#2b2f4a";
	ctx.fillRect(-60, -6, 120, 5);
	ctx.fillRect(-40, -22, 4, 18);
	ctx.fillRect(36, -22, 4, 18);
	ctx.fillStyle = "#3d6bd6";
	ctx.beginPath(); ctx.ellipse(0, -44, 48, 24, 0, 0, TAU); ctx.fill();
	ctx.fillRect(30, -52, 90, 10);
	ctx.fillStyle = "#9fe6ff";
	ctx.beginPath(); ctx.ellipse(-22, -48, 18, 13, 0, 0, TAU); ctx.fill();
	const aspa = Math.sin(t * 40) * 70;
	ctx.fillStyle = "#1a1d2e";
	ctx.fillRect(-2, -78, 4, 12);
	ctx.fillRect(-Math.abs(aspa), -80, Math.abs(aspa) * 2, 4);
	ctx.fillRect(112, -62, 4, 26);
	circulo(ctx, 118, -47, 3, Math.sin(t * 6) > 0 ? "#ff3b3b" : "#3a1010");
	ctx.restore();
}
function lancha(x, y, t, listo) {
	ctx.save();
	ctx.translate(x, y);
	ctx.globalAlpha *= listo ? 1 : 0.45;
	ctx.fillStyle = "#5a4050";
	ctx.fillRect(-60, -10, 8, 10);
	ctx.fillRect(52, -10, 8, 10);
	ctx.fillStyle = "#f4f4f4";
	ctx.beginPath(); ctx.moveTo(-80, -40); ctx.lineTo(90, -40); ctx.lineTo(70, -12); ctx.lineTo(-70, -12); ctx.fill();
	ctx.fillStyle = CONFIG.colores.turquesa;
	ctx.fillRect(-72, -26, 150, 5);
	ctx.fillStyle = "#1a1030";
	ctx.beginPath(); ctx.moveTo(-10, -40); ctx.lineTo(10, -62); ctx.lineTo(40, -62); ctx.lineTo(44, -40); ctx.fill();
	ctx.restore();
	void t;
}
function moto(x, y, t, listo) {
	ctx.save();
	ctx.translate(x, y);
	ctx.globalAlpha *= listo ? 1 : 0.45;
	circulo(ctx, -38, -16, 16, "#121018");
	circulo(ctx, 40, -16, 16, "#121018");
	circulo(ctx, -38, -16, 6, "#9aa3c9");
	circulo(ctx, 40, -16, 6, "#9aa3c9");
	ctx.fillStyle = CONFIG.colores.amarillo;
	ctx.beginPath(); ctx.moveTo(-40, -22); ctx.lineTo(-10, -44); ctx.lineTo(30, -46); ctx.lineTo(42, -24); ctx.lineTo(10, -20); ctx.fill();
	ctx.fillStyle = "#1a1030";
	ctx.fillRect(-20, -52, 30, 8);
	ctx.strokeStyle = "#c9cfe6";
	ctx.lineWidth = 3;
	ctx.beginPath(); ctx.moveTo(30, -46); ctx.lineTo(36, -62); ctx.stroke();
	if (listo) circulo(ctx, 44, -40, 4, "#fff6c8");
	ctx.restore();
	void t;
}

// ---------- Zonas especiales ----------
function dibujarArena(t) {
	const A = nivel.arena;
	if (!A) return;
	if (A.tipo === "esquiva" && A.activa) {
		for (const o of A.objetos) {
			const x = sx(o.x), y = sy(o.y);
			if (o.arriba) {
				ctx.fillStyle = "#2b2f4a";
				ctx.fillRect(x - 22, y - o.h + 8, 44, 10);
				for (const d of [-20, 20]) { ctx.fillStyle = "rgba(200,220,255,0.6)"; ctx.fillRect(x + d - 10, y - o.h + 4, 20, 2); }
				circulo(ctx, x, y - o.h + 18, 4, Math.sin(t * 12) > 0 ? "#ff3b3b" : "#ffffff");
			} else {
				ctx.save();
				ctx.translate(x, y - o.h / 2);
				ctx.rotate(-o.giro);
				circulo(ctx, 0, 0, o.h / 2, "#141018");
				circulo(ctx, 0, 0, o.h / 4, "#6b6f88");
				ctx.fillStyle = "#141018";
				ctx.fillRect(-2, -o.h / 4, 4, o.h / 2);
				ctx.restore();
			}
		}
		for (const f of A.focos) {
			const x = sx(f.x), y = sy(0);
			const hx = x + Math.sin(t * 0.7) * 30, hy = 70;
			ctx.fillStyle = "rgba(255,250,210,0.10)";
			ctx.beginPath(); ctx.moveTo(hx - 6, hy); ctx.lineTo(x - f.r, y); ctx.lineTo(x + f.r, y); ctx.lineTo(hx + 6, hy); ctx.fill();
			ctx.fillStyle = "rgba(255,250,210,0.45)";
			ctx.beginPath(); ctx.ellipse(x, y, f.r, 12, 0, 0, TAU); ctx.fill();
			helicoptero(hx, hy + 30, t, 0.5, 1);
		}
	}
	if (A.tipo === "dron" && A.activa) {
		const dx = sx(A.dron.x), dy = sy(ALTO_DRON) + Math.sin(t * 3) * 4;
		ctx.fillStyle = "#2b2f4a";
		rr(ctx, dx - 26, dy - 8, 52, 14, 5);
		ctx.fill();
		for (const d of [-30, 30]) {
			ctx.fillStyle = "rgba(200,220,255,0.6)";
			ctx.fillRect(dx + d - 14, dy - 14, 28, 3);
			ctx.fillStyle = "#1a1d2e";
			ctx.fillRect(dx + d - 2, dy - 12, 4, 6);
		}
		circulo(ctx, dx, dy + 6, 4, CONFIG.colores.turquesa);
		for (const c of A.cartas) {
			const x = sx(c.x), y = sy(c.y);
			const desv = c.enPiso && c.vida < 0.5 ? c.vida / 0.5 : 1;
			ctx.save();
			ctx.globalAlpha *= desv;
			const col = c.trampa ? CONFIG.colores.naranja : CONFIG.colores.turquesa;
			brillo(col, 10);
			ctx.fillStyle = c.trampa ? "#2a1410" : "#0f2430";
			rr(ctx, x - 46, y - 48, 92, 46, 8);
			ctx.fill();
			ctx.strokeStyle = col;
			ctx.lineWidth = 2.5;
			ctx.stroke();
			sinBrillo();
			escribir(c.trampa ? "⚠ " + c.texto : c.texto, x, y - 25, 13, c.trampa ? "#ffd2b8" : "#d8fbff", "center", FUENTE, "900");
			ctx.restore();
		}
	}
}

// ---------- Casetes, salida y marcador de objetivo ----------
function dibujarCasetes(t) {
	for (const c of nivel.casetes) {
		if (c.tomado || (c.etapa !== undefined && c.etapa > nivel.etapa)) continue;
		const x = sx(c.x), y = sy(c.y) + Math.sin(t * 2 + c.i) * 4;
		if (x < -30 || x > ANCHO_L + 30 || y < -30 || y > ALTO_L + 30) continue;
		const d = Math.hypot(heroe.x - c.x, heroe.y + 50 - c.y);
		const cerca = clamp(1 - (d - 60) / 260, 0.18, 1);
		ctx.save();
		ctx.globalAlpha = cerca;
		if (cerca > 0.5) brillo(CONFIG.colores.rosa, 16 * cerca);
		ctx.fillStyle = "#2a1a40";
		rr(ctx, x - 15, y - 10, 30, 20, 3);
		ctx.fill();
		ctx.fillStyle = CONFIG.colores.rosa;
		ctx.fillRect(x - 15, y - 10, 30, 6);
		sinBrillo();
		circulo(ctx, x - 6, y + 2, 3.5, "#f4f4f4");
		circulo(ctx, x + 6, y + 2, 3.5, "#f4f4f4");
		ctx.restore();
	}
}
function dibujarSalida(t) {
	const s = nivel.salida;
	if (!s) return;
	const x = sx(s.x), y = sy(s.y);
	if (x < -150 || x > ANCHO_L + 150) return;
	const lista = s.lista();
	const col = lista ? CONFIG.colores.dinero : "rgba(255,255,255,0.3)";
	ctx.fillStyle = "#2a2140";
	ctx.fillRect(x - 70, y - 170, 8, 170);
	ctx.fillRect(x + 62, y - 170, 8, 170);
	if (lista) brillo(col, 16);
	ctx.fillStyle = "#140c22";
	rr(ctx, x - 80, y - 200, 160, 40, 8);
	ctx.fill();
	ctx.strokeStyle = col;
	ctx.lineWidth = 3;
	ctx.stroke();
	escribir(s.texto + " ▶", x, y - 180, 18, lista ? "#eafff0" : "rgba(255,255,255,0.4)");
	sinBrillo();
	void t;
}
function dibujarMarcador(obj, t) {
	if (!obj || nivel.pelea || (nivel.arena && nivel.arena.activa)) return;
	const x = sx(obj.x), y = sy(obj.y);
	if (x < -40 || x > ANCHO_L + 40 || y < -40 || y > ALTO_L + 60) return;
	const p = 0.5 + 0.5 * Math.sin(t * 3);
	ctx.fillStyle = degradado(y - 160, y, [[0, alfa(CONFIG.colores.amarillo, 0)], [1, alfa(CONFIG.colores.amarillo, 0.22 + p * 0.1)]]);
	ctx.fillRect(x - 26, y - 160, 52, 160);
	ctx.strokeStyle = alfa(CONFIG.colores.amarillo, 0.7);
	ctx.lineWidth = 2;
	ctx.beginPath();
	ctx.ellipse(x, y, 26 + p * 4, 7, 0, 0, TAU);
	ctx.stroke();
}
function dibujarFachadasNeon(t) {
	// los letreros de la calle: apagados hasta que pasas cerca
	for (const f of nivel.fachadas) {
		const x = sx(f.x + f.w / 2), y = sy(f.alto) + 4;
		if (x < -300 || x > ANCHO_L + 300 || !f.letrero) continue;
		ctx.font = `900 italic 30px ${FUENTE_T}`;
		const w = ctx.measureText(f.letrero).width + 34;
		ctx.lineWidth = 3;
		if (f.encendida) {
			const parpadeo = f.prendido < 1 ? (Math.random() < 0.5 ? 0.3 : 1) : 1;
			brillo(f.color, 18);
			ctx.strokeStyle = alfa(f.color, parpadeo);
			rr(ctx, x - w / 2, y + 10, w, 46, 10);
			ctx.stroke();
			escribir(f.letrero, x, y + 34, 30, alfa(mezclar(f.color, "#ffffff", 0.55), parpadeo), "center", FUENTE_T, "900 italic");
			sinBrillo();
		} else {
			ctx.strokeStyle = "rgba(120,110,140,0.35)";
			rr(ctx, x - w / 2, y + 10, w, 46, 10);
			ctx.stroke();
			escribir(f.letrero, x, y + 34, 30, "rgba(120,110,140,0.35)", "center", FUENTE_T, "900 italic");
		}
	}
	void t;
}

// ---------- Efectos: lluvia, chispas, fuegos y textos ----------
function dibujarLluvia(t, intensidad) {
	if (intensidad <= 0.02) return;
	ctx.strokeStyle = `rgba(190,200,255,${0.35 * intensidad})`;
	ctx.lineWidth = 1;
	ctx.beginPath();
	const n = Math.floor(140 * intensidad);
	for (let i = 0; i < n; i++) {
		const x = (((i * 97.3 + t * 90 - cam.x * 0.3) % (ANCHO_L + 40)) + ANCHO_L + 40) % (ANCHO_L + 40) - 20;
		const y = (i * 53.1 + t * 900) % (ALTO_L + 40) - 20;
		ctx.moveTo(x, y);
		ctx.lineTo(x - 4, y + 16);
	}
	ctx.stroke();
}
function dibujarFx() {
	for (const p of nivel.fx) {
		const k = p.vida / p.max;
		ctx.fillStyle = alfa(p.color, k);
		ctx.fillRect(sx(p.x) - p.tam / 2, sy(p.y) - p.tam / 2, p.tam, p.tam);
	}
	for (const f of nivel.textos) {
		const k = f.vida / f.max;
		ctx.save();
		ctx.globalAlpha = clamp(k * 2, 0, 1);
		ctx.font = `900 italic 16px ${FUENTE_T}`;
		ctx.textAlign = "center";
		ctx.textBaseline = "middle";
		ctx.lineWidth = 4;
		ctx.strokeStyle = "rgba(10,6,22,0.85)";
		const y = sy(f.y) - (1 - k) * 40;
		ctx.strokeText(f.texto, sx(f.x), y);
		ctx.fillStyle = f.color;
		ctx.fillText(f.texto, sx(f.x), y);
		ctx.restore();
	}
}
function dibujarFuegos(t) {
	const F = nivel.fuegos;
	if (Math.random() < 0.05 && F.length < 260) {
		const x = cam.x + 80 + Math.random() * (ANCHO_L - 160), y = cam.y + 260 + Math.random() * 160;
		const c = ["#ff3d8b", "#21d4c9", "#ffd166", "#7dff8a", "#b98cff"][Math.floor(Math.random() * 5)];
		for (let i = 0; i < 36; i++) {
			const a = (i / 36) * TAU, v = 90 + Math.random() * 40;
			F.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, vida: 1.6, c });
		}
		if (Math.random() < 0.5) Sonido.efecto("fuegos");
	}
	for (const p of F) {
		ctx.fillStyle = alfa(p.c, clamp(p.vida, 0, 1));
		ctx.fillRect(sx(p.x) - 1.5, sy(p.y) - 1.5, 3, 3);
	}
	void t;
}
