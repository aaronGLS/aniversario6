# Arquitectura y contratos de implementación

**La sinfonía de nosotros · v1.0.0**

Este documento describe los módulos, contratos y comandos de la experiencia completa. El [README](../README.md) registra el alcance implementado y verificado de cada entrega.

## 1. Stack cerrado

| Capa | Decisión |
|---|---|
| Estructura y acceso | HTML semántico; texto, botones y carta en DOM. |
| Estilos | CSS modular, custom properties y layouts responsive propios. |
| Lenguaje | JavaScript ESM con JSDoc; comprobación `allowJs`, `checkJs`, `noEmit` y `strict` mediante TypeScript. |
| Renderizado | `three@0.187.0`, WebGLRenderer / WebGL 2. |
| Animación | `gsap@3.15.1`, core sin plugins adicionales. |
| Build | `vite@8.4.2`, `base: './'`, salida `dist`. |
| Herramienta de ejecución | Node.js `26.15.0` LTS y npm distribuido con esa versión. |
| Audio | Un HTMLAudioElement y Web Audio API cuando esté disponible. |
| Alternativa | SVG generado por código y controles HTML compartidos. |
| Estado local | JSON versionado en localStorage; memoria si falla. |
| Pruebas | `node:test` para lógica; Playwright para navegador; ESLint y typecheck. |

Estas versiones se consultaron en fuentes de distribución o código oficial. La instalación y compatibilidad del conjunto deben verificarse en la fase 1. No se realizó una instalación del proyecto al redactar estos documentos.

Las herramientas auxiliares son TypeScript, los tipos de Three.js correspondientes, ESLint con su configuración JavaScript y globals, y @playwright/test. Se resuelven una vez en la fase 1, con versiones exactas compatibles con esta base, y se guardan en `package-lock.json`. A partir de allí se usa `npm ci`. No se incorporan rangos abiertos de actualización ni referencias `latest` a los archivos del proyecto. Si una versión presenta un fallo comprobado, el cambio mínimo se documenta con evidencia y se vuelve a verificar; no se sustituyen silenciosamente los motores.

No se incorporan React, Vue, PixiJS, un motor de físicas, una biblioteca de audio, un servicio remoto de IA, cuentas ni base de datos. La aplicación no utiliza WebGPU. Los addons gráficos se importan desde la misma instalación de Three.js.

La portada y la alternativa SVG están disponibles en el arranque principal. El módulo WebGL se carga de forma asíncrona desde el propio build al preparar la portada. Su fallo o una espera de más de 8 segundos activa SVG; no deja una carga infinita. Pulsar Abrir solicita el audio inmediatamente, antes de esperar ese módulo.

## 2. Organización prevista

| Grupo | Módulos y responsabilidad |
|---|---|
| Entrada | `src/main.js`: arranque y desmontaje de la aplicación. |
| Configuración | `src/config/experience.js`: nombres, textos, audio y versión de contenido; `src/config/visual.js`: paleta, medidas y perfiles. |
| Estado | `src/core/state.js`: modelo, reducer y validación; `controller.js`: coordinación; `storage.js`: checkpoints. |
| Gráficos | `src/graphics/engine.js`, `sculpture.js`, `materials.js`, `particles.js`, `quality.js`, `fallback.js`, `export.js`. |
| Movimientos | Seis módulos `src/movements/01-beginning.js` hasta `06-together.js`, más un registro. |
| Entrada de usuario | `src/interaction/input.js`: punteros y equivalencias; `drawing.js`: trazado, normalización y suavizado. |
| Audio | `src/audio/music.js`: elemento, grafo, reproducción y análisis. |
| Interfaz | `src/ui/view.js`: estados DOM; `accessibility.js`: foco, mensajes y preferencias. |
| Estilos | Tokens, base, experiencia y movimiento reducido en hojas diferenciadas. |
| Shaders | Fuentes GLSL como recursos de texto importados por Vite, limitadas a los efectos necesarios. |
| Recursos | `public/audio`, `public/fonts`, favicon SVG procedimental y avisos de licencia de las fuentes. |
| Pruebas | Lógica pura y flujos E2E en carpetas separadas. |

No hay un límite arbitrario de líneas. Se divide cuando un módulo mezcla responsabilidades o se vuelve difícil de revisar, no para multiplicar archivos vacíos.

## 3. Flujo de responsabilidad

