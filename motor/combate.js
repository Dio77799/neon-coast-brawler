"use strict";
/* Ruta Neón · el combate.
   - Golpe (J/F/X): tres seguidos son un combo; el tercero pega doble, empuja
     y rompe la guardia del pesado.
   - Escudo (mantener K/G/C): para los golpes y los discos de frente; se cansa
     (barra azul) y si se vacía te quedas sin escudo un momento.
   - Bloqueo perfecto: escudo levantado justo antes del golpe. El rival queda
     aturdido (le pegas doble) y los discos se devuelven.
   - Enemigos: matón, rápido (dos golpes), pesado (se cubre), lanzador (de
     lejos) y jefes por fases (golpes, ondas que se saltan, lluvia y embestida).
   - Peleas por tramo (encuentros): se cierra el paso hasta vencer cada oleada. */

const CB = CONFIG.combate;
const ESTADOS_ATAQUE = ["preparar", "atacar"];

// ---------- El personaje: golpe y escudo ----------
function actualizarCombateHeroe(dt) {
	const libre = J.modo === "jugar" && !heroe.oculto;
	const quiere = libre && !!teclas.escudo && heroe.roto <= 0 && !heroe.atk && heroe.estamina > 0;
	if (quiere && !heroe.escudo) heroe.escudoT = 0; // recién levantado: cuenta para el bloqueo perfecto
	heroe.escudo = quiere;
	heroe.escudoT += dt;
	if (heroe.brilloEscudo > 0) heroe.brilloEscudo -= dt;
	if (heroe.escudo) heroe.recargaT = 0;
	else {
		heroe.recargaT += dt;
		if (heroe.recargaT > 0.45 && heroe.roto <= 0) heroe.estamina = Math.min(CB.estamina, heroe.estamina + CB.recarga * dt);
	}
	if (heroe.roto > 0) {
		heroe.roto -= dt;
		if (heroe.roto <= 0) heroe.estamina = CB.estamina * 0.4;
	}

	// El golpe se guarda un instante: así se encadena el combo aunque se presione antes de tiempo
	if (libre && tomar("atacar")) heroe.pideGolpe = 0.28;
	heroe.pideGolpe = (heroe.pideGolpe || 0) - dt;
	heroe.cd -= dt;
	heroe.comboT -= dt;
	if (libre && heroe.pideGolpe > 0 && !heroe.atk && !heroe.escudo && heroe.roto <= 0 && heroe.cd <= 0) {
		heroe.pideGolpe = 0;
		heroe.combo = heroe.comboT > 0 && heroe.combo < 3 ? heroe.combo + 1 : 1;
		const fuerte = heroe.combo === 3;
		heroe.atk = { t: 0, fuerte, n: heroe.combo, dano: CB.danos[heroe.combo - 1] || 1, dados: new Set(), dur: fuerte ? 0.34 : 0.24 };
		heroe.vx = heroe.dir * (fuerte ? 260 : 150); // un paso hacia adelante
		heroe.baile = false;
		Sonido.efecto(fuerte ? "fuerte" : "puno");
	}
	const a = heroe.atk;
	if (a) {
		a.t += dt;
		if (a.t > 0.05 && a.t < 0.05 + (a.fuerte ? 0.12 : 0.09)) pegarAlFrente(a);
		if (a.t >= a.dur) {
			heroe.atk = null;
			heroe.comboT = 0.34;
			heroe.cd = a.fuerte ? 0.22 : 0.03;
			if (a.fuerte) heroe.combo = 0;
		}
	}
}

function cajaGolpe() {
	const x0 = heroe.dir > 0 ? heroe.x + 4 : heroe.x - 4 - CB.alcance;
	return [x0, x0 + CB.alcance, heroe.y + 18, heroe.y + 86];
}
function pegarAlFrente(a) {
	const [x0, x1, y0, y1] = cajaGolpe();
	for (const e of nivel.enemigos) {
		if (!e.vivo || a.dados.has(e) || (e.aparece !== undefined && e.aparece < 1)) continue;
		const m = 18 * e.esc;
		if (e.x + m < x0 || e.x - m > x1 || e.y + 92 * e.esc < y0 || e.y > y1) continue;
		a.dados.add(e);
		recibirGolpeEnemigo(e, a);
	}
	for (const s of nivel.sacos) {
		if (a.dados.has(s) || s.x + 24 < x0 || s.x - 24 > x1 || heroe.y > 70) continue;
		a.dados.add(s);
		golpearSaco(s, a);
	}
}

