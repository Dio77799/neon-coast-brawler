"use strict";
/* Ruta Neón · el mapa de la ciudad: la costa, los distritos (con candado hasta
   terminar el anterior), las rutas, el desafío final y una sorpresa en el mar. */

// Dónde va cada distrito en el mapa (0 a 1 dentro del área del mapa), en el
// orden de distritos.js; "arriba" pone su nombre sobre el círculo.
// Un distrito puede traer el suyo: mapa: { x, y, arriba: true }.
const POS_MAPA = [[0.11, 0.76], [0.34, 0.64], [0.21, 0.32], [0.47, 0.17, "arriba"], [0.74, 0.33], [0.82, 0.64], [0.56, 0.84], [0.53, 0.45]];
const etiquetaArriba = (i) => {
	const d = DISTRITOS[i];
	return d.mapa ? !!d.mapa.arriba : (POS_MAPA[i] || [])[2] === "arriba";
};
const COSTA = [[0.04, 0.16], [0.2, 0.08], [0.4, 0.1], [0.58, 0.07], [0.74, 0.16], [0.82, 0.3], [0.77, 0.47], [0.9, 0.56], [0.93, 0.75], [0.8, 0.86], [0.62, 0.93], [0.45, 0.88], [0.3, 0.93], [0.12, 0.88], [0.04, 0.62]];
const mapa = { sel: 0, carta: null, area: { x: 0, y: 0, w: 1, h: 1 }, barco: 0, hover: -1, chispas: [] };

const principales = () => DISTRITOS.filter((d) => !d.extra && !d.final);
function abiertoDistrito(i) {
	const d = DISTRITOS[i];
	if (!d) return false;
	if (esPruebas()) return true;
	if (d.final) return principales().every((x) => progreso.completos[x.id]);
	if (d.extra) return !d.abreCon || !!progreso.completos[d.abreCon];
	const ps = principales();
	const k = ps.indexOf(d);
	return k <= 0 || !!progreso.completos[ps[k - 1].id];
}
function posPin(i) {
	const d = DISTRITOS[i];
	const p = d.mapa ? [d.mapa.x, d.mapa.y] : POS_MAPA[i] || [0.1 + ((i * 0.13) % 0.8), 0.5];
	const A = mapa.area;
	return [A.x + p[0] * A.w, A.y + p[1] * A.h];
}
function calcularArea() {
	let izq = 16;
	const r = ui.telefono.getBoundingClientRect();
	if (window.innerWidth >= 900 && r.width > 0) izq = (r.right + 16) * (ANCHO_L / window.innerWidth);
	mapa.area = { x: izq + 10, y: 70, w: Math.max(200, ANCHO_L - izq - 40), h: Math.max(200, ALTO_L - 120) };
}

