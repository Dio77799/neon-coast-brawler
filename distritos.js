"use strict";
/* ============================================================
   RUTA NEÓN · LOS DISTRITOS (los niveles)
   Cada distrito es un bloque { ... }. El orden de la lista es el
   orden del mapa; cada uno se abre al terminar el anterior.

   Campos comunes:
     id         clave única, en minúsculas (el progreso guardado la usa)
     nombre     lo que se ve en el mapa y en la carta
     tipo       la dinámica: calle | bulevar | puerto | torre | azotea | playa | club | final
     color      color del distrito en el mapa
     resumen    texto de la carta
     objetivos  lista corta que se ve en la carta
     casetes    cuántos casetes escondidos tiene (en lo alto)
     pista      dónde buscarlos (se ve en la Colección)
     extra      true = opcional (no hace falta para el final)
     abreCon    (solo extra) id del distrito que lo abre
     final      true = el desafío final (se abre con los seis distritos)

   Peleas: pelea: ["maton", "rapido", ...] con los tipos de enemigo de
   config.js (maton, rapido, pesado, lanzador). Un jefe: { rol, vida, fases }.
   Los colores de la gente son opcionales: si faltan, el juego elige.

   Todo el contenido de abajo es DE EJEMPLO: cámbialo por el tuyo.
   ============================================================ */