// ¿Para el escudo este golpe? Devuelve "perfecto", "bloqueado" o null (no lo paró).
function intentarBloqueo(desdeX, desgaste) {
	if (!heroe.escudo || J.modo !== "jugar") return null;
	if ((desdeX - heroe.x) * heroe.dir < -6) return null; // solo de frente
	const frente = heroe.x + heroe.dir * 26;
	if (heroe.escudoT <= CB.bloqueoPerfecto) {
		heroe.escudoT = 9;
		progreso.perfectos = (progreso.perfectos || 0) + 1;
		ganarDinero(CONFIG.premios.perfecto, heroe.x, heroe.y + 150, true);
		flotar(frente, heroe.y + 125, "¡PERFECTO!", CONFIG.colores.escudo);
		Sonido.efecto("perfecto");
		J.pausaGolpe = 0.12;
		heroe.brilloEscudo = 0.35;
		chispas(frente, heroe.y + 55, 18, [CONFIG.colores.escudo, "#ffffff"]);
		return "perfecto";
	}
	heroe.estamina -= desgaste;
	heroe.vx = -heroe.dir * 210;
	heroe.golpe = 0.12;
	heroe.brilloEscudo = 0.2;
	Sonido.efecto("bloqueo");
	chispas(frente, heroe.y + 55, 8, [CONFIG.colores.escudo, "#ffffff"]);
	if (heroe.estamina <= 0) {
		heroe.estamina = 0;
		heroe.roto = CB.roto;
		heroe.escudo = false;
		Sonido.efecto("rotura");
		flotar(heroe.x, heroe.y + 130, "¡SIN ESCUDO!", CONFIG.colores.peligro);
	}
	return "bloqueado";
}

// ---------- Los enemigos ----------
let idEnemigo = 0;
function crearEnemigo(tipo, x, y, zona, extra, E, i) {
	const def = Object.assign({}, CONFIG.enemigos[tipo] || CONFIG.enemigos.maton, extra || {});
	return {
		id: ++idEnemigo, tipo, def, E, x, y, dir: heroe.x < x ? -1 : 1, vx: 0,
		hp: def.vida, hpMax: def.vida, esc: def.escala || 1,
		estado: "acercar", t: 0, dur: 0, espera: 0.6, paso: Math.random() * 6,
		vivo: true, activo: false, cae: 0, flash: 0, invul: 0, conecto: false, golpeN: 0,
		guardia: !!def.guardia, guardiaT: 0, fase: 1, ataque: "golpe", ultimo: "",
		zx0: zona[0], zx1: zona[1], colores: ropaEnemigo(tipo, i || 0, def),
	};
}
function ropaEnemigo(tipo, i, def) {
	const base = { piel: PIELES[(i * 3 + tipo.length) % PIELES.length], pelo: "#120c18", zapatos: "#f4f4f4", acento: def.acento };
	switch (tipo) {
		case "rapido": return Object.assign(base, { camisa: "#162a3a", pantalon: "#0e1a26", peinado: "gorra" });
		case "pesado": return Object.assign(base, { camisa: "#3a2a12", pantalon: "#1d1709", peinado: "rapado", chaqueta: "#5a4318" });
		case "lanzador": return Object.assign(base, { camisa: "#251a3a", pantalon: "#140f22", peinado: "gorro" });
		case "jefe": return Object.assign(base, { camisa: "#1a1020", pantalon: "#120a18", peinado: "rapado", chaqueta: def.acento, lentes: true, cadena: true });
		default: return Object.assign(base, { camisa: "#2a1226", pantalon: "#150a16", peinado: "capucha" });
	}
}
function cambiar(e, estado, dur) {
	e.estado = estado;
	e.t = 0;
	e.dur = dur || 0;
}
function aturdir(e, dur) {
	cambiar(e, "aturdido", dur * (e.def.jefe ? 1.2 : 1));
	e.vx = -e.dir * 120;
}
function puedeAtacar(e) {
	const max = (e.E && e.E.atacantes) || CB.atacantes;
	return nivel.enemigos.filter((o) => o !== e && o.vivo && ESTADOS_ATAQUE.includes(o.estado)).length < max;
}

