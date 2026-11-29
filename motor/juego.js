"use strict";
/* Ruta Neón · el juego: estados, entrar y salir de cada distrito, lo que pasa
   al hablar, tomar casetes, terminar, quedarse sin energía, la cámara, el
   dibujo de cada cuadro y el bucle principal. Va al final de index.html. */

const J = { pantalla: "mapa", modo: "jugar", t: 0, anuncios: [], destello: 0, pausaGolpe: 0 };
const cam = { x: 0, y: 0, sac: 0 };

// Algo que pasa dentro de un rato (se cancela solo al salir del nivel)
function programar(seg, fn) {
	if (nivel) nivel.tareas.push({ t: seg, fn });
}
function ganarDinero(n, x, y, silencioso) {
	progreso.dinero += Math.round(n);
	if (!silencioso && nivel) flotar(x, y, "+" + dineroTexto(n), CONFIG.colores.dinero);
}

// ---------- Entrar y salir ----------
function entrarDistrito(i) {
	const d = DISTRITOS[i];
	if (!progreso.nombre.trim()) { cerrarCarta(); avisoTelefono(CONFIG.textos.faltaNombre); enfocarNombre(); return; }
	if (!abiertoDistrito(i)) return;
	cerrarCarta();
	cerrarModales();
	nivel = construirNivel(d, principales().indexOf(d));
	J.pantalla = "nivel";
	J.modo = "jugar";
	J.anuncios = [];
	J.pausaGolpe = 0;
	Object.assign(heroe, { vidas: vidasMax(), doradas: 0, paquete: false, oculto: false, turbo: 0, baile: false, invul: 0.5, combo: 0, comboT: 0, cd: 0, pideGolpe: 0 });
	colocarHeroe(nivel.inicio.x, nivel.inicio.y);
	heroe.dir = 1;
	cam.x = nivel.vertical ? (nivel.largo - ANCHO_L) / 2 : 0;
	cam.y = 0;
	document.body.classList.add("en-nivel");
	document.body.classList.remove("tel-abierto");
	ui.btnMapa.hidden = false;
	ui.tactil.hidden = !esTactil;
	Sonido.musica(d.tipo === "club" ? "club" : "nivel");
	const sub = d.final ? "DESAFÍO FINAL" : d.extra ? "DISTRITO EXTRA" : `DISTRITO ${nivel.indice + 1}`;
	anunciar(d.nombre.toUpperCase(), sub, d.color || CONFIG.colores.rosa, 2.4);
	soltarTodo();
}

function volverAlMapa(terminado) {
	const d = nivel ? nivel.d : null;
	cerrarDialogo(false);
	nivel = null;
	J.pantalla = "mapa";
	J.modo = "jugar";
	J.anuncios = [];
	document.body.classList.remove("en-nivel");
	ui.btnMapa.hidden = true;
	ui.tactil.hidden = true;
	ui.girar.hidden = true;
	guardarProgreso();
	refrescarTelefono();
	Sonido.musica("mapa");
	soltarTodo();
	if (terminado && d) {
		// el mapa se pone sobre lo que sigue
		const siguiente = DISTRITOS.findIndex((x, i) => abiertoDistrito(i) && !progreso.completos[x.id] && !x.extra);
		if (siguiente >= 0) mapa.sel = siguiente;
		if (d.final) abrirLicencia();
		else if (principales().every((x) => progreso.completos[x.id]) && !progreso.licencia) avisoTelefono("¡Se abrió el desafío final!");
	}
}

function completarDistrito() {
	const N = nivel;
	if (!N || N.terminado) return;
	N.terminado = true;
	J.modo = "fin";
	heroe.vx = 0;
	heroe.atk = null;
	heroe.escudo = false;
	const d = N.d, primera = !progreso.completos[d.id];
	progreso.completos[d.id] = true;
	if (primera) ganarDinero(CONFIG.premios.distrito, heroe.x, heroe.y + 160);
	guardarProgreso();
	Sonido.efecto("victoria");
	J.anuncios = [];
	anunciar(CONFIG.textos.superado, d.nombre + (primera ? "   +" + dineroTexto(CONFIG.premios.distrito) : ""), CONFIG.colores.dinero, 3.4);
	programar(3.6, () => volverAlMapa(true));
}

