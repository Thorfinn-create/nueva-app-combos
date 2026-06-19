# BDO Combo Builder Xbox - Biblioteca ampliada

Versión con habilidades agregadas para todas las clases incluidas en la app.

## Qué incluye

- 30+ clases cargadas en el selector.
- 12 habilidades de Succession y 12 de Awakening por clase.
- Cooldowns, protección, CC, buffs/debuffs y tiers de addons.
- Combos recomendados PvE y PvP por clase/spec.
- Iconos SVG locales offline.
- Importar/exportar combos JSON.

## Nota importante de precisión

BDO Console cambia habilidades, protecciones y cooldowns con parches. Por eso cada habilidad agregada trae `inputStatus` para indicar si el input/cooldown debe verificarse en la Skill Guide dentro del juego.

La conversión PC → Xbox usada como base general es:

- LMB ≈ RT
- RMB ≈ RB
- Shift ≈ LT
- E/F/Q/C según skill ≈ botones X/B/Y/A o combinaciones con LB/LT

En Dosa se corrigieron varias entradas clave de forma más específica.

## Cómo probar gratis

Abre `index.html` con doble clic o ejecuta:

```bash
python -m http.server 8000
```

Luego entra a `http://localhost:8000`.

## Acomodar botones Xbox
En la lista de habilidades toca el botón 🎮 junto al input de una habilidad. Puedes escribir o tocar chips para crear combinaciones como `LT + X`, `LB + B` o `RB después de skill`.

Los cambios quedan guardados en tu navegador mediante `localStorage`, así que al cerrar y abrir la app se conservan en esa PC/navegador.


## v0.5.4

- Modo Entrenamiento Xbox.
- Control Xbox visual.
- Simulador básico de cooldowns.
- Estadísticas PvE/PvP del combo.


## v0.6 - Addons

- Editor visual de addons por habilidad.
- Addons recomendados PvE/PvP.
- Lista revisada por grupos oficiales: ofensivo, defensivo, debuffs y otros.
- Valores exactos sujetos a parche/región; verifica en el juego.


## v0.6.1

- Secuencia de botones en combos recomendados.
- Secuencia del combo actual con botón copiar.
- Se actualiza usando botones personalizados guardados.


## v0.6.2

Versión enfocada solo en Witch, Dosa, Seraph, Striker, Valkyrie y Guardian. Se retiraron las demás clases del selector y de la carga de scripts.


## v0.6.3

- Cooldown inteligente al crear combos.
- Aviso inmediato si una habilidad todavía estaría en cooldown.
- Sugerencia de filler.


## v0.7 - Entrenador inteligente

- Analiza si el combo está bien o mal.
- Explica razones.
- Sugiere una habilidad para mejorar.
- Detecta cooldown, protección, debuffs, addons repetidos y exceso de CC PvP.


## v0.8 - Árbol de habilidades

- Árbol interactivo por clase/spec.
- Detalles completos por habilidad.
- Addons PvE/PvP visibles.
- Agregar skills al combo desde el árbol.


## v0.9 - Simulador de combate

- Línea de tiempo del combo.
- Buff/Debuff uptime.
- Protección estimada.
- Avisos de uptime bajo.


## v1.0

- Optimizador automático.
- Analizador PvP avanzado.
- Combo sugerido con botón para aplicar.


## v1.1 - Skill Library Complete

- Biblioteca ampliada para Witch, Dosa, Seraph, Striker, Valkyrie y Guardian.
- Habilidades nuevas marcadas como pendientes de verificar en consola.
- Leyenda de verificación visible en la app.


## v1.2 - Clean Addons

Versión simplificada. Se eliminaron módulos pesados y se dejaron addons actuales, constructor, árbol, editor de botones y cooldown inteligente.


## v1.3 - PWA

- App instalable en Android/Chrome.
- Soporte offline básico mediante service worker.
- Incluye manifest e iconos.
