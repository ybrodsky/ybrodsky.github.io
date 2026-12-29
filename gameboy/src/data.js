// Contenido didáctico: fichas de piezas, desarme, fallas y pruebas.

export const GROUPS = [
  ['Carcasa y controles', ['shellFront', 'lens', 'dpad', 'btnAB', 'btnSS', 'padDpad', 'padAB', 'padSS', 'shellBack', 'batteryCover', 'batteries', 'caseScrews']],
  ['Placa frontal (pantalla)', ['frontBoard', 'lcd', 'contrast', 'led', 'speaker', 'ribbon', 'frontScrews']],
  ['Placa principal (CPU)', ['cpuBoard', 'soc', 'vram', 'wram', 'crystal', 'amp', 'cartSlot', 'powerSwitch', 'volume', 'linkPort', 'cpuScrews']],
  ['Placas auxiliares', ['dcBoard', 'jackBoard']],
  ['Cartucho', ['cart', 'cartRom', 'cartMbc', 'cartSram', 'cartBatt']],
];

// f(sintoma, causa, comoProbar, arreglo, idDeFallaSimulable)
const f = (s, c, t, a, sim) => ({ s, c, t, a, sim });

export const PARTS = {
  shellFront: {
    name: 'Carcasa frontal', role: 'Sostiene pantalla, botones y parlante.',
    what: 'Plástico ABS inyectado. Los pernos internos fijan la placa frontal y las ranuras diagonales de abajo dejan salir el sonido.',
    specs: ['ABS', 'Aprox. 90 × 148 mm (la consola entera tiene 32 mm de espesor)'],
    faults: [
      f('Plástico amarillento', 'El ABS y sus retardantes de llama se oxidan con la luz UV y el calor.', 'Comparar con zonas que estuvieron tapadas.', 'Retrobright (peróxido + UV, con cuidado: puede manchar o debilitar) o carcasa de repuesto.'),
      f('Pernos o trabas rotas', 'Golpes, o ajustar de más los tornillos.', 'La consola cruje o queda entreabierta.', 'Epoxi en el perno o cambiar la carcasa.'),
    ],
  },
  lens: {
    name: 'Visor (lente de la pantalla)', role: 'Protege el LCD.',
    what: 'Lámina plástica pegada con adhesivo. No participa de la imagen, solo la cubre.',
    specs: ['Plástico (hay repuestos de vidrio)'],
    faults: [f('Rayones o visor despegado', 'Uso y adhesivo vencido.', 'Mirar contra la luz: el rayón está en el visor y no en el LCD.', 'Despegar con calor suave (secador) y pegar uno nuevo.')],
  },
  dpad: {
    name: 'Cruceta (D-pad)', role: 'Cuatro direcciones con una sola pieza.',
    what: 'Pivota sobre un apoyo central: al inclinarla, empuja la membrana de un lado y no puede presionar el opuesto al mismo tiempo.',
    specs: ['4 contactos: arriba, abajo, izquierda, derecha'],
    faults: [f('Marca diagonales sin querer', 'Pivote central gastado o membrana fatigada.', 'En un juego, apretar solo una dirección y ver si se mueve en diagonal.', 'Cambiar cruceta y/o membrana.')],
  },
  btnAB: {
    name: 'Botones A y B', role: 'Botones de acción.',
    what: 'Émbolos de plástico que apoyan sobre la membrana de silicona.',
    specs: ['2 contactos'],
    faults: [f('Botón trabado o pegajoso', 'Suciedad o líquido derramado en el hueco.', 'Se hunde y no vuelve.', 'Lavar botones y huecos con agua y jabón neutro (nunca las placas así) y secar bien.')],
  },
  btnSS: {
    name: 'Start y Select', role: 'Botones de sistema.',
    what: 'Son la propia silicona de la membrana que asoma por las ranuras inclinadas.',
    specs: ['2 contactos'],
    faults: [f('Silicona rota o hundida', 'Fatiga del material.', 'Inspección visual.', 'Cambiar la membrana.')],
  },
  padDpad: {
    name: 'Membrana de la cruceta', role: 'Resorte y contacto de las direcciones.',
    what: 'Silicona con pastillas de carbón abajo. Al bajar, el carbón une dos pistas en forma de peine de la placa frontal. La silicona además devuelve el botón.',
    specs: ['Contacto de carbón conductivo'],
    faults: [f('Direcciones que fallan o piden mucha fuerza', 'Pastillas de carbón o contactos sucios, silicona gastada.', 'Test de botones; probar los contactos puenteándolos.', 'Alcohol isopropílico en los contactos de la placa; limpiar suave la pastilla o cambiar la membrana.', 'btn_dirty')],
  },
  padAB: {
    name: 'Membrana de A y B', role: 'Resorte y contacto de A y B.',
    what: 'Igual que la de la cruceta, con dos cúpulas.',
    specs: ['Contacto de carbón conductivo'],
    faults: [f('A o B responden a veces', 'Óxido o mugre entre la pastilla y el contacto.', 'Apretar varias veces en un test de botones.', 'Limpiar con isopropílico o cambiar membrana.', 'btn_dirty')],
  },
  padSS: {
    name: 'Membrana Start/Select', role: 'Botones y contactos en una pieza.',
    what: 'Una sola tira de silicona con dos pastillas de carbón.',
    specs: ['Contacto de carbón conductivo'],
    faults: [f('Start no responde', 'Igual que las otras membranas; además, se suele cortar.', 'Test de botones.', 'Limpiar o reemplazar.')],
  },
  shellBack: {
    name: 'Carcasa trasera', role: 'Aloja placas, cartucho y pilas.',
    what: 'Tiene el compartimiento de pilas y la guía del cartucho.',
    specs: ['ABS'],
    faults: [f('Restos de sulfato en el compartimiento', 'Pilas alcalinas que se derramaron.', 'Polvo blanco o verde junto a los contactos.', 'Neutralizar con vinagre blanco, repasar con isopropílico y secar. Usar guantes: el electrolito irrita.', 'batt_corrosion')],
  },
  batteryCover: {
    name: 'Tapa de pilas', role: 'Retiene las pilas.',
    what: 'Se desliza o destraba con una pestaña.',
    specs: [],
    faults: [f('Tapa perdida o pestaña rota', 'La pieza que más se pierde.', 'Las pilas se salen o hacen falso contacto.', 'Repuesto genérico o impreso en 3D.')],
  },
  batteries: {
    name: 'Pilas 4 × AA', role: 'Alimentación: 6 V en serie.',
    what: 'Cuatro pilas AA en serie entregan 6 V. La placa conversora saca de ahí los +5 V de la lógica y la tensión negativa del LCD. Alternativa: adaptador de 6 V por el conector DC (centro negativo). No conectes el adaptador con pilas puestas.',
    specs: ['4 × 1,5 V = 6 V', 'Autonomía: del orden de 15 a 30 horas', 'DC IN: 6 V, plug 3,5 × 1,35 mm, centro NEGATIVO'],
    faults: [
      f('No enciende', 'Pilas agotadas, al revés, o contactos con sulfato.', 'Medir las pilas y la tensión en la placa; probar con adaptador.', 'Limpiar o cambiar contactos.', 'batt_corrosion'),
      f('Pantalla que se atenúa y se apaga sola', 'Pilas bajas: el conversor ya no sostiene los 5 V bajo carga. El LED se va apagando.', 'Cambiar pilas.', 'Pilas nuevas.'),
    ],
  },
  caseScrews: {
    name: 'Tornillos de carcasa (tri-wing)', role: 'Cierran las dos mitades.',
    what: 'Seis tornillos de cabeza Y1: cuatro a la vista y dos escondidos dentro del compartimiento de pilas.',
    specs: ['6 × Y1 (tri-wing)'],
    faults: [f('Cabeza barrida', 'Usar un destornillador que no es Y1.', 'La punta patina.', 'Usar la punta correcta, con presión firme. Extractor o banda de goma como último recurso.')],
  },
  frontBoard: {
    name: 'Placa frontal (LCD)', role: 'Pantalla, botones, contraste, LED y parlante.',
    what: 'Recibe de la placa principal los datos de video y las alimentaciones por la cinta, y le devuelve el estado de los botones. Aloja los circuitos que manejan las columnas y filas del LCD.',
    specs: ['Contactos de botones en forma de peine', 'Controladores de LCD'],
    faults: [
      f('Un botón muerto aun con membrana nueva', 'Pista cortada o contacto gastado.', 'Continuidad desde el peine hasta el conector de la cinta. Si fallan dos botones que comparten línea, sospechar esa pista.', 'Puente con cable fino.'),
      f('Pantalla sin contraste o fantasmal', 'Capacitores electrolíticos envejecidos en los rieles del LCD.', 'Inspección y medición de ESR.', 'Recap (cambiar capacitores respetando polaridad).'),
    ],
  },
  lcd: {
    name: 'Pantalla LCD', role: 'Muestra 160 × 144 píxeles en 4 tonos.',
    what: 'LCD STN reflectivo, sin luz propia: refleja la luz ambiente. Cada píxel cambia cuánta luz deja pasar según la tensión entre su fila y su columna. La PPU (dentro del SoC) le manda la imagen línea por línea, unas 59,7 veces por segundo. Las cintas de filas y columnas van pegadas al vidrio por termosellado.',
    specs: ['160 × 144 puntos, 4 tonos', '154 líneas por cuadro (144 visibles + 10 de VBlank)', 'Polarizadores delante y detrás del vidrio'],
    faults: [
      f('Líneas VERTICALES que faltan', 'Se despegó la unión de la cinta de columnas con el vidrio. Es la falla más famosa del modelo.', 'Presionar la tira de goma bajo el LCD: las líneas vuelven por un momento.', 'Reaplicar calor con punta plana (~250–260 °C) sobre la unión, despacio, hasta que queden.', 'lcd_vlines'),
      f('Líneas HORIZONTALES que faltan', 'Falló la unión de la cinta lateral (filas).', 'Misma idea, del lado vertical.', 'Posible pero delicado: hay que soltar el vidrio de su marco.', 'lcd_hlines'),
      f('Manchas negras ("screen rot") o polarizador degradado', 'Calor, sol y humedad dañan el cristal o el polarizador.', 'Las manchas están aunque la consola esté apagada o encendida.', 'El polarizador se puede reemplazar; las manchas en el cristal implican cambiar el LCD.', 'lcd_rot'),
    ],
  },
  contrast: {
    name: 'Rueda de contraste (VR1)', role: 'Ajusta la tensión del LCD.',
    what: 'Potenciómetro de la placa frontal. Modifica la referencia derivada de la tensión negativa, y con eso cuánto se oscurecen los píxeles.',
    specs: ['VR1, unos 30 kΩ', 'Lado izquierdo'],
    faults: [f('El contraste salta o no tiene rango', 'Pista del potenciómetro sucia o gastada. Si no hay ningún rango, sospechar también la tensión VEE.', 'Girar mirando la pantalla.', 'Limpiacontactos girando varias veces, o reemplazo.', 'contrast_pot')],
  },
  led: {
    name: 'LED de batería', role: 'Indica encendido y carga de pilas.',
    what: 'LED rojo alimentado por la línea de +5 V. Al bajar las pilas se apaga de a poco.',
    specs: ['Rojo'],
    faults: [f('LED apagado pero la consola anda', 'LED quemado o soldadura rota.', 'Si hay imagen y sonido, el problema es solo el LED.', 'Reemplazar respetando polaridad.', 'led_dead')],
  },
  speaker: {
    name: 'Parlante', role: 'Convierte la señal de audio en sonido.',
    what: 'Parlante mono con sus dos cables soldados a la placa frontal. El audio llega desde la placa principal a través de la cinta. Al enchufar auriculares, el jack lo desconecta.',
    specs: ['8 Ω', 'Mono (la salida estéreo es solo por auriculares)'],
    faults: [
      f('Sin sonido por parlante, pero sí por auriculares', 'Bobina cortada o cable desoldado.', 'Levantar un cable y medir: unos 8 Ω está bien; abierto está muerto.', 'Cambiar el parlante.', 'speaker_dead'),
      f('Zumbido o distorsión', 'Cono roto o partículas metálicas pegadas al imán.', 'Inspección con lupa.', 'Reemplazo.'),
    ],
  },
  ribbon: {
    name: 'Cinta plana entre placas', role: 'El "puente" de señales.',
    what: 'Cinta de 21 pines que une la placa frontal con la principal: datos y relojes del LCD, tensiones, las líneas de botones y el audio. Va soldada a la placa frontal y enchufada a un zócalo en la principal.',
    specs: ['21 conductores', 'Sin traba: se saca tirando derecho'],
    faults: [f('Botones, sonido o imagen que fallan según cómo apretás la carcasa', 'Conductor quebrado por abrir y cerrar, o cinta mal insertada.', 'Continuidad de punta a punta moviendo la cinta.', 'Reinsertar bien; si hay un corte, reemplazar.', 'ribbon_break')],
  },
  frontScrews: {
    name: 'Tornillos de la placa frontal', role: 'Fijan la placa a la carcasa.',
    what: 'Tornillos Phillips cortos (iFixit contó diez en su unidad). Su presión mantiene las membranas bien asentadas.',
    specs: ['Phillips'],
    faults: [f('Botones desparejos tras rearmar', 'Faltan tornillos o quedaron flojos.', 'Revisar que estén todos.', 'Ajustar sin forzar el plástico.')],
  },
  cpuBoard: {
    name: 'Placa principal (CPU)', role: 'El cerebro: SoC, memorias y audio.',
    what: 'PCB con el procesador, las dos RAM de 8 KB, el cristal, el amplificador, el zócalo del cartucho, el interruptor, el volumen y el puerto link.',
    specs: ['Hay varias revisiones (DMG-CPU-01 a -08)', 'En las -07 y -08 el SoC y las RAM son "gotas" de epoxi, no reemplazables'],
    faults: [f('Fallas intermitentes o consola muerta tras mojarse', 'Corrosión en pistas y vías.', 'Inspección con lupa y continuidad.', 'Limpieza con isopropílico y cepillo suave; puentear pistas cortadas.')],
  },
  soc: {
    name: 'SoC Sharp LR35902 (DMG-CPU)', role: 'CPU + video + sonido en un solo chip.',
    what: 'Contiene el núcleo SM83 (parecido a un Z80/8080), la PPU (video), la APU (4 canales de sonido), temporizador, interrupciones, puerto serie, lectura de botones, DMA, 127 bytes de HRAM, la OAM de sprites y una boot ROM de 256 bytes. Busca instrucciones en la ROM del cartucho y mueve datos por un bus de 16 bits de direcciones y 8 de datos.',
    specs: ['Reloj 4,194304 MHz', '1 ciclo de máquina = 4 ciclos de reloj ≈ 0,95 µs', 'Registros A, F, B, C, D, E, H, L, SP, PC', 'PPU: 40 sprites, 10 por línea'],
    faults: [f('LED encendido, sin imagen ni sonido', 'Chip dañado (raro: suele ser la última sospecha).', 'Confirmar antes +5 V, que el cristal oscile y que el cartucho sea bueno.', 'En la práctica: cambiar la placa principal.', 'cpu_dead')],
  },
  vram: {
    name: 'VRAM 8 KB (U2)', role: 'Memoria de video.',
    what: 'SRAM donde viven los dibujos de 8×8 (tiles) y los mapas que dicen qué tile va en cada lugar. La CPU escribe y la PPU lee para armar cada línea.',
    specs: ['Direcciones $8000–$9FFF', 'Tipo LH5264 o equivalente'],
    faults: [f('Gráficos corruptos con el audio y el juego funcionando', 'Chip fallado o patas mal soldadas.', 'El logo y los menús salen con basura estable; continuidad entre patas y SoC.', 'Resoldar patas; reemplazar el chip si es encapsulado con patas.', 'vram_bad')],
  },
  wram: {
    name: 'WRAM 8 KB (U3)', role: 'Memoria de trabajo del juego.',
    what: 'SRAM donde el juego guarda variables, posiciones, puntajes. Se borra al apagar.',
    specs: ['Direcciones $C000–$DFFF', 'Igual modelo que la VRAM'],
    faults: [f('El juego arranca y se cuelga o se comporta raro', 'RAM defectuosa o soldadura fría.', 'Probar varios cartuchos: todos fallan después del logo.', 'Resoldar; reemplazar chip.', 'wram_bad')],
  },
  crystal: {
    name: 'Cristal de cuarzo (X1)', role: 'El metrónomo de toda la consola.',
    what: 'Vibra a 4,194304 MHz. De ahí salen todos los tiempos: CPU, video, sonido y puerto serie. Sin reloj, nada avanza.',
    specs: ['4,194304 MHz = 2²² Hz', 'Con dos capacitores de carga al lado'],
    faults: [f('Enciende el LED pero no arranca', 'Cristal golpeado o soldadura quebrada.', 'Osciloscopio con punta ×10: debe haber señal.', 'Resoldar o cambiar el cristal.', 'crystal_dead')],
  },
  amp: {
    name: 'Amplificador de audio (IR3R40)', role: 'Da potencia a la señal de la APU.',
    what: 'Toma la señal que sale del SoC, atenuada por la rueda de volumen, y la amplifica para el parlante y los auriculares.',
    specs: ['Alimentado por +5 V', 'Salidas izquierda, derecha y parlante'],
    faults: [f('Sin sonido en parlante NI auriculares', 'Amplificador dañado o sin alimentación.', 'Verificar VCC en el chip; inyectar señal o seguirla con osciloscopio.', 'Resoldar o reemplazar.', 'amp_dead')],
  },
  cartSlot: {
    name: 'Zócalo del cartucho (P1)', role: 'Conecta el cartucho al bus.',
    what: '32 contactos: alimentación, reloj, lectura/escritura, 16 líneas de dirección, 8 de datos, reset y audio.',
    specs: ['32 pines', 'Lógica de 5 V'],
    faults: [f('Logo roto o cuadrado negro con cualquier cartucho', 'Contactos sucios, oxidados o vencidos.', 'Probar un cartucho que sabés que anda: falla igual.', 'Isopropílico con una tarjeta envuelta en paño; reemplazar el zócalo si está roto.', 'slot_dirty')],
  },
  powerSwitch: {
    name: 'Interruptor de encendido', role: 'Conecta la energía.',
    what: 'Llave deslizante de dos polos: uno corta la alimentación y el otro mantiene la CPU en reset hasta que la llave llega al final del recorrido.',
    specs: ['Arriba a la izquierda'],
    faults: [f('Se queda en el logo, se reinicia o hay que moverlo varias veces', 'Contactos oxidados.', 'Mover la llave con suavidad y ver si cambia el síntoma.', 'Limpiacontactos; si no, reemplazar.', 'switch_dirty')],
  },
  volume: {
    name: 'Rueda de volumen', role: 'Atenúa el audio antes de amplificarlo.',
    what: 'Potenciómetro doble (un canal por lado) previo al amplificador, así que afecta tanto parlante como auriculares.',
    specs: ['Lado derecho'],
    faults: [f('Ruidos de fritura al girar, o un canal se corta', 'Pista sucia.', 'Girar con sonido y escuchar.', 'Limpiacontactos girando varias veces.', 'volume_dirty')],
  },
  linkPort: {
    name: 'Puerto link (EXT)', role: 'Comunica dos consolas.',
    what: 'Puerto serie sincrónico: una consola pone el reloj y ambas intercambian un bit por pulso, de ida y de vuelta.',
    specs: ['6 pines', '8192 bits/s con reloj interno', 'Registros $FF01 (dato) y $FF02 (control)'],
    faults: [f('No conecta para jugar de a dos', 'Pines doblados, suciedad o cable equivocado (el del Pocket usa otra ficha).', 'Probar otro cable; continuidad hasta el SoC.', 'Limpiar o reemplazar el conector.')],
  },
  cpuScrews: {
    name: 'Tornillos de la placa principal', role: 'Fijan las placas traseras.',
    what: 'Cuatro tornillos Phillips. Algunos se alcanzan junto a la ranura del cartucho.',
    specs: ['4 × Phillips'],
    faults: [f('Cartucho que hace falso contacto', 'Placa floja: el zócalo se mueve al insertar.', 'Mover el cartucho encendido (puede colgar el juego).', 'Reponer y ajustar los tornillos.')],
  },
  dcBoard: {
    name: 'Placa conversora DC-DC', role: 'Fabrica las tensiones internas.',
    what: 'Fuente conmutada tipo flyback en una plaquita aparte. De los 6 V de entrada saca +5 V regulados (lógica) y alrededor de −18 V sin regular (polarización del LCD). Incluye el conector DC IN.',
    specs: ['Salida VDD: +5 V', 'Salida VEE: entre −16 y −20 V', 'Fácil víctima de derrames de pilas'],
    faults: [
      f('LED encendido, sonido bien, pantalla vacía', 'Falta la tensión negativa (VEE).', 'Medir VEE: debería estar entre −16 y −20 V.', 'Cambiar capacitores de la conversora, revisar soldaduras o reemplazar la placa.', 'dc_vee'),
      f('Consola muerta, incluso con adaptador', 'No sale +5 V: conversor fallado o fusible abierto.', 'Medir entrada y salida de la plaquita. Un fusible quemado es síntoma: buscar la causa.', 'Reparar o reemplazar la conversora.', 'dc_dead'),
      f('Silbido agudo', 'Vibración de la bobina/transformador o capacitores secos.', 'Escuchar de cerca; medir ripple.', 'Recap.'),
    ],
  },
  jackBoard: {
    name: 'Placa del jack de auriculares', role: 'Salida estéreo y corte del parlante.',
    what: 'Plaquita pasiva con el jack, tres inductores pequeños y dos capacitores de 100 µF. Cuando entra la ficha, un interruptor interno silencia el parlante.',
    specs: ['Jack 3,5 mm estéreo', '2 × 100 µF de acople'],
    faults: [
      f('El parlante no suena pero los auriculares sí', 'El interruptor del jack quedó abierto, como si hubiera auriculares puestos.', 'Meter y sacar la ficha varias veces; medir el parlante (si da 8 Ω, el problema no es él).', 'Limpiacontactos en el jack o reemplazarlo.', 'jack_switch'),
      f('Auriculares con sonido finito, sin graves; parlante normal', 'Capacitores de acople secos.', 'Comparar con el parlante; medir capacidad.', 'Cambiar los dos capacitores.', 'caps_dry'),
    ],
  },
  cart: {
    name: 'Cartucho', role: 'El programa (y a veces las partidas).',
    what: 'Plaqueta con una ROM; los juegos grandes suman un chip mapeador (MBC) que cambia de "banco", y los que guardan partida llevan SRAM con pila. Al arrancar, la boot ROM lee el logo y la cabecera del cartucho: si no coinciden, no sigue.',
    specs: ['Contactos de 32 pines', 'ROM desde 32 KB'],
    faults: [f('Logo corrupto y se cuelga', 'Contactos del cartucho sucios u oxidados.', 'El mismo cartucho falla en otra consola, y esta consola anda con otro.', 'Limpiar contactos con isopropílico. No soplar: la humedad oxida.', 'cart_dirty')],
  },
  cartRom: {
    name: 'ROM del juego', role: 'Guarda código y gráficos (solo lectura).',
    what: 'La CPU pone una dirección en el bus y la ROM responde con el byte. En esta herramienta contiene el programa que elijas en "Ejecutar".',
    specs: ['$0000–$7FFF', 'Cabecera en $0100–$014F'],
    faults: [f('El juego falla siempre en el mismo punto', 'ROM dañada o patas sueltas.', 'Volcar la ROM y comparar la suma de verificación.', 'Resoldar; la ROM original no se repara.')],
  },
  cartMbc: {
    name: 'Mapeador (MBC)', role: 'Cambia de banco de memoria.',
    what: 'La CPU solo ve 32 KB de ROM a la vez. Escribiendo en direcciones de la ROM, el MBC cambia qué banco aparece en $4000–$7FFF. Los juegos chicos no lo necesitan.',
    specs: ['MBC1, MBC3, MBC5…'],
    faults: [f('Arranca pero se rompe al cambiar de nivel o menú', 'Patas del MBC sueltas.', 'Continuidad entre MBC y ROM.', 'Resoldar.')],
  },
  cartSram: {
    name: 'SRAM de partidas', role: 'Guarda el progreso.',
    what: 'RAM que la pila mantiene viva con la consola apagada.',
    specs: ['$A000–$BFFF'],
    faults: [f('No guarda ni con pila nueva', 'SRAM o circuito de respaldo dañado.', 'Medir la tensión en la SRAM con el cartucho fuera.', 'Reparar pista o chip.')],
  },
  cartBatt: {
    name: 'Pila botón de respaldo', role: 'Mantiene viva la partida.',
    what: 'Pila de litio soldada (comúnmente CR2025 o CR1616).',
    specs: ['3 V'],
    faults: [f('Se pierden las partidas', 'Pila agotada después de años.', 'Medir: por debajo de ~2,5 V conviene cambiarla.', 'Soldar una con pestañas. Al sacarla se pierde la partida: respaldala antes si podés.', 'save_batt')],
  },
};

