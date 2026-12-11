# Instrucciones para implementar La sinfonía de nosotros

## Objetivo y alcance

Construye el regalo descrito en [ESPECIFICACIONES.md](ESPECIFICACIONES.md) cuando el usuario solicite implementar. Esta entrega inicial solo contiene documentación. No afirmes que la aplicación funciona antes de construirla y verificarla.

La experiencia tiene un escenario continuo y seis movimientos secuenciales. Auriana transforma luz, filamentos, anillos y un dibujo en una flor de seis pétalos. Aarón proporciona la música. Toda la imagen se genera con código. El tono es romántico, íntimo y elegante, en español neutro y sin emojis.

Las instrucciones explícitas más recientes del usuario prevalecen sobre este archivo. Ejecuta los pasos reversibles autorizados sin pedir confirmaciones rutinarias. No publiques, envíes mensajes ni realices compras por el mero hecho de que exista este plan. Una autorización explícita de publicación en la conversación sí debe respetarse sin pedirla de nuevo.

## Lectura contextual

1. Lee Especificaciones y [Arquitectura](docs/ARQUITECTURA.md) antes de modificar la aplicación.
2. Para geometría, materiales, animación o composición, consulta [Dirección artística](docs/DIRECCION_ARTISTICA.md).
3. Para textos, utiliza exclusivamente las claves de [Contenido](docs/CONTENIDO.md), salvo cambios solicitados por el usuario.
4. Sigue [Plan de implementación](docs/PLAN_IMPLEMENTACION.md) y ejecuta las pruebas relevantes de [Pruebas de aceptación](docs/PRUEBAS_ACEPTACION.md).
5. Las razones y fuentes están en [Fuentes y decisiones](docs/FUENTES_Y_DECISIONES.md). No releas todos los documentos para cada ajuste pequeño.

## Decisiones obligatorias

- HTML semántico, CSS modular, JavaScript ESM con JSDoc; TypeScript únicamente como comprobador de tipos de JavaScript.
- Three.js con WebGL 2, GSAP y Vite. Un renderer y un canvas WebGL. El reloj de dibujo de la aplicación será el ticker de GSAP.
- Versiones de referencia: `three@0.187.0`, `gsap@3.15.1`, `vite@8.4.2`. Node.js `26.15.0` LTS. Verifica la instalación y compatibilidad antes de dar por superada la fase 1; no declares probado lo que solo está documentado.
- Instala versiones exactas y conserva `package-lock.json`. Registra también las versiones exactas de herramientas auxiliares en el primer arranque. Después utiliza `npm ci`; no mezcles versiones de Three.js y sus addons.
- Un módulo por responsabilidad. Seis módulos de movimiento pequeños que reutilizan el mismo estado, motor, geometría y controles. No construyas seis aplicaciones ni introduzcas un framework de interfaz.
- Una pista MP3 servida desde el propio sitio. Sin composición musical, cambios de tono, stems, micrófono ni servicios de streaming embebidos.
- Mantén el mismo contenido y resultado funcional en modo SVG; reconoce su menor riqueza visual.
- Persistencia local validada y versionada. La ejecución debe poder continuar en memoria si el almacenamiento no está disponible.
- El final debe conservar el dibujo aceptado y las orientaciones elegidas de los anillos.

## Reglas de código

- Usa `const` y `let`, módulos ESM y funciones con entradas/salidas documentadas. Evita variables globales de aplicación, `eval` y código generado en ejecución.
- Toda transición de estado pasa por el controlador y el reducer. Los materiales y las animaciones no conceden progreso por su cuenta.
- La finalización de una etapa es idempotente. Un doble toque o una animación repetida no completa dos etapas.
- Valida números finitos, límites de ángulos, índices, tamaños y puntos guardados. Trata los datos locales como datos, nunca como HTML o código.
- Escribe nombres y mensajes con `textContent` o plantillas estáticas controladas. Nunca insertes el dibujo o el almacenamiento mediante `innerHTML`.
- Reutiliza geometrías, buffers y arrays. No crees objetos o materiales por partícula y por fotograma.
- Usa `Pointer Events`, captura de puntero y manejo de `pointercancel`, pérdida de foco y cambio de visibilidad.
- Cada módulo desmontable debe eliminar listeners, cancelar trabajo propio, detener timelines y liberar los recursos gráficos que posea. Respeta la propiedad compartida de geometrías y materiales.
- Usa un `AbortController` para listeners de una sesión o movimiento cuando encaje. No uses intervalos de reintento para el audio.
- Controla errores de `play()`, contexto de audio, almacenamiento, WebGL y exportación. No muestres excepciones técnicas en la interfaz romántica.
- Emplea rutas compatibles con subcarpetas y `import.meta.env.BASE_URL` para recursos de `public`. No introduzcas enlaces a rutas locales del desarrollador.
- No incluyas librerías ni fuentes desde CDN en ejecución. Compílalas o sírvelas junto al sitio.

## Arte y experiencia

La figura final es una flor abstracta de seis pétalos, con núcleo marfil cálido, dos filamentos lavanda/rosa, tres aros y la firma luminosa dibujada por Auriana. Usa cristal estilizado y acabado nacarado; las transparencias grandes y la refracción físicamente exacta no son un requisito.

Mantén la cámara estable durante cada gesto. La escena puede tener profundidad sin movimientos bruscos. No añadas personajes, paisajes, imágenes generadas, modelos externos ni fotos para solucionar una dificultad visual. Resuélvela con composición, geometría y materiales dentro de lo especificado.

Los textos pertenecen al DOM y quedan fuera del bloom. Todas las acciones principales tienen alternativa por toque y teclado. El dibujo admite un trazado de estrella preparado. Respeta movimiento reducido en CSS y JavaScript.

No conviertas el recorrido en una prueba de habilidad: sin vidas, puntuación, errores punitivos, temporizadores o requisitos de precisión.

## Trabajo y comprobación

Implementa primero la sección representativa definida en el plan: material final, partículas, un gesto, persistencia y fallback. Una captura aislada no acredita animación ni interacción. Verifica el comportamiento en navegador antes de multiplicar efectos.

Usa `node:test` para lógica pura y Playwright para los flujos integrados. Las pruebas deben cubrir riesgos: persistencia, navegación, repetición, permisos de audio, cancelación de gestos, modo simplificado y exportación. No añadas pruebas triviales que repitan asignaciones de constantes.

Los comandos `dev`, `build`, `preview`, `lint`, `typecheck`, `test:unit` y `test:e2e` deberán existir cuando la fase de arranque esté terminada. No los reportes como ejecutados si todavía no hay aplicación.

Comprueba el build en raíz y subcarpeta. Registra los dispositivos y navegadores realmente utilizados. Playwright emulando un teléfono no prueba rendimiento en ese teléfono. Si falta una prueba física, informa del límite y conserva ese criterio como pendiente.

## Cambios y cierre

No rediseñes la experiencia ni añadas dependencias por comodidad. Si una dependencia de referencia no está disponible o presenta un fallo real, documenta la evidencia, escoge la sustitución mínima compatible dentro del mismo stack, fija su versión y actualiza fuentes y lockfile. Esto es una reparación de implementación, no una invitación a cambiar el concepto.

Mantén las decisiones canónicas sincronizadas. Al entregar una fase, explica qué quedó terminado, cómo se verificó y qué requisito real sigue pendiente. Nunca uses “sin errores” o “compatible con todos los dispositivos” como sustituto de evidencia.