const DISTRITOS = [
	// ------------------------------------------------------------
	{
		id: "muelle",
		nombre: "El Muelle",
		tipo: "calle",
		color: "#ff3d8b",
		resumen: "Cruza el muelle bajo la lluvia y conoce a tus contactos: cada uno te enseña algo del combate. A tu paso se encienden las luces. Al final, baja al túnel del metro.",
		objetivos: ["Sube a los balcones a hablar con tus contactos", "Aprende a golpear y a cubrirte", "Cruza el túnel y vence a su jefe"],
		casetes: 3,
		pista: "En lo alto de los balcones y sobre las vigas del túnel.",
		contactos: [
			{ rol: "La Capitana", letrero: "HOTEL", dialogo: ["¡Por fin llegas! Esta ciudad se apaga cuando nadie la recorre.", "Cada contacto que conozcas te da un corazón más.", "Sube por los balcones: desde la calle no te escucho."] },
			{ rol: "El Mecánico", letrero: "TALLER", dialogo: ["Golpea con J (o F). Tres golpes seguidos son un combo.", "El tercero pega el doble y empuja lejos."] },
			{ rol: "La Fotógrafa", letrero: "CAFÉ", dialogo: ["Mantén K (o G) para cubrirte con el escudo. Aguanta los golpes de frente.", "Pero se cansa: mira la barra azul. Si se vacía, te quedas sin escudo un momento.", "Ah, y hay casetes escondidos en lo alto."] },
			{ rol: "El Vigilante", letrero: "24 H", dialogo: ["El truco: levanta el escudo JUSTO antes del golpe. Es un bloqueo perfecto.", "El rival queda aturdido y ahí le pegas doble.", "En el túnel no hay vuelta atrás hasta vencer a cada grupo."] },
		],
		rivales: [
			{ rol: "Los del Andén", pelea: ["maton"] },
			{ rol: "Los del Vagón", pelea: ["maton", "maton"] },
			{ rol: "Los Veloces", pelea: ["rapido"] },
			{ rol: "La Cuadrilla", pelea: ["maton", "rapido"] },
		],
		jefe: { rol: "El Jefe del Túnel", vida: 10, fases: 2 },
	},

	// ------------------------------------------------------------
	{
		id: "bulevar",
		nombre: "Bulevar de las Palmas",
		tipo: "bulevar",
		color: "#ff8a3d",
		resumen: "El bulevar al atardecer. Cinco tramos, cada uno con su guía y un retén tomado por una pandilla. Mientras avanzas, el hotel del fondo enciende sus pisos.",
		objetivos: ["Escucha a la guía de cada tramo", "Esquiva a los patinadores", "Limpia cada retén para pasar"],
		casetes: 3,
		pista: "Sobre los toldos de los puestos del bulevar.",
		zonas: [
			{ titulo: "La entrada", guia: { rol: "La Productora", dialogo: ["Al final de cada tramo hay un retén con una pandilla.", "Mientras no los venzas, la barrera no se levanta."] },
				reten: { nombre: "Los Toldos", pelea: ["maton", "maton"] } },
			{ titulo: "El paseo", guia: { rol: "El Gestor", dialogo: ["Mira bien el piso: no todo el bulevar está entero.", "Súbete a la tabla que va y viene."] },
				reten: { nombre: "Los Patines", pelea: ["rapido", "maton"] } },
			{ titulo: "La fuente", guia: { rol: "La Navegante", dialogo: ["Los rápidos pegan dos veces seguidas.", "Cúbrete hasta el segundo golpe y después contraataca."] },
				reten: { nombre: "Los Rápidos", pelea: ["rapido", "rapido"] } },
			{ titulo: "Los kioscos", guia: { rol: "El Coordinador", dialogo: ["Ojo con el lanzador: tira discos desde lejos.", "Cúbrete y acércate. Con un bloqueo perfecto le devuelves el disco."] },
				reten: { nombre: "Los del Kiosco", pelea: ["lanzador", "maton"] } },
			{ titulo: "El hotel", guia: { rol: "La Anfitriona", dialogo: ["Último retén: el más grande del bulevar.", "Cuando lo abras, mira el cielo."] },
				reten: { nombre: "La Puerta del Hotel", pelea: ["maton", "rapido", "lanzador"], atacantes: 2 } },
		],
	},

	// ------------------------------------------------------------
	{
		id: "puerto",
		nombre: "Puerto de Carga",
		tipo: "puerto",
		color: "#ffd166",
		resumen: "El puerto a la hora dorada. Pasa bajo la grúa cuando suba, aprovecha las bandas y abre las cinco aduanas. Aquí aparecen los pesados, que se cubren.",
		objetivos: ["Pasa bajo la grúa cuando esté arriba", "Usa las bandas (o lucha contra ellas)", "Abre las cinco aduanas"],
		casetes: 3,
		pista: "Encima de los contenedores y los racks.",
		zonas: [
			{ titulo: "Recepción", guia: { rol: "La Jefa de Muelle", dialogo: ["Ojo con la grúa: espera a que suba y pasa.", "En las aduanas te esperan los del puerto."] },
				reten: { nombre: "Aduana 1", pelea: ["maton", "maton"] } },
			{ titulo: "Las bandas", guia: { rol: "El Operador", dialogo: ["La banda te lleva. Si va en contra, corre (Shift).", "Aquí llega el primer pesado: se cubre con su tabla."] },
				reten: { nombre: "Aduana 2", pelea: ["pesado"] } },
			{ titulo: "Los racks", guia: { rol: "La Etiquetadora", dialogo: ["Al pesado no le entran los golpes de frente...", "...salvo el tercero del combo, que le rompe la guardia. O pégale por la espalda."] },
				reten: { nombre: "Aduana 3", pelea: ["pesado", "maton"] } },
			{ titulo: "Carga", guia: { rol: "El Gruista", dialogo: ["Esta banda va en contra: mantén Shift para correr.", "Si el pesado te ataca, un bloqueo perfecto lo deja aturdido."] },
				reten: { nombre: "Aduana 4", pelea: ["lanzador", "pesado"] } },
			{ titulo: "Control", guia: { rol: "La Inspectora", dialogo: ["Última aduana. Cuando se abra, el barco suena."] },
				reten: { nombre: "Aduana 5", pelea: ["pesado", "rapido", "maton"], atacantes: 2 } },
		],
	},

	// ------------------------------------------------------------
	{
		id: "torre",
		nombre: "Torre Marina",
		tipo: "torre",
		color: "#21d4c9",
		resumen: "El elevador no sirve. Lleva el paquete desde el vestíbulo hasta el helipuerto subiendo por los andamios. Cada bandera está vigilada: vence a sus guardias para armar el tramo siguiente.",
		objetivos: ["Toma el paquete en el vestíbulo", "Vence a los guardias de cada bandera", "Entrega el paquete en el helipuerto"],
		casetes: 3,
		pista: "En los andamios sueltos de los costados.",
		guia: { rol: "La Ascensorista", dialogo: ["El elevador está fuera de servicio: toca subir por fuera.", "Toma el paquete. En cada bandera hay guardias: véncelos y se arma el siguiente tramo.", "Cuidado con las gaviotas. Y si te tumban de la plataforma, vuelve a subir."] },
		etapas: [
			{ pelea: ["maton"] },
			{ pelea: ["rapido", "maton"] },
			{ pelea: ["pesado", "lanzador"] },
		],
	},

	// ------------------------------------------------------------
	{
		id: "azotea",
		nombre: "Azotea Central",
		tipo: "azotea",
		color: "#7b3fe4",
		resumen: "Noche movida en la azotea. Esquiva lo que viene y que no te alumbre el reflector del helicóptero. Después defiende el taller: cada oleada que venzas es una pieza del auto.",
		objetivos: ["Salta lo que rueda y agáchate (o cúbrete) con lo que vuela", "Esquiva el reflector", "Defiende el taller y arma el auto"],
		casetes: 3,
		pista: "Sobre los tanques de agua y los equipos del techo.",
		guia: { rol: "El Jefe de Seguridad", dialogo: ["Esta noche hay movimiento en la azotea.", "Salta lo que viene rodando. Con lo que vuela: agáchate (↓) o cúbrete con el escudo.", "Después, defiende el taller: cada oleada que venzas es una pieza del auto."] },
		esquiva: {
			fases: [
				{ duracion: 15, cada: 1.15, reflectores: 0, texto: "¡ESQUIVA!" },
				{ duracion: 13, cada: 1.55, reflectores: 2, texto: "¡QUE NO TE ALUMBRE!" },
			],
		},
		taller: {
			partes: [
				{ nombre: "Llantas", pelea: ["maton", "maton"] },
				{ nombre: "Carrocería", pelea: ["rapido", "lanzador"] },
				{ nombre: "Motor", pelea: ["pesado", "maton"] },
				{ nombre: "Luces neón", pelea: ["rapido", "rapido", "lanzador"] },
			],
		},
	},

	// ------------------------------------------------------------
	{
		id: "playa",
		nombre: "Playa Nocturna",
		tipo: "playa",
		color: "#3df0a0",
		resumen: "Bajo la luna, un dron suelta las piezas del plan: atrapa las buenas y esquiva la chatarra. Después, recupera los tres vehículos de la playa.",
		objetivos: ["Atrapa las cuatro piezas de cada plan", "Esquiva la chatarra", "Recupera la lancha, la moto y el helicóptero"],
		casetes: 3,
		pista: "Sobre la torre del salvavidas y el muelle.",
		guia: { rol: "La Estratega", dialogo: ["Cada plan tiene cuatro piezas: Mapa, Llave, Radio y Gasolina.", "El dron las va soltando: atrapa las buenas y esquiva la chatarra.", "Después, recupera los tres vehículos: los tienen tomados."] },
		piezas: ["Mapa", "Llave", "Radio", "Gasolina"],
		rondas: [
			{ reto: "Plan 1 · la fiesta en la playa", resultado: "¡Fiesta lista!",
				trampas: [{ texto: "Chatarra", porque: "Está rota: no sirve para nada." }, { texto: "Pieza falsa", porque: "Parece buena, pero es de juguete." }] },
			{ reto: "Plan 2 · el paseo en lancha", resultado: "¡Paseo listo!",
				trampas: [{ texto: "Chispa", porque: "Quema: suéltala." }, { texto: "Chatarra", porque: "Está rota: no sirve para nada." }] },
			{ reto: "Plan 3 · el gran final", resultado: "¡Plan maestro!",
				trampas: [{ texto: "Pieza falsa", porque: "Parece buena, pero es de juguete." }, { texto: "Chispa", porque: "Quema: suéltala." }, { texto: "Chatarra", porque: "Está rota: no sirve para nada." }] },
		],
		vehiculos: [
			{ modelo: "lancha", nombre: "Lancha", pelea: ["maton", "lanzador"] },
			{ modelo: "moto", nombre: "Moto", pelea: ["rapido", "rapido", "maton"], atacantes: 2 },
			{ modelo: "helicoptero", nombre: "Helicóptero", pelea: ["pesado", "lanzador", "rapido"], atacantes: 2 },
		],
	},

	// ------------------------------------------------------------
	{
		id: "club",
		nombre: "Club de Playa",
		tipo: "club",
		color: "#ff5ec8",
		extra: true,
		abreCon: "bulevar",
		resumen: "Distrito extra para relajarse: música en vivo, gente conversando, un saco para practicar combos y una barra con un batido que da turbo.",
		objetivos: ["Practica combos en el saco", "Conversa con la gente (E)", "Prueba el batido y baila frente a la cabina"],
		casetes: 2,
		pista: "Sobre la cabina de música y en el letrero de la barra.",
		gente: [
			{ rol: "Pareja en la pista", dialogo: ["¡Qué buena noche! Aquí se viene a descansar un rato.", "Dicen que el batido de la barra te hace saltar más alto."] },
			{ rol: "La del puesto de fotos", dialogo: ["¿Ya encontraste todos los casetes de la ciudad?", "La Colección del teléfono te dice dónde buscar."] },
			{ rol: "El de la mesa del fondo", dialogo: ["Me encanta este lugar: se ve todo el bulevar desde aquí.", "Cuando termines los seis distritos, se abre el desafío final."] },
			{ rol: "La salvavidas", dialogo: ["De noche la playa se ve distinta, ¿verdad?", "Si te cuesta una pelea, prueba el modo fácil en el teléfono."] },
		],
		barra: { nombre: "Batido Turbo", texto: "Saltas más alto por un rato y ganas dos corazones dorados." },
	},

	// ------------------------------------------------------------
	{
		id: "final",
		nombre: "El Escenario Final",
		tipo: "final",
		color: "#ffffff",
		final: true,
		resumen: "El muelle principal, con toda la ciudad mirando. Tres oleadas y el último jefe. Al vencerlo, recibes tu licencia de ruta.",
		objetivos: ["Vence las dos oleadas", "Vence al último jefe", "Recibe tu licencia"],
		casetes: 0,
		pista: "",
		guia: { rol: "La Capitana", dialogo: ["Llegaste hasta aquí. Toda la ciudad está encendida gracias a ti.", "Falta lo último. Usa todo lo que aprendiste: combos, escudo y bloqueo perfecto.", "Y cuando el jefe golpee el piso... salta."] },
		oleadas: [["maton", "rapido", "lanzador"], ["pesado", "rapido", "maton"]],
		jefe: { rol: "El Último Jefe", vida: 18, fases: 3 },
	},
];
