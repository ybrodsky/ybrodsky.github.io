import { createScene } from './scene.js';
import { createUI } from './ui.js';

try {
  const app = createScene(document.getElementById('view'));
  const ui = createUI(app);
  app.start();
  window.__app = app;
  window.__ui = ui;
} catch (e) {
  console.error(e);
  const d = document.createElement('p');
  d.className = 'fatal';
  d.textContent = `No se pudo iniciar el visor 3D (¿WebGL desactivado?): ${e.message}`;
  document.getElementById('view').append(d);
}