// ---------------------------------------------------------------- desarme
// req: piezas que tienen que estar retiradas antes.
export const STEPS = [
  { id: 'cart', title: 'Sacar el cartucho', req: [], tool: 'Manos', note: 'Con la consola apagada.' },
  { id: 'batteryCover', title: 'Abrir la tapa de pilas', req: [], tool: 'Manos', note: '' },
  { id: 'batteries', title: 'Sacar las 4 pilas', req: ['batteryCover'], tool: 'Manos', note: 'Nunca trabajes con la consola alimentada.' },
  { id: 'caseScrews', title: 'Quitar 6 tornillos tri-wing', req: ['batteries', 'cart'], tool: 'Destornillador Y1', note: 'Dos están escondidos en el compartimiento de pilas.' },
  { id: 'frontHalf', title: 'Abrir las dos mitades', req: ['caseScrews'], tool: 'Manos / espátula plástica', note: 'Despacio: la cinta sigue conectada.', verb: ['Abrir', 'Cerrar'] },
  { id: 'ribbon', title: 'Desconectar la cinta', req: ['frontHalf'], tool: 'Manos', note: 'Tirá derecho desde el zócalo, sin doblarla.', verb: ['Desconectar', 'Conectar'] },
  { id: 'frontScrews', title: 'Quitar tornillos de la placa frontal', req: ['ribbon'], tool: 'Phillips chico', note: '' },
  { id: 'frontBoard', title: 'Sacar la placa frontal con LCD', req: ['frontScrews'], tool: 'Manos', note: 'No hagas fuerza sobre el vidrio. El parlante sale con ella (cables soldados).' },
  { id: 'padDpad', title: 'Sacar membrana de la cruceta', req: ['frontBoard'], tool: 'Manos', note: '' },
  { id: 'padAB', title: 'Sacar membrana de A/B', req: ['frontBoard'], tool: 'Manos', note: '' },
  { id: 'padSS', title: 'Sacar membrana Start/Select', req: ['frontBoard'], tool: 'Manos', note: '' },
  { id: 'dpad', title: 'Sacar la cruceta', req: ['padDpad'], tool: 'Manos', note: '' },
  { id: 'btnAB', title: 'Sacar botones A y B', req: ['padAB'], tool: 'Manos', note: '' },
  { id: 'lens', title: 'Despegar el visor (opcional)', req: [], tool: 'Secador de pelo', note: 'Solo si vas a cambiarlo.', optional: true },
  { id: 'cpuScrews', title: 'Quitar tornillos de la placa principal', req: ['ribbon'], tool: 'Phillips chico', note: '' },
  { id: 'cpuBoard', title: 'Sacar el conjunto de placas', req: ['cpuScrews'], tool: 'Manos', note: 'Principal, conversora y jack salen juntas.' },
  { id: 'dcBoard', title: 'Separar la placa conversora', req: ['cpuBoard'], tool: 'Soldador', note: 'Fotografiá el orden de los cables antes de desoldar.' },
  { id: 'jackBoard', title: 'Separar la placa del jack', req: ['cpuBoard'], tool: 'Soldador', note: '' },
];

