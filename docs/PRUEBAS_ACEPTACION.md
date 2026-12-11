# Pruebas y criterios de aceptación

**La sinfonía de nosotros · v1.0.0**

Esta matriz define las verificaciones de la experiencia completa. El [README](../README.md) registra los resultados de cada fase que se haya comprobado.

## 1. Reglas de evaluación

Cada comprobación debe registrar entorno, pasos, resultado y evidencia relevante. Un screenshot acredita apariencia en ese instante; no acredita interacción, duración, reproducción ni rendimiento.

Las pruebas automáticas priorizan estados y fallos con consecuencias reales. No se crean pruebas que se limiten a copiar las constantes del código y compararlas consigo mismas.

## 2. Recorrido y estado

| ID | Comprobación | Resultado requerido |
|---|---|---|
| FUN-01 | Abrir una visita limpia y completar M1–M6 con gestos. | Final, carta y galería accesibles; conteo exacto de seis movimientos. |
| FUN-02 | Completar todo usando acciones equivalentes por botón. | Mismo progreso y resultado funcional; ningún arrastre o pulsación sostenida obligatorio. |
| FUN-03 | Hacer doble clic, doble toque y pulsar Continuar repetidamente durante transformaciones. | Un solo commit por movimiento; nunca se salta una etapa. |
| FUN-04 | Recargar antes, durante y después de una transformación. | Se reconstruye el checkpoint estable, sin duplicación de recompensas ni estado a medias. |
| FUN-05 | Ajustar tres anillos, confirmar y recargar. | Se restauran exactamente los ajustes aceptados dentro de sus límites. |
| FUN-06 | Crear un dibujo distinto de la estrella y completar el regalo. | La misma silueta aparece en final, galería y postal. |
| FUN-07 | Dibujar un toque, una línea muy corta y un trazo largo con cruces. | Todos producen una forma válida; límite de muestras y persistencia respetados. |
| FUN-08 | Soltar y retomar el crecimiento; cancelar el puntero. | El avance acumulado se conserva; no sigue creciendo tras cancelar o pausar. |
| FUN-09 | Repetir el final y un movimiento desde galería. | Se usan parámetros guardados sin modificar conteo, dibujo ni preferencias. |
| FUN-10 | Reiniciar y cancelar un reinicio. | Cancelar conserva todo; confirmar solo borra la clave de esta experiencia. |

## 3. Audio y persistencia

| ID | Comprobación | Resultado requerido |
|---|---|---|
| AUD-01 | Iniciar con el MP3 real elegido y permiso normal. | Una sola pista; inicio desde gesto, volumen inicial controlado y continuidad entre etapas. |
| AUD-02 | Rechazar reproducción por política del navegador. | Aparece Activar música; el recorrido visual continúa. Un toque vuelve a intentarlo. |
| AUD-03 | Ruta nula, archivo inexistente, respuesta de red fallida y MP3 inválido. | Sin carga eterna ni promesas sin manejar; nota adecuada y recorrido disponible. |
| AUD-04 | Pausar, silenciar, variar volumen y terminar la pista. | Se respetan preferencias; repetición normal sin mezclar canciones ni modificar tempo. |
| AUD-05 | Ocultar pestaña mientras suena y volver. | Audio y escena pausados; reanudación por gesto, sin dos pistas ni salto temporal. |
| AUD-06 | Forzar ausencia o fallo de Web Audio. | Reproducción directa cuando sea viable; ambiente visual autónomo; ningún source duplicado. |
| DAT-01 | Guardado válido, lectura tras recarga y continuidad de texto. | Checkpoint coherente y mismo dibujo; estado musical activo no se reproduce solo al cargar. |
| DAT-02 | JSON corrupto, versión desconocida, NaN, índices fuera de rango y miles de puntos inyectados. | Validación segura; no ejecución de datos; recuperación o inicio nuevo explicado. |
| DAT-03 | Denegar localStorage o simular cuota agotada. | Sesión funcional en memoria; aviso discreto único. |

## 4. PC, móvil y accesibilidad

| ID | Comprobación | Resultado requerido |
|---|---|---|
| ACC-01 | Navegar el recorrido solo con Tab, Shift+Tab, Enter, Espacio y controles de anillo. | Foco visible, orden lógico, ninguna trampa y final alcanzable. |
| ACC-02 | Usar toque sin hover ni arrastre mediante las alternativas. | Todos los movimientos se completan. |
| ACC-03 | Activar movimiento reducido antes de abrir y durante el recorrido. | Se detienen órbitas, escala musical y viajes largos; quedan fades breves y contenido completo. |
| ACC-04 | Leer la carta al 200 % de zoom. | Texto y botones accesibles; desplazamiento nativo; sin recortes horizontales obligatorios. |
| ACC-05 | Revisar con lector de pantalla. | Nombres de controles, títulos y mensajes comprensibles; no se anuncian frames o partículas. |
| RES-01 | Revisar todos los viewports de Dirección artística. | Obra encuadrada, controles de 48 px CSS y mensajes legibles sin superposición. |
| RES-02 | Cambiar orientación durante dibujo, crecimiento y lectura. | Se cancela con seguridad el gesto activo y se recompone el layout; no se pierde el último estado estable. |
| RES-03 | Redimensionar PC y utilizar pantalla de alta densidad. | Texto nítido y canvas limitado por presupuesto; ninguna dependencia de una resolución fija. |
| RES-04 | Desplazar barras del navegador móvil y usar ventana baja. | Área útil recalculada, controles visibles y layout lateral/vertical adecuado. |

