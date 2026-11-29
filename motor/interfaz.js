"use strict";
/* Ruta Neón · la interfaz en HTML: el teléfono del mapa, la carta de cada
   distrito, los diálogos, la colección, la ayuda, la licencia y los
   controles táctiles y de mouse. */

const esTactil = (window.matchMedia && window.matchMedia("(pointer: coarse)").matches) || "ontouchstart" in window;
const $ = (id) => document.getElementById(id);
const ui = {
	inicio: $("inicio"), telefono: $("telefono"), btnTelefono: $("btnTelefono"),
	telHora: $("telHora"), telTitulo: $("telTitulo"), telSub: $("telSub"), nombre: $("nombre"), estilos: $("estilos"),
	btnSonido: $("btnSonido"), btnFacil: $("btnFacil"), telDinero: $("telDinero"), telEstrellas: $("telEstrellas"),
	btnColeccion: $("btnColeccion"), btnAyuda: $("btnAyuda"), btnLicencia: $("btnLicencia"), btnBorrar: $("btnBorrar"), telAviso: $("telAviso"),
	carta: $("carta"), cartaArte: $("cartaArte"), cartaNum: $("cartaNum"), cartaEtq: $("cartaEtq"), cartaNombre: $("cartaNombre"),
	cartaResumen: $("cartaResumen"), cartaObjetivos: $("cartaObjetivos"), cartaEstado: $("cartaEstado"), cartaIniciar: $("cartaIniciar"), cartaCerrar: $("cartaCerrar"),
	dialogo: $("dialogo"), retrato: $("retrato"), dlgNombre: $("dlgNombre"), dlgTexto: $("dlgTexto"), dlgPista: $("dlgPista"),
	btnMapa: $("btnMapa"), tactil: $("tactil"), girar: $("girar"),
	ayuda: $("ayuda"), coleccion: $("coleccion"), listaColeccion: $("listaColeccion"),
	licencia: $("licencia"), licFoto: $("licFoto"), licNombre: $("licNombre"), licNumero: $("licNumero"), licFecha: $("licFecha"),
	licDatos: $("licDatos"), licTitulo: $("licTitulo"), licTexto: $("licTexto"), btnImprimir: $("btnImprimir"),
};

// ---------- Retratos (dibujados con la misma función que el juego) ----------
function dibujarRetrato(lienzoR, ropaR, fondo) {
	const k = lienzoR.getContext("2d");
	const w = lienzoR.width, h = lienzoR.height;
	k.setTransform(1, 0, 0, 1, 0, 0);
	k.clearRect(0, 0, w, h);
	const g = k.createLinearGradient(0, 0, w, h);
	g.addColorStop(0, fondo || "#ff3d8b");
	g.addColorStop(1, "#2a0f4d");
	k.fillStyle = g;
	k.fillRect(0, 0, w, h);
	const e = w / 44;
	persona(k, w * 0.46, h * 2.25, ropaR, { dir: 1, escala: e, sinSombra: true, t: 0 });
}