function sinEnergia() {
	if (!nivel || J.modo === "sinEnergia" || nivel.terminado) return;
	cerrarDialogo(false);
	J.modo = "sinEnergia";
	heroe.atk = null;
	heroe.escudo = false;
	J.anuncios = [];
	anunciar(CONFIG.textos.sinEnergia, CONFIG.textos.sinEnergiaSub, CONFIG.colores.peligro, 2);
	Sonido.efecto("caida");
	programar(1.9, () => {
		reiniciarPelea();
		if (nivel.arena && nivel.arena.activa) reiniciarArena(nivel.arena);
		else colocarHeroe(nivel.control.x, nivel.control.y);
		heroe.vidas = vidasMax();
		heroe.doradas = 0;
		heroe.invul = 1.5;
		J.modo = "jugar";
	});
}

// ---------- Lo que se usa y se toma ----------
function hablarCon(n) {
	const primera = !n.hablado;
	n.hablado = true;
	mostrarDialogo(n.rol, n.colores, n.dialogo, () => {
		if (!primera) return;
		if (n.tipo === "contacto" && !progreso.contactos[n.clave]) {
			progreso.contactos[n.clave] = true;
			if (vidasMax() < CONFIG.vidasMaximas) {
				progreso.vidasExtra++;
				heroe.vidas = Math.min(vidasMax(), heroe.vidas + 1);
				flotar(heroe.x, heroe.y + 130, "+1 ♥ MÁXIMO", CONFIG.colores.peligro);
			}
			ganarDinero(CONFIG.premios.contacto, heroe.x, heroe.y + 155);
			Sonido.efecto("moneda");
		}
		nivel.control = { x: heroe.x, y: heroe.y };
		guardarProgreso();
	});
}
function tomarCasete(c) {
	c.tomado = true;
	const id = nivel.d.id;
	const lista = progreso.casetes[id] || (progreso.casetes[id] = []);
	if (!lista.includes(c.i)) lista.push(c.i);
	ganarDinero(CONFIG.premios.casete, c.x, c.y + 30);
	Sonido.efecto("moneda");
	chispas(c.x, c.y, 18, [CONFIG.colores.rosa, "#ffffff"]);
	anunciar("¡CASETE!", `${lista.length} de ${nivel.casetes.length} en este distrito`, CONFIG.colores.rosa, 1.6);
	guardarProgreso();
}
function aparecerEtapa(s) {
	for (const p of nivel.plataformas) if (p.etapa === s) p.aparece = 0;
}
function tomarPaquete(s) {
	s.hecho = true;
	heroe.paquete = true;
	nivel.etapa = 0;
	aparecerEtapa(0);
	Sonido.efecto("pieza");
	anunciar("¡A SUBIR!", "Los andamios ya están armados", CONFIG.colores.turquesa, 2);
}
function izarBandera(s) {
	const B = nivel.banderas.find((b) => b.etapa === s);
	if (B) B.izada = 0.01;
	nivel.etapa = s + 1;
	aparecerEtapa(s + 1);
	Sonido.efecto("abrir");
	const ultima = s + 1 >= nivel.banderas.length;
	anunciar(ultima ? "¡HELIPUERTO LISTO!" : `TRAMO ${s + 2} ARMADO`, CONFIG.textos.sigue, CONFIG.colores.dinero, 1.8);
}
function entregarPaquete(s) {
	s.hecho = true;
	heroe.paquete = false;
	s.despegue = 0.001;
	Sonido.efecto("motor");
	anunciar("¡PAQUETE ENTREGADO!", "", CONFIG.colores.dinero, 2);
	programar(2.4, completarDistrito);
}
function armarParte(taller, k) {
	taller.hechas = k + 1;
	const p = taller.partes[k];
	Sonido.efecto("pieza");
	chispas(taller.x, 60, 22, [CONFIG.colores.violeta, "#ffffff", CONFIG.colores.rosa]);
	anunciar(`PIEZA: ${p ? p.nombre.toUpperCase() : k + 1}`, `${taller.hechas} de ${taller.partes.length}`, CONFIG.colores.violeta, 1.5);
}
function autoListo(taller) {
	taller.listo = true;
	taller.conduce = { x: taller.x, v: 0 };
	heroe.oculto = true;
	nivel.sigue = taller.conduce;
	Sonido.efecto("motor");
	anunciar("¡AUTO LISTO!", "A rodar", CONFIG.colores.dinero, 2);
	programar(2.8, completarDistrito);
}
function vehiculoListo(V) {
	V.listo = true;
	Sonido.efecto("motor");
	chispas(V.x, 60, 24, [CONFIG.colores.dinero, "#ffffff"]);
	const todos = nivel.estaciones.filter((s) => s.tipo === "vehiculo");
	if (todos.every((s) => s.listo)) {
		nivel.final = 1;
		anunciar("¡PLAYA LIBRE!", "Los tres vehículos están listos", CONFIG.colores.dinero, 2.6);
		programar(3.4, completarDistrito);
	} else anunciar(`¡LISTO: ${V.nombre.toUpperCase()}!`, `${todos.filter((s) => s.listo).length} de ${todos.length}`, CONFIG.colores.dinero, 1.6);
}
function finalVencido() {
	progreso.licencia = new Date().toLocaleDateString("es");
	guardarProgreso();
	nivel.final = 1;
	anunciar("¡LA CIUDAD ES TUYA!", "Venciste al último jefe", CONFIG.colores.amarillo, 3);
	programar(3.4, completarDistrito);
}
function beberBatido(s) {
	if (s.usado) { flotar(heroe.x, heroe.y + 130, "Ya tomaste uno", "#ffffff"); return; }
	s.usado = true;
	heroe.turbo = 30;
	heroe.doradas = 2;
	Sonido.efecto("turbo");
	anunciar("¡" + ((s.datos && s.datos.nombre) || "Batido").toUpperCase() + "!", (s.datos && s.datos.texto) || "", CONFIG.colores.amarillo, 2.6);
}
function bailar() {
	heroe.baile = true;
	Sonido.efecto("toque");
	flotar(heroe.x, heroe.y + 130, "♪ ♪ ♪", CONFIG.colores.rosa);
}

