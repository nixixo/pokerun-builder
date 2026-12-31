# Habilidades y objetos del simulador

Pokémon Z 2.19 · Inventario histórico de `fc71bd5` · [Resumen de la sesión](../../docs/resumen-sesion.md)

Las cifras corresponden a esa revisión. Consulta [las reglas actuales](estrategia.ts) y [los efectos por juego](../../docs/multijuego.md). El cambio de diseño de Cruce conserva el cálculo de daño.

Una entrada **con reglas** tiene al menos un efecto implementado. Puede requerir que indiques una condición. Por ejemplo, Liviano depende de haber perdido el objeto y Autoestima de los KO previos. Un **aviso** describe un riesgo sin incluirlo en el resultado numérico.

## Equipos de Pokémon Z v2.19

La [tabla revisada](../../scripts/limpieza/entrenadores-z-219.json) cubre 77 combates importantes y 384 fichas, incluidas alternativas según el inicial. Se contrastaron con `Data/trainers.dat`, las tablas PBS y los datos de habilidades por forma. Furfrou jefe conserva la ficha de la guía. Las megas representan la forma evolucionada prevista, sin simular el turno de transformación.

La limpieza aplica la tabla después de restaurar los identificadores de zona. Si cambia el nombre, tamaño u orden de un equipo, revisar el cruce antes de regenerar. [F3](regenteF3.ts) ajusta las variantes de los interruptores.

El simulador usa los IV del entrenador en modo normal y EV por atributo iguales al menor entre 85 y el nivel multiplicado por 1,5 redondeado hacia abajo. Aplica la naturaleza fija del rival y estima las variables como neutras. El equipo propio mantiene el perfil medio. Los modos Fácil y Heroico tienen otros valores. Las 31 fichas con habilidades alternativas permiten elegir la observada.

## Cobertura de combates importantes

Cada fila cuenta apariciones en los equipos rivales, incluidas las repeticiones. Las listas posteriores cuentan nombres distintos y también incluyen reglas disponibles para el equipo propio.

| Campo | Con reglas | Solo aviso | Alternativas sin confirmar | Sin especificar o ninguno | Total |
| --- | ---: | ---: | ---: | ---: | ---: |
| Habilidad | 244 | 110 | 31 | 0 | 385 |
| Objeto | 260 | 71 | 0 | 54 | 385 |

## Pendientes generales

- [ ] Distinguir las habilidades variables al elegir la observada en cada partida. Las listas de avisos incluyen cada alternativa por separado cuando corresponde.
- [ ] Verificar el evento de Furfrou jefe fuera de la tabla de entrenadores.
- [ ] Para efectos de varios turnos, contemplar la duración y el orden de activación. Actualmente se estima un intercambio con el estado indicado.
- [ ] Mantener separados los riesgos aleatorios, como críticos y estados por contacto, de los efectos garantizados. Las decisiones de la IA siguen siendo inciertas.

## Cómo actualizar esta lista

Revisar los conjuntos `habilidades` y `objetos` y la función `cobertura` en [estrategia.ts](estrategia.ts). Usar [efectos.ts](../shared/combate/efectos.ts) para normalizar nombres y consultar avisos. Contar cada integrante de los entrenadores de tipo `importante` de [la guía](../../data-src/pokemon_z_guia.json) antes de separar alternativas. Al añadir una regla, probar su activación y el caso en que no se aplica y actualizar los pendientes.

## Habilidades con reglas (87)

