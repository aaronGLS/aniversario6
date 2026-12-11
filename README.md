# La sinfonía de nosotros

**Implementación v1.0.0 · Recorrido, carta, galería y música**  
**Para Auriana, de Aarón · Sexto mesiversario**

Una experiencia web en la que seis gestos transforman una pequeña luz en una flor escultórica de seis pétalos. Toda la imagen se construye mediante geometría, curvas, materiales y partículas generados por código. La música es una pista que aporta Aarón.

## Estado de la implementación

La portada abre «El comienzo» en el mismo escenario. Dos cintas de seda se separan alrededor de la luz y la dejan lista para el primer gesto. A lo largo de los seis movimientos, esa luz se transforma en una flor con los anillos y la firma de Auriana. El recorrido termina con la apertura de los seis pétalos, la carta y la galería.

El avance se recupera desde la portada. Al abrir o continuar el regalo se solicita la reproducción de la canción de Aarón. La galería permite girar la obra, repetir el final o un movimiento completo y guardar una postal.

## Ejecutar localmente

Usa Node.js `26.15.0` y npm `11.21.3`. Con la versión portátil de Windows, selecciona el directorio extraído para esa sesión y comprueba ambas versiones antes de instalar. Si PowerShell resuelve un npm del sistema, invoca el ejecutable `node.exe` portátil con su archivo `node_modules/npm/bin/npm-cli.js`.

```sh
npm ci --cache .tmp/npm-cache
npm run dev
```

| Comando | Uso |
|---|---|
| `npm run build` | Compila el sitio estático en `dist`. |
| `npm run preview` | Sirve el build para revisarlo localmente. |
| `npm run lint` | Revisa JavaScript con ESLint. |
| `npm run typecheck` | Comprueba JavaScript y JSDoc con TypeScript. |
| `npm run test:unit` | Prueba estado y persistencia con `node:test`. |
| `npm run test:e2e` | Construye las variantes de prueba, las sirve localmente y ejecuta Playwright. |

Playwright guarda sus navegadores, builds y resultados en `.tmp` dentro del proyecto. La carpeta y su contenido quedan disponibles para las siguientes fases. Las versiones de las herramientas se registran en [Fuentes y decisiones](docs/FUENTES_Y_DECISIONES.md).

Vite detecta `public/audio/musica.mp3` al iniciar el servidor o generar el build. **Abrir mi regalo** solicita la reproducción y **Ajustes** ofrece volumen y silencio. Para generar una versión sin reproducción, establece `VITE_MUSIC_ENABLED=0`.

## Recorrer el regalo

