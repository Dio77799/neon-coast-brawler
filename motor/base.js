"use strict";
/* Ruta Neón · base: el lienzo, utilidades, el guardado, el teclado y el sonido. */

// ---------- Lienzo ----------
// Se dibuja en "unidades lógicas": la pantalla mide 540 de alto (o más en
// pantallas angostas) y el ancho que dé la ventana.
const lienzo = document.getElementById("lienzo");
const ctx = lienzo.getContext("2d");
let escala = 1; // píxeles reales por unidad lógica
let ANCHO_L = 960; // ancho lógico visible
let ALTO_L = 540; // alto lógico visible
let SUELO_P = 450; // en qué altura de la pantalla queda el suelo

function redimensionar() {
	const dpr = Math.min(window.devicePixelRatio || 1, 2);
	const w = Math.max(1, window.innerWidth);
	const h = Math.max(1, window.innerHeight);
	lienzo.width = Math.round(w * dpr);
	lienzo.height = Math.round(h * dpr);
	escala = Math.min(lienzo.height / 540, lienzo.width / 640);
	ANCHO_L = lienzo.width / escala;
	ALTO_L = lienzo.height / escala;
	SUELO_P = ALTO_L - 90;
}

// ---------- Utilidades ----------
const clamp = (v, a, b) => (v < a ? a : v > b ? b : v);
const lerp = (a, b, t) => a + (b - a) * t;
const TAU = Math.PI * 2;

// Números al azar que se repiten igual con la misma semilla
function azar(semilla) {
	let s = semilla >>> 0;
	return () => {
		s = (s + 0x6d2b79f5) >>> 0;
		let t = s;
		t = Math.imul(t ^ (t >>> 15), t | 1);
		t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
		return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
	};
}

function barajar(lista) {
	const a = lista.slice();
	for (let i = a.length - 1; i > 0; i--) {
		const j = Math.floor(Math.random() * (i + 1));
		[a[i], a[j]] = [a[j], a[i]];
	}
	return a;
}

