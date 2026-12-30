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