- Absorbe Agua, Absorbe Elec., Absorbe Fuego, Acometida, Adaptable, Agallas
- Antibalas, Antídoto, Aura Dorada, Aura Feérica, Aura Oscura, Autoestima
- Chorro Arena, Clorofila, Colector, Coleóptero, Compensación, Competitivo
- Contraguardia, Cortante, Corte Fuerte, Cromolente, Cuerpo Horneado, Cuerpo Puro
- Descarga, Despiertallama, Energía Pura, Enjambre, Entusiasmo, Espanto
- Espesura, Experto, Filtro, Firmeza, Flaqueza, Floración
- Fuerza Cerebral, Funda, Garra Dura, Gélido, Herbívoro, Herbogénesis
- Ignífugo, Impulso, Insonorizar, Intimidación, Intrépido, Levitación
- Liviano, Llovizna, Manto Níveo, Mar Llamas, Megadisparador, Muro Mágico
- Nado Rápido, Nerviosismo, Nevada, Ojocompuesto, Pararrayos, Pedante
- Pelaje Recio, Peluche, Piel Feérica, Piel Seca, Poder Arena, Poder Gélido
- Pompa, Potencia, Potencia Bruta, Puño Férreo, Realeza, Relincho Negro
- Respondón, Robustez, Roca Solida, Rompeaura, Rompemoldes, Sebo
- Sequía, Silvano, Sobrecarga, Superguarda, Tenacidad, Torrente
- Velo arena, Voz de Valquiria, Voz Fluida

### Habilidades pendientes de cálculo en combates importantes

- [ ] **Punto Tóxico, Toque Tóxico** — Puede envenenar por contacto.
- [ ] **Gula** — Puede adelantar el consumo de ciertas bayas.
- [ ] **Alquimia Vil** — Potencia el daño del veneno.
- [ ] **Calco, Rastro** — La habilidad efectiva depende del rival.
- [ ] **Sincronía** — Puede transmitir estados.
- [ ] **Cuerpo Llama** — Puede quemar al contacto.
- [ ] **Punta Acero** — Castiga el contacto.
- [ ] **Cabeza Roca** — Evita el retroceso de ciertos ataques.
- [ ] **Afortunado** — Aumenta el riesgo de crítico.
- [ ] **Armadura Batalla, Caparazón** — Evita críticos.
- [ ] **Foco Interno** — Puede evitar retrocesos.
- [ ] **Alerta** — Puede revelar un ataque del adversario.
- [ ] **Ilusión** — La especie mostrada puede ser otra.
- [ ] **Impasible** — Puede ganar Velocidad tras un retroceso.
- [ ] **Francotirador** — Potencia los críticos.
- [ ] **Madrugar** — Reduce el tiempo dormido.
- [ ] **Capa Tóxica** — Puede colocar púas al recibir daño.
- [ ] **Lodolíquido** — Puede dañar a quien intente absorber PS.
- [ ] **Amor Filial** — Puede golpear dos veces. Solo se estima el primer impacto.
- [ ] **Encadenado** — Los movimientos múltiples pueden golpear más veces. Solo se estima un impacto.
- [ ] **Brutalidad** — Puede causar hemorragia por contacto.
- [ ] **Dicha** — Aumenta la probabilidad de efectos secundarios.
- [ ] **Inmunidad** — Impide el envenenamiento.
- [ ] **Ignorante** — Ignora ciertos cambios de estadísticas.
- [ ] **Cólera** — Puede potenciarse tras un crítico.
- [ ] **Cuerpo Maldito** — Puede anular el último ataque.
- [ ] **Combustible** — Puede ganar Velocidad al recibir Fuego o Agua.
- [ ] **Cura Natural** — Puede curar estados al cambiar.
- [ ] **Iluminación** — Puede reducir la precisión rival.
- [ ] **Vista Lince** — Evita bajadas de precisión.
- [ ] **Bromista** — Puede adelantar movimientos de estado.
- [ ] **Ventosas** — Evita el cambio forzado.
- [ ] **Mal Sueño** — Daña al rival dormido.
- [ ] **Gran Pesadilla** — Puede castigar al rival dormido.
- [ ] **Audaz** — Potencia ataques con retroceso.
- [ ] **Cuerpo Áureo** — Puede bloquear movimientos de estado.
- [ ] **Fuga** — No modifica el daño de este combate.
- [ ] **Piel Herbácea** — Puede aumentar la Defensa en campo de hierba.
- [ ] **Rivalidad** — El daño depende del sexo de ambos Pokémon.
- [ ] **Espejo Mágico** — Puede devolver movimientos de estado.
- [ ] **Surcavientos** — Puede potenciarse al recibir viento.
- [ ] **Termoconversión** — Puede subir el Ataque al recibir Fuego.
- [ ] **Cacheo** — Puede revelar el objeto rival.
- [ ] **Electricidad Estática, Relampagueo** — Puede paralizar al contacto.
- [ ] **Presión** — Aumenta el gasto de PP.
- [ ] **Espíritu Vital** — Impide el sueño.
- [ ] **Disfraz** — El primer golpe puede ser absorbido. No cuentes con este daño hasta romper el disfraz.
- [ ] **Dinamo** — Puede cargar el próximo ataque eléctrico.
- [ ] **Ritmo Propio** — Evita la confusión.
- [ ] **Impostor** — Las estadísticas cambian al transformarse.
- [ ] **Toque Mágico** — Puede confundir al objetivo.

