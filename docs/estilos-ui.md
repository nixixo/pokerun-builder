# Estilos de la Guía y el Builder

Antes de crear un control, busca uno equivalente en `components/shared`, la Guía y el Builder. Usa los componentes compartidos y las utilidades de Tailwind que ya existen. Si el mismo patrón aparece en ambas vistas, sus estados visuales deben vivir en un solo lugar.

| Para | Reutiliza | Comportamiento |
| --- | --- | --- |
| Activar un modo o una preferencia | [`Switch`](../components/shared/booleanControls.tsx) | Interruptor celeste al activarse. La etiqueta y el interruptor forman un solo control. |
| Aplicar un filtro o marcar una opción | [`Checkbox`](../components/shared/booleanControls.tsx) | Casilla cuadrada con marca celeste. La etiqueta forma parte del área de clic. |
| Mostrar filtros compactos en una barra o modal | [`FilterCheckbox`](../components/shared/booleanControls.tsx) | Usa la misma casilla dentro de una etiqueta redondeada que se resalta al activarse. |
| Confirmar una captura con un aviso temporal | [`Toast`](../components/shared/Toast.tsx) | Mensaje breve, flotante y centrado arriba. Fade de entrada y salida de 0,5 segundos, con salida desde los 2,8 segundos. El fade de opacidad se conserva con movimiento reducido, como pidió el usuario. |
| Registrar un coleccionable conseguido | [`CollectCheck`](../components/guia/zona/piezas.tsx) | La misma casilla con marca verde para indicar progreso. Incluye un nombre accesible. |
| Plegar o desplegar secciones | Los `details` de [Capturas Nuzlocke](../components/guia/capturasNuzlocke.tsx) y [Pendientes](../components/guia/listaPendientes.tsx) | La cabecera `summary` completa abre el contenido con clic o teclado. Mantén la preferencia del modo y la apertura del panel como estados independientes. |
| Elegir entre pocas opciones | Un `select` con [el menú de estado Nuzlocke](../components/guia/capturasNuzlocke.module.css) como referencia | Conserva etiqueta, navegación de teclado y selección visible. El navegador ofrece su selector cuando no admite el menú estilizado. |
| Buscar entre Pokémon, movimientos u otras opciones con datos adicionales | El patrón del [Builder](../components/team-builder/components/panels/TeamGrid.tsx) y su [desplegable anclado](../components/team-builder/components/AnchoredDropdown.tsx) | Usa filas con espacio para el nombre y los datos que ayudan a elegir. Conserva el comportamiento de teclado del campo existente. |

- Para el contenido de una zona en móvil, reutiliza `ZoneSections` y `ZoneSection` de `components/guia/zona/zoneSections.tsx`: categorías en dos columnas por debajo de 768 px, una abierta a la vez, cantidades y progreso. En escritorio se muestran todas. No dupliques las casillas; las búsquedas y pendientes abren su categoría.
- Usa superficies `slate-900` o `slate-950`, bordes `slate-700` y texto `slate-100` a `slate-300` para los controles. Los menús compactos usan borde fino, esquinas `rounded-xl` y filas `rounded-lg`.
- Usa celeste para foco, interacción y filtros activos. Reserva ámbar para pendientes, verde para resultados completados y rosa para capturas perdidas. Acompaña el color con texto, una marca o ambos.
- Mantén visible el foco de teclado y deja que la etiqueta active la casilla o el interruptor. Usa una etiqueta accesible en los controles que solo muestran un ícono.
- Revisa los estados normal, activo, con foco y abierto. En móvil comprueba que el nombre pueda partirse en varias líneas, que el control siga siendo fácil de tocar y que el menú no quede recortado por un panel con desplazamiento.

## Estados vacíos

Usa siempre [EstadoVacio](../components/shared/EstadoVacio.tsx) cuando una sección de la guía o del builder se quede sin contenido. Presenta el icono de aviso, el título y, cuando ayude, una acción concreta en una tarjeta centrada. Distingue una lista vacía de una búsqueda sin resultados. Evita mensajes sueltos y controles que no puedan usarse.

## Componentes de la guía

[Interfaz.tsx](../components/guia/Interfaz.tsx) reúne los estilos de las vistas de la guía. Antes de añadir otra variante, comprueba si puedes usar uno de estos elementos.

| Elemento | Uso |
| --- | --- |
| `panelGuia` y `Desplegable principal` | Paneles principales como Pendientes y Capturas Nuzlocke. Conserva el evento de apertura en el `details` que contiene la cabecera. |
| `Desplegable` | Resúmenes secundarios con indicador de apertura a la derecha. Las acciones independientes se colocan fuera de la cabecera. |
| `tarjetaGuia` | Fichas de zona, entrenador y pendientes. Ajusta las columnas al ancho útil de la sección, teniendo en cuenta la barra lateral. |
| `campoGuia` | Búsqueda con icono a la izquierda y espacio para borrar el texto. |
| `herramienta` y `botonGuia` | Accesos de la cabecera y acciones en las ventanas de progreso y descarga. |
| `dialogoGuia` y `fichaGuia` | Fichas de información con el componente compartido `Modal`. Permite abrirlas con toque y teclado. |

Usa `BotonPendiente` para guardar y `CollectCheck` para marcar como conseguido. El marcador debe quedar junto al nombre o a la acción principal y conservar su etiqueta accesible. Oculta los campos sin datos en las fichas. Si falta todo el contenido de una sección, utiliza `EstadoVacio`.

Comprueba la cabecera, el buscador, los paneles abiertos y la ficha de estadísticas en 320 y 390 px de ancho, en horizontal a 844 × 390 y en escritorio a 1280 px. La prueba de [categorías móviles](../tests/e2e/mobileSections.spec.ts) verifica solapamientos y apertura de estadísticas al cambiar de tamaño.

### Tarjetas de análisis de combates importantes

Usa [TarjetaAnalisis](../components/guia/TarjetaAnalisis.tsx) para cada Pokémon de **Tu equipo**, **Banquillo**, **Qué atrapar** y el Pokémon destacado de **Claves**. Usa `panelAnalisis` para el contenedor y `rejillaAnalisis` para las listas. Si hace falta una variante, amplía el componente compartido y comprueba las cuatro pestañas juntas.

- Conserva el mismo marco, tamaño del sprite, nombre y tipos. La información de combate utiliza todo el ancho debajo de la cabecera.
- Reserva la etiqueta superior para el veredicto, nivel o suma de estadísticas. La corona destaca al as o a un candidato contra él. La ubicación de captura va al pie.
- Distingue los tipos del Pokémon de los tipos de ataque que le dan ventaja. Si una recomendación se deduce solo de los tipos, indica «Estimado por tipo». No inventes un veredicto si faltan datos.
- En Claves, mantén el resumen del equipo rival separado de la ficha individual. En listas vacías usa `EstadoVacio`.
- Revisa nombres largos, tipos dobles, sprites sin descargar y el paso de una a varias columnas en móvil y escritorio. Comprueba también que los textos de habilidades, bayas y riesgos sigan visibles.

## Simulador individual

Agrupa la habilidad y el objeto del rival junto al selector. Coloca las condiciones debajo. En Cruce, usa dos columnas por atacante y ajusta los grupos al ancho del panel. Distingue el daño infligido y recibido con rótulos, iconos y color. La estrella marca la recomendación. Conserva los detalles secundarios en el desplegable.