function actualizarEnemigos(dt) {
	const lento = progreso.facil ? 1.4 : 1;
	for (const e of nivel.enemigos) {
		if (!e.vivo) { e.cae += dt * 1.5; continue; }
		if (!e.activo) continue;
		if (e.aparece !== undefined && e.aparece < 1) { e.aparece = Math.min(1, e.aparece + dt * 2.5); continue; }
		e.t += dt;
		if (e.flash > 0) e.flash -= dt;
		if (e.invul > 0) e.invul -= dt;
		if (e.guardiaT > 0 && (e.guardiaT -= dt) <= 0) e.guardia = true;
		e.x = clamp(e.x + e.vx * dt, e.zx0, e.zx1);
		e.vx *= Math.exp(-dt * 7);
		const def = e.def;
		const dx = heroe.x - e.x, dist = Math.abs(dx);
		const alcanza = Math.abs(heroe.y - e.y) < 50 && !heroe.oculto && J.modo !== "sinEnergia";
		switch (e.estado) {
			case "acercar": {
				if (alcanza) e.dir = dx >= 0 ? 1 : -1;
				let mover = 0;
				if (alcanza) {
					if (def.distancia) {
						if (dist < def.rango - 90) mover = -e.dir; // el lanzador guarda distancia
						else if (dist > def.rango + 60) mover = e.dir;
					} else if (dist > def.rango - 6) mover = e.dir;
					else if (dist < 30) mover = -e.dir * 0.5;
					for (const o of nivel.enemigos) if (o !== e && o.vivo && o.activo && Math.abs(o.x - e.x) < 36) mover += Math.sign(e.x - o.x || 1) * 0.6;
				}
				e.x = clamp(e.x + mover * def.vel * dt, e.zx0, e.zx1);
				e.paso += (Math.abs(mover) * dt * def.vel) / 30;
				e.espera -= dt;
				if (!alcanza || e.espera > 0 || !puedeAtacar(e)) break;
				const cerca = def.distancia ? dist < def.rango + 90 : dist <= def.rango + 4;
				if (cerca) iniciarAtaque(e, false);
				else if (def.jefe) {
					if (Math.random() < 0.6) iniciarAtaque(e, true);
					else e.espera = 0.4;
				}
				break;
			}
			case "preparar":
				if (e.t >= e.dur) atacar(e);
				break;
			case "atacar":
				actualizarAtaque(e, dt, lento);
				break;
			default: // recuperar, golpeado, aturdido, rugido
				if (e.t >= e.dur) {
					cambiar(e, "acercar");
					e.espera = (0.35 + Math.random() * 0.7) * lento;
				}
		}
	}
	nivel.enemigos = nivel.enemigos.filter((e) => e.vivo || e.cae < 1.3);
	actualizarProyectiles(dt);
	actualizarOndas(dt);
	actualizarSacos(dt);
}