// ---------------------------------------------------------------- fallas simulables
// Los efectos describen lo que se ve/mide. La simulación y las pruebas usan lo mismo.
export const HEALTHY = {
  vccBatt: true, vccDC: true, vee: true, led: true,
  video: 'ok', boot: 'ok', spk: 'ok', phn: 'ok', dead: [],
  spkOhm: 8, osc: true, otherCart: false, press: false, ribbonOk: true, visual: '',
};

export const FAULTS = {
  batt_corrosion: { name: 'Contactos de pilas sulfatados', part: 'batteries', fx: { vccBatt: false, visual: 'Polvo blanco-verdoso sobre los resortes del compartimiento de pilas.' }, fix: 'Limpiar con vinagre y luego isopropílico; cambiar contactos si están comidos.' },
  switch_dirty: { name: 'Interruptor de encendido oxidado', part: 'powerSwitch', fx: { boot: 'flicker' }, fix: 'Limpiacontactos en la llave; si persiste, reemplazarla.' },
  dc_dead: { name: 'Conversora DC-DC muerta (sin +5 V)', part: 'dcBoard', fx: { vccBatt: false, vccDC: false, vee: false, visual: 'Manchas de corrosión en la plaquita conversora.' }, fix: 'Reparar o reemplazar la placa conversora.' },
  dc_vee: { name: 'Sin tensión negativa del LCD (VEE)', part: 'dcBoard', fx: { vee: false, visual: 'Un capacitor de la conversora está algo abombado.' }, fix: 'Recap de la conversora o reemplazo.' },
  lcd_vlines: { name: 'Cinta de columnas del LCD despegada', part: 'lcd', fx: { video: 'vlines', press: true }, fix: 'Reflujo con calor sobre la unión inferior.' },
  lcd_hlines: { name: 'Cinta de filas del LCD despegada', part: 'lcd', fx: { video: 'hlines' }, fix: 'Reflujo de la cinta lateral (delicado) o cambiar LCD.' },
  lcd_rot: { name: 'Polarizador / cristal degradado', part: 'lcd', fx: { video: 'rot', visual: 'Manchas oscuras visibles sobre la pantalla, incluso apagada.' }, fix: 'Cambiar polarizador; si la mancha es del cristal, cambiar LCD.' },
  contrast_pot: { name: 'Potenciómetro de contraste sucio', part: 'contrast', fx: { video: 'contrast' }, fix: 'Limpiacontactos o reemplazo de VR1.' },
  led_dead: { name: 'LED quemado', part: 'led', fx: { led: false }, fix: 'Reemplazar el LED.' },
  ribbon_break: { name: 'Cinta entre placas cortada', part: 'ribbon', fx: { ribbonOk: false, dead: ['up', 'down', 'left', 'right'], spk: 'none', visual: 'La cinta tiene un pliegue muy marcado cerca de un extremo.' }, fix: 'Reemplazar la cinta.' },
  speaker_dead: { name: 'Parlante con bobina cortada', part: 'speaker', fx: { spk: 'none', spkOhm: Infinity }, fix: 'Cambiar el parlante (8 Ω).' },
  jack_switch: { name: 'Interruptor del jack trabado', part: 'jackBoard', fx: { spk: 'none', visual: 'Algo de óxido dentro del jack de auriculares.' }, fix: 'Limpiar o cambiar el jack.' },
  caps_dry: { name: 'Capacitores de acople secos', part: 'jackBoard', fx: { phn: 'thin' }, fix: 'Cambiar los dos capacitores de 100 µF.' },
  volume_dirty: { name: 'Rueda de volumen sucia', part: 'volume', fx: { spk: 'crackle', phn: 'crackle' }, fix: 'Limpiacontactos girando la rueda.' },
  amp_dead: { name: 'Amplificador de audio muerto', part: 'amp', fx: { spk: 'none', phn: 'none' }, fix: 'Resoldar o reemplazar el amplificador.' },
  crystal_dead: { name: 'Cristal que no oscila', part: 'crystal', fx: { osc: false, boot: 'dead', spk: 'none', phn: 'none' }, fix: 'Resoldar o reemplazar el cristal.' },
  cpu_dead: { name: 'SoC dañado', part: 'soc', fx: { boot: 'dead', spk: 'none', phn: 'none' }, fix: 'Reemplazar la placa principal.' },
  vram_bad: { name: 'VRAM defectuosa', part: 'vram', fx: { video: 'garbled' }, fix: 'Resoldar o reemplazar U2.' },
  wram_bad: { name: 'WRAM defectuosa', part: 'wram', fx: { boot: 'crash' }, fix: 'Resoldar o reemplazar U3.' },
  cart_dirty: { name: 'Contactos del cartucho sucios', part: 'cart', fx: { boot: 'badlogo', otherCart: true, visual: 'Los contactos dorados del cartucho se ven opacos.' }, fix: 'Limpiar los contactos del cartucho.' },
  slot_dirty: { name: 'Zócalo de cartucho sucio', part: 'cartSlot', fx: { boot: 'blackbox' }, fix: 'Limpiar o reemplazar el zócalo.' },
  btn_dirty: { name: 'Contacto del botón A sucio', part: 'padAB', fx: { dead: ['a'] }, fix: 'Limpiar contacto y pastilla, o cambiar la membrana.' },
  save_batt: { name: 'Pila de respaldo del cartucho agotada', part: 'cartBatt', fx: { saveLost: true }, fix: 'Cambiar la pila del cartucho.' },
};