function actualizarMapa(dt) {
	calcularArea();
	mapa.barco += dt;
	for (const c of mapa.chispas) { c.vida -= dt; c.x += c.vx * dt; c.y += c.vy * dt; c.vy += 300 * dt; }
	mapa.chispas = mapa.chispas.filter((c) => c.vida > 0);
	if (!ui.inicio.hidden) return;
	if (hayModal()) { if (tomar("salir") || tomar("accion")) cerrarModales(); return; }
	if (mapa.carta !== null) {
		if (tomar("accion")) entrarDistrito(mapa.carta);
		else if (tomar("salir")) cerrarCarta();
		return;
	}
	const n = DISTRITOS.length;
	if (tomar("der")) { mapa.sel = (mapa.sel + 1) % n; Sonido.efecto("toque"); }
	if (tomar("izq")) { mapa.sel = (mapa.sel + n - 1) % n; Sonido.efecto("toque"); }
	if (tomar("accion")) elegirDistrito(mapa.sel);
}
function elegirDistrito(i) {
	mapa.sel = i;
	const d = DISTRITOS[i];
	if (!abiertoDistrito(i)) {
		Sonido.efecto("error");
		avisoTelefono(d.final ? CONFIG.textos.bloqueadoFinal : CONFIG.textos.bloqueado);
		return;
	}
	abrirCarta(i);
}
function aLogico(e) {
	return [(e.clientX / window.innerWidth) * ANCHO_L, (e.clientY / window.innerHeight) * ALTO_L];
}
function pinEn(x, y) {
	for (let i = 0; i < DISTRITOS.length; i++) {
		const [px, py] = posPin(i);
		if (Math.hypot(px - x, py - y) < 34) return i;
	}
	return -1;
}
function posBarco() {
	const A = mapa.area, k = ((mapa.barco * 0.025) % 1.2) - 0.1;
	return [A.x + A.w * (1.02 - k), A.y + A.h * 0.985 + Math.sin(mapa.barco * 2) * 2];
}
function tocarMapa(e) {
	if (!ui.inicio.hidden || hayModal() || mapa.carta !== null) return;
	const [x, y] = aLogico(e);
	const i = pinEn(x, y);
	if (i >= 0) { elegirDistrito(i); return; }
	const [bx, by] = posBarco();
	if (Math.hypot(bx - x, by - y) < 30) {
		Sonido.efecto("moneda");
		for (let k = 0; k < 24; k++) mapa.chispas.push({ x: bx, y: by, vx: (Math.random() - 0.5) * 160, vy: -60 - Math.random() * 140, vida: 0.9, c: k % 2 ? "#9fe6ff" : "#ffffff" });
		if (!progreso.sorpresa) {
			progreso.sorpresa = true;
			progreso.dinero += CONFIG.premios.sorpresa;
			guardarProgreso();
			refrescarTelefono();
			avisoTelefono(`¡Sorpresa! +${dineroTexto(CONFIG.premios.sorpresa)}`);
		}
	}
}
function moverEnMapa(e) {
	const [x, y] = aLogico(e);
	mapa.hover = pinEn(x, y);
	lienzo.classList.toggle("mano", mapa.hover >= 0);
}

