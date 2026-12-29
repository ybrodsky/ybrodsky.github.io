// Programas de ejemplo. El "cartucho" de la herramienta contiene el que elijas.
export const PROGRAMS = [
  {
    id: 'demo',
    name: '0 · Cartucho de prueba (fondo + sprite)',
    goal: 'Llena la pantalla con un patrón y mueve un bichito con la cruceta. Sirve para ver fallas de imagen.',
    src: `  LD HL, $8010     ; tiles 1 (bicho) y 2 (ladrillo)
  LD DE, dibujos
  LD B, 32
copiar:
  LD A, (DE)
  LD (HL+), A
  INC DE
  DEC B
  JR NZ, copiar
  LD HL, $9800     ; llenar el mapa de fondo
  LD BC, $0400
llenar:
  LD (HL), 2
  INC HL
  DEC BC
  LD A, B
  OR C
  JR NZ, llenar
  LD A, 80
  LD ($FE00), A
  LD A, 84
  LD ($FE01), A
  LD A, 1
  LD ($FE02), A
  LD A, $93
  LDH ($FF40), A
bucle:
  CALL vblank
  LD A, $20
  LDH ($FF00), A
  LDH A, ($FF00)
  LD B, A
  LD HL, $FE01
  AND $01
  JR NZ, no_der
  INC (HL)
no_der:
  LD A, B
  AND $02
  JR NZ, no_izq
  DEC (HL)
no_izq:
  LD HL, $FE00
  LD A, B
  AND $04
  JR NZ, no_arr
  DEC (HL)
no_arr:
  LD A, B
  AND $08
  JR NZ, bucle
  INC (HL)
  JR bucle
vblank:
  LDH A, ($FF44)
  CP 144
  JR Z, vblank
espera:
  LDH A, ($FF44)
  CP 144
  JR NZ, espera
  RET
dibujos:
  db $18,$18,$3C,$3C,$7E,$7E,$DB,$DB
  db $FF,$FF,$24,$24,$5A,$5A,$A5,$A5
  db $FF,$FF,$FF,$80,$FF,$80,$FF,$80
  db $FF,$FF,$FF,$08,$FF,$08,$FF,$08`,
  },
  {
    id: 'suma',
    name: '1 · Una suma, paso a paso',
    goal: 'Ver el ciclo buscar → decodificar → ejecutar, y cómo un dato va y vuelve de la WRAM.',
    src: `  LD A, $05        ; A = 5
  LD B, $03        ; B = 3
  ADD A, B         ; A = A + B (lo hace la ALU)
  LD ($C000), A    ; guardar el resultado en WRAM
  LD A, $00        ; borrar A...
  LD A, ($C000)    ; ...y recuperarlo de la WRAM
fin:
  JR fin           ; quedarse acá para siempre`,
  },
  {
    id: 'tile',
    name: '2 · Dibujar en la pantalla',
    goal: 'La CPU copia 16 bytes del cartucho a la VRAM (un "tile" de 8×8) y lo coloca en el mapa de fondo. Mirá aparecer los dibujos.',
    src: `  LD HL, $8010     ; VRAM: tile número 1
  LD DE, carita    ; origen: ROM del cartucho
  LD B, 16         ; 16 bytes = 1 tile
copiar:
  LD A, (DE)       ; leer del cartucho
  LD (HL+), A      ; escribir en VRAM
  INC DE
  DEC B
  JR NZ, copiar
  LD HL, $98E9     ; mapa de fondo, centro
  LD (HL), 1       ; poner el tile 1
  INC HL
  LD (HL), 1
  LD HL, $9949
  LD (HL), 1
  INC HL
  LD (HL), 1
fin:
  JR fin
carita:
  db $3C,$3C,$42,$42,$A5,$A5,$81,$81
  db $A5,$A5,$99,$99,$42,$42,$3C,$3C`,
  },
  {
    id: 'botones',
    name: '3 · Leer los botones',
    goal: 'Los 8 botones forman una matriz de 2×4 que se lee por $FF00. Poné ⚡ Turbo y mantené apretado A o B (teclas X / Z, o clic en el modelo).',
    src: `  CALL cargar
bucle:
  LD A, $10        ; bit5=0: elegir botones de acción
  LDH ($FF00), A
  LDH A, ($FF00)   ; 0 = apretado
  LD B, A
  AND $01          ; bit 0 = botón A
  JR NZ, sin_a
  LD A, 1          ; apretado: cuadrado lleno
  JR pintar_a
sin_a:
  LD A, 2          ; suelto: cuadrado vacío
pintar_a:
  LD ($992C), A
  LD A, B
  AND $02          ; bit 1 = botón B
  JR NZ, sin_b
  LD A, 1
  JR pintar_b
sin_b:
  LD A, 2
pintar_b:
  LD ($9928), A
  JR bucle

cargar:            ; crea tile 1 (lleno) y tile 2 (marco)
  LD HL, $8010
  LD B, 16
  LD A, $FF
lleno:
  LD (HL+), A
  DEC B
  JR NZ, lleno
  LD DE, marco
  LD B, 16
copiar:
  LD A, (DE)
  LD (HL+), A
  INC DE
  DEC B
  JR NZ, copiar
  RET
marco:
  db $FF,$FF,$81,$81,$81,$81,$81,$81
  db $81,$81,$81,$81,$81,$81,$FF,$FF`,
  },
  {
    id: 'sprite',
    name: '4 · Mover un sprite con la cruceta',
    goal: 'Un mini "juego": lee la cruceta y actualiza la posición del sprite en la OAM. Usá velocidad Turbo y las flechas del teclado.',
    src: `  LD HL, $8010     ; cargar el dibujo del sprite
  LD DE, bicho
  LD B, 16
copiar:
  LD A, (DE)
  LD (HL+), A
  INC DE
  DEC B
  JR NZ, copiar
  LD A, 80
  LD ($FE00), A    ; posición Y
  LD A, 84
  LD ($FE01), A    ; posición X
  LD A, 1
  LD ($FE02), A    ; usar el tile 1
  LD A, $93
  LDH ($FF40), A   ; prender los sprites
bucle:
  LDH A, ($FF44)   ; línea que se está dibujando
  CP 144           ; ¿empezó el VBlank?
  JR NZ, bucle
  LD A, $20        ; bit4=0: elegir la cruceta
  LDH ($FF00), A
  LDH A, ($FF00)
  LD B, A
  LD HL, $FE01     ; X
  LD A, B
  AND $01          ; derecha
  JR NZ, no_der
  INC (HL)
no_der:
  LD A, B
  AND $02          ; izquierda
  JR NZ, no_izq
  DEC (HL)
no_izq:
  LD HL, $FE00     ; Y
  LD A, B
  AND $04          ; arriba
  JR NZ, no_arr
  DEC (HL)
no_arr:
  LD A, B
  AND $08          ; abajo
  JR NZ, no_aba
  INC (HL)
no_aba:
salir:             ; esperar a que termine la línea 144
  LDH A, ($FF44)
  CP 144
  JR Z, salir
  JR bucle
bicho:
  db $18,$18,$3C,$3C,$7E,$7E,$DB,$DB
  db $FF,$FF,$24,$24,$5A,$5A,$A5,$A5`,
  },
  {
    id: 'sonido',
    name: '5 · Hacer un sonido',
    goal: 'Escribir en los registros de la APU. La señal sale del SoC, pasa por el volumen, el amplificador, la placa del jack y la cinta hasta el parlante.',
    src: `  LD A, $80
  LDH ($FF26), A   ; encender la APU
  LD A, $77
  LDH ($FF24), A   ; volumen maestro
  LD A, $11
  LDH ($FF25), A   ; canal 1 a izquierda y derecha
  LD A, $80
  LDH ($FF11), A   ; onda cuadrada 50%
  LD A, $F3
  LDH ($FF12), A   ; volumen que decae
  LD A, $83
  LDH ($FF13), A   ; frecuencia (parte baja)
  LD A, $87
  LDH ($FF14), A   ; disparar la nota
fin:
  JR fin`,
  },
  {
    id: 'stack',
    name: '6 · Subrutinas y la pila',
    goal: 'CALL guarda la dirección de regreso en la pila (HRAM) y RET la recupera.',
    src: `  LD SP, $FFFE     ; la pila crece hacia abajo
  LD BC, $1234
  PUSH BC          ; guardar BC
  LD A, $21
  CALL doble
  CALL doble
  POP DE           ; DE = $1234
  LD ($C001), A
fin:
  JR fin
doble:
  ADD A, A         ; A = A × 2
  RET`,
  },
  {
    id: 'link',
    name: '7 · Enviar un byte por el cable link',
    goal: 'El puerto serie manda el byte bit por bit hacia la otra consola.',
    src: `  LD A, $A7        ; el byte a enviar
  LDH ($FF01), A   ; registro de datos serie
  LD A, $81        ; iniciar, con reloj propio
  LDH ($FF02), A
fin:
  JR fin`,
  },
];