// ---------- Cada cuadro, dentro de un nivel ----------
function interacciones() {
	const N = nivel;
	N.cerca = null;
	if (heroe.oculto) return;
	for (const n of N.npcs) {
		if (Math.abs(heroe.x - n.x) > 70 || Math.abs(heroe.y - n.y) > 30) continue;
		if (!n.hablado && n.auto && heroe.enSuelo) { hablarCon(n); return; }
		N.cerca = { x: n.x, y: n.y, texto: "Hablar", usar: () => hablarCon(n) };
		break;
	}
	for (const s of N.estaciones) {
		if (!s.usar || Math.abs(heroe.x - s.x) > (s.rango || 80) || Math.abs(heroe.y - s.y) > 40) continue;
		if (s.auto) { if (s.pendiente()) s.usar(); continue; }
		N.cerca = { x: s.x, y: s.y, texto: s.tipo === "barra" ? "Pedir batido" : s.tipo === "dj" ? "Bailar" : "Usar", usar: () => s.usar() };
	}
	for (const c of N.casetes) {
		if (c.tomado || (c.etapa !== undefined && c.etapa > N.etapa)) continue;
		if (Math.abs(heroe.x - c.x) < 26 && heroe.y + ALTO_H > c.y - 12 && heroe.y < c.y + 12) tomarCasete(c);
	}
	if (N.salida && N.salida.lista() && Math.abs(heroe.x - N.salida.x) < 40 && Math.abs(heroe.y - N.salida.y) < 40) completarDistrito();
	if (N.cerca && tomar("accion")) N.cerca.usar();
}