// ---------- Dibujo del mapa ----------
function caminoCosta(A) {
	const p = COSTA.map(([x, y]) => [A.x + x * A.w, A.y + y * A.h]);
	ctx.beginPath();
	const m = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
	let s = m(p[p.length - 1], p[0]);
	ctx.moveTo(s[0], s[1]);
	for (let i = 0; i < p.length; i++) {
		const q = m(p[i], p[(i + 1) % p.length]);
		ctx.quadraticCurveTo(p[i][0], p[i][1], q[0], q[1]);
	}
	ctx.closePath();
}
function dibujarMapa(t) {
	calcularArea();
	const A = mapa.area, C = CONFIG.colores;
	ctx.fillStyle = degradado(0, ALTO_L, [[0, "#140a33"], [0.5, "#0b0a2a"], [1, "#07061c"]]);
	ctx.fillRect(0, 0, ANCHO_L, ALTO_L);
	const atardecer = ctx.createRadialGradient(ANCHO_L * 0.8, -40, 20, ANCHO_L * 0.8, -40, ALTO_L * 0.9);
	atardecer.addColorStop(0, "rgba(255,110,120,0.35)");
	atardecer.addColorStop(1, "rgba(255,110,120,0)");
	ctx.fillStyle = atardecer;
	ctx.fillRect(0, 0, ANCHO_L, ALTO_L);
	ctx.strokeStyle = "rgba(120,200,255,0.06)";
	ctx.lineWidth = 1;
	for (let x = (t * 6) % 40; x < ANCHO_L; x += 40) { ctx.beginPath(); ctx.moveTo(x, 0); ctx.lineTo(x, ALTO_L); ctx.stroke(); }
	for (let y = 0; y < ALTO_L; y += 40) { ctx.beginPath(); ctx.moveTo(0, y); ctx.lineTo(ANCHO_L, y); ctx.stroke(); }
	// islas
	for (const [ix, iy, r] of [[0.95, 0.22, 0.03], [0.88, 0.95, 0.025], [0.02, 0.97, 0.02]]) {
		ctx.fillStyle = "#1d1540";
		ctx.beginPath();
		ctx.ellipse(A.x + ix * A.w, A.y + iy * A.h, r * A.w, r * A.h * 0.7, 0, 0, TAU);
		ctx.fill();
	}
	// la tierra
	brillo(C.rosa, 20);
	caminoCosta(A);
	ctx.fillStyle = "#1d1540";
	ctx.fill();
	sinBrillo();
	ctx.save();
	caminoCosta(A);
	ctx.clip();
	ctx.fillStyle = degradado(A.y, A.y + A.h, [[0, "#2a1a55"], [1, "#1a1238"]]);
	ctx.fillRect(A.x - 40, A.y - 40, A.w + 80, A.h + 80);
	ctx.strokeStyle = "rgba(255,255,255,0.05)";
	ctx.lineWidth = 2;
	for (let i = 0; i < 14; i++) {
		ctx.beginPath(); ctx.moveTo(A.x + (i / 14) * A.w, A.y); ctx.lineTo(A.x + (i / 14) * A.w + 60, A.y + A.h); ctx.stroke();
		ctx.beginPath(); ctx.moveTo(A.x, A.y + (i / 14) * A.h); ctx.lineTo(A.x + A.w, A.y + (i / 14) * A.h - 30); ctx.stroke();
	}
	ctx.restore();
	caminoCosta(A);
	ctx.strokeStyle = alfa(C.rosa, 0.85);
	ctx.lineWidth = 2.5;
	ctx.stroke();
	ctx.strokeStyle = alfa(C.naranja, 0.35);
	ctx.lineWidth = 7;
	ctx.stroke();
	// rutas
	const ps = principales();
	const tramo = (i, j, estado) => {
		const [x1, y1] = posPin(i), [x2, y2] = posPin(j);
		const cx = (x1 + x2) / 2 + (y2 - y1) * 0.15, cy = (y1 + y2) / 2 - (x2 - x1) * 0.15;
		ctx.lineWidth = 3.5;
		ctx.strokeStyle = estado === "hecho" ? alfa(C.turquesa, 0.9) : estado === "abierto" ? alfa(C.amarillo, 0.85) : "rgba(255,255,255,0.15)";
		ctx.setLineDash(estado === "hecho" ? [] : [8, 8]);
		ctx.lineDashOffset = -t * 20;
		ctx.beginPath();
		ctx.moveTo(x1, y1);
		ctx.quadraticCurveTo(cx, cy, x2, y2);
		ctx.stroke();
		ctx.setLineDash([]);
		if (estado !== "cerrado") {
			for (let k = 0; k < 2; k++) {
				const u = (t * 0.12 + k * 0.5) % 1;
				const x = (1 - u) * (1 - u) * x1 + 2 * (1 - u) * u * cx + u * u * x2;
				const y = (1 - u) * (1 - u) * y1 + 2 * (1 - u) * u * cy + u * u * y2;
				circulo(ctx, x, y, 2.6, k ? "#fff6c8" : "#ff3b3b");
			}
		}
	};
	const idx = (d) => DISTRITOS.indexOf(d);
	for (let k = 0; k + 1 < ps.length; k++) {
		const hecho = progreso.completos[ps[k].id];
		tramo(idx(ps[k]), idx(ps[k + 1]), hecho && progreso.completos[ps[k + 1].id] ? "hecho" : hecho ? "abierto" : "cerrado");
	}
	DISTRITOS.forEach((d, i) => {
		const estado = progreso.completos[d.id] ? "hecho" : abiertoDistrito(i) ? "abierto" : "cerrado";
		const origen = d.extra && d.abreCon ? DISTRITOS.find((x) => x.id === d.abreCon) : null;
		if (origen) tramo(idx(origen), i, estado);
		if (d.final && ps.length) tramo(idx(ps[ps.length - 1]), i, estado);
	});
	// el barco (tócalo)
	const [bx, by] = posBarco();
	ctx.fillStyle = "rgba(255,255,255,0.25)";
	ctx.fillRect(bx + 14, by + 3, 30, 2);
	ctx.fillStyle = "#f4f4f4";
	ctx.beginPath(); ctx.moveTo(bx - 16, by - 4); ctx.lineTo(bx + 16, by - 4); ctx.lineTo(bx + 11, by + 4); ctx.lineTo(bx - 12, by + 4); ctx.fill();
	ctx.fillStyle = C.turquesa;
	ctx.fillRect(bx - 4, by - 11, 10, 7);
	for (const c of mapa.chispas) { ctx.fillStyle = alfa(c.c, c.vida); ctx.fillRect(c.x, c.y, 3, 3); }
	// los distritos
	DISTRITOS.forEach((d, i) => dibujarPin(d, i, t));
	// título
	textoHud(CONFIG.ciudad.toUpperCase(), A.x + 6, ALTO_L - 26, 15, "rgba(255,255,255,0.55)");
	textoHud(esTactil ? "Toca un distrito" : "← → elige · Enter abre · o haz clic", ANCHO_L - 16, ALTO_L - 26, 12, "rgba(255,255,255,0.5)", "right");
	if (window.innerWidth >= 900 || !document.body.classList.contains("tel-abierto")) {
		textoHud(CONFIG.titulo, A.x + A.w / 2, 34, 30, C.rosa, "center");
		escribir(CONFIG.subtitulo, A.x + A.w / 2, 60, 13, "rgba(255,255,255,0.7)", "center", FUENTE, "700");
	}
}
function dibujarPin(d, i, t) {
	const [x, y] = posPin(i);
	const C = CONFIG.colores;
	const abierto = abiertoDistrito(i), hecho = !!progreso.completos[d.id], sel = mapa.sel === i;
	const r = d.final ? 25 : d.extra ? 19 : 22;
	const color = d.color || C.rosa;
	if (sel || mapa.hover === i) {
		const p = (t * 1.4) % 1;
		ctx.strokeStyle = alfa(abierto ? color : "#ffffff", 1 - p);
		ctx.lineWidth = 3;
		ctx.beginPath(); ctx.arc(x, y, r + 6 + p * 18, 0, TAU); ctx.stroke();
	}
	if (abierto) brillo(color, 18);
	circulo(ctx, x, y, r, abierto ? color : "#3a3450");
	sinBrillo();
	circulo(ctx, x, y, r - 5, "#140c26");
	const n = principales().indexOf(d) + 1;
	if (!abierto) {
		ctx.strokeStyle = "rgba(255,255,255,0.7)";
		ctx.lineWidth = 2.5;
		ctx.beginPath(); ctx.arc(x, y - 4, 5.5, Math.PI, TAU); ctx.stroke();
		ctx.fillStyle = "rgba(255,255,255,0.7)";
		ctx.fillRect(x - 7.5, y - 4, 15, 11);
	} else escribir(d.final ? "★" : d.extra ? "♪" : String(n), x, y + 1, d.final ? 20 : 17, color, "center");
	if (hecho) {
		circulo(ctx, x + r * 0.75, y - r * 0.75, 8, C.dinero);
		escribir("✓", x + r * 0.75, y - r * 0.75 + 0.5, 11, "#062010", "center", FUENTE, "900");
	}
	ctx.font = `900 italic 13px ${FUENTE_T}`;
	const w = ctx.measureText(d.nombre.toUpperCase()).width + 18;
	const arriba = etiquetaArriba(i);
	const ly = arriba ? y - r - 28 : y + r + 6;
	ctx.fillStyle = sel ? "rgba(10,6,22,0.92)" : "rgba(10,6,22,0.7)";
	rr(ctx, x - w / 2, ly, w, 22, 11);
	ctx.fill();
	if (sel) { ctx.strokeStyle = alfa(color, 0.9); ctx.lineWidth = 1.5; ctx.stroke(); }
	escribir(d.nombre.toUpperCase(), x, ly + 11.5, 13, abierto ? "#ffffff" : "rgba(255,255,255,0.45)", "center", FUENTE_T, "900 italic");
	if (sel) {
		const r2 = CONFIG.estilos[progreso.estilo] || CONFIG.estilos[0];
		const by = (arriba ? y + r + 26 : y - r - 26) + Math.sin(t * 4) * 3;
		ctx.save();
		ctx.beginPath(); ctx.arc(x, by, 15, 0, TAU); ctx.clip();
		ctx.fillStyle = "#21d4c9";
		ctx.fillRect(x - 16, by - 16, 32, 32);
		persona(ctx, x - 1, by + 92, r2, { dir: 1, escala: 1.15, sinSombra: true, t: 0 });
		ctx.restore();
		ctx.strokeStyle = "#ffffff";
		ctx.lineWidth = 2;
		ctx.beginPath(); ctx.arc(x, by, 15, 0, TAU); ctx.stroke();
		ctx.fillStyle = "#ffffff";
		ctx.beginPath(); ctx.moveTo(x - 5, by + 15); ctx.lineTo(x + 5, by + 15); ctx.lineTo(x, by + 22); ctx.fill();
	}
}