function iniciarAtaque(e, deLejos) {
	const lento = progreso.facil ? 1.4 : 1;
	e.golpeN = 0;
	e.ataque = e.def.jefe ? elegirAtaqueJefe(e, deLejos) : e.def.distancia ? "lanzar" : "golpe";
	const prep = { onda: 0.75, embestida: 0.85, lluvia: 0.6 }[e.ataque] || e.def.prep;
	cambiar(e, "preparar", prep * lento);
	if (e.ataque !== "golpe" && e.ataque !== "lanzar") Sonido.efecto("aviso");
}
function atacar(e) {
	cambiar(e, "atacar", e.def.activo);
	e.conecto = false;
	switch (e.ataque) {
		case "golpe": e.vx += e.dir * 180; Sonido.efecto("puno"); break;
		case "lanzar": lanzarDisco(e); break;
		case "onda": lanzarOnda(e); e.dur = 0.25; break;
		case "lluvia": lanzarLluvia(e); e.dur = 0.3; break;
		case "embestida": e.recorrido = 0; e.dur = 3; Sonido.efecto("rugido"); break;
	}
}
function golpesDe(e) {
	return e.def.jefe && e.fase >= 3 ? 3 : e.def.golpes || 1;
}
function actualizarAtaque(e, dt, lento) {
	if (e.ataque === "golpe") {
		if (!e.conecto && heroeEnRango(e)) { e.conecto = true; resolverGolpeAlHeroe(e, e.def.dano, e.def.desgaste); }
		if (e.estado === "atacar" && e.t >= e.dur) {
			e.golpeN++;
			if (e.golpeN < golpesDe(e)) cambiar(e, "preparar", 0.18 * lento);
			else cambiar(e, "recuperar", e.def.recup);
		}
	} else if (e.ataque === "embestida") {
		const paso = 560 * dt * e.dir * (progreso.facil ? 0.8 : 1);
		e.x = clamp(e.x + paso, e.zx0, e.zx1);
		e.recorrido += Math.abs(paso);
		e.paso += dt * 12;
		if (!e.conecto && choca(e.x - 30 * e.esc, e.x + 30 * e.esc, e.y, e.y + 100 * e.esc)) { e.conecto = true; resolverGolpeAlHeroe(e, 2, 70); }
		if (e.estado === "atacar" && (e.recorrido >= 470 || e.x <= e.zx0 || e.x >= e.zx1)) cambiar(e, "recuperar", 1.3);
	} else if (e.t >= e.dur) cambiar(e, "recuperar", e.ataque === "onda" ? 1.0 : e.def.recup);
}
function heroeEnRango(e) {
	const r = e.def.rango + 10;
	const a = e.dir > 0 ? e.x : e.x - r;
	return choca(a, a + r, e.y + 20 * e.esc, e.y + 80 * e.esc);
}
function resolverGolpeAlHeroe(e, dano, desgaste) {
	const r = intentarBloqueo(e.x, desgaste);
	if (r === "perfecto") aturdir(e, CB.aturdido);
	else if (r === "bloqueado") e.vx -= e.dir * 60;
	else golpear(e.x, dano);
}

// El personaje le pega a un enemigo
function recibirGolpeEnemigo(e, a) {
	const def = e.def;
	if (e.invul > 0) return;
	if (!e.activo && e.E && !e.E.activo && !e.E.hecho) activarEncuentro(e.E); // pegarle a uno que espera arranca la pelea
	const porDetras = Math.sign(heroe.x - e.x) === -e.dir;
	const dano = a.dano * (e.estado === "aturdido" ? 2 : 1); // aturdido (antes de este golpe): le entra doble
	// El pesado se cubre de frente: solo le entran el golpe fuerte, por la espalda o aturdido
	if (e.guardia && def.guardia && !porDetras && e.estado !== "aturdido" && e.estado !== "recuperar") {
		if (!a.fuerte) {
			Sonido.efecto("clank");
			chispas(e.x - e.dir * -22, e.y + 60 * e.esc, 6, ["#cfd6ff", "#ffffff"]);
			heroe.vx = -heroe.dir * 240;
			heroe.golpe = 0.12;
			flotar(e.x, e.y + 115 * e.esc, "SE CUBRE", "#cfd6ff");
			return;
		}
		e.guardia = false;
		e.guardiaT = 2.4;
		aturdir(e, 0.9);
		Sonido.efecto("rotura");
		flotar(e.x, e.y + 125 * e.esc, "¡GUARDIA ROTA!", CONFIG.colores.amarillo);
	}
	e.hp -= dano;
	e.flash = 0.12;
	e.vx = (heroe.dir * (a.fuerte ? 300 : 130)) / (def.peso || 1);
	if (!def.jefe && e.estado !== "aturdido") cambiar(e, "golpeado", a.fuerte ? 0.5 : 0.3);
	J.pausaGolpe = a.fuerte ? 0.085 : 0.045;
	sacudir(a.fuerte ? 5 : 2);
	Sonido.efecto("impacto");
	chispas(e.x - heroe.dir * 6, e.y + 60 * e.esc, a.fuerte ? 14 : 7, ["#ffffff", def.acento]);
	if (a.n >= 2) flotar(heroe.x + heroe.dir * 30, heroe.y + 105, a.n === 3 ? "x3 ¡COMBO!" : "x" + a.n, CONFIG.colores.amarillo);
	if (e.hp <= 0) vencer(e);
	else if (def.jefe) revisarFaseJefe(e);
}

