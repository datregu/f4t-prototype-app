# Proposal

## Why

El avatar actual se construye con rectángulos y tiene una silueta rígida. UC-002 sustituye su representación por personajes chibi originales, con cabeza grande y formas suaves, como homenaje a los mundos sociales clásicos y con identidad propia de F4T Pub.

## What Changes

- Sustituir el dibujo actual por una ilustración vectorial por capas: pelo trasero, cuerpo, ropa, cabeza, rasgos, pelo delantero y accesorios.
- Rediseñar todas las opciones existentes: tres peinados, tres camisetas, tonos de piel y pelo, vestido gótico, zapatillas, gafas, barba y perilla.
- Representar frente, espalda, izquierda y derecha; conservar caminar, sentarse, saludar y bailar y el modo de movimiento reducido.
- Usar el mismo nuevo renderer en la sala y el editor, con proporciones chibi, ojos expresivos, contornos redondeados y detalles de neón propios.
- Conservar las elecciones guardadas y códigos portables sin pedir al usuario recrear su avatar.

## Capabilities

### New Capabilities

- `avatar-visual-style`: representación chibi original y coherencia visual entre sala, previsualización, direcciones y posturas.

### Modified Capabilities

Ninguna publicada en `openspec/specs/`. Los contratos de personalización de `specs/001-avatar-appearance/` y los cambios de asientos y gestos siguen vigentes.

## Impact

`avatar.js`, previsualización en `appearance.js`, suavizado en `style.css`, ajuste de la zona de clic si resulta necesario y versiones de recursos de las tres entradas HTML. Añadir comprobaciones de dibujo, catálogo visual y regresión de las opciones, almacenamiento, multijugador, asientos y gestos. Sin arte externo, dependencias, cambios del protocolo o migración del esquema cosmético.
