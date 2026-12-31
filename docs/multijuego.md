# Integrar un juego en PokéRun

Elige un identificador estable, por ejemplo `isla`. Usa minúsculas, números y guiones. El identificador determina las claves de guardado, la URL de la guía y la descarga. Cambiarlo requiere una migración. Reserva `standard`, `pokemon-z` y `catalog-test`.

| Objetivo | Archivos que se añaden |
| --- | --- |
| Builder | Catálogo de especies, movimientos, habilidades y objetos |
| Equipo, caja y capturas manuales | Perfil de guía, evoluciones y objetos útiles |
| Recorrido y Nuzlocke por localidad | Zonas con ID estable y encuentros |
| Simulador y recomendaciones | Entrenadores importantes, niveles, movimientos y estadísticas base |
| Sin conexión | Opción de descarga en el perfil, mapa e imágenes opcionales |

## 1. Registrar el Builder

Añade una entrada en [builder-catalogs.json](../data-src/builder-catalogs.json). Los archivos fuente viven en `data-src/isla/`. Cada juego debe tener rutas propias.

```json
{
  "isla": {
    "label": "Isla",
    "description": { "es": "Pokédex de Isla", "en": "Island Pokédex" },
    "pokemon": "isla/pokemon.json",
    "learnsets": "isla/learnsets.json",
    "moves": "isla/moves.json",
    "abilities": "isla/abilities.json",
    "items": "isla/items.json"
  }
}
```

Usa [el catálogo de prueba](../tests/fixtures/third-catalog.json) como modelo. Guarda el valor de cada campo en su archivo correspondiente. `learnsets` se genera a partir de `moves`, `tmMoves`, `tutorMoves` y `eggMoves` de cada especie. El Builder y la guía leen los archivos de `public/generated/`, que se reconstruyen con `npm run dev` o `npm run build`.

- Asigna a cada especie y objeto un ID numérico positivo y único dentro de su catálogo. Conserva el nombre de la especie entre versiones para poder recuperar las capturas antiguas.
- Los movimientos de una especie remiten a `internal_name`. Una habilidad debe tener entrada en el diccionario de habilidades.
- Para el simulador, incluye las seis estadísticas, el tipo del movimiento en inglés y la categoría `Physical`, `Special` o `Status`. Puedes añadir `typeEs` y `flags` de contacto, sonido y otros efectos.
- Las reglas de nombres, sprites y formas especiales del Builder se definen en [catalogRules.ts](../components/team-builder/data/catalogRules.ts). Los juegos ordinarios usan las reglas predeterminadas.

## 2. Habilitar la guía

Añade el mismo ID a [games/guides.json](../games/guides.json). La ruta será `/j/isla/guia`. El siguiente ejemplo incluye historia.

```json
{
  "isla": {
    "zones": "isla/zonas.json",
    "evolutions": "isla/evoluciones.json",
    "battleMoves": "isla/ataques-guia.json",
    "usefulItems": "isla/objetos-utiles.json",
    "offline": true,
    "collections": { "mts": 25 },
    "milestones": [
      { "etiqueta": "Primer faro", "zona": "Faro de Alba", "entrenador": "Guardiana Alba", "cap": 12 }
    ]
  }
}
```

El [ejemplo jugable](../tests/fixtures/third-guide.json) muestra las estructuras de zonas, evoluciones y objetos útiles. Coloca cada valor en un JSON independiente.

- Omite `zones` si aún no hay recorrido. La caja admite altas manuales. Los estados por localidad necesitan encuentros en las zonas.
- `evolutions` contiene un objeto con la lista `evoluciones`. Cada paso usa `de`, `a`, `nivel`, `metodo` y, cuando corresponda, `objeto`. Puedes empezar con una lista vacía.
- `battleMoves` es una salida generada desde los movimientos del Builder. Para proporcionar datos ampliados como hace Z, activa `customBattleMoves` y entrega el archivo con el formato [MoveEntry](../components/guia/useMoveTypes.ts).
- `usefulItems` asocia IDs de objeto a `true`. Un objeto JSON vacío es válido.
- Los IDs de zonas y coleccionables deben sobrevivir a reordenaciones. Los encuentros requieren `nombre`, `porcentaje`, `metodo` y `drop`. Los rivales que se preparan en la guía usan `tipo: "importante"`. El orden de las zonas determina el próximo combate.
- `milestones` define los topes de evolución para el recorrido. El simulador sigue estimando el nivel desde el equipo rival. `collections` habilita contadores con total positivo.
- Para un mapa, indica `map` con una ruta relativa a `public/` y `markers` con entradas de la forma `{"id":"p1","zoneId":"tower","xPct":42,"yPct":13,"kind":"ruta"}`. Los tipos admitidos son `ciudad`, `ruta` y `secundaria`.

## 3. Reglas y datos especiales

El perfil `z` conserva los ajustes de F3, los iniciales, Le Prodige, las formas regionales, los marcadores antiguos y los topes de Z. Para un juego nuevo empieza sin ese perfil.

En `effects` puedes asignar nombres locales a efectos ya implementados. En el juego de prueba, `{"abilities":{"Bruma":"Levitación"},"items":{"Brújula de Nimbo":"Restos"}}` hace que los cálculos usen esos efectos sin renombrar las fichas guardadas. Una cadena vacía desactiva el efecto. Consulta [gameEffects.ts](../components/shared/combate/gameEffects.ts). Los efectos nuevos, los tipos adicionales y los formatos incompatibles necesitan código y pruebas propias. El motor ofrece estimaciones.

## 4. Compatibilidad y descargas

Global conserva su equipo y la lectura de las claves anteriores. Z mantiene `/guia`, sus claves, la migración de índices antiguos y su caché. El resto usa el prefijo `game:<id>:` para el progreso y las claves del Builder terminadas en `-<id>`. Crea nuevas preferencias con [useGuidePreference](../games/useGuidePreference.ts) y añade su validación en [progresoJson.ts](../components/guia/progresoJson.ts).

Las exportaciones de equipo incluyen `formato`, `version`, `juego` y `equipo`. Las partidas completas conservan `pokerun-guia` v1 y v2. Una copia identificada de otro juego se rechaza antes de escribir. Las listas antiguas de 6 o 36 puestos carecen de identificador y dependen del juego seleccionado.

Cada perfil con `offline` tiene un manifiesto, un trabajador de servicio y una caché propios. Comparten los recursos de la aplicación y cada paquete incluye sus datos. Para descargar imágenes opcionales configura `spritePrefix` con una ruta HTTPS que termine en barra. El servidor de imágenes debe permitir solicitudes del navegador. La instalación de la aplicación de Z mantiene su ruta original.

## 5. Comprobar antes de integrar

Con Node 22.18.0 y las dependencias instaladas, ejecuta las comprobaciones en este orden.

```sh
npm run check
npm run test:e2e
NEXT_PUBLIC_TEST_CATALOG=1 npm run build
NEXT_PUBLIC_TEST_CATALOG=1 npm run test:e2e -- thirdCatalog.spec.ts
npm run build
```

El catálogo ficticio solo se habilita expresamente en local. La última compilación vuelve al modo normal. Para revisar la guía de prueba antes de ese último paso, ejecuta `npm run start` y abre `/j/catalog-test/guia`.

Verifica que cambiar de juego y recargar mantenga equipos, plantillas, capturas y progreso. Comprueba un combate en móvil y escritorio, descarga ambos juegos, desconecta la red y elimina una sola descarga. Reabre la otra y comprueba que conserva las fichas y los datos.
