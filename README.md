# BLOQUE 13

Juego de terror en primera persona, estilo PS2.

**Madrid, noviembre de 1998.** Nico, repartidor de pizzas, lleva el último pedido de la noche al 6ºB del Bloque 13. La pizza es un cebo: el edificio entero obedece a Rosario, la portera, y a sus «reuniones del sótano», y para la reunión del trece necesitan a alguien de fuera. Pilar, obligada a pedirla, se arrepiente y le avisa. En cuanto Nico habla con ella, cortan la luz y el teléfono. Sin nada sobrenatural: tiene que recuperar los tres fusibles (2ºA, 4ºD y 5ºC) sin fiarse de unos vecinos que fingen ayudar, esconderse de Rosario en su propia casa y, cuando vuelve la luz, bajar al sótano a sacar una foto de la reunión como prueba antes de huir por el portal. Dura unos 25-30 minutos.

## Cómo jugar

1. Descarga `index.html` (botón **Code → Download ZIP**, o abre el archivo y pulsa **Download raw file**).
2. Ábrelo con Chrome, Edge o Firefox en un ordenador. No necesita internet ni instalar nada.
3. Ponte auriculares: ella se guía por el sonido.

| Tecla | Acción |
|---|---|
| WASD | Moverse |
| Ratón | Mirar |
| Shift | Correr (hace ruido) |
| C | Agacharse |
| F | Linterna |
| E | Usar / esconderse en armarios |
| Flechas / números | Girar las ruedas de los candados (E para probar) |
| Esc | Pausa |

Consejo: no le alumbres la cara.

## Qué hay en el repositorio

- `index.html`: el juego completo en un solo archivo.
- `codigo/src/`: el código fuente (Three.js r128, sombreado propio estilo PS1/PS2, IA de la portera, audio con Web Audio).
- `codigo/build.sh`: une los archivos de `src/` en un único HTML.
- `codigo/texturas/gen_extra.py`: genera parte de las texturas.

## Créditos

- Pasos: Veloren (GPL-3.0).
- Puertas: CGEffex y bennstir; armario: Percy Duke (CC BY 3.0, vía Minetest Game).
- Mueble arrastrado en el piso de arriba: "StoneDrag" y "Step1" de SCP: Containment Breach (Regalis11 y colaboradores, CC BY-SA 3.0), procesados.
- Vecinos: «90s Survival Horror Protagonist (PSX Style)» de Jim Wing y «PSX Base Male - PlayStation Character - Low Poly» de jonniemadeit, vinrax (Pilar), petya-petyavich (el vecino del 2º) y murilo.kleine (Marisa) (Sketchfab, CC BY 4.0), con los brazos recolocados.
- Modelos 3D y parte de las texturas generados con Higgsfield.
- Motor 3D: [Three.js](https://threejs.org) (MIT).