function vencer(e) {
	e.vivo = false;
	e.cae = 0;
	e.estado = "cae";
	progreso.vencidos = (progreso.vencidos || 0) + 1;
	ganarDinero(e.def.jefe ? CONFIG.premios.jefe : CONFIG.premios.enemigo, e.x, e.y + 115 * e.esc);
	chispas(e.x, e.y + 50 * e.esc, e.def.jefe ? 40 : 16, [e.def.acento, "#ffffff", CONFIG.colores.amarillo]);
	if (e.def.jefe) {
		Sonido.efecto("victoria");
		J.pausaGolpe = 0.3;
		sacudir(12);
		nivel.ondas = [];
		nivel.proyectiles = [];
		nivel.jefe = null;
	} else Sonido.efecto("derrota");
	guardarProgreso();
}

// ---------- Los jefes ----------
function elegirAtaqueJefe(e, deLejos) {
	const f = e.fase;
	const especiales = ["onda"];
	if (f >= 2) especiales.push("lluvia");
	if (f >= 3) especiales.push("embestida");
	let lista = deLejos ? especiales.slice() : ["golpe", "golpe"].concat(especiales);
	if (lista.length > 1) lista = lista.filter((a) => a === "golpe" || a !== e.ultimo);
	const a = lista[Math.floor(Math.random() * lista.length)];
	e.ultimo = a;
	return a;
}
function revisarFaseJefe(e) {
	const fases = e.def.fases || 2;
	const nueva = Math.min(fases, 1 + Math.floor((1 - e.hp / e.hpMax) * fases));
	if (nueva <= e.fase) return;
	e.fase = nueva;
	e.invul = 1;
	cambiar(e, "rugido", 1);
	Sonido.efecto("rugido");
	sacudir(10);
	anunciar(`FASE ${nueva}`, e.def.nombre, CONFIG.colores.naranja, 1.6);
	if (Math.abs(heroe.x - e.x) < 220) { heroe.vx = Math.sign(heroe.x - e.x || 1) * 440; heroe.golpe = 0.3; }
}

// ---------- Proyectiles y ondas ----------
function lanzarDisco(e) {
	nivel.proyectiles.push({ x: e.x + e.dir * 22, y: e.y + 58 * e.esc, vx: e.dir * 380, vy: 0, g: 0, dueno: "enemigo", vida: 3, giro: 0, color: e.def.acento, dano: e.def.dano, desgaste: e.def.desgaste });
	Sonido.efecto("lanzar");
}
function lanzarLluvia(e) {
	const g = 900, T = 0.95;
	for (const off of [-95, 0, 95]) {
		const tx = clamp(heroe.x + off, e.zx0, e.zx1);
		const x0 = e.x, y0 = e.y + 125 * e.esc, ty = e.y + 50;
		nivel.proyectiles.push({ x: x0, y: y0, vx: (tx - x0) / T, vy: (ty - y0 + 0.5 * g * T * T) / T, g, dueno: "enemigo", vida: 3, giro: 0, color: e.def.acento, dano: 1, desgaste: 30 });
	}
	Sonido.efecto("lanzar");
}
function lanzarOnda(e) {
	const vel = 430 * (progreso.facil ? 0.8 : 1);
	for (const d of [-1, 1]) nivel.ondas.push({ x: e.x + d * 40 * e.esc, y: e.y, dir: d, vel, vida: 2.4, toco: false, zx0: e.zx0 - 30, zx1: e.zx1 + 30, color: e.def.acento });
	Sonido.efecto("onda");
	sacudir(9);
}
function actualizarProyectiles(dt) {
	for (const p of nivel.proyectiles) {
		p.vida -= dt;
		p.vy -= (p.g || 0) * dt;
		p.x += p.vx * dt;
		p.y += p.vy * dt;
		p.giro += dt * 14;
		if (p.y < -8) p.vida = 0;
		if (p.vida <= 0) continue;
		if (p.dueno === "enemigo") {
			if (!choca(p.x - 12, p.x + 12, p.y - 10, p.y + 10)) continue;
			const r = intentarBloqueo(p.x, p.desgaste);
			if (r === "perfecto") {
				// se devuelve y ahora le pega a los enemigos
				p.dueno = "heroe";
				p.vx = heroe.dir * Math.max(480, Math.abs(p.vx) * 1.2);
				p.vy = 0;
				p.g = 0;
				p.vida = 2;
				p.dano = 2;
				p.color = CONFIG.colores.escudo;
			} else if (r === "bloqueado") p.vida = 0;
			else if (golpear(p.x, p.dano)) p.vida = 0;
		} else {
			for (const e of nivel.enemigos) {
				if (!e.vivo || Math.abs(e.x - p.x) > 20 * e.esc || p.y < e.y || p.y > e.y + 92 * e.esc) continue;
				recibirGolpeEnemigo(e, { dano: p.dano, fuerte: true, n: 0, dados: new Set() });
				p.vida = 0;
				break;
			}
		}
	}
	nivel.proyectiles = nivel.proyectiles.filter((p) => p.vida > 0);
}
function actualizarOndas(dt) {
	for (const o of nivel.ondas) {
		o.x += o.dir * o.vel * dt;
		o.vida -= dt;
		if (o.x < o.zx0 || o.x > o.zx1) o.vida = 0;
		if (!o.toco && choca(o.x - 16, o.x + 16, o.y, o.y + 34) && golpear(o.x, 1)) o.toco = true; // no se bloquea: se salta
	}
	nivel.ondas = nivel.ondas.filter((o) => o.vida > 0);
}