function objetivoActual() {
	const N = nivel;
	const c = [];
	for (const n of N.npcs) if (!n.hablado && n.auto) c.push({ x: n.x, y: n.y, texto: "Habla con " + n.rol });
	for (const E of N.encuentros) {
		if (E.hecho || (E.etapa !== undefined && E.etapa > N.etapa)) continue;
		let texto;
		if (E.activo) texto = E.jefe && N.jefe ? "Vence a " + N.jefe.def.nombre : "¡Pelea! " + E.nombre;
		else if (E.tipo === "bandera") texto = "Sube a la " + E.nombre.toLowerCase();
		else if (E.tipo === "taller") texto = "Defiende el taller";
		else if (E.jefe && E.oleadas.length === 1) texto = "Enfrenta a " + E.nombre;
		else texto = (E.barrera ? "Abre el paso: " : "Avanza: ") + E.nombre;
		c.push({ x: E.tipo === "bandera" ? (E.x0 + E.x1) / 2 : E.x0 + 60, y: E.y, texto });
	}
	for (const s of N.estaciones) if (s.objetivo && s.pendiente()) c.push({ x: s.x, y: s.y, texto: s.objetivo });
	if (N.arena && !N.arena.hecha) c.push({ x: N.arena.x0 + 100, y: 0, texto: N.arena.objetivo });
	if (N.salida && N.salida.lista()) c.push({ x: N.salida.x, y: N.salida.y, texto: N.tipo === "club" ? "Disfruta el club · la salida está al fondo" : "Ve a la " + N.salida.texto.toLowerCase() });
	if (!c.length) return null;
	return N.vertical ? c.sort((a, b) => a.y - b.y)[0] : c.sort((a, b) => a.x - b.x)[0];
}

function actualizarCalle(dt) {
	const N = nivel;
	if (N.tipo !== "calle") return;
	N.luz = Math.max(N.luz, clamp((heroe.x - 300) / Math.max(1, N.finCalle - 600), 0, 1));
	for (const f of N.fachadas) {
		if (!f.encendida && heroe.x > f.x + 120) { f.encendida = true; f.prendido = 0; Sonido.efecto("toque"); }
		if (f.encendida && f.prendido < 1) f.prendido = Math.min(1, f.prendido + dt * 1.5);
	}
}
function actualizarFinales(dt) {
	const N = nivel;
	if ((N.tipo === "bulevar" || N.tipo === "puerto") && !N.final && N.encuentros.length && N.encuentros.every((E) => E.hecho)) {
		N.final = 1;
		if (N.tipo === "puerto") Sonido.efecto("bocina");
		anunciar("¡TODO ABIERTO!", "Ve a la meta ▶", CONFIG.colores.dinero, 2.2);
	}
	for (const s of N.estaciones) {
		if (s.tipo === "entrega" && s.despegue > 0) s.despegue += dt * 0.5;
		if (s.tipo === "taller" && s.conduce) { s.conduce.v += 420 * dt; s.conduce.x += s.conduce.v * dt; if (Math.random() < 0.5) chispas(s.conduce.x - 100, 20, 1, [CONFIG.colores.rosa]); }
	}
}