```mermaid
flowchart TD
  U["Puntero, teclado y botones"] --> C["Controlador y reducer"]
  C --> S["Estado validado"]
  S --> G["Escultura WebGL o SVG"]
  S --> D["Texto y controles HTML"]
  S --> P["Checkpoint local"]
  A["Pista de audio"] --> M["Análisis de intensidad"]
  M --> G
  C --> T["Timelines de movimiento"]
  T --> G
  T --> C
```

La música no concede progreso. Un callback de timeline solicita al controlador completar una transición; el reducer valida que sea la transición esperada y la ejecuta una sola vez.

El estado de producto es independiente del backend gráfico. Tanto SVG como WebGL reciben los mismos parámetros, mensajes y acciones. Un cambio de backend no reinicia el recorrido.

## 4. Modelo persistente

Clave: `sinfonia-nosotros:6m:v1`. El JSON completo no excederá 16 KB.

| Campo | Tipo y regla |
|---|---|
| `schemaVersion` | Entero 1. |
| `experienceId` | Cadena fija `sinfonia-nosotros-6m`. |
| `contentVersion` | Entero 1. |
| `completedCount` | Entero 0–6; representa un prefijo completado. No existen huecos. |
| `checkpoint` | Ruta estable, índice de movimiento y subestado permitido. |
| `ringOffsetsDeg` | Tres números finitos entre −35 y +35. Por defecto `[0,0,0]`. |
| `drawing` | `null` o `{kind, points}`. `kind` es `custom` o `star`; máximo 128 puntos con coordenadas normalizadas 0–1. |
| `growth` | Número entre 0 y 1; acumulado confirmado al soltar o pausar. |
| `finaleSeen` | Booleano; solo puede ser verdadero con seis movimientos completos. |
| `settings` | Volumen 0–1; silencio; movimiento `system` o `reduced`; efectos `auto` o `soft`. |
| `seed` | Identificador fijo derivado de `aaron-auriana-seis-meses-v1`; determina posiciones decorativas reproducibles. |

Checkpoint admite `act` con índice 0–5 y subestado `interaction` o `reflection`; además `finale`, `letter` y `gallery`. Las tres últimas rutas requieren `completedCount = 6`. La portada siempre se muestra al abrir una visita; el checkpoint se aplica después de pulsar Continuar mi regalo.

Desde el cuarto movimiento confirmado se exige un dibujo válido y desde el quinto, crecimiento completo. La carta y la galería requieren que el desenlace se haya mostrado o saltado. La clave de la vista de desarrollo es independiente y conserva sus parámetros de edición.

No se guardan objetos Three.js, matrices, HTML, bases64, archivos de audio ni el tiempo exacto de una animación. Los recursos se reconstruyen desde los parámetros de estado.

La semilla fija evita que recargar cambie aleatoriamente la obra. Su personalización procede de los ajustes y el dibujo; no se afirma que cada visita produzca una pieza matemáticamente única.

## 5. Estado transitorio y transiciones

Durante una visita existen `paused`, `transitionLocked`, `activePointerId`, `activeRing`, `rendererMode`, `qualityProfile`, `audioStatus`, `transitionToken` y un borrador de gesto. No se serializan como si fueran progreso confirmado.

Secuencia inicial: portada → M1 → M2 → M3 → M4 → M5 → M6 → final → carta → galería.

Al completarse una interacción, la transformación comienza con un token único y bloquea solo los controles que la podrían duplicar. Al alcanzar el estado terminal, el controlador aumenta `completedCount` como máximo en uno, aplica los parámetros definitivos y guarda un checkpoint `reflection`. Pulsar Continuar guarda el siguiente checkpoint de interacción.

Si una recarga ocurre antes del commit de una transformación, se recupera su última interacción estable. Si ocurre después del commit, se muestra su mensaje. No se intenta reanudar la mitad de un morph ni se dispara otra recompensa por reconstruir la escena.

El final guarda su checkpoint antes de reproducirse. Tras recarga, ofrece repetirlo desde el inicio o ver el resultado. Al concluir, marca `finaleSeen` y ofrece la carta. Mientras no se pulse Leer mi carta, el checkpoint sigue en `finale`; si `finaleSeen` ya es verdadero, esa ruta muestra directamente la obra terminada y el botón de lectura.

La reproducción de etapas desde la galería es de solo lectura para el estado persistido. Utiliza los parámetros aceptados y vuelve a la galería. Empezar de nuevo es la única acción que inicia una nueva composición.

### Comandos mínimos