export const effectsOf = (id) => ({ ...HEALTHY, ...(id ? FAULTS[id].fx : {}) });

export const SYMPTOMS = [
  { s: 'No enciende: LED apagado, nada en pantalla', causes: [['batt_corrosion', 'Lo primero: pilas y contactos. Si con adaptador anda, es esto.'], ['switch_dirty', 'Mover la llave varias veces.'], ['dc_dead', 'Sin +5 V a la salida de la conversora.'], ['cpu_dead', 'Muy al final de la lista.']] },
  { s: 'LED encendido y sonido, pero pantalla vacía', causes: [['contrast_pot', 'Girá la rueda antes de abrir nada.'], ['dc_vee', 'Medir la tensión negativa.'], ['ribbon_break', 'Revisar cinta y conector.'], ['vram_bad', 'Poco frecuente.']] },
  { s: 'LED encendido, ni imagen ni sonido', causes: [['slot_dirty', 'Limpiar y probar otro cartucho.'], ['crystal_dead', 'Verificar oscilación.'], ['cpu_dead', 'Descartar todo lo demás primero.']] },
  { s: 'Faltan líneas verticales', causes: [['lcd_vlines', 'Casi siempre es esto.']] },
  { s: 'Faltan líneas horizontales', causes: [['lcd_hlines', 'Cinta lateral del vidrio.']] },
  { s: 'El logo sale roto, o un bloque negro, y se cuelga', causes: [['cart_dirty', 'Probar otro cartucho.'], ['slot_dirty', 'Si fallan todos.'], ['switch_dirty', 'Se queda en el logo con la llave gastada.']] },
  { s: 'Gráficos corruptos', causes: [['slot_dirty', 'Primero el cartucho y el zócalo.'], ['vram_bad', 'Si persiste con varios cartuchos.']] },
  { s: 'El juego arranca y se cuelga', causes: [['cart_dirty', 'Falso contacto.'], ['switch_dirty', 'Reinicios al tocar la llave.'], ['wram_bad', 'Si pasa con todos los juegos.']] },
  { s: 'Parlante mudo, auriculares bien', causes: [['jack_switch', 'La causa clásica.'], ['speaker_dead', 'Medir los 8 Ω.'], ['ribbon_break', 'El audio del parlante cruza la cinta.'], ['amp_dead', 'Salida de parlante del amplificador.']] },
  { s: 'No hay sonido en ningún lado', causes: [['volume_dirty', 'Girar la rueda.'], ['amp_dead', 'Verificar alimentación del amplificador.'], ['crystal_dead', 'Si además no arranca.']] },
  { s: 'Sonido con ruido o auriculares sin graves', causes: [['volume_dirty', 'Fritura al girar.'], ['caps_dry', 'Sonido finito solo en auriculares.']] },
  { s: 'Botones que no responden', causes: [['btn_dirty', 'Limpiar contactos.'], ['ribbon_break', 'Si fallan varios a la vez.']] },
  { s: 'Se pierden las partidas guardadas', causes: [['save_batt', 'La pila del cartucho.']] },
];