function actualizarCamara(dt) {
	const N = nivel;
	let tx, ty = 0;
	const foco = N.sigue || heroe;
	if (N.vertical) {
		tx = N.largo <= ANCHO_L ? (N.largo - ANCHO_L) / 2 : clamp(heroe.x - ANCHO_L / 2, -20, N.largo - ANCHO_L + 20);
		ty = clamp(heroe.y - 150, 0, Math.max(0, N.alto - 260));
	} else if (N.arena && N.arena.activa) tx = N.arena.x0 + N.arena.ancho / 2 - ANCHO_L / 2;
	else if (N.pelea && N.pelea.bloquea) {
		const E = N.pelea;
		tx = E.x1 - E.x0 <= ANCHO_L ? (E.x0 + E.x1) / 2 - ANCHO_L / 2 : clamp(foco.x - ANCHO_L / 2, E.x0, E.x1 - ANCHO_L);
	} else tx = foco.x - ANCHO_L * 0.38 + (N.sigue ? 0 : heroe.dir * 40);
	if (!N.vertical) tx = clamp(tx, 0, Math.max(0, N.largo - ANCHO_L));
	cam.x = lerp(cam.x, tx, 1 - Math.exp(-dt * 6));
	cam.y = lerp(cam.y, ty, 1 - Math.exp(-dt * 5));
}

function actualizarNivel(dt) {
	const N = nivel;
	if (J.pausaGolpe > 0) { J.pausaGolpe -= dt; return; } // un instante quieto al pegar fuerte
	N.t += dt;
	if (N.tareas.length) {
		for (const x of N.tareas) x.t -= dt;
		const listas = N.tareas.filter((x) => x.t <= 0);
		N.tareas = N.tareas.filter((x) => x.t > 0);
		for (const x of listas) { x.fn(); if (!nivel) return; }
	}
	if (J.modo === "dialogo") actualizarDialogo(dt);
	if (tomar("salir")) { volverAlMapa(false); return; }
	actualizarPlataformas(dt);
	if (J.modo === "jugar") actualizarCombateHeroe(dt);
	actualizarHeroe(dt);
	if (J.modo === "jugar") {
		actualizarPeligros(dt);
		actualizarEnemigos(dt);
		actualizarEncuentros(dt);
		actualizarArena(dt);
		interacciones();
	}
	if (!nivel) return;
	actualizarCalle(dt);
	actualizarFinales(dt);
	actualizarEfectos(dt);
	actualizarCamara(dt);
	ui.girar.hidden = !(esTactil && window.innerHeight > window.innerWidth);
}