`OPEN`, `RESUME`, `START_GESTURE`, `CANCEL_GESTURE`, `CONNECT`, `SET_RING_OFFSET`, `ACCEPT_RINGS`, `SET_DRAWING`, `ACCEPT_DRAWING`, `GROW`, `ASSEMBLE`, `COMPLETE_TRANSITION`, `NEXT`, `OPEN_LETTER`, `OPEN_GALLERY`, `REPLAY`, `SET_SETTING`, `RESET`.

Cada comando valida su ruta, índice y token cuando corresponda. Los comandos fuera de fase se ignoran sin cambiar datos. Los cambios visuales transitorios no escriben almacenamiento en cada frame.

## 6. Contratos de los módulos de movimiento

Cada movimiento expone `enter(context, snapshot)`, `handle(action)`, `applyProgress(value)`, `getStableParameters()` y `exit()`.

`context` ofrece referencias a controlador, renderer, escultura, UI y alcance de recursos. El movimiento no crea otra instancia de audio, otro renderer ni otro bucle de animación.

`enter` aplica un estado inicial determinista, prepara su timeline y activa sus controles. `exit` revierte o mata su contexto de GSAP, elimina listeners propios y libera recursos temporales. Luego el controlador aplica el siguiente snapshot; este orden evita que un revert tardío deshaga el movimiento siguiente.

Los elementos acumulativos pertenecen a la escultura compartida y no se destruyen al cambiar de etapa. La liberación de recursos compartidos se hace una sola vez por su propietario.

## 7. Renderizado y animación

Se utiliza **un único callback de dibujo de aplicación registrado en `gsap.ticker`**. GSAP actualiza sus timelines y después el callback actualiza parámetros dependientes del tiempo, lee intensidad de audio y dibuja la escena. No se añade un segundo `requestAnimationFrame`, `setInterval` o `renderer.setAnimationLoop` para dibujar el mismo contenido.

El ticker se limita a 60 FPS. Los movimientos procedimentales usan delta de tiempo, no “avance por fotograma”. Se limita delta a 50 ms para evitar saltos al recuperar una pausa. Se mantiene el suavizado de retrasos de GSAP con umbral 500 ms y ajuste 33 ms.

Al pausar, se registran las timelines que estaban reproduciéndose y se pausan, se desactiva el callback de dibujo y se detiene el audio. La interfaz de reanudación sigue funcionando mediante DOM. Al volver, solo se reanudan las timelines que estaban activas, se reinicia la referencia temporal y se registra el callback una sola vez. Las timelines de scrubbing controladas por gestos no se convierten accidentalmente en reproducción automática.

Renderizado normal: `RenderPass → UnrealBloomPass → OutputPass`. Los shaders entregan color lineal; OutputPass aplica conversión final y tone mapping. La conversión no se duplica en un shader personalizado. Perfil Ligero: RenderPass y OutputPass, sin bloom.

La geometría se crea una vez o al cambiar de calidad. La animación modifica transforms, uniforms y buffers ya asignados. Los pétalos reutilizan una misma geometría; las partículas usan un buffer agrupado y un único draw call cuando sea posible. No hay una instancia JavaScript por estrella actualizada de forma aislada cada frame.

Los límites y el algoritmo de calidad son los de Dirección artística. Se mide rendimiento real en PC y móvil; `userAgent` y la anchura de pantalla no eligen automáticamente el perfil.

## 8. Gestos y dibujo

Se utiliza Pointer Events con un único puntero activo. Los controles HTML se proyectan sobre los objetivos visuales cuando convenga para conservar zonas táctiles amplias y acceso por teclado.

El controlador recibe coordenadas normalizadas respecto del área gráfica, no del tamaño total de la ventana. Se recalculan al cambiar de orientación, redimensionar o abrir un panel que modifique esa área.

Se captura el puntero durante arrastres. `pointerup`, `pointercancel`, pérdida de captura, `blur` y pestaña oculta liberan la interacción. Una pérdida de visibilidad nunca deja el crecimiento ejecutándose en segundo plano.

El dibujo admite un solo trazo. Durante el gesto se limita el buffer temporal a 512 muestras, descartando puntos intermedios si hace falta. Al terminar se remuestrea por longitud de arco a un máximo de 128 puntos, se suaviza sin eliminar sus rasgos y se ajusta al plano de firma. Todos los puntos guardados se normalizan y cuantizan a cuatro decimales.

Un toque se convierte en un pequeño círculo de 32 puntos. La estrella preparada se construye matemáticamente y se procesa por el mismo recorrido. El render SVG y el exportador utilizan el mismo dibujo normalizado.

