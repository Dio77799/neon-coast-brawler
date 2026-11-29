"use strict";
/* ============================================================
   RUTA NEÓN · CONFIGURACIÓN GENERAL
   Todo lo que se cambia sin tocar el motor: nombre del juego,
   colores, estilos del personaje, textos, velocidades, premios,
   el combate y los tipos de enemigo.
   Lo de cada distrito (gente, diálogos y peleas) está en distritos.js.
   ============================================================ */

const CONFIG = {
	titulo: "RUTA NEÓN",
	subtitulo: "Seis distritos. Una sola noche.",
	ciudad: "Ciudad Costa",
	moneda: "$",

	// Con este nombre se abren todos los distritos (para probar).
	nombrePruebas: "PRUEBAS",

	// Movimiento (unidades del juego por segundo)
	velocidad: 270,
	velocidadCorriendo: 430,
	gravedad: 2600,
	salto: 930, // impulso del salto: sube unas 165 unidades

	// Corazones: los de base, y el tope que se alcanza hablando con contactos
	vidasBase: 3,
	vidasMaximas: 7,

	// El combate
	combate: {
		alcance: 62, // qué tan lejos llega el golpe
		danos: [1, 1, 2], // daño de cada golpe del combo (el tercero es el fuerte)
		estamina: 100, // aguante del escudo
		recarga: 34, // cuánto aguante recupera por segundo sin cubrirse
		bloqueoPerfecto: 0.2, // segundos: escudo levantado justo antes del golpe = bloqueo perfecto
		aturdido: 1.3, // segundos que queda aturdido un rival tras un bloqueo perfecto
		roto: 1.1, // segundos sin escudo cuando se agota el aguante
		atacantes: 1, // cuántos rivales atacan a la vez (en cada pelea se puede cambiar)
	},

	// Tipos de enemigo. vida = golpes que aguanta; vel = velocidad; prep = segundos
	// que avisa antes de pegar; desgaste = cuánto aguante del escudo quita al bloquearlo.
	enemigos: {
		maton: { nombre: "Matón", vida: 3, vel: 120, rango: 58, prep: 0.55, activo: 0.14, recup: 0.6, dano: 1, desgaste: 30, golpes: 1, acento: "#ff3d8b" },
		rapido: { nombre: "Rápido", vida: 2, vel: 210, rango: 54, prep: 0.34, activo: 0.1, recup: 0.65, dano: 1, desgaste: 22, golpes: 2, acento: "#21d4c9" },
		pesado: { nombre: "Pesado", vida: 5, vel: 80, rango: 66, prep: 0.8, activo: 0.18, recup: 0.95, dano: 2, desgaste: 60, golpes: 1, guardia: true, peso: 2, escala: 1.15, acento: "#ffd166" },
		lanzador: { nombre: "Lanzador", vida: 2, vel: 115, rango: 300, prep: 0.6, activo: 0.1, recup: 1.1, dano: 1, desgaste: 25, golpes: 1, distancia: true, acento: "#b98cff" },
		jefe: { nombre: "Jefe", vida: 12, vel: 135, rango: 74, prep: 0.6, activo: 0.16, recup: 0.65, dano: 1, desgaste: 34, golpes: 2, escala: 1.45, peso: 3, jefe: true, acento: "#ff8a3d" },
	},

	// Dinero que se gana en cada cosa (solo es puntaje)
	premios: {
		contacto: 250,
		enemigo: 150,
		jefe: 2500,
		perfecto: 50,
		casete: 1000,
		pieza: 150,
		distrito: 5000,
		sorpresa: 100,
	},

	// Estilos que se eligen al inicio. Sin nombres: solo colores y detalles.
	estilos: [
		{ etiqueta: "Estilo 1", piel: "#c98b62", pelo: "#1d1426", camisa: "#ff3d8b", chaqueta: "", pantalon: "#23315c", zapatos: "#f4f4f4", peinado: "gorra" },
		{ etiqueta: "Estilo 2", piel: "#8d5a3b", pelo: "#2a1610", camisa: "#21d4c9", chaqueta: "#2b2140", pantalon: "#2b2140", zapatos: "#ffd166", peinado: "largo" },
		{ etiqueta: "Estilo 3", piel: "#e6b48e", pelo: "#f2c14e", camisa: "#ffb238", chaqueta: "", pantalon: "#3a2f5b", zapatos: "#ff3d8b", peinado: "corto", lentes: true },
		{ etiqueta: "Estilo 4", piel: "#a8714f", pelo: "#0f0b14", camisa: "#f4f4f4", chaqueta: "#7b3fe4", pantalon: "#151024", zapatos: "#21d4c9", peinado: "rizos" },
	],

	// Paleta neón (también en estilo.css como --rosa, --turquesa...)
	colores: {
		rosa: "#ff3d8b",
		naranja: "#ff8a3d",
		amarillo: "#ffd166",
		turquesa: "#21d4c9",
		violeta: "#7b3fe4",
		noche: "#120a24",
		dinero: "#7dff8a",
		peligro: "#ff4d4d",
		escudo: "#58c8ff",
	},

	textos: {
		pulsa: "Presiona una tecla o toca la pantalla",
		faltaNombre: "Escribe tu nombre en el teléfono para empezar.",
		bloqueado: "Termina el distrito anterior para abrir este.",
		bloqueadoFinal: "Se abre al terminar los seis distritos.",
		superado: "¡DISTRITO SUPERADO!",
		pelea: "¡PELEA!",
		sigue: "SIGUE ▶",
		sinEnergia: "SIN ENERGÍA",
		sinEnergiaSub: "Vuelves al último punto seguro",
		licenciaTitulo: "LICENCIA DE RUTA",
		licenciaTexto: "Recorrió los seis distritos de la ciudad y venció al último jefe.",
	},
};