// ---------- Diálogos ----------
const dlg = { lineas: [], i: 0, mostrados: 0, alTerminar: null, activo: false };
function mostrarDialogo(nombre, ropaR, lineas, alTerminar) {
	dlg.lineas = lineas && lineas.length ? lineas : ["..."];
	dlg.i = 0;
	dlg.mostrados = 0;
	dlg.alTerminar = alTerminar || null;
	dlg.activo = true;
	J.modo = "dialogo";
	soltarTodo();
	heroe.vx = 0;
	heroe.atk = null;
	heroe.escudo = false;
	heroe.brilloEscudo = 0;
	ui.dlgNombre.textContent = nombre;
	dibujarRetrato(ui.retrato, ropaR, "#21d4c9");
	ui.dlgTexto.textContent = "";
	ui.dialogo.hidden = false;
}
function actualizarDialogo(dt) {
	if (!dlg.activo) return;
	const linea = dlg.lineas[dlg.i] || "";
	if (dlg.mostrados < linea.length) {
		const antes = Math.floor(dlg.mostrados);
		dlg.mostrados = Math.min(linea.length, dlg.mostrados + dt * 55);
		if (Math.floor(dlg.mostrados) > antes && antes % 3 === 0) Sonido.efecto("hablar");
		ui.dlgTexto.textContent = linea.slice(0, Math.floor(dlg.mostrados));
	}
	ui.dlgPista.textContent = `${dlg.i + 1}/${dlg.lineas.length}  ·  ${esTactil ? "Toca para seguir" : "E o Enter para seguir"}`;
	if (tomar("accion") || tomar("saltar") || tomar("atacar")) avanzarDialogo();
}
function avanzarDialogo() {
	if (!dlg.activo) return;
	const linea = dlg.lineas[dlg.i] || "";
	if (dlg.mostrados < linea.length) {
		dlg.mostrados = linea.length;
		ui.dlgTexto.textContent = linea;
		return;
	}
	dlg.i++;
	dlg.mostrados = 0;
	if (dlg.i >= dlg.lineas.length) cerrarDialogo(true);
}
function cerrarDialogo(terminado) {
	if (!dlg.activo) return;
	dlg.activo = false;
	ui.dialogo.hidden = true;
	if (J.modo === "dialogo") J.modo = "jugar";
	soltarTodo();
	const fn = dlg.alTerminar;
	dlg.alTerminar = null;
	if (terminado && fn) fn();
}
ui.dialogo.addEventListener("pointerdown", (e) => { e.preventDefault(); avanzarDialogo(); });

// ---------- El teléfono (panel del mapa) ----------
function prepararTelefono() {
	ui.telTitulo.textContent = CONFIG.titulo;
	ui.telSub.textContent = CONFIG.subtitulo;
	document.title = CONFIG.titulo;
	ui.nombre.value = progreso.nombre;
	ui.nombre.addEventListener("input", () => {
		progreso.nombre = ui.nombre.value.replace(/\s+/g, " ").slice(0, 24);
		guardarProgreso();
		refrescarTelefono();
	});
	CONFIG.estilos.forEach((r, i) => {
		const b = document.createElement("button");
		b.className = "estilo";
		b.type = "button";
		b.setAttribute("aria-label", r.etiqueta || `Estilo ${i + 1}`);
		const c = document.createElement("canvas");
		c.width = 120;
		c.height = 120;
		b.appendChild(c);
		b.addEventListener("click", () => { progreso.estilo = i; guardarProgreso(); refrescarTelefono(); Sonido.efecto("toque"); });
		ui.estilos.appendChild(b);
		dibujarRetrato(c, r, ["#ff3d8b", "#21d4c9", "#ffd166", "#7b3fe4"][i % 4]);
	});
	ui.btnSonido.addEventListener("click", () => { Sonido.iniciar(); Sonido.activo(!progreso.sonido); refrescarTelefono(); });
	ui.btnFacil.addEventListener("click", () => { progreso.facil = !progreso.facil; guardarProgreso(); refrescarTelefono(); Sonido.efecto("toque"); });
	ui.btnColeccion.addEventListener("click", abrirColeccion);
	ui.btnAyuda.addEventListener("click", () => abrirModal(ui.ayuda));
	ui.btnLicencia.addEventListener("click", abrirLicencia);
	let confirmar = 0;
	ui.btnBorrar.addEventListener("click", () => {
		if (Date.now() - confirmar < 3000) {
			borrarProgreso();
			ui.nombre.value = "";
			mapa.sel = 0;
			refrescarTelefono();
			avisoTelefono("Listo: empiezas de cero.");
			ui.btnBorrar.textContent = "↻ Empezar de cero";
			confirmar = 0;
		} else {
			confirmar = Date.now();
			ui.btnBorrar.textContent = "¿Seguro? Toca otra vez";
			setTimeout(() => { ui.btnBorrar.textContent = "↻ Empezar de cero"; }, 3000);
		}
	});
	ui.btnTelefono.addEventListener("click", () => document.body.classList.toggle("tel-abierto"));
	document.querySelectorAll("[data-cerrar]").forEach((b) => b.addEventListener("click", cerrarModales));
	ui.cartaIniciar.addEventListener("click", () => { if (mapa.carta !== null) entrarDistrito(mapa.carta); });
	ui.cartaCerrar.addEventListener("click", cerrarCarta);
	ui.btnMapa.addEventListener("click", () => volverAlMapa(false));
	ui.btnImprimir.addEventListener("click", () => window.print());
	const reloj = () => {
		const h = new Date();
		ui.telHora.textContent = String(h.getHours()).padStart(2, "0") + ":" + String(h.getMinutes()).padStart(2, "0");
	};
	reloj();
	setInterval(reloj, 20000);
	refrescarTelefono();
}
function refrescarTelefono() {
	ui.btnSonido.textContent = "♪ Sonido: " + (progreso.sonido ? "sí" : "no");
	ui.btnSonido.classList.toggle("encendido", progreso.sonido);
	ui.btnFacil.textContent = "Modo fácil: " + (progreso.facil ? "sí" : "no");
	ui.btnFacil.classList.toggle("encendido", progreso.facil);
	ui.telDinero.textContent = dineroTexto(progreso.dinero);
	const ps = principales();
	ui.telEstrellas.textContent = ps.map((d) => (progreso.completos[d.id] ? "★" : "☆")).join("");
	ui.btnLicencia.hidden = !(progreso.licencia || esPruebas());
	[...ui.estilos.children].forEach((b, i) => b.classList.toggle("elegido", i === progreso.estilo));
	ui.nombre.classList.toggle("falta", !progreso.nombre.trim());
}
function avisoTelefono(texto) {
	ui.telAviso.textContent = texto;
	ui.telAviso.classList.remove("ver");
	void ui.telAviso.offsetWidth;
	ui.telAviso.classList.add("ver");
	if (!document.body.classList.contains("tel-abierto")) document.body.classList.add("tel-abierto");
}
function enfocarNombre() {
	document.body.classList.add("tel-abierto");
	ui.nombre.classList.remove("sacude");
	void ui.nombre.offsetWidth;
	ui.nombre.classList.add("sacude");
	ui.nombre.focus();
}