## 9. Audio

Se crea un HTMLAudioElement por visita. El grafo, cuando esté disponible, es:

`mediaElementSource → analyser → gain → destination`.

El source node se crea una sola vez por elemento de audio. En el gesto de apertura se solicitan `AudioContext.resume()` y `audio.play()` sin esperar previamente a terminar una animación o carga gráfica. La conexión del elemento al grafo ocurre al confirmar que el contexto se reanudó. Si el contexto falla antes de la conexión, la pista se mantiene en reproducción directa.

El analizador usa `fftSize = 1024` y datos temporales para calcular RMS. La intensidad pasa por suavizado independiente del frame: ataque de 0,08 segundos, caída de 0,4 segundos y límite 0–1. Esta señal solo modula los parámetros admitidos en Dirección artística.

El gain inicial es 0,35. Los cambios de volumen usan una rampa breve para evitar clics. Con silencio o pausa se aplica ambiente visual autónomo y se respeta el estado del usuario. El avance del recorrido no consulta el tiempo ni la duración musical. En una visita nueva la canción comienza desde su inicio; el checkpoint visual no intenta restaurar un segundo musical guardado.

Si Web Audio no puede inicializarse antes de enrutar el elemento, se reproduce mediante HTMLAudioElement sin análisis. Si falla después de enrutarlo, se desmonta ese grafo y se prepara un elemento directo de sustitución, conservando tiempo y preferencias; su reproducción espera un gesto explícito y nunca se dejan dos pistas sonando.

Vite comprueba la presencia de `public/audio/musica.mp3` al arrancar. Archivo ausente, URL vacía, error de decodificación o bloqueo de reproducción tienen estados distintos. Una URL nula no genera solicitud. Un bloqueo muestra Activar música. Un archivo erróneo muestra una nota discreta y deja continuar. No existen reintentos automáticos repetidos.

La fuente musical se sirve desde el mismo origen; no se añade un enlace a YouTube o Spotify como si fuera un MP3 analizable. La selección de la canción corresponde a Aarón.

## 10. Persistencia y validación

Las lecturas y escrituras de localStorage se protegen con `try/catch`. Se comprueban versión, identidad, tamaño, números finitos, límites y coherencia de checkpoint. Las estructuras inesperadas no se evalúan ni se insertan como HTML.

Un valor fuera de un rango se normaliza cuando pueda recuperarse con seguridad. Un JSON ilegible o una versión desconocida no se aplica. Se ofrece comenzar un recorrido nuevo con aviso breve; no se intenta migrar silenciosamente un esquema desconocido.

Las escrituras se realizan al cerrar gestos y confirmar pasos. Las preferencias se agrupan con un debounce de 250 ms. `pagehide` y `visibilitychange` intentan guardar el último estado estable de forma síncrona; no se depende de una operación asíncrona de última hora.

Si guardar falla, la sesión continúa en memoria y se informa una vez. `RESET` elimina solo la clave de esta experiencia. Nunca se llama `localStorage.clear()`.

## 11. Recuperación gráfica y alternativa SVG

Antes de instanciar el renderer se comprueba WebGL 2 y se captura cualquier error de creación/compilación. La ausencia de soporte activa SVG.

`webglcontextlost` detiene el dibujo y los gestos y conserva el estado. Se permite un intento de restauración durante 3 segundos. Al restaurar, se reconstruyen recursos desde el snapshot. Si expira el plazo o falla el intento, se libera la instancia y se activa SVG. El fallback también se activa por rendimiento persistentemente insuficiente según Dirección artística.

El SVG utiliza esfera/halo, curvas, elipses, seis pétalos y trazos generados con el mismo modelo. Mantiene todos los mensajes y acciones alternativas; permite el dibujo en el plano 2D. No intenta replicar transparencia física ni una cámara tridimensional.

El mensaje técnico al usuario será “He preparado una versión más ligera para que puedas seguir”. No se muestra una excepción, una API o un nombre de GPU.

## 12. Exportación PNG

Nombre: `Nuestra_sinfonia_6_meses.png`. Tamaño preferido: 1080 × 1350 píxeles.

Al exportar, una exclusión de operación en curso impide exportaciones simultáneas. El transporte de audio no se modifica; se congela únicamente un frame visual final preparado. Se encuadra frontalmente la obra con los ajustes guardados y se compone sobre un canvas 2D junto con los textos. No se captura el DOM completo ni se usa una biblioteca de screenshots.

