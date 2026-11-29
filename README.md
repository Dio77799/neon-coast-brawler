# Ruta Neón

A browser platformer and brawler set in a neon coastal city. Six districts unlock one by one on a city map, plus a
chill bonus district and a final showdown with the last boss. It is also a **base you can customize**: all the
content (names, dialogue, fights, colors, text) lives in two files and the engine stays untouched.

**Play it:** https://dio77799.github.io/neon-coast-brawler/

Everything is drawn with code: no images, fonts, sounds or third party libraries. Characters and scenery are drawn
on a `<canvas>`, and the music and sound effects are built with Web Audio. The game is in Spanish and works with a
keyboard, a mouse or touch controls on a phone.

[Español abajo](#español)

## Run it locally

Double click `index.html` (Chrome, Edge or Firefox). No server, modules or build step needed. To try it on a phone
on the same network, run `python -m http.server 8080` and open the computer's address on port 8080.

## Controls

| Action | Keyboard | Mouse | Phone |
|---|---|---|---|
| Move | ← → or A D | | ◀ ▶ |
| Jump | ↑, W or Space | | Saltar |
| Crouch | ↓ or S | | ▼ |
| Run | Shift or Q (hold) | | Correr |
| Punch | J, F or X | left click | Golpe |
| Shield | K, G or C (hold) | right click | Escudo |
| Talk or use | E or Enter | | E |
| Back to map | Esc | | ◀ Mapa |

## Customize it

* `config.js`: title, city, physics, lives, combat tuning, enemy types, rewards, character styles, colors and text.
* `distritos.js`: the levels. Each district is a block and the order of the list is the order on the map. Copy a
  block to add a district, a fight, a boss phase or more dialogue.
* `motor/`: the engine (physics, combat, drawing, HUD, map). You don't need to touch it to make your own version.

The Spanish section below documents every field.

## Privacy

The game never connects to the internet: the Content Security Policy in `index.html` blocks every external load and
connection (`connect-src 'none'`). Progress, the player name and settings are saved only in that browser
(`localStorage`), and "↻ Empezar de cero" on the in game phone erases them.

## Contributing

See [CONTRIBUTING.md](CONTRIBUTING.md).

## License

[MIT](LICENSE). Made by James V ([@Dio77799](https://github.com/Dio77799)).

## Español

Juego de navegador de plataformas y combate en una ciudad costera de neón: seis
distritos que se abren uno tras otro en un mapa, un distrito extra para relajarse
y un desafío final con el último jefe. Es una **base para personalizar**: todo el
contenido (nombres, diálogos, peleas, colores, textos) está en dos archivos y el
motor no se toca.

Todo está hecho con código: no hay imágenes, fuentes, sonidos ni librerías de
terceros. Los personajes y escenarios se dibujan en `<canvas>` y la música y los
efectos se arman con Web Audio.

### Cómo abrirlo

- **Lo más fácil:** doble clic en `index.html` (Chrome, Edge o Firefox), o jugarlo en https://dio77799.github.io/neon-coast-brawler/
- **Con un servidor local** (útil para probar en el celular dentro de la misma red):

  ```bash
  python -m http.server 8080
  ```

  y abrir `http://localhost:8080`.

Es un sitio estático: para publicarlo basta con subir la carpeta tal cual.

### Controles

| Acción | Teclado | Mouse | Celular |
|---|---|---|---|
| Moverse | ← → o A D | | ◀ ▶ |
| Saltar | ↑, W o Espacio | | Saltar |
| Agacharse | ↓ o S | | ▼ |
| Correr | Shift o Q (mantener) | | Correr |
| Golpe | J, F o X | clic izquierdo | Golpe |
| Escudo | K, G o C (mantener) | clic derecho | Escudo |
| Hablar / usar | E o Enter | | E |
| Volver al mapa | Esc | | ◀ Mapa |

### Cómo se juega

- **El mapa:** cada distrito tiene candado hasta terminar el anterior. Antes de
  entrar hay que escribir un nombre en el teléfono (solo se usa en la licencia
  final y se guarda en este navegador).
- **El combate:**
  - *Golpe:* tres seguidos son un combo. El tercero pega doble, empuja y rompe la
    guardia del pesado.
  - *Escudo:* se mantiene presionado. Para golpes y discos de frente, pero se cansa
    (barra azul). Si se vacía, te quedas un momento sin escudo.
  - *Bloqueo perfecto:* levantar el escudo justo antes del golpe. El rival queda
    aturdido (le entra doble) y los discos se devuelven.
  - Un **!** amarillo sobre un rival avisa que va a pegar. Con **!!** en rojo viene
    un ataque especial; si es una onda en el piso, se salta (el escudo no la para).
- **Enemigos:** matón, rápido (pega dos veces), pesado (se cubre de frente),
  lanzador (tira discos desde lejos) y jefes por fases.
- **Corazones:** cada contacto con el que hablas por primera vez da un corazón más
  (hasta el tope). Caer en un hueco no quita corazones. Sin corazones vuelves al
  último punto seguro.
- **Casetes:** escondidos en lo alto de cada distrito. La Colección del teléfono dice
  dónde buscar.
- **Modo fácil** (en el teléfono): saltos más altos, rivales más lentos para avisar
  y nada quita corazones.
- **Para probar:** con el nombre `PRUEBAS` se abren todos los distritos (se cambia en
  `config.js → nombrePruebas`).

#### Los distritos (dinámicas)

| Tipo | Qué pasa |
|---|---|
| `calle` | La calle empieza apagada y con lluvia, y se enciende a tu paso. Contactos en balcones (hay que subir saltando), vallas, y un túnel con huecos, peleas que cierran el paso y un jefe. |
| `bulevar` | Tramos con guía, patinadores que van y vienen, huecos con una tabla que se mueve, y un retén por tramo que se abre al vencer a su pandilla. El hotel del fondo enciende pisos al avanzar. |
| `puerto` | Igual que el bulevar, con una grúa que baja y sube un contenedor y bandas que te llevan o te frenan. |
| `torre` | Vertical. Tomas un paquete, subes por andamios y en cada bandera hay guardias. Al vencerlos aparece el tramo siguiente. Hay gaviotas, y el paquete se entrega arriba. |
| `azotea` | Una zona de esquivar en fases (saltar lo que rueda, agacharse o cubrirse de lo que vuela, huir del reflector). Después se defiende el taller: cada oleada vencida es una pieza del auto. |
| `playa` | Un dron suelta piezas: atrapas las buenas y esquivas la chatarra, en rondas. Después recuperas tres vehículos venciendo a quienes los tienen. |
| `club` | Extra: saco para practicar combos, gente con la que conversar, batido que da turbo y pista de baile. |
| `final` | Oleadas y el último jefe. Al vencerlo se entrega la licencia (se imprime o se guarda en PDF). |

### Personalizar

#### `config.js`: lo general

- `titulo`, `subtitulo`, `ciudad` y `moneda`.
- `velocidad`, `velocidadCorriendo`, `gravedad` y `salto`.
- `vidasBase` y `vidasMaximas`.
- `combate`: alcance del golpe, daño de cada golpe del combo, aguante y recarga del
  escudo, ventana del bloqueo perfecto, cuánto dura el aturdido y cuántos rivales
  atacan a la vez.
- `enemigos`: cada tipo con su vida, velocidad, alcance, cuánto avisa antes de pegar
  (`prep`), daño, cuánto gasta el escudo (`desgaste`) y su color de acento. Para un
  tipo nuevo se copia un bloque, se le cambia la clave y se usa esa clave en las
  peleas de `distritos.js`.
- `premios`: el dinero (puntaje) de cada cosa.
- `estilos`: los estilos de personaje que se eligen (solo colores y peinado:
  `corto`, `largo`, `gorra`, `rizos`).
- `colores` y `textos`. Los colores de la interfaz también están en `estilo.css`
  (`:root`).

#### `distritos.js`: los niveles

Cada distrito es un bloque `{ ... }` y el orden de la lista es el orden del mapa.
El archivo explica cada campo arriba. Lo más común:

- Cambiar nombres, `resumen`, `objetivos` y diálogos (`dialogo: ["frase", "frase"]`).
- Cambiar peleas: `pelea: ["maton", "rapido", "lanzador"]`, y `atacantes: 2` para que
  ataquen de a dos.
- Un jefe: `jefe: { rol: "Nombre", vida: 12, fases: 2 }` (de 1 a 3 fases: en la 2
  agrega la lluvia de discos y en la 3 la embestida y un tercer golpe).
- Más contactos en la calle, más tramos en el bulevar o el puerto, más etapas en la
  torre, más partes del taller, más rondas o vehículos en la playa: se agrega un
  bloque a la lista y el nivel se arma solo.
- Un distrito nuevo: se copia uno con el `tipo` que se quiera y se le da otro `id`.
  Su lugar en el mapa sale de `motor/mapa.js → POS_MAPA`, o se le pone
  `mapa: { x: 0.5, y: 0.5 }` (0 a 1).

### Archivos

```text
index.html     la página: pantallas, teléfono, carta, diálogo, ventanas y controles táctiles
estilo.css     estilos de la interfaz
config.js      configuración general (ver arriba)
distritos.js   los niveles y su contenido (ver arriba)
motor/
  base.js      lienzo, utilidades, guardado, teclado y sonido (efectos y música 8 bits)
  niveles.js   arma cada nivel según su tipo
  fisica.js    personaje, saltos, plataformas, huecos, peligros, zona de esquivar y dron
  combate.js   golpe, escudo, bloqueo perfecto, enemigos, jefes, proyectiles y oleadas
  dibujo.js    fondos de cada distrito, personas, enemigos, objetos y efectos
  hud.js       dinero, corazones, escudo, estrellas, minimapa, objetivo y anuncios
  interfaz.js  teléfono, carta, diálogos, colección, licencia y controles táctiles y de mouse
  mapa.js      el mapa de la ciudad
  juego.js     estados, entrar y salir de distritos, cámara y bucle principal (va al final)
```

Los scripts se cargan en ese orden desde `index.html`, sin módulos ni compilación,
para que funcione con doble clic. Comparten el ámbito global, así que un nombre de
nivel superior no se puede repetir entre archivos.

### Privacidad

- No se conecta a internet: `index.html` bloquea cualquier carga o conexión externa
  (`Content-Security-Policy`, `connect-src 'none'`).
- El progreso, el nombre y los ajustes se guardan solo en este navegador
  (`localStorage`). «↻ Empezar de cero», en el teléfono, borra todo.