## 5. Gráficos, degradación y exportación

| ID | Comprobación | Resultado requerido |
|---|---|---|
| GRA-01 | Comparar estados de todos los movimientos y la obra final. | Composición coherente; seis pétalos distinguibles; dibujo visible; bordes no destruidos por bloom. |
| GRA-02 | Ejecutar perfiles Alto, Estándar y Ligero. | Mismo estado y geometría significativa; cambian detalle y efectos, no el contenido. |
| GRA-03 | Simular ausencia de WebGL 2 y fallo de creación. | SVG funcional desde el comienzo, sin pantalla vacía. |
| GRA-04 | Perder contexto a mitad del recorrido y rechazar restauración. | Un intento acotado; paso a SVG con mismo checkpoint. |
| GRA-05 | Activar descensos de calidad y caída sostenida del rendimiento. | Algoritmo conforme a Dirección artística; sin alternancia continua de perfiles. |
| EXP-01 | Exportar desde la galería en modo WebGL. | PNG 1080 × 1350 con dibujo, nombres y composición; UI excluida; renderer restaurado. |
| EXP-02 | Forzar error en exportación WebGL. | Postal plana con mismo estado; si no puede rasterizarse, SVG descargable claramente indicado. |
| EXP-03 | Guardar o abrir la postal en navegador móvil. | La imagen queda disponible mediante descarga o apertura; no se revoca su URL prematuramente. |

## 6. Rendimiento y estabilidad

### Equipos de referencia

La comprobación debe incluir un PC con gráficos integrados y un teléfono real de gama media. El hardware disponible de Aarón —un PC con Intel HD 520 y un Samsung Galaxy A24— puede servir como referencia si se tiene acceso a él. Su disponibilidad no se presupone y no se afirma haberlo probado desde una emulación.

Revisar versiones estables disponibles al ejecutar de Firefox/Chrome en PC y Chrome en Android. Añadir Edge como comprobación del build y WebKit/Safari como verificación de interoperabilidad; un resultado de Playwright WebKit no se denomina “probado en iPhone”. Si no hay iPhone real, se declara ese límite.

### Muestra y métricas

Después de los 2 segundos de calentamiento, registrar 120 segundos de recorrido activo que incluyan dibujo, crecimiento y final. Excluir pausas, pestaña oculta, exportación y carga inicial. Registrar perfil, viewport, DPR efectivo, mediana de FPS, percentil 95 del intervalo entre frames, draw calls y geometrías/texturas de renderer.info.

Objetivo: aproximarse a 60 FPS cuando el dispositivo lo permita. Aceptación mínima en el perfil apropiado: mediana de 30 FPS o más y percentil 95 del intervalo no mayor de 50 ms. Si no se consigue en 3D, la transición a SVG debe conservar toda la experiencia. No se presenta el resultado SVG como prueba de fluidez del renderer 3D.

| ID | Comprobación | Resultado requerido |
|---|---|---|
| PER-01 | Medir PC con GPU integrada. | Presupuestos y métricas registrados; efectos adaptados sin recortes ni pérdida de controles. |
| PER-02 | Medir móvil físico durante 120 s activos. | Mismos criterios; respuesta táctil y orientación revisadas; sin inferir resultados desde PC. |
| PER-03 | Repetir final y volver a galería cinco veces tras calentamiento. | Sin crecimiento continuo de geometrías, texturas, listeners o fuentes de audio. Se distinguen cachés estables de fugas. |
| PER-04 | Ocultar pestaña 15 s y reanudar. | No se ejecuta dibujo de experiencia en segundo plano; no se salta de golpe una transformación. |
| PER-05 | Medir el build comprimido. | Objetivo de JS, CSS y fuentes ≤1,5 MB; audio contabilizado aparte. Excesos corregidos o justificados antes de aceptación. |

## 7. Build y entrega

| ID | Comprobación | Resultado requerido |
|---|---|---|
| REL-01 | Instalación limpia con lockfile y build. | Dependencias reproducibles y comandos documentados. |
| REL-02 | Servir dist desde raíz y desde /sinfonia-de-nosotros/. | Scripts, fuentes y música con rutas válidas; recarga sin 404 por rutas internas. |
| REL-03 | Ejecutar lint, typecheck, unit tests y E2E relevantes. | Resultado real registrado; sin afirmar ejecución de pruebas ausentes. |
| REL-04 | Inspeccionar red durante apertura y dibujo. | No se envía el trazo ni se carga código de CDN o servicios de IA. |

## 8. Informe requerido al implementar

El informe final deberá identificar qué se implementó, versiones efectivas, pruebas ejecutadas, equipos/navegadores y mediciones. También debe enumerar cualquier prueba no realizada.