// ---------- El saco de práctica (club) ----------
function golpearSaco(s, a) {
	s.vel += heroe.dir * (a.fuerte ? 5 : 2.5);
	s.combo = s.comboT > 0 ? s.combo + 1 : 1;
	s.comboT = 1.2;
	s.mejor = Math.max(s.mejor, s.combo);
	Sonido.efecto("impacto");
	J.pausaGolpe = a.fuerte ? 0.06 : 0.03;
	chispas(s.x - heroe.dir * 10, 70, a.fuerte ? 12 : 6, ["#ffffff", CONFIG.colores.rosa]);
	flotar(s.x, 170, s.combo >= 3 ? `x${s.combo} ¡COMBO!` : `x${s.combo}`, CONFIG.colores.amarillo);
}
function actualizarSacos(dt) {
	for (const s of nivel.sacos) {
		s.vel -= s.giro * 28 * dt;
		s.vel *= Math.exp(-dt * 2.2);
		s.giro = clamp(s.giro + s.vel * dt, -0.9, 0.9);
		s.comboT -= dt;
	}
}

// ---------- Las peleas por tramo (encuentros) ----------
function actualizarEncuentros(dt) {
	for (const E of nivel.encuentros) {
		if (E.hecho || (E.etapa !== undefined && E.etapa > nivel.etapa)) continue;
		if (!E.activo) {
			if (J.modo !== "jugar") continue;
			const dentro = E.bloquea
				? heroe.x > E.x0 + 40 && heroe.x < E.x1 && Math.abs(heroe.y - E.y) < 120
				: heroe.enSuelo && Math.abs(heroe.y - E.y) < 4 && heroe.x > E.x0 - 10 && heroe.x < E.x1 + 10;
			if (dentro) activarEncuentro(E);
			continue;
		}
		if (!E.enemigos.length || E.enemigos.some((e) => e.vivo)) continue;
		E.espera = (E.espera || 0) + dt; // una pausa corta entre oleadas
		if (E.espera < 0.9) continue;
		E.espera = 0;
		if (E.alOleada) E.alOleada(E.oleada);
		E.oleada++;
		if (E.oleada < E.oleadas.length) {
			if (!E.oleadas[E.oleada].includes("jefe")) anunciar(`OLEADA ${E.oleada + 1} DE ${E.oleadas.length}`, E.nombre, CONFIG.colores.rosa, 1.6);
			poblarOleada(E, true);
			despertarOleada(E);
		} else terminarEncuentro(E);
	}
}
function activarEncuentro(E) {
	E.activo = true;
	E.espera = 0;
	nivel.pelea = E;
	if (E.bloquea) {
		nivel.minX = E.x0 + 20;
		nivel.maxX = Math.min(nivel.maxXOriginal, E.x1 - 20);
		nivel.control = { x: E.x0 + 60, y: E.y };
	} else nivel.control = { x: clamp(heroe.x, E.x0 + 20, E.x1 - 20), y: E.y };
	const primera = E.oleadas[E.oleada] || [];
	if (!primera.includes("jefe")) anunciar(CONFIG.textos.pelea, E.oleadas.length > 1 ? `${E.nombre} · oleada ${E.oleada + 1} de ${E.oleadas.length}` : E.nombre, CONFIG.colores.rosa, 1.5);
	if (!E.enemigos.some((e) => e.vivo)) poblarOleada(E, false);
	despertarOleada(E);
}
// Crea los enemigos de la oleada en curso, quietos. Los de la primera ya
// esperan en su tramo desde que se arma el nivel; los siguientes entran por los lados.
function poblarOleada(E, entrando) {
	const tipos = E.oleadas[E.oleada] || [];
	E.enemigos = [];
	const porLaIzquierda = E.tipo === "bandera" && E.etapa % 2 === 0; // en la torre llegas por la derecha en las etapas pares
	tipos.forEach((tipo, i) => {
		let x;
		if (E.tipo === "bandera") x = porLaIzquierda ? E.x0 + 40 + i * 60 : E.x1 - 40 - i * 60;
		else if (entrando) x = i % 2 === 0 ? E.x1 - 40 - i * 30 : E.x0 + 40 + i * 30;
		else x = E.x1 - 80 - i * 80;
		const extra = tipo === "jefe" ? { vida: (E.jefe && E.jefe.vida) || CONFIG.enemigos.jefe.vida, nombre: (E.jefe && E.jefe.rol) || "Jefe", fases: (E.jefe && E.jefe.fases) || 2 } : null;
		const e = crearEnemigo(tipo, x, E.y, [E.x0 + 18, E.x1 - 18], extra, E, i);
		e.dir = x > (E.x0 + E.x1) / 2 ? -1 : 1;
		if (entrando) e.aparece = 0;
		E.enemigos.push(e);
		nivel.enemigos.push(e);
	});
}
function despertarOleada(E) {
	E.enemigos.forEach((e, i) => { e.activo = true; e.espera = 0.7 + i * 0.45; });
	const jefe = E.enemigos.find((e) => e.def.jefe);
	if (jefe) {
		nivel.jefe = jefe;
		jefe.espera = 1.6;
		anunciar(jefe.def.nombre, "¡JEFE!", CONFIG.colores.naranja, 2.2);
		Sonido.efecto("rugido");
	}
}
// Al armar el nivel: la primera oleada de cada pelea ya está en su lugar, esperando
function prepararPeleas(N) {
	const antes = nivel;
	nivel = N;
	for (const E of N.encuentros) poblarOleada(E, false);
	nivel = antes;
}
function terminarEncuentro(E) {
	E.hecho = true;
	E.activo = false;
	if (nivel.pelea === E) nivel.pelea = null;
	nivel.jefe = null;
	if (E.bloquea) { nivel.minX = 30; nivel.maxX = nivel.maxXOriginal; }
	if (E.barrera) { E.barrera.abierta = true; Sonido.efecto("abrir"); }
	nivel.control = { x: E.bloquea ? E.x1 - 40 : (E.x0 + E.x1) / 2, y: E.y };
	if (E.alHecho) E.alHecho();
	else if (E.jefe) anunciar("¡JEFE VENCIDO!", CONFIG.textos.sigue, CONFIG.colores.amarillo, 2.2);
	else anunciar("¡LIMPIO!", CONFIG.textos.sigue, CONFIG.colores.dinero, 1.5);
}
// Al quedarte sin energía en una pelea, la oleada en curso empieza de nuevo
function reiniciarPelea() {
	const E = nivel.pelea;
	if (!E) return;
	nivel.enemigos = nivel.enemigos.filter((e) => e.E !== E);
	E.activo = false;
	nivel.pelea = null;
	nivel.jefe = null;
	nivel.proyectiles = [];
	nivel.ondas = [];
	if (E.bloquea) { nivel.minX = 30; nivel.maxX = nivel.maxXOriginal; }
	poblarOleada(E, false); // los de la oleada en curso vuelven a esperar en su lugar
}
