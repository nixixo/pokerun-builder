# Cambios de la sesión en PokéRun

Los seis cambios funcionales están ordenados desde el más antiguo. Cada enlace abre el cambio completo en GitHub.

## [9d14df8](https://github.com/nixixo/pokerun-builder/commit/9d14df8d321fb5d0b81d4b14ef8bc2ff0ad7372d) · Visitas y capturas en la guía

Se distinguen las visitas sucesivas a una zona. Se corrigió el paso del Taller Quemado al Alquimista y se añadieron opciones de dificultad del tercer gimnasio y referencias visuales del Lente de la Verdad. El banquillo aprovecha las capturas fuera del equipo y muestra el primer fotograma. También se corrigió la búsqueda sin conexión.

## [c08afc6](https://github.com/nixixo/pokerun-builder/commit/c08afc6de0fd81fe8db609ff7f67321c3d928cc5) · Instalación desde la guía

La cabecera incluye **Instalar app**. El botón abre el diálogo de instalación cuando el navegador lo permite y ofrece instrucciones según el dispositivo. Descargar los datos para jugar sin conexión es una acción independiente.

## [f5eb02c](https://github.com/nixixo/pokerun-builder/commit/f5eb02cdde0417070b119487739d42fd4eae77f3) · Firefox en Android

Se incorporaron instrucciones específicas para instalar desde el menú de Firefox. El usuario confirma la instalación en el navegador.

## [89b94b9](https://github.com/nixixo/pokerun-builder/commit/89b94b9e8d1c88481c3a1ab2107e2b6f1c906e22) · Zonas, Nuzlocke y búsqueda de objetos

Se corrigieron la lista de zonas y las fichas informativas sin conexión. Desde la guía se pueden evolucionar y descartar capturas conservando el registro de la zona. Se señalan las zonas visitadas sin captura y se revisó la división del Pantano Profano. La búsqueda de objetos permite elegir entre toda la guía y las zonas hasta la última visita.

## [ca9e94e](https://github.com/nixixo/pokerun-builder/commit/ca9e94ecb1af371a117d5c209cbac87fa54bdaf4) · Combates importantes en pestañas

Se separaron Rival, Claves, Tu equipo, Banquillo y Qué atrapar. Se unificaron los colores de los 18 tipos, incluido el morado de Veneno, y se normalizaron nombres abreviados de movimientos.

## [fc71bd5](https://github.com/nixixo/pokerun-builder/commit/fc71bd52648e0934c368facdc2efe80b06e55863) · Equipamiento y simulador de Pokémon Z 2.19

Se pueden configurar objetos y habilidades desde el builder y la guía. La pestaña **Simulador** compara tres planes de combate y propone aperturas y cambios. Para el equipo propio toma como referencia el nivel máximo rival. Por ejemplo, contra Merlot usa el 29 de Cherrilier aunque Gogoat sea de nivel 28.

La estimación depende de los PS, estados, clima, terreno y activaciones indicados. No reproduce toda la batalla. Consulta el [inventario de reglas y pendientes](../components/guia/EFECTOS.md) antes de interpretar una recomendación como segura.

## Actualizaciones posteriores

El registro anterior describe seis commits históricos. La [guía de integración](multijuego.md) explica los catálogos, las partidas identificadas y los paquetes independientes. El [README](../README.md#guía-y-simulador) recoge la vista actual del cruce individual.
