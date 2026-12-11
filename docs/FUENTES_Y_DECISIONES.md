# Fuentes técnicas y registro de decisiones

**La sinfonía de nosotros · v1.0.0 · Consulta: 10 de diciembre de 2026**

Las fuentes respaldan capacidades y restricciones de las herramientas. La dirección artística, los presupuestos, las interacciones, el texto y el algoritmo de calidad son decisiones del proyecto.

Las decisiones originales se documentaron antes de implementar. El README conserva los resultados de las verificaciones ejecutadas durante la construcción.

## 1. Registro de decisiones cerradas

| ID | Decisión | Razón y ubicación principal |
|---|---|---|
| D01 | Una composición continua y seis movimientos secuenciales. | La obra se acumula y cada gesto tiene una consecuencia visible. Especificaciones. |
| D02 | Arte generado con código, sin personajes, paisajes ni modelos externos. | Elimina la necesidad de producir ilustraciones coherentes por separado. Dirección artística. |
| D03 | Flor escultórica de seis pétalos como figura final. | Relaciona seis meses con un símbolo visual reconocible de Auriana. Dirección artística. |
| D04 | Música elegida por Aarón, un único MP3 local. | Respeta la decisión del usuario y evita componer capas o alterar la pista. Especificaciones. |
| D05 | Reactividad de luz suave e independiente del progreso. | Funciona con cualquier duración musical y también sin sonido. Arquitectura. |
| D06 | Gestos sencillos con alternativa por botón y teclado. | La lectura y el desenlace no dependen de destreza motriz. Especificaciones y Pruebas. |
| D07 | Tres ajustes de anillos y un dibujo persisten hasta el final. | La participación de Auriana deja un resultado tangible. Arquitectura. |
| D08 | La repetición de etapas es de solo lectura; reinicio explícito para cambiar la obra. | Evita que una reproducción sobrescriba el recuerdo guardado. Especificaciones. |
| D09 | Material nacarado y cristal estilizado; sin refracción física obligatoria. | Conserva el aspecto con un coste gráfico acotado. Dirección artística. |
| D10 | Three.js WebGL 2 como renderer principal; SVG como alternativa completa. | Separa calidad gráfica de acceso al contenido. Arquitectura. |
| D11 | Un callback de dibujo sobre el ticker de GSAP. | Coordina animación y render sin dos bucles propios compitiendo. Arquitectura. |
| D12 | Textos, carta y controles en HTML. | Mantiene claridad, foco, lectura y contraste fuera de los efectos gráficos. Arquitectura. |
| D13 | Dibujo de un trazo, máximo 128 puntos, estrella preparada equivalente. | Limita datos y geometría sin exigir una habilidad de dibujo. Arquitectura. |
| D14 | Estado local versionado de hasta 16 KB y reconstrucción por checkpoints. | Permite continuar sin serializar recursos gráficos. Arquitectura. |
| D15 | Tres perfiles medidos y paso a SVG si es necesario. | Adapta la carga a equipos reales sin asumir potencia por tamaño de pantalla. Dirección artística. |
| D16 | PC y móvil optimizados con layouts y controles propios. | Cumple el requisito explícito del usuario; no basta con reducir una escena de escritorio. Dirección artística y Pruebas. |
| D17 | Movimiento reducido en CSS, cámara, partículas y timelines. | La preferencia afecta a toda la experiencia. Arquitectura. |
| D18 | Postal PNG 1080 × 1350; alternativa plana y SVG si falla. | Proporciona un recuerdo reutilizable sin capturar la interfaz. Arquitectura. |
| D19 | Textos base completos; nombres conocidos y “Seis meses contigo”. | No depende de inventar fechas ni acontecimientos privados. Contenido. |
| D20 | Dos fuentes tipográficas locales, con fallback. | Coherencia visual y ausencia de dependencia de CDN durante la visita. Dirección artística. |
| D21 | Vite estático preparado para GitHub Pages y subcarpetas. | Distribución sencilla, sin backend. Arquitectura. |
| D22 | Versiones principales exactas y lockfile reproducible. | Evita cambios accidentales entre una construcción y otra. Arquitectura. |
| D23 | node:test, Playwright y revisión física de PC/móvil. | Distingue lógica, navegador y rendimiento real. Pruebas. |
| D24 | Una sección representativa antes de las seis etapas completas. | Resuelve pronto el aspecto, la interacción y el coste de la pieza central. Plan. |
| D25 | El paquete original fue documental. | El README registra el estado actual de la implementación y las comprobaciones. |

## 2. Fuentes oficiales consultadas

