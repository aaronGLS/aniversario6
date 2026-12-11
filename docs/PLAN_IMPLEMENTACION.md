# Plan de implementación

**La sinfonía de nosotros · v1.0.0**

Las decisiones de producto están cerradas. Las fases ordenan su implementación y verificación. El README registra los resultados de las comprobaciones ejecutadas.

## Fase 1. Arranque reproducible y esqueleto funcional

Crear proyecto Vite, JavaScript ESM, configuración de tipos y lint, scripts de desarrollo/build/pruebas y lockfile con versiones exactas. Confirmar la instalación de las versiones fijadas en Arquitectura y registrar las herramientas auxiliares resueltas.

Preparar portada y shell HTML accesibles, textos reales desde configuración, estado puro, validación de checkpoints y una representación SVG inicial. Añadir el gestor de música con ruta nula por defecto, arranque por gesto y manejo de rechazo.

El botón principal debe funcionar con ratón, toque y teclado. Configurar una URL en subcarpeta y comprobarla desde el inicio, para que los recursos públicos no dependan accidentalmente de la raíz.

**Salida:** build reproducible; portada y controles reales; lectura/escritura de un checkpoint; apertura sin archivo musical; rutas correctas. Sin afirmar todavía calidad visual o rendimiento de toda la experiencia.

La entrada se guarda como `act`, índice `0`, subestado `interaction`, con cero movimientos completados. La portada se vuelve a mostrar al recargar y permite recuperar ese punto estable. Las verificaciones usan `.tmp` dentro del proyecto y conservan sus archivos para reutilizarlos hasta el cierre del proyecto.

**Estado:** implementada y verificada en Windows con la versión fijada de Node.js y Chromium de Playwright. [Resultados de la fase](../README.md#verificación-de-la-fase-1)

## Fase 2. Sección gráfica representativa

Construir una escultura final de prueba con parámetros deterministas: núcleo, los seis pétalos, filamentos, anillos y un dibujo de ejemplo. Esta vista solo pertenece al entorno de desarrollo; el usuario final entra por el recorrido normal.

Implementar la iluminación, materiales, pipeline, ajuste de cámara y los tres perfiles. Añadir una interacción de anillo y el trazo personalizado. Probar que el estado puede representarse tanto en WebGL como en SVG y que ambos utilizan los mismos datos.

Preparar un primer exportador y verificar que conserva el dibujo. Revisar los encuadres de PC, móvil vertical y móvil horizontal, incluyendo ventana baja y escritorio de alta densidad.

**Salida:** evidencia visual de tres tamaños, una manipulación real en navegador, dibujo conservado, primer PNG y medición inicial de presupuestos. Si hay un problema visual o de fluidez, se corrige aquí antes de extender las seis etapas.

**Estado:** implementada y verificada en la vista de desarrollo `/fase2.html`. El guardado separado conserva los anillos y el dibujo en WebGL y SVG. La revisión cubrió diez tamaños y la medición inicial de los tres perfiles utilizó una Radeon Vega 8. [Resultados de la fase](../README.md#verificación-de-la-fase-2)

## Fase 3. Recorrido completo

Implementar los seis módulos sobre los sistemas compartidos. Añadir las transformaciones y los textos exactos. Conectar confirmación, mensajes, botón Continuar y checkpoints estables.

Incluir la secuencia final de 10 segundos, el salto a resultado, la carta completa y la galería. La repetición de un movimiento utiliza los parámetros confirmados y no modifica la composición guardada.

**Salida:** recorrido completo mediante gestos y mediante botones alternativos; doble toque idempotente; reload desde cada etapa; dibujo y anillos presentes en el desenlace.

**Estado:** implementada y verificada desde la portada en WebGL y SVG. Los seis movimientos, el desenlace de 10 segundos, la carta y la galería conservan el mismo dibujo y los tres ángulos aceptados. La postal usa esa composición y las repeticiones mantienen el progreso guardado. [Resultados de la fase](../README.md#verificación-de-la-fase-3)

## Fase 4. PC, móvil, accesibilidad y fallos reales

Aplicar el algoritmo automático de calidad y verificar sus descensos con carga controlada. Revisar los nueve tamaños definidos en Dirección artística. Probar mouse, teclado, touch, cambio de orientación, resize, zoom, cancelación de gesto y suspensión de pestaña.

Añadir el intento acotado de restauración de contexto antes del cambio a SVG. Inyectar los casos de almacenamiento denegado/corrupto y audio bloqueado/ausente. Confirmar que movimiento reducido modifica JavaScript y shaders, no solo CSS.

Medir en un PC con gráficos integrados y en un móvil real de gama media cuando se tenga acceso. Emular la pantalla sirve para composición y eventos, no para certificar GPU, temperatura o batería.

**Salida:** matriz funcional y de accesibilidad aprobada; presupuestos gráficos medidos; datos de los equipos usados. Toda comprobación física no ejecutada queda señalada explícitamente y no se anuncia como realizada.

La implementación local incluye la adaptación gráfica, la recuperación de WebGL y un informe descargable para medir el recorrido en los equipos de referencia. El README registra las verificaciones y el procedimiento de medición física. [Resultados de la fase](../README.md#fase-4-y-medición-en-tus-dispositivos)

## Fase 5. Música elegida y entrega técnica

Cuando Aarón aporte la pista, incorporar una copia de distribución MP3. Mantener el archivo original si se optimiza tamaño. Probar inicio, pausa, volumen, repetición normal, cambio de pestaña, reanudación y variación suave de luz con esa pista concreta.

Completar exportación principal y alternativa, verificar descarga/apertura en móvil, revisar el artefacto de producción desde raíz y subcarpeta y medir el peso de recursos. Repetir la galería y el final para detectar acumulación de recursos gráficos o listeners.

**Salida:** código, build e instrucciones de uso; informe de pruebas realmente ejecutadas y cualquier límite pendiente. Si todavía no existe pista, la entrega funcional puede operar en silencio, pero se registra que falta la integración musical elegida por Aarón.

El MP3 elegido se integra al iniciar Vite o generar el build. El README recoge las comprobaciones con la pista real. [Música de la fase 5](../README.md#música-de-la-fase-5)

## Fase 6. Publicación, cuando esté autorizada

Publicar con un workflow que se ejecuta en cada push a `main` y admite ejecución manual. Verificar la compilación con la ruta de GitHub Pages y el MP3 original en el artefacto. [Activación y comprobaciones](../README.md#fase-6-publicar-en-github-pages)

Publicar cuando la conversación autorice esa acción. Una autorización ya dada no se solicita de nuevo. La salida de esta fase requiere validar la URL publicada, las rutas, la fuente musical, la apertura en móvil y PC y la descarga de la postal.

## Control de cambios durante la construcción

Las cifras de color, duración y calidad tienen una ubicación canónica. Los ajustes de calibración permitidos en Dirección artística se registran. Un cambio de alcance, una dependencia adicional o una sustitución de la interacción requiere actualizar su decisión y explicar el problema concreto que lo hace necesario.

No se añade infraestructura para cubrir una posibilidad hipotética. No se detiene trabajo autorizado por decisiones rutinarias de implementación. Los bloqueos reales de acceso, recursos o permisos se explican con su causa y alcance.