// ---------- Dibujo de un nivel ----------
const FONDOS = { calle: fondoCalle, bulevar: fondoBulevar, puerto: fondoPuerto, torre: fondoTorre, azotea: fondoAzotea, playa: fondoPlaya, club: fondoClub, final: fondoFinal };
function dibujarNivel(t) {
	const N = nivel;
	const objetivo = N.terminado ? null : objetivoActual();
	ctx.fillStyle = "#07051a"; // se limpia todo: nada del cuadro anterior se queda
	ctx.fillRect(0, 0, ANCHO_L, ALTO_L);
	ctx.save();
	if (cam.sac > 0) ctx.translate((Math.random() - 0.5) * cam.sac, (Math.random() - 0.5) * cam.sac);
	(FONDOS[N.tipo] || fondoCalle)(t);
	dibujarSuelo(t);
	for (const c of N.cajas) dibujarCaja(c);
	for (const p of N.plataformas) dibujarPlataforma(p, t);
	dibujarPeligros(t);
	for (const b of N.barreras) dibujarBarrera(b, t);
	for (const b of N.banderas) dibujarBandera(b, t);
	dibujarEstaciones(t);
	dibujarSalida(t);
	// la calle empieza apagada (gris) y recupera el color a tu paso
	if (N.tipo === "calle" && N.luz < 1) {
		ctx.save();
		ctx.globalCompositeOperation = "saturation";
		ctx.globalAlpha = (1 - N.luz) * 0.92;
		ctx.fillStyle = "#808080";
		ctx.fillRect(0, 0, Math.min(ANCHO_L, sx(N.tunel - 60)), ALTO_L);
		ctx.restore();
	}
	if (N.tipo === "calle") dibujarFachadasNeon(t);
	dibujarMarcador(objetivo, t);
	dibujarCasetes(t);
	for (const n of N.npcs) dibujarNpc(n, t);
	for (const e of N.enemigos) dibujarEnemigo(e, t);
	dibujarHeroe(t);
	dibujarProyectiles(t);
	dibujarArena(t);
	dibujarParedesPelea(t);
	dibujarFx();
	if (N.cerca && J.modo === "jugar") {
		const x = sx(N.cerca.x), y = sy(N.cerca.y) - 150;
		const txt = (esTactil ? "" : "E · ") + N.cerca.texto;
		ctx.font = `900 13px ${FUENTE}`;
		const w = ctx.measureText(txt).width + 20;
		ctx.fillStyle = "rgba(10,6,22,0.85)";
		rr(ctx, x - w / 2, y - 12, w, 24, 12);
		ctx.fill();
		ctx.strokeStyle = CONFIG.colores.amarillo;
		ctx.lineWidth = 1.5;
		ctx.stroke();
		escribir(txt, x, y, 13, "#ffffff", "center", FUENTE, "900");
	}
	if (N.tipo === "calle" && heroe.x < N.finCalle) dibujarLluvia(t, (1 - N.luz) * 0.9 + 0.12);
	ctx.restore();
	if (J.destello > 0) { ctx.fillStyle = `rgba(255,255,255,${J.destello * 0.6})`; ctx.fillRect(0, 0, ANCHO_L, ALTO_L); }
	if (J.modo === "sinEnergia") { ctx.fillStyle = "rgba(60,0,20,0.35)"; ctx.fillRect(0, 0, ANCHO_L, ALTO_L); }
	const vin = ctx.createRadialGradient(ANCHO_L / 2, ALTO_L / 2, ALTO_L * 0.45, ANCHO_L / 2, ALTO_L / 2, ALTO_L * 1.05);
	vin.addColorStop(0, "rgba(0,0,0,0)");
	vin.addColorStop(1, "rgba(0,0,0,0.45)");
	ctx.fillStyle = vin;
	ctx.fillRect(0, 0, ANCHO_L, ALTO_L);
	dibujarHud(t, objetivo);
	dibujarAnuncios();
}

// ---------- Bucle principal ----------
let ultimoCuadro = performance.now();
function cuadro(ahora) {
	const dt = Math.min(0.033, Math.max(0, (ahora - ultimoCuadro) / 1000));
	ultimoCuadro = ahora;
	J.t += dt;
	try {
		if (J.pantalla === "nivel" && nivel) actualizarNivel(dt);
		else actualizarMapa(dt);
		actualizarAnuncios(dt);
		ctx.setTransform(escala, 0, 0, escala, 0, 0);
		if (J.pantalla === "nivel" && nivel) dibujarNivel(J.t);
		else dibujarMapa(J.t);
	} catch (err) {
		console.error(err);
	}
	limpiarPulsos();
	requestAnimationFrame(cuadro);
}

function quitarInicio() {
	if (ui.inicio.hidden) return;
	ui.inicio.hidden = true;
	Sonido.iniciar();
	Sonido.musica("mapa");
	soltarTodo();
	if (!progreso.ayudaVista) {
		progreso.ayudaVista = true;
		guardarProgreso();
		abrirModal(ui.ayuda);
	}
}

// ---------- Arranque ----------
cargarProgreso();
redimensionar();
window.addEventListener("resize", redimensionar);
prepararTelefono();
prepararControles();
$("inicioTitulo").textContent = CONFIG.titulo;
$("inicioSub").textContent = CONFIG.subtitulo;
$("inicioPulsa").textContent = CONFIG.textos.pulsa;
ui.inicio.addEventListener("pointerdown", quitarInicio);
window.addEventListener("keydown", () => { if (!ui.inicio.hidden) setTimeout(quitarInicio, 0); });
requestAnimationFrame(cuadro);