Abre la dirección que muestre Vite, por lo general [http://localhost:5173/](http://localhost:5173/). Pulsa **Abrir mi regalo** y toca la luz. En cada movimiento, **Prefiero tocar un botón** despliega la alternativa al gesto. Al recargar, **Continuar mi regalo** recupera la interacción, el mensaje o la pantalla que ya se había guardado.

Tras los seis movimientos puedes ver el desenlace o saltar a la flor abierta, leer la carta y pasar a la galería. **Guardar este recuerdo** prepara la postal de 1080 × 1350 con el dibujo y los anillos que conservaste.

## Revisar la escultura de la fase 2

Al ejecutar `npm run dev`, abre [la vista de la escultura](http://localhost:5173/fase2.html) en el puerto mostrado por Vite. En «La armonía» puedes elegir un anillo y girarlo con las flechas o arrastrando la obra. En «La complicidad» puedes dibujar con el ratón o el dedo, o usar la estrella preparada. Pulsa «Conservar» en el editor activo para volver a la composición y guardar la postal.

«Ajustes» permite probar los perfiles Alto, Estándar, Ligero y SVG y activar «Menos movimiento». Los ángulos y el dibujo se recuperan al recargar. La vista de desarrollo utiliza su propia clave de almacenamiento. El build de distribución abre en la portada del regalo.

## Verificación de la fase 1

En Windows x64 se completó una instalación limpia con el lockfile, se importaron Three.js r187 y los cuatro addons gráficos previstos, y pasaron lint, typecheck, build y 7 pruebas unitarias.

Las 10 pruebas de Playwright pasaron en Chromium `160.0.8195.19`. El mismo build se abrió y recargó en `/` y `/sinfonia-de-nosotros/`. Se probaron los recursos locales, la apertura por ratón, teclado y toque emulado, el checkpoint, el reinicio, el movimiento reducido y los fallos de audio.

La revisión visual cubrió la portada y «El comienzo» en los nueve tamaños de Dirección artística. La escena conservó el mismo encuadre al abrir en todos ellos. También se revisaron la onda de entrada, los ajustes y la confirmación de reinicio en escritorio y móvil emulado.

La prueba de la canción de Aarón y la medición del recorrido completo en hardware físico corresponden a las fases 5 y 4, respectivamente. Las comprobaciones móviles de esta fase se realizaron mediante emulación.

## Verificación de la fase 2

La instalación limpia con Node.js `26.15.0` y npm `11.21.3`, lint, typecheck, build y las 12 pruebas unitarias pasaron. La verificación independiente aprobó las 17 pruebas de Playwright en Chromium `160.0.8195.19`, incluidas las 10 de fase 1. Se comprobó la entrada de desarrollo, la portada distribuida en raíz y subcarpeta, los gestos, la recarga, la recuperación en SVG y la firma en el PNG de 1080 × 1350.

La revisión visual en Chromium abarcó los nueve tamaños de Dirección artística y una ventana de 1024 × 420, incluido el escritorio de 2560 × 1440 con DPR 2. La primera revisión de la escultura está en `.tmp/fase2-revision/`. El pulido posterior de las dos fases tiene sus capturas en `.tmp/pulido-1-2/`. Las comparativas muestran la portada, el regalo abierto y la flor con el mismo dibujo antes y después de los cambios. Las capturas individuales incluyen el giro de anillos, el trazo en curso, los ajustes y la postal exportada.

Medición tras el pulido en Windows x64 con Chromium `160.0.8195.19` y Radeon Vega 8 mediante ANGLE/D3D11. Cada muestra registró 20 segundos activos después de 2 segundos de calentamiento, en una ventana de 1366 × 768 con búfer gráfico de 703 × 599 y DPR efectivo 1.

| Perfil | Mediana de FPS | p95 entre frames | Llamadas por frame | Triángulos | Partículas |
|---|---:|---:|---:|---:|---:|
| Alto | 59,9 | 18,4 ms | 31 | 17 634 | 3 200 |
| Estándar | 59,9 | 20,8 ms | 31 | 12 642 | 1 400 |
| Ligero | 60,2 | 17,8 ms | 18 | 7 733 | 500 |

Los tres perfiles cumplieron los presupuestos y el umbral inicial de fluidez. El build medido para las capturas, con las dos entradas, sumó 243 849 bytes entre JavaScript y CSS comprimidos y las fuentes WOFF2. Las métricas detalladas se guardaron junto a las capturas en `.tmp`. Los tamaños móviles se comprobaron mediante emulación. La prueba de rendimiento del recorrido completo en teléfonos físicos corresponde a la fase 4.

## Verificación de la fase 3

En Windows x64 con Node.js `26.15.0`, npm `11.21.3` y Chromium `160.0.8195.19`, pasaron la instalación limpia, lint, typecheck, el build y 13 pruebas unitarias. Se aprobaron los 21 casos de Playwright contando la repetición focalizada que comprobó el SVG descargado como XML.

Se recorrieron los seis movimientos por gestos en WebGL, por teclado en SVG y por toque emulado en SVG con el almacenamiento denegado. Las pruebas verificaron los guardados antes, durante y después de cada transformación, el salto y la duración normal del desenlace, la carta y las repeticiones. Confirmaron también que la postal frontal conserva el dibujo guardado, incluso tras girar la galería, y que la vista del taller sigue siendo independiente. El build se abrió en raíz y en `/sinfonia-de-nosotros/`.

La revisión visual cubrió 1366 × 768, 390 × 844, 844 × 390, 320 × 568 y 2560 × 1440 con DPR 2. También se revisó SVG en 390 × 844. Los estados capturados conservaron los controles de 48 px CSS y el contenido cabía en el ancho disponible. La evidencia y las dos postales quedaron en `.tmp/fase3/capturas-yzWCSa/`. La comprobación final de los nombres en una sola línea quedó en `.tmp/fase3/titulos-qMv0U8/`. JavaScript y CSS comprimidos más las fuentes WOFF2 sumaron 250 012 bytes en el build de producción.

Las comprobaciones móviles se hicieron mediante emulación. La fase 4 incluye la validación en hardware físico, la adaptación automática de calidad y el intento de restaurar el contexto WebGL. La pista real y la comprobación de descargas en móviles físicos corresponden a la fase 5.

### Revisión visual del recorrido

Las dos luces de «La conexión» arrastran hebras de seda. «La armonía» marca el anillo seleccionado y «La complicidad» ilumina la punta del trazo. En «El crecimiento» los pétalos nacen por pares. El desenlace abre los pliegues nacarados uno a uno, recupera la firma en el orden dibujado y reúne los nombres bajo la flor. La carta se presenta sobre papel marfil con una capitular y una flor grabada.

La comparación usa el mismo dibujo y los mismos tres ángulos en ambas versiones. Las parejas de imágenes de escritorio y móvil y el vídeo del desenlace están en `.tmp/pulido-fase3/`. Durante la revisión se capturaron 126 estados del recorrido en cinco tamaños de pantalla y en SVG móvil. El build actualizado suma 255 158 bytes de JavaScript y CSS comprimidos más las fuentes WOFF2.

En la revisión automática pasaron las 13 pruebas unitarias. Playwright completó 18 de 21 casos en la ejecución con dos procesos. Los tres casos que agotaron el tiempo pasaron después en una ejecución de seis casos con un solo proceso, que incluyó las postales de la versión final.

## Fase 4 y medición en tus dispositivos

La experiencia arranca en calidad Estándar y adapta los efectos con los tiempos de los fotogramas. **Ajustes → Efectos suaves** activa el perfil Ligero y la elección se guarda de forma independiente de **Menos movimiento**. Si se pierde WebGL, la obra sigue visible en SVG y el navegador puede intentar recuperar el contexto una vez durante dos segundos.

En Windows x64 con Node.js 26.15.0 y npm 11.21.3 pasaron lint, la comprobación de tipos, el build y las 17 pruebas unitarias. En Chromium 160.0.8195.19 pasaron los 25 casos de la suite con un proceso. Se repitieron los cuatro casos de fase 4 tras los ajustes finales y todos pasaron. Se comprobó adicionalmente la pérdida y restauración de WebGL en pleno trazo y la continuidad del recorrido en SVG después de una segunda pérdida.

La revisión visual cubrió cinco estados en cada uno de los nueve tamaños previstos. También se comprobó el zoom visual al 200 % y el ancho equivalente de lectura de la carta. Se inspeccionó el árbol de accesibilidad de Chromium y se probó la navegación completa por teclado. Con Firefox 162.0 y WebKit 27.2 de Playwright se completaron los seis movimientos y se descargó la postal PNG desde el build en subcarpeta.

Una prueba de suspensión simulada congeló el audio de prueba y la apertura durante 15 segundos. La reproducción y la animación se retomaron al pulsar **Continuar**. Una segunda prueba comparó el canvas WebGL entre fotogramas y comprobó que el ambiente queda fijo al activar movimiento reducido.

La medición local en AMD Radeon Vega 8 con ANGLE D3D11 registró 120 segundos activos a 1366 × 768. En Estándar la mediana fue de 59,9 FPS y el percentil 95 del intervalo fue de 18,2 ms. El recorrido pasó a Alto y obtuvo 60,2 FPS y un percentil 95 de hasta 18,2 ms. Las cinco repeticiones del desenlace conservaron el progreso y registraron 72 escuchas de eventos en cada medición de Chromium. El build pesa 257 603 bytes de JavaScript y CSS comprimidos más las fuentes WOFF2.

El taller también permitió medir los tres perfiles con la escultura abierta. Alto, Estándar y Ligero quedaron dentro de los límites de resolución, partículas, triángulos y llamadas de dibujo. Se registraron respectivamente 33, 33 y 20 llamadas por fotograma en la muestra de 1366 × 768 con DPR del dispositivo de 2.

La evidencia se conserva en `.tmp/fase4/`. Queda pendiente contrastar el resultado en los dispositivos físicos de referencia, con las barras del navegador móvil y con un lector de pantalla. Edge no estaba instalado en el entorno de pruebas.

Para medir el recorrido en tu equipo:

1. Desde el proyecto, ejecuta `npm run build` y luego `npm run preview`. Para probar un móvil en la misma red local, usa `npm run preview -- --host 0.0.0.0` y abre en él la dirección de red que indica Vite.
2. Abre esa dirección con `?medir=1` al final en una ventana privada. Empieza con el movimiento normal y los efectos automáticos.
3. En **Medición gráfica**, pulsa **Iniciar medición** y cierra el panel con su rótulo. Recorre los movimientos, incluido el dibujo, el crecimiento y el desenlace. Si llegas a la galería antes de reunir 120 segundos activos, repite el desenlace. La medición excluye la pausa, la pestaña oculta, la lectura con escena fija y los fotogramas de exportación.
4. Abre el panel y pulsa **Guardar informe**. Se descarga `sinfonia-medicion.json` con los segundos medidos, la mediana de FPS, el percentil 95, los presupuestos gráficos y las escenas recorridas por perfil. Acompaña el archivo con el modelo del teléfono o la GPU del PC. Si el dispositivo pasa a SVG, el informe conserva la muestra de WebGL obtenida hasta ese punto.

## Música de la fase 5

El archivo elegido mide 5 845 292 bytes y dura 4 minutos y 3 segundos. El build copia el MP3 original. La música empieza con **Abrir mi regalo** o **Continuar mi regalo**, al 35 % en una visita nueva. En **Ajustes** se puede regular el volumen o silenciarla. El núcleo responde con una variación suave de luz mientras el navegador puede analizar la pista y está activo el movimiento normal.

Las pruebas con el MP3 real verificaron el inicio por gesto, la repetición, la pausa y reanudación, el volumen guardado, el silencio y la respuesta de la luz con y sin movimiento reducido. También se probó la reproducción directa sin Web Audio y se simularon bloqueo, respuesta 404, fallo de red y archivo inválido. Los registros están en `.tmp/fase5/`.

Se comprobó el arranque por gesto en Chromium, Firefox y WebKit de Playwright en Windows. WebKit reprodujo el MP3 de forma directa en el entorno de pruebas. En Chromium se cerró el contexto de audio durante la reproducción y se confirmó que el botón de reanudar retoma la pista conservando su posición y volumen.

Pasaron los 12 casos de experiencia y sonido y los 15 casos de regresión de recorrido, gráficos y postal. Las dos pruebas con el MP3 real se volvieron a ejecutar sobre el build final, tras ajustar el botón para pantallas estrechas.

## Fase 6. Publicar en GitHub Pages

El [workflow de publicación](.github/workflows/pages.yml) se ejecuta con cada push a `main` y también se puede iniciar manualmente. Instala las dependencias del lockfile con Node.js `26.15.0`, comprueba lint, tipos y pruebas unitarias, y compila para la ruta asignada por GitHub Pages. Verifica que el MP3 original esté en la salida y publica el contenido de `dist` con el token integrado de Actions.

1. Sube los archivos fuente al repositorio de GitHub, incluidos `.github/workflows/pages.yml`, `package-lock.json` y `public/audio/musica.mp3`. Git excluye `.tmp`, `node_modules` y `dist` mediante `.gitignore`.
2. En el repositorio, abre **Settings → Pages → Build and deployment** y selecciona **GitHub Actions** en **Source**. [Configurar la fuente de publicación](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)
3. Tras cada push a `main`, consulta el resultado en **Actions → Publicar en GitHub Pages**. El trabajo `deploy` muestra la URL al terminar. Para desplegar de nuevo el mismo commit, usa **Run workflow** con la rama `main`.
4. Antes de compartir la URL, ábrela en una ventana privada en un PC y en un teléfono. Comprueba la portada, que el MP3 suene al pulsar **Abrir mi regalo**, los seis movimientos, **Continuar mi regalo** tras recargar, la carta y la descarga de la postal. Verifica que los recursos carguen bajo la URL publicada, incluido `audio/musica.mp3`.

En GitHub Pages público, la carta y la pista se pueden abrir con la URL del sitio. [Visibilidad de GitHub Pages](https://docs.github.com/en/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site)

## Archivos y orden de lectura

| Archivo | Responsabilidad |
|---|---|
| [ESPECIFICACIONES.md](ESPECIFICACIONES.md) | Qué se construye, recorrido, reglas, navegación, audio y resultado final. |
| [DIRECCION_ARTISTICA.md](docs/DIRECCION_ARTISTICA.md) | Apariencia, paleta, tipografía, composición, geometría y movimiento. |
| [ARQUITECTURA.md](docs/ARQUITECTURA.md) | Stack, módulos, estado, contratos, renderizado, persistencia y exportación. |
| [CONTENIDO.md](docs/CONTENIDO.md) | Todos los textos visibles y la carta base. |
| [PLAN_IMPLEMENTACION.md](docs/PLAN_IMPLEMENTACION.md) | Orden de construcción y puertas de salida de cada fase. |
| [PRUEBAS_ACEPTACION.md](docs/PRUEBAS_ACEPTACION.md) | Verificaciones funcionales, visuales, de accesibilidad y rendimiento. |
| [FUENTES_Y_DECISIONES.md](docs/FUENTES_Y_DECISIONES.md) | Registro de decisiones y documentación técnica consultada. |
| [AGENTS.md](AGENTS.md) | Instrucciones para el agente que implemente el proyecto. |
| MANIFIESTO.json | Inventario, tamaños y hashes de los documentos entregados. |

## Uso del paquete

Conservar `AGENTS.md`, `ESPECIFICACIONES.md` y la carpeta `docs` en la raíz del proyecto. El plan vincula cada fase con sus criterios de salida.

Los documentos de cada especialidad son su referencia principal: producto en Especificaciones; números visuales y presupuestos en Dirección artística; contratos en Arquitectura; textos en Contenido; verificación en Pruebas. Las instrucciones explícitas posteriores de Aarón prevalecen y deben reflejarse de forma coherente en la documentación afectada.

## Alcance cerrado

Un escenario continuo; seis movimientos secuenciales; una escultura acumulativa; una pista musical; una carta; una galería final; una postal PNG; progreso local; un modo SVG simplificado. No requiere personajes, paisajes, fotografías, sprites, modelos externos, servicios de IA durante la visita ni backend.

La música acompaña y puede modular suavemente la luz. Los gestos modifican la imagen; no componen, separan ni remezclan la canción.