// ---------- La carta de un distrito ----------
function abrirCarta(i) {
	const d = DISTRITOS[i];
	mapa.carta = i;
	const n = principales().indexOf(d) + 1;
	ui.cartaNum.textContent = d.final ? "★" : d.extra ? "+" : String(n).padStart(2, "0");
	ui.cartaEtq.textContent = d.final ? "DESAFÍO FINAL" : d.extra ? "DISTRITO EXTRA" : `DISTRITO ${n} DE ${principales().length}`;
	ui.cartaNombre.textContent = d.nombre;
	ui.cartaResumen.textContent = d.resumen || "";
	ui.cartaObjetivos.innerHTML = "";
	(d.objetivos || []).forEach((o) => {
		const li = document.createElement("li");
		li.textContent = o;
		ui.cartaObjetivos.appendChild(li);
	});
	ui.cartaEstado.textContent = progreso.completos[d.id] ? "✓ Completado · puedes jugarlo otra vez" : "";
	ui.carta.style.setProperty("--c", d.color || CONFIG.colores.rosa);
	ui.carta.hidden = false;
	Sonido.efecto("abrir");
}
function cerrarCarta() {
	mapa.carta = null;
	ui.carta.hidden = true;
}

// ---------- Ventanas: ayuda, colección, licencia ----------
function abrirModal(m) {
	cerrarModales();
	m.hidden = false;
	Sonido.efecto("toque");
}
function cerrarModales() {
	for (const m of [ui.ayuda, ui.coleccion, ui.licencia]) m.hidden = true;
}
const hayModal = () => !ui.ayuda.hidden || !ui.coleccion.hidden || !ui.licencia.hidden;