## Objetos con reglas (80)

- Agua Mística, Antiderretir, Arena Fina, Banda Focus, Baya Acardo, Baya Alcho
- Baya Anjiro, Baya Aranja, Baya Baribá, Baya Caoca, Baya Chilan, Baya Dillo
- Baya Drasi, Baya Gualot, Baya Kebia, Baya Kouba, Baya Pasio, Baya Payapa
- Baya Pomaro, Baya Rimoya, Baya Tamar, Baya Yecana, Baya Zidra, Baya Ziuela
- Bola Férrea, Bola luminosa, Cañón de Mano, Carbón, Cascabel Concha, Casco Dentado
- Chaleco Asalto, Cinta Elección, Cinta Experto, Cinta Fuerte, Cinturón Negro, Colmillo Dragón
- Coraza Asalto, Cuchara Torcida, Espada Valiente, Flecha Venenosa, Gafas de Sol, Gafas Elección
- Gafas Especiales, Gema Acero, Gema Agua, Gema Bicho, Gema Dragón, Gema Eléctrica
- Gema Fantasma, Gema Fuego, Gema Hielo, Gema Lucha, Gema Normal, Gema Planta
- Gema Psíquica, Gema Roca, Gema Siniestra, Gema Tierra, Gema Veneno, Gema Voladora
- Globo Helio, Guante de Boxeo, Hechizo, Hierba Blanca, Imán, Lodo Negro
- Lupa, Mineral Evolutivo, Pañuelo Elección, Pañuelo Seda, Pico Afilado, Piedra Dura
- Polvo Plata, Restos, Revestim. Metálico, Seguro Debilidad, Semilla Milagro, Supermin. Evolutivo
- Telescopio, Vidasfera

### Objetos pendientes de cálculo en combates importantes

- [ ] **Baya Lichi** — Puede subir el Ataque con pocos PS.
- [ ] **Baya Atania** — Puede despertar al portador.
- [ ] **Periscopio** — Aumenta el riesgo de crítico.
- [ ] **Roca del Rey** — Puede provocar retroceso.
- [ ] **Toxisfera** — Puede provocar intoxicación al final del turno.
- [ ] **Nudillo Púas** — Los golpes de contacto pueden causar hemorragia.
- [ ] **Absolita Z, Baxcaliburita, Chandelurita, Charizardita X, Chesnaughtita Z, Clefablita, Darkrainita, Delphoxita Z, Diancita, Drampanita, Eelektrossita, Enteita, Floettita, Florgesita, Galladita, Garchompita, Glimmorita, Golurkita, Greninjita Z, Grimmsnarlita, Gyaradosita, Lucarionita Z, Malamarita, Pyroarita, Sceptilita, Scolipedita, Scovillainita** — No se simula la megaevolución
- [ ] **Roca Calor** — Prolonga el sol.
- [ ] **Refleluz** — Prolonga las pantallas defensivas.
- [ ] **Tarjeta Roja** — Puede forzar un cambio.
- [ ] **Roca Lluvia** — Prolonga la lluvia.
- [ ] **Hueso Grueso** — No se ha confirmado una bonificación de daño en esta versión.
- [ ] **Cinta Focus** — Puede evitar el KO, sin garantía.