| ID | Fuente | Qué respalda |
|---|---|---|
| F01 | [Three.js — WebGLRenderer](https://threejs.org/docs/pages/WebGLRenderer.html) | Renderer basado en WebGL 2, gestión y opciones de renderizado. |
| F02 | [Three.js — publicación r187](https://github.com/mrdoob/three.js/releases/tag/r187) y [paquete publicado](https://registry.npmjs.org/three/latest) | Base consultada `three@0.187.0`. El enlace latest es una fuente de consulta, no una dependencia del proyecto. |
| F03 | [GSAP — versión publicada](https://www.npmjs.com/package/gsap?activeTab=versions) y [manifest oficial](https://github.com/greensock/GSAP/blob/master/package.json) | Base consultada `gsap@3.15.1`. |
| F04 | [GSAP — Timeline](https://gsap.com/docs/v3/GSAP/Timeline/) | Secuencias, progreso, pausa y repetición de animaciones. |
| F05 | [GSAP — ticker](https://gsap.com/docs/v3/GSAP/gsap.ticker/) | Callback tras actualizaciones, delta de tiempo y limitación de FPS. |
| F06 | [GSAP — context](https://gsap.com/docs/v3/GSAP/gsap.context()/) | Agrupación y limpieza de animaciones de un alcance. |
| F07 | [Vite — versión 8.4.2](https://github.com/vitejs/vite/releases/tag/v8.4.2) | Base de build consultada. |
| F08 | [Vite — producción](https://vite.dev/guide/build.html) | Build estático y objetivo de compatibilidad de sintaxis. |
| F09 | [Vite — despliegue estático](https://vite.dev/guide/static-deploy.html) | Salida dist, diferencia entre preview y producción, rutas base en GitHub Pages. |
| F10 | [Node.js — versiones](https://nodejs.org/en/about/previous-releases) | Node.js 26.15.0 como LTS disponible en la consulta. |
| F11 | [MDN — autoplay](https://developer.mozilla.org/en-US/docs/Web/Media/Guides/Autoplay) | Reproducción tras interacción y manejo del rechazo de play(). |
| F12 | [MDN — createMediaElementSource](https://developer.mozilla.org/en-US/docs/Web/API/AudioContext/createMediaElementSource) | Conexión de un elemento de audio a un grafo Web Audio. |
| F13 | [MDN — visualizaciones con Web Audio](https://developer.mozilla.org/en-US/docs/Web/API/Web_Audio_API/Visualizations_with_Web_Audio_API) | Análisis de datos temporales y frecuenciales para representar sonido. |
| F14 | [MDN — Pointer Events](https://developer.mozilla.org/en-US/docs/Web/API/Pointer_events) | Entrada por puntero, captura y cancelación. |
| F15 | [MDN — localStorage](https://developer.mozilla.org/en-US/docs/Web/API/Window/localStorage) | Persistencia local y posibles excepciones de acceso. |
| F16 | [W3C — alternativas a arrastrar](https://www.w3.org/WAI/WCAG22/Understanding/dragging-movements.html) | Alternativas por puntero simple para acciones basadas en arrastre. |
| F17 | [MDN — prefers-reduced-motion](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/At-rules/@media/prefers-reduced-motion) | Preferencia de reducir movimiento. |
| F18 | [Three.js — liberar objetos](https://threejs.org/manual/pages/how-to-dispose-of-objects.html) | Liberación explícita de geometrías, materiales, texturas y render targets. |
| F19 | [Three.js — OutputPass](https://threejs.org/docs/pages/OutputPass.html) | Tone mapping y conversión de color al final de la cadena. |
| F20 | [Three.js — UnrealBloomPass](https://threejs.org/docs/pages/UnrealBloomPass.html) | Bloom con parámetros de fuerza, radio y umbral. |
| F21 | [TypeScript — comprobación de JavaScript](https://www.typescriptlang.org/docs/handbook/type-checking-javascript-files.html) | Tipos y JSDoc para comprobar código JavaScript. |
| F22 | [Playwright — emulación](https://playwright.dev/docs/emulation) | Emulación de viewport, touch y otros parámetros del navegador. |
| F23 | [Cormorant Garamond](https://fonts.google.com/specimen/Cormorant+Garamond) y [Manrope](https://fonts.google.com/specimen/Manrope) | Familias elegidas del catálogo; los archivos y su licencia se incorporan desde su distribución al implementar. |

Las fuentes mutable/master/latest se registran para trazabilidad de la consulta. El proyecto debe conservar versiones exactas en sus archivos de dependencias; no debe descargar contenido “latest” durante su ejecución.

## 3. Versiones fijadas para el arranque

| Capa | Versiones |
|---|---|
| Entorno | Node.js `26.15.0` LTS y npm `11.21.3` |
| Aplicación y build | Three.js `0.187.0`, GSAP `3.15.1`, Vite `8.4.2` |
| Tipos | TypeScript `6.0.3`, `@types/three@0.187.0`, `@types/node@26.6.12` |
| Lint | ESLint `10.16.0`, `@eslint/js@10.0.1`, `globals@17.15.0` |
| Pruebas de navegador | `@playwright/test@1.66.0` |

El ZIP oficial para Windows x64 se extrae en el área de trabajo local tras verificar el SHA-256. Las dependencias se restauran con el lockfile mediante `npm ci`. [Archivo de Node.js](https://nodejs.org/en/download/archive/v26.15.0) · [Checksums de la versión](https://nodejs.org/dist/v26.15.0/SHASUMS256.txt)

Las fuentes WOFF2 locales son el subconjunto latino de [Cormorant Garamond](https://fonts.google.com/specimen/Cormorant+Garamond) 600 en redonda y cursiva y [Manrope](https://fonts.google.com/specimen/Manrope) variable 400–600. La cursiva procede de [Fontsource](https://fontsource.org/fonts/cormorant-garamond), paquete `@fontsource/cormorant-garamond@5.3.1`, archivo `cormorant-garamond-latin-600-italic.woff2`. Las licencias SIL OFL se distribuyen junto a los archivos.

## 4. Lo que requiere ejecución posterior

No quedan elecciones de concepto, estilo, stack, navegación, interacciones, exportación o políticas de recuperación delegadas al implementador. Sí quedan tareas verificables: construir la aplicación, medirla en dispositivos, ajustar los parámetros dentro de los rangos de calibración permitidos y verificar las versiones instaladas.

El archivo musical que aporte Aarón es un insumo pendiente. Mientras no exista, el comportamiento sin audio ya está definido. Los textos base están completos; sustituirlos por palabras personales sería una edición voluntaria, no una dependencia para que la página funcione.

Los presupuestos gráficos se validarán con la sección representativa y las mediciones de la aplicación en los equipos previstos.
