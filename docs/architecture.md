# Organización y mantenimiento

Para registrar un juego, consulta [Integración de juegos](multijuego.md).

- `app/` compone rutas y metadatos. La interacción vive en cada funcionalidad.
- `components/team-builder/TeamBuilder.tsx` coordina el Builder. Los catálogos
  estándar y locales se cargan en hooks independientes; validación y control de
  solicitudes viven en `utils/`, sin depender de la interfaz.
- `components/guia/Guia.tsx` compone la Guía. `useGuideCollections` adapta sus
  posiciones de navegación a IDs persistentes. `progressIdentity` contiene la
  migración y resolución de identidad, separadas de los componentes.
- `components/shared/Modal.tsx` usa un diálogo nativo: el navegador confina el
  foco, hace inerte el fondo y maneja modales anidados. El componente añade
  nombre accesible, cierre y restauración del foco al desmontar.
- `almacenLocal` conserva cambios pendientes en memoria cuando falla el disco;
  `preferenciaLocal` lo integra con React; `StorageNotice` informa y reintenta.
- `data-src/` guarda las fuentes editables; `public/generated/` es derivado.
  `scripts/guia-identities.mjs` preserva IDs durante la regeneración y valida
  que no se publiquen identificadores ausentes o duplicados.

## Cómo se conectan la guía y el builder

La ruta [app/page.tsx](../app/page.tsx) entrega el panel de partida al builder.
El builder decide si lo muestra según la Pokédex activa. ESLint impide que
`team-builder/` y `shared/` importen módulos de `guia/`. Así se puede cambiar
la guía sin añadir una dependencia inversa al editor estándar.

| Si cambia… | Editar primero |
| --- | --- |
| El esquema del equipo activo o sus claves por juego | [useActiveTeam](../components/team-builder/hooks/useTeamStorage.ts) y [validation](../components/team-builder/utils/validation.ts) |
| La consulta o conversión de movimientos | [moveData](../components/team-builder/data/moveData.ts) |
| La última visita, la dificultad o las capturas de Pokémon Z | [usePartidaGuia](../components/guia/usePartidaGuia.ts) |
| La identificación de capturas repetidas o los intercambios | [banquillo](../components/guia/banquillo.ts) |
| Una habilidad defensiva, inmunidad o baya por tipo | [resolverDefensa](../components/shared/combate/defensa.ts) |
| El recuento de debilidades, resistencias e inmunidades | [perfilDefensivo](../components/shared/combate/perfilDefensivo.ts) |
| Los efectos que requieren PS, turno, clima o categoría del golpe | [estrategia](../components/guia/estrategia.ts) |
| La presentación del equipo frente al rival | [EquipoContraRival](../components/guia/EquipoContraRival.tsx) |

### Qué comparten los análisis

El perfil defensivo recibe una función que calcula el multiplicador de cada
integrante. La Pokédex estándar usa sus relaciones de tipos. Pokémon Z resuelve
también las habilidades y los objetos conocidos. Un puesto vacío se omite y
una inmunidad cuenta por separado de una resistencia.

En Pokémon Z se distinguen la efectividad y el daño relativo. Una baya puede
reducir a la mitad un golpe supereficaz sin quitarle esa clasificación. El
simulador usa los factores por separado para explicar su origen y evitar
aplicarlos dos veces. Las recomendaciones de ventaja inmediata requieren
un multiplicador recibido de al menos ×2. El banquillo explica si una baya
amortigua el primer golpe.

El ranking del builder recibe el perfil ya calculado por `useTeamAnalysis`.
Las capturas y el planificador usan la habilidad elegida o la única disponible.
Si hay varias y ninguna está elegida, no se asigna una al azar. `useBanquillo`
vincula las fichas de la partida con el equipo y las reservas por zona o índice.
Los movimientos de Pokémon Z se normalizan mediante `tipoMovimientoEquipo`.

El resumen de la guía estima amenazas a partir de los tipos propios del rival.
Conserva las habilidades de los atacantes de cada tipo para detectar casos
como Rompemoldes frente a Levitación. El planificador usa movimientos conocidos
y el simulador añade condiciones específicas del golpe y del turno. Por eso
una ventaja general puede cambiar al evaluar un ataque concreto.

