# Game Boy DMG-01 por dentro

Abrí `dist/gameboy-dmg.html` en el navegador. No necesita internet.

## Modificar
    npm install
    node build.mjs        # genera dist/gameboy-dmg.html
    node test-cpu.mjs     # pruebas de la CPU y el ensamblador
    node check.mjs        # consistencia de fallas y diagnóstico

| Archivo | Qué tiene |
|---|---|
| src/data.js | fichas de piezas, pasos de desarme, fallas, pruebas, síntomas |
| src/cpu.js | ensamblador, CPU SM83 (subconjunto), memoria, PPU simplificada |
| src/programs.js | programas de ejemplo |
| src/model.js | geometría 3D |
| src/scene.js | cámara, animaciones, energía y arranque |
| src/ui.js | paneles y controles |