function abrirColeccion() {
	ui.listaColeccion.innerHTML = "";
	for (const d of DISTRITOS) {
		if (!d.casetes) continue;
		const n = (progreso.casetes[d.id] || []).length;
		const li = document.createElement("li");
		const t = document.createElement("strong");
		t.textContent = d.nombre;
		const c = document.createElement("span");
		c.className = "casetes";
		c.textContent = "▮".repeat(n) + "▯".repeat(Math.max(0, d.casetes - n)) + `  ${n}/${d.casetes}`;
		const p = document.createElement("small");
		p.textContent = n >= d.casetes ? "¡Completo!" : d.pista || "";
		li.append(t, c, p);
		ui.listaColeccion.appendChild(li);
	}
	abrirModal(ui.coleccion);
}

function abrirLicencia() {
	const ps = principales();
	const hechos = ps.filter((d) => progreso.completos[d.id]).length;
	let casetes = 0, total = 0;
	for (const d of DISTRITOS) { total += d.casetes || 0; casetes += Math.min(d.casetes || 0, (progreso.casetes[d.id] || []).length); }
	const nombre = progreso.nombre.trim() || "—";
	let h = 7;
	for (const ch of nombre) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
	ui.licTitulo.textContent = CONFIG.textos.licenciaTitulo;
	ui.licTexto.textContent = CONFIG.textos.licenciaTexto;
	ui.licNombre.textContent = nombre;
	ui.licNumero.textContent = "N.º RN-" + String(h % 100000).padStart(5, "0");
	ui.licFecha.textContent = progreso.licencia || new Date().toLocaleDateString("es");
	ui.licDatos.innerHTML = "";
	const datos = [
		["Distritos", `${hechos}/${ps.length}`],
		["Último jefe", progreso.licencia ? "Vencido" : "Pendiente"],
		["Enemigos vencidos", String(progreso.vencidos || 0)],
		["Bloqueos perfectos", String(progreso.perfectos || 0)],
		["Casetes", `${casetes}/${total}`],
		["Dinero", dineroTexto(progreso.dinero)],
	];
	for (const [k, v] of datos) {
		const dt = document.createElement("dt");
		dt.textContent = k;
		const dd = document.createElement("dd");
		dd.textContent = v;
		ui.licDatos.append(dt, dd);
	}
	dibujarRetrato(ui.licFoto, CONFIG.estilos[progreso.estilo] || CONFIG.estilos[0], "#21d4c9");
	abrirModal(ui.licencia);
}

// ---------- Controles táctiles y de mouse ----------
function prepararControles() {
	if (esTactil) document.body.classList.add("es-tactil");
	for (const b of document.querySelectorAll("#tactil [data-a]")) {
		const a = b.dataset.a;
		const on = (e) => {
			e.preventDefault();
			Sonido.iniciar();
			presionar(a);
			b.classList.add("activo");
			if (b.setPointerCapture) try { b.setPointerCapture(e.pointerId); } catch (err) { /* nada */ }
		};
		const off = (e) => {
			e.preventDefault();
			soltar(a);
			b.classList.remove("activo");
		};
		b.addEventListener("pointerdown", on);
		b.addEventListener("pointerup", off);
		b.addEventListener("pointercancel", off);
		b.addEventListener("lostpointercapture", off);
		b.addEventListener("contextmenu", (e) => e.preventDefault());
	}
	// En el nivel: clic izquierdo = golpe, clic derecho (mantener) = escudo
	lienzo.addEventListener("contextmenu", (e) => e.preventDefault());
	lienzo.addEventListener("pointerdown", (e) => {
		Sonido.iniciar();
		if (J.pantalla === "mapa") { tocarMapa(e); return; }
		if (e.pointerType === "touch") return;
		if (e.button === 2) presionar("escudo");
		else if (e.button === 0) presionar("atacar");
	});
	window.addEventListener("pointerup", (e) => {
		if (e.pointerType === "touch") return;
		if (e.button === 2) soltar("escudo");
		if (e.button === 0) soltar("atacar");
	});
	lienzo.addEventListener("pointermove", (e) => { if (J.pantalla === "mapa") moverEnMapa(e); });
}