[Pruebas de coherencia](../tests/coherenciaZ.test.ts) cubre ambos sentidos
del enfrentamiento y las excepciones de habilidad y objeto.

Para ampliar una regla, cubrir el caso activo y su excepción en
[las pruebas de integración](../tests/arquitectura.test.ts) y comprobar los
efectos de combate en [efectos.test.ts](../tests/efectos.test.ts).

## Dónde modificar cada pantalla

- **Guía.** `Guia.tsx` coordina las vistas. `useNavegacionGuia` conserva la visita y los filtros al alternar entre lista y mapa. `PanelZonas` y `FilasZona` muestran los resultados de `filtrosZona`. Las acciones de captura viven en `useCapturasGuia`.
- **Builder.** `useTeamEditor` gestiona los puestos y la edición del equipo. `useSlotSearch` controla la búsqueda y `slotSuggestions` filtra y ordena los resultados. `pokemonData` adapta las respuestas de PokéAPI.
- **Combate importante.** `nextImportantBattle.tsx` coordina las pestañas. Los paneles de equipo, banquillo y capturas calculan sus recomendaciones cuando se abre la pestaña correspondiente.

Para verificar cambios en las sugerencias, consulta `tests/buscadoresEquipo.test.ts`. Las pruebas de `tests/e2e` cubren la navegación móvil, la planificación del equipo y las pestañas de combate.

## Convenciones para cambios nuevos

Componentes nuevos en PascalCase, hooks con prefijo `use`, utilidades en
camelCase. Mantener el vocabulario del módulo: español para conceptos de la
Guía e inglés para el modelo del Builder. Usar `@/` entre funcionalidades e
imports relativos dentro de una funcionalidad. Los nombres históricos se
migran al trabajar sobre su responsabilidad, sin renombrados masivos.

Extraer por responsabilidad y comportamiento, no solo por cantidad de líneas.
Los paneles grandes aún pueden dividirse por secciones independientes cuando
se modifiquen; no duplicar datos de dominio ni crear estado para valores
que se pueden derivar. React Compiler está activo; evitar memoización manual
sin una dependencia estable o evidencia de un problema de rendimiento.

## Persistencia y compatibilidad

No borrar las claves v1 ni regenerar `legacyProgress.json`. No generar IDs en
runtime ni a partir de la posición actual. Una modificación de textos conserva
el ID existente. Reordenar MTs y zonas no cambia sus IDs. Si se cambia la
descripción de una página, mover su ID a la nueva clave en `progressIds`.

La regeneración desde el documento original compara con la guía anterior y
aborta ante asociaciones ambiguas. Una visita nueva con un nombre existente
requiere revisar explícitamente su identidad. El snapshot legado solo existe
para migrar usuarios anteriores, nunca para asignar IDs a contenido nuevo.

## Validación

`npm run check` es la puerta de entrada: lint estricto, tipos con generación de
rutas, pruebas unitarias y build. Después, `npm run test:e2e` ejecuta Chromium
sobre el build local en el puerto 3100. CI utiliza instalación reproducible con
`npm ci`. Las pruebas de navegador bloquean servicios externos para comprobar
que los flujos locales no dependen de PokéAPI.

## Dependencias y seguridad

Next y `eslint-config-next` se mantienen en la misma versión exacta. Node usa la
rama 22 y sus tipos correspondientes. Revisar actualizaciones con `npm audit`
y volver a ejecutar todas las comprobaciones antes de aceptar cambios.

Revisión del 2026-11-04: Next se actualizó a 16.4.5 y se aplicaron correcciones
compatibles del lockfile. `npm audit --omit=dev` no reportó vulnerabilidades.
La auditoría completa conserva 16 avisos moderados derivados de `minimatch` en
el árbol de ESLint. La propuesta automática con `--force` retrocede ESLint y
su configuración a versiones incompatibles; no debe aplicarse sin revisar el
árbol de herramientas. Estos resultados son una fotografía, no una garantía
permanente: volver a consultar la auditoría en cada actualización.

## Cruce individual

`Simulador.tsx` presenta los resultados de `evaluar` en dos instancias de `GrupoAtaques`. Ambas conservan el orden calculado por el motor. La primera opción eficaz del equipo se destaca. `BarraDanio` representa el intervalo y `DetalleGolpe` conserva la precisión y los efectos. Cambiar la disposición de las tarjetas no requiere modificar las reglas.