La vía WebGL utiliza el mismo renderer, ajustando temporalmente tamaño, cámara y composer para producir la imagen; copia el canvas inmediatamente a un canvas 2D. Toda restauración ocurre en `finally`, antes de esperar la compresión a Blob. `preserveDrawingBuffer` permanece desactivado durante el uso normal.

Si no es posible producir esa imagen por tamaño o contexto, se usa la representación SVG del mismo snapshot para crear la postal al mismo tamaño. Esa alternativa conserva los parámetros y el contenido, pero tiene acabado plano. Si también falla la conversión, se ofrece la postal SVG descargable en vez de afirmar que se generó un PNG.

Las fuentes deben estar cargadas o haber elegido sus fallbacks antes de dibujar texto. Todos los recursos gráficos son propios o generados; no se depende de imágenes remotas que contaminen el canvas.

Se crea el Blob y un enlace de descarga por acción explícita. Si el navegador abre la imagen en vez de descargarla, se ofrece Abrir imagen para guardarla. Se revocan object URLs cuando ya no se necesitan y nunca antes de iniciar la apertura/descarga.

## 13. Accesibilidad y disposición

Se usan botones reales, rangos o botones incrementales para anillos y etiquetas visibles. Las etapas inactivas quedan ocultas e inertes; el foco se coloca en el título nuevo al avanzar. Las actualizaciones anunciadas son breves y con `aria-live="polite"`.

La ilustración puede quedar `aria-hidden` cuando su descripción equivalente ya existe en el DOM. La interacción no depende de hover. `touch-action: none` se limita al área manipulable, mientras carta y paneles mantienen desplazamiento y zoom.

Movimiento reducido se escucha mediante `matchMedia` y su cambio en ejecución. Tanto timelines como partículas y cámara obedecen la preferencia. Sus etapas usan acciones instantáneas equivalentes y fades de 0,2 segundos. Si la preferencia cambia durante una transformación, se cancela su timeline, se aplica una sola vez su estado terminal validado y se conserva el checkpoint correspondiente; no queda una promesa de animación bloqueando el avance.

La optimización de escritorio incluye teclado, cambios de tamaño, gráficos integrados y alta densidad de pantalla. La de móvil incluye toque, cancelación de gestos, orientación, alturas reducidas, barras dinámicas y suspensión/reanudación. Los layouts concretos y tamaños de prueba están en Dirección artística.

`stage.js` recaba el intervalo real entre fotogramas en el ticker existente. `quality.js` evalúa ventanas de tiempo activo y el escenario aplica el perfil al liberar el puntero. La preferencia manual usa el campo `settings.effects` existente. El ajuste de perfil y la degradación gráfica operan sobre la misma composición en memoria.

Ante la primera pérdida de contexto, el escenario libera el motor anterior y muestra SVG con la composición activa. Cancela el gesto en curso mediante sus callbacks habituales. Espera hasta dos segundos por la restauración del navegador y, si llega, reconstruye los recursos en el mismo canvas. Si vence el plazo, falla la reconstrucción o se pierde de nuevo, se mantiene SVG durante esa visita.

El panel optativo de diagnóstico se carga mediante `?medir=1`. Se suscribe a los tiempos y contadores del motor y guarda un JSON local. El informe incluye las dimensiones y los perfiles utilizados durante la muestra.

## 14. Build y distribución

Vite genera `dist`. Las dependencias se empaquetan y las fuentes se sirven localmente. `build.target` se fija en Chrome 111, Edge 111, Firefox 114 y Safari 16.4 para sintaxis; estas metas no garantizan WebGL en todo equipo, de ahí el fallback.

Los recursos de `public` se resuelven mediante `import.meta.env.BASE_URL`. No se usa routing con History API: todas las etapas viven dentro de una página, por lo que una recarga no requiere reglas de servidor para rutas internas.

Los comandos previstos son `npm run dev`, `build`, `preview`, `lint`, `typecheck`, `test:unit` y `test:e2e`. `vite preview` sirve para revisar el build local, no para ser el servidor de producción.

Se prueba el artefacto en `/` y en `/sinfonia-de-nosotros/`. El [workflow de GitHub Pages](../.github/workflows/pages.yml) toma la ruta base del sitio, genera `dist` desde las fuentes y el lockfile, y verifica la copia del MP3. La ejecución manual en la rama predeterminada publica el artefacto mediante el entorno `github-pages`. La publicación requiere autorización del usuario. No se añade autenticación, analítica o transmisión remota del dibujo.