// ---------------------------------------------------------------- pruebas de diagnóstico
const SCREEN = {
  ok: 'Imagen normal.', vlines: 'Imagen con columnas enteras en blanco.', hlines: 'Imagen con filas enteras en blanco.',
  rot: 'Imagen con manchas oscuras fijas.', contrast: 'La imagen aparece y desaparece; el contraste salta.', garbled: 'Se ven bloques y basura en lugar de los dibujos.',
};

function observe(e, powered) {
  if (!powered) return 'LED apagado. Pantalla vacía. Silencio.';
  const led = e.led ? 'LED encendido. ' : 'LED apagado. ';
  if (e.boot === 'dead') return led + 'Pantalla vacía, sin logo ni sonido de arranque.';
  const sound = e.spk === 'none' ? 'Por el parlante no se escucha nada.' : e.spk === 'crackle' ? 'El sonido sale con fritura.' : 'Suena el "ding" de arranque.';
  if (!e.vee) return `${led}La pantalla queda vacía. ${sound}`;
  if (e.boot === 'blackbox') return led + 'Baja un bloque negro en lugar del logo y se queda ahí.';
  if (e.boot === 'badlogo') return led + 'El logo baja con partes rotas y la consola se cuelga.';
  if (e.boot === 'flicker') return `${led}A veces se queda clavada en el logo o se reinicia al rozar la llave. ${sound}`;
  if (e.boot === 'crash') return `${led}El logo sale perfecto, suena, y enseguida el juego se cuelga con basura.`;
  return `${led}${SCREEN[e.video]} ${sound}`;
}