function hexRgb(h) {
	let s = String(h || "#000000").replace("#", "");
	if (s.length === 3) s = s.split("").map((c) => c + c).join("");
	const n = parseInt(s, 16) || 0;
	return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
function mezclar(a, b, t) {
	const x = hexRgb(a), y = hexRgb(b);
	const c = (i) => Math.round(lerp(x[i], y[i], clamp(t, 0, 1)));
	return `rgb(${c(0)},${c(1)},${c(2)})`;
}
function alfa(c, a) {
	const [r, g, b] = hexRgb(c);
	return `rgba(${r},${g},${b},${clamp(a, 0, 1)})`;
}
const dineroTexto = (n) => CONFIG.moneda + String(Math.max(0, Math.round(n))).replace(/\B(?=(\d{3})+(?!\d))/g, ",");

// ---------- Guardado (solo en este navegador; no sale a ningún lado) ----------
const CLAVE_GUARDADO = "ruta-neon/v1";
const progreso = {
	nombre: "",
	estilo: 0,
	completos: {}, // id del distrito → true
	casetes: {}, // id del distrito → [índices encontrados]
	contactos: {}, // contactos con los que ya hablaste (dan un corazón la primera vez)
	vidasExtra: 0,
	dinero: 0,
	facil: false,
	sonido: true,
	ayudaVista: false,
	sorpresa: false,
	vencidos: 0, // enemigos vencidos
	perfectos: 0, // bloqueos perfectos
	licencia: "", // fecha en que se venció al último jefe
};
function cargarProgreso() {
	try {
		const g = JSON.parse(localStorage.getItem(CLAVE_GUARDADO) || "null");
		if (g && typeof g === "object") Object.assign(progreso, g);
	} catch (e) { /* sin guardado: se juega igual */ }
}
function guardarProgreso() {
	try { localStorage.setItem(CLAVE_GUARDADO, JSON.stringify(progreso)); } catch (e) { /* sin guardado */ }
}
function borrarProgreso() {
	const conservar = { facil: progreso.facil, sonido: progreso.sonido, ayudaVista: true };
	try { localStorage.removeItem(CLAVE_GUARDADO); } catch (e) { /* nada */ }
	Object.assign(progreso, { nombre: "", estilo: 0, completos: {}, casetes: {}, contactos: {}, vidasExtra: 0, dinero: 0, sorpresa: false, vencidos: 0, perfectos: 0, licencia: "" }, conservar);
	guardarProgreso();
}
const esPruebas = () => progreso.nombre.trim().toUpperCase() === String(CONFIG.nombrePruebas || "").toUpperCase() && !!CONFIG.nombrePruebas;

// ---------- Teclado y botones táctiles ----------
const teclas = {}; // acción → se mantiene presionada
const pulsos = {}; // acción → se presionó (se consume una vez)
const TECLAS = {
	ArrowLeft: "izq", KeyA: "izq", ArrowRight: "der", KeyD: "der",
	ArrowUp: "saltar", KeyW: "saltar", Space: "saltar",
	ArrowDown: "agachar", KeyS: "agachar",
	ShiftLeft: "correr", ShiftRight: "correr", KeyQ: "correr",
	KeyE: "accion", Enter: "accion", NumpadEnter: "accion",
	KeyJ: "atacar", KeyF: "atacar", KeyX: "atacar",
	KeyK: "escudo", KeyG: "escudo", KeyC: "escudo",
	Escape: "salir",
};
function presionar(a) {
	if (!teclas[a]) pulsos[a] = true;
	teclas[a] = true;
}
function soltar(a) { teclas[a] = false; }
function tomar(a) {
	if (pulsos[a]) { pulsos[a] = false; return true; }
	return false;
}
function limpiarPulsos() { for (const k in pulsos) pulsos[k] = false; }
function soltarTodo() { for (const k in teclas) teclas[k] = false; limpiarPulsos(); }

window.addEventListener("keydown", (e) => {
	const a = TECLAS[e.code];
	Sonido.iniciar();
	if (!a) return;
	const t = e.target;
	if (t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA")) {
		if (e.code === "Enter" || e.code === "Escape") t.blur();
		return;
	}
	if (t && t.tagName === "BUTTON" && (e.code === "Enter" || e.code === "Space")) return; // lo atiende el botón
	if (a !== "salir" && a !== "accion") e.preventDefault();
	if (e.repeat) { teclas[a] = true; return; }
	presionar(a);
});
window.addEventListener("keyup", (e) => {
	const a = TECLAS[e.code];
	if (a) soltar(a);
});
window.addEventListener("blur", soltarTodo);
// Un botón clicado no se queda con el foco (si no, Espacio lo volvería a tocar)
document.addEventListener("click", (e) => {
	const b = e.target.closest && e.target.closest("button");
	if (b) setTimeout(() => b.blur(), 0);
});

// ---------- Sonido: efectos y música 8 bits armados con Web Audio (sin archivos) ----------
const PISTAS = {
	// acordes: [bajo, nota, nota, nota] en números MIDI; un compás por acorde
	mapa: { bpm: 86, acordes: [[41, 57, 60, 64], [43, 59, 62, 67], [40, 55, 59, 64], [45, 57, 60, 64]],
		bajo: "x.......x...x...", arpegio: [0, 1, 2, 1], cadaArp: 2, bombo: "", caja: "", plato: "....x.......x...", onda: "triangle" },
	nivel: { bpm: 104, acordes: [[45, 57, 60, 64], [41, 57, 60, 65], [48, 55, 60, 64], [43, 55, 59, 62]],
		bajo: "x.x.x.x.x.x.x.xx", arpegio: [0, 1, 2, 1, 2, 0, 1, 2], cadaArp: 1, bombo: "x.......x.......", caja: "....x.......x...", plato: "x.x.x.x.x.x.x.x.", onda: "square" },
	club: { bpm: 120, acordes: [[38, 57, 62, 65], [46, 58, 62, 65], [48, 55, 60, 64], [45, 57, 61, 64]],
		bajo: "..x...x...x...x.", arpegio: [0, 2, 1, 2], cadaArp: 2, bombo: "x...x...x...x...", caja: "....x.......x...", plato: "..x...x...x...x.", onda: "square" },
};
const midi = (m) => 440 * Math.pow(2, (m - 69) / 12);

const Sonido = {
	ac: null, master: null, bus: null, mus: null, ruidoBuf: null,
	pista: null, paso: 0, prox: 0, reloj: null,
	iniciar() {
		if (this.ac) { if (this.ac.state === "suspended" && !document.hidden) this.ac.resume(); return; }
		const AC = window.AudioContext || window.webkitAudioContext;
		if (!AC) return;
		try { this.ac = new AC(); } catch (e) { return; }
		this.master = this.ac.createGain();
		this.master.gain.value = progreso.sonido ? 0.55 : 0;
		this.master.connect(this.ac.destination);
		this.bus = this.ac.createGain();
		this.bus.gain.value = 0.6;
		this.bus.connect(this.master);
		const filtro = this.ac.createBiquadFilter();
		filtro.type = "lowpass";
		filtro.frequency.value = 2600;
		filtro.connect(this.master);
		this.mus = this.ac.createGain();
		this.mus.gain.value = 0.2;
		this.mus.connect(filtro);
		const n = this.ac.sampleRate;
		this.ruidoBuf = this.ac.createBuffer(1, n, n);
		const d = this.ruidoBuf.getChannelData(0);
		for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
		if (this.pista) this.musica(this.pista, true);
	},
	activo(si) {
		progreso.sonido = si;
		guardarProgreso();
		if (this.master) this.master.gain.setTargetAtTime(si ? 0.55 : 0, this.ac.currentTime, 0.05);
	},
	nota(f, t, dur, tipo, vol, destino, fin) {
		const o = this.ac.createOscillator();
		const g = this.ac.createGain();
		o.type = tipo;
		o.frequency.setValueAtTime(f, t);
		if (fin) o.frequency.exponentialRampToValueAtTime(fin, t + dur);
		g.gain.setValueAtTime(0.0001, t);
		g.gain.exponentialRampToValueAtTime(vol, t + 0.008);
		g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
		o.connect(g);
		g.connect(destino || this.bus);
		o.start(t);
		o.stop(t + dur + 0.03);
	},
	ruido(t, dur, vol, frec, tipo, destino) {
		const s = this.ac.createBufferSource();
		s.buffer = this.ruidoBuf;
		const f = this.ac.createBiquadFilter();
		f.type = tipo || "highpass";
		f.frequency.value = frec;
		const g = this.ac.createGain();
		g.gain.setValueAtTime(vol, t);
		g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
		s.connect(f);
		f.connect(g);
		g.connect(destino || this.bus);
		s.start(t, Math.random() * 0.5, dur + 0.02);
	},
	efecto(nombre) {
		if (!this.ac || !progreso.sonido) return;
		const t = this.ac.currentTime;
		const n = (f, d, ti, v, dt, fin) => this.nota(f, t + (dt || 0), d, ti, v, null, fin);
		switch (nombre) {
			case "salto": n(300, 0.14, "square", 0.12, 0, 620); break;
			case "moneda": n(988, 0.07, "square", 0.12); n(1319, 0.16, "square", 0.12, 0.06); break;
			case "golpe": this.ruido(t, 0.18, 0.3, 500, "lowpass"); n(160, 0.22, "sawtooth", 0.2, 0, 55); break;
			case "caida": n(500, 0.4, "triangle", 0.18, 0, 90); break;
			case "acierto": [523, 659, 784, 1047].forEach((f, i) => n(f, 0.15, "triangle", 0.2, i * 0.06)); break;
			case "error": n(233, 0.28, "sawtooth", 0.16, 0, 110); n(220, 0.28, "square", 0.08, 0.02, 100); break;
			case "hablar": n(700 + Math.random() * 120, 0.04, "square", 0.05); break;
			case "abrir": n(180, 0.4, "triangle", 0.2, 0, 900); this.ruido(t, 0.3, 0.08, 2500); break;
			case "pieza": n(880, 0.09, "triangle", 0.2); n(1175, 0.14, "triangle", 0.2, 0.06); break;
			case "turbo": n(200, 0.6, "sawtooth", 0.12, 0, 1600); n(400, 0.6, "square", 0.06, 0.05, 2400); break;
			case "bocina": n(98, 1.3, "sawtooth", 0.22); n(73, 1.3, "square", 0.12); break;
			case "golpeSeco": this.ruido(t, 0.25, 0.25, 180, "lowpass"); n(70, 0.25, "sine", 0.35, 0, 40); break;
			case "fuegos": this.ruido(t, 0.5, 0.18, 900, "bandpass"); break;
			case "motor": n(70, 1.2, "sawtooth", 0.16, 0, 220); n(140, 1.2, "square", 0.06, 0, 440); break;
			case "victoria": [523, 659, 784, 659, 784, 1047, 1319].forEach((f, i) => n(f, i === 6 ? 0.5 : 0.14, "square", 0.13, i * 0.11)); break;
			case "toque": n(1500, 0.05, "square", 0.06); break;
			// combate
			case "puno": this.ruido(t, 0.06, 0.12, 2200, "bandpass"); n(260, 0.06, "square", 0.05, 0, 180); break;
			case "fuerte": this.ruido(t, 0.1, 0.2, 1400, "bandpass"); n(200, 0.12, "sawtooth", 0.1, 0, 90); break;
			case "impacto": this.ruido(t, 0.09, 0.28, 900, "lowpass"); n(120, 0.1, "square", 0.14, 0, 60); break;
			case "bloqueo": n(1250, 0.09, "triangle", 0.16, 0, 900); this.ruido(t, 0.06, 0.08, 4000); break;
			case "perfecto": [1568, 2093, 2637].forEach((f, i) => n(f, 0.12, "triangle", 0.15, i * 0.035)); break;
			case "rotura": this.ruido(t, 0.35, 0.25, 3000); n(600, 0.35, "sawtooth", 0.12, 0, 120); break;
			case "clank": n(900, 0.08, "square", 0.1, 0, 700); n(1300, 0.08, "square", 0.06, 0.01, 1100); break;
			case "lanzar": n(500, 0.18, "triangle", 0.1, 0, 1100); break;
			case "onda": this.ruido(t, 0.5, 0.3, 140, "lowpass"); n(55, 0.5, "sine", 0.4, 0, 30); break;
			case "rugido": n(90, 0.8, "sawtooth", 0.2, 0, 60); n(135, 0.8, "sawtooth", 0.12, 0, 80); this.ruido(t, 0.7, 0.12, 300, "lowpass"); break;
			case "aviso": n(880, 0.07, "square", 0.08); n(880, 0.07, "square", 0.08, 0.1); break;
			case "derrota": n(400, 0.3, "square", 0.1, 0, 80); this.ruido(t, 0.25, 0.12, 700, "lowpass"); break;
		}
	},
	musica(nombre, forzar) {
		if (this.pista === nombre && !forzar) return;
		this.pista = nombre;
		if (!this.ac) return;
		clearInterval(this.reloj);
		this.reloj = null;
		if (!nombre || !PISTAS[nombre]) return;
		this.paso = 0;
		this.prox = this.ac.currentTime + 0.08;
		this.reloj = setInterval(() => this.programar(), 30);
	},
	programar() {
		const p = PISTAS[this.pista];
		if (!p || !this.ac || this.ac.state !== "running") return;
		const dur = 60 / p.bpm / 4; // una semicorchea
		while (this.prox < this.ac.currentTime + 0.14) {
			const s = this.paso % 16;
			const ac = p.acordes[Math.floor(this.paso / 16) % p.acordes.length];
			const t = this.prox;
			if (p.bajo[s] === "x") this.nota(midi(ac[0]), t, dur * 1.8, "sawtooth", 0.22, this.mus);
			if (s % p.cadaArp === 0) {
				const k = p.arpegio[(s / p.cadaArp) % p.arpegio.length];
				this.nota(midi(ac[1 + k] + 12), t, dur * 0.9, p.onda, 0.07, this.mus);
			}
			if (p.bombo[s] === "x") this.nota(130, t, 0.16, "sine", 0.5, this.mus, 42);
			if (p.caja[s] === "x") this.ruido(t, 0.12, 0.16, 1800, "bandpass", this.mus);
			if (p.plato[s] === "x") this.ruido(t, 0.035, 0.05, 7000, "highpass", this.mus);
			this.prox += dur;
			this.paso++;
		}
	},
};
document.addEventListener("visibilitychange", () => {
	if (!Sonido.ac) return;
	if (document.hidden) Sonido.ac.suspend();
	else Sonido.ac.resume().then(() => { Sonido.prox = Sonido.ac.currentTime + 0.05; });
});