export const TESTS = [
  { id: 'power', name: 'Encender con pilas y observar', run: (e) => observe(e, e.vccBatt) },
  { id: 'adapter', name: 'Probar con adaptador DC (sin pilas)', run: (e) => observe(e, e.vccDC) },
  { id: 'phones', name: 'Escuchar con auriculares', run: (e) => (!e.vccDC ? 'La consola no enciende: no se puede probar.' : e.phn === 'none' ? 'Silencio en ambos canales.' : e.phn === 'crackle' ? 'Se escucha con fritura, sobre todo al tocar la rueda.' : e.phn === 'thin' ? 'Se escucha muy finito, casi sin graves.' : 'Se escucha bien en ambos canales.') },
  { id: 'wheels', name: 'Girar contraste y volumen', run: (e) => (!e.vccDC ? 'Sin energía no pasa nada.' : e.video === 'contrast' ? 'El contraste salta de golpe al mover la rueda izquierda.' : e.spk === 'crackle' ? 'La rueda de volumen hace ruidos de fritura.' : !e.vee ? 'La rueda de contraste no produce ningún cambio.' : 'Ambas ruedas responden suavemente.') },
  { id: 'buttons', name: 'Test de botones', run: (e) => (!e.vccDC || e.boot === 'dead' || e.boot === 'blackbox' || e.boot === 'badlogo' || !e.vee ? 'No hay forma de ver la respuesta en pantalla.' : e.dead.length ? `No responden: ${e.dead.map((d) => ({ a: 'A', up: 'arriba', down: 'abajo', left: 'izquierda', right: 'derecha' })[d]).join(', ')}.` : 'Los 8 botones responden.') },
  { id: 'othercart', name: 'Probar otro cartucho (seguro bueno)', run: (e) => (!e.vccDC ? 'No enciende con ningún cartucho.' : e.otherCart ? '¡Con el otro cartucho arranca y anda perfecto!' : e.saveLost ? 'El otro cartucho anda y conserva su partida.' : 'Se comporta igual que con el primero.') },
  { id: 'saves', name: 'Guardar, apagar y volver a cargar', run: (e) => (!e.vccDC || e.boot !== 'ok' ? 'No se llega a poder guardar.' : e.saveLost ? 'Al volver a encender, la partida desapareció.' : 'La partida se conserva.') },
  { id: 'press', name: 'Presionar la goma bajo el LCD', run: (e) => (e.press ? '¡Mientras presionás, las columnas vuelven a aparecer!' : 'No cambia nada.') },
  { id: 'visual', name: 'Inspección visual (abrir y mirar)', run: (e) => e.visual || 'No se ve nada llamativo.' },
  { id: 'vcc', name: 'Multímetro: +5 V en la conversora', run: (e) => (e.vccBatt ? 'VDD = 5,02 V.' : e.vccDC ? 'Con pilas: VDD = 0 V. Con adaptador: VDD = 5,01 V.' : 'VDD = 0 V, con pilas y con adaptador.') },
  { id: 'vee', name: 'Multímetro: tensión negativa del LCD', run: (e) => (!e.vccDC ? 'VEE = 0 V.' : e.vee ? 'VEE = −18,3 V.' : 'VEE = −0,2 V.') },
  { id: 'batt', name: 'Multímetro: pilas en la placa', run: (e) => (!e.vccBatt && e.vccDC ? 'Las pilas miden 6,1 V, pero a la entrada de la placa llegan 0 V.' : 'Las pilas miden 6,1 V y llegan 6,0 V a la placa.') },
  { id: 'spk', name: 'Multímetro: resistencia del parlante', run: (e) => (e.spkOhm === 8 ? '8,2 Ω: la bobina está sana.' : 'Circuito abierto (OL).') },
  { id: 'osc', name: 'Osciloscopio: cristal', run: (e) => (!e.vccDC ? 'Sin energía no hay señal.' : e.osc ? 'Senoide limpia de 4,19 MHz.' : 'Línea plana: el cristal no oscila.') },
  { id: 'ribbon', name: 'Continuidad de la cinta', run: (e) => (e.ribbonOk ? 'Los 21 conductores tienen continuidad.' : 'Varios conductores aparecen abiertos al mover la cinta.') },
];
