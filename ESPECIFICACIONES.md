# La sinfonía de nosotros — Especificaciones

**Versión 1.0.0 · Diseño cerrado el 10 de diciembre de 2026**

Este documento fija el comportamiento del regalo. El [README](README.md) registra el estado de implementación. Los parámetros de aspecto están en [Dirección artística](docs/DIRECCION_ARTISTICA.md) y los contratos de implementación en [Arquitectura](docs/ARQUITECTURA.md).

## 1. Propósito

Crear una experiencia web romántica para Auriana, de Aarón, por sus seis meses. Mediante seis gestos sencillos, ella transforma una pequeña luz en una escultura de seis pétalos. Su dibujo y las posiciones de tres anillos forman parte del resultado final.

El título es **La sinfonía de nosotros**. “Sinfonía” se usa como metáfora de una composición visual que crece por movimientos. La música es una pista elegida y aportada por Aarón: la aplicación la reproduce y puede leer su intensidad para acompañar la imagen. No crea música ni modifica la canción.

La duración objetivo del recorrido y la carta es de 8–12 minutos. Es una orientación de diseño, no un temporizador, una espera obligatoria ni una promesa sobre la velocidad de lectura de la destinataria.

## 2. Resultado definido

La obra final es una flor abstracta y escultórica de seis pétalos nacarados, con un núcleo de luz cálida. Dos filamentos lavanda y rosa la atraviesan, tres anillos forman su estructura y el trazo de Auriana aparece como una firma luminosa en un plano distinguible detrás de la flor. Los seis pétalos aluden a los seis meses y a la flor blanca asociada a su personaje de regalos anteriores.

La figura será reconocible de frente. El dibujo no se envolverá ni deformará hasta volverse irreconocible. La presentación final dejará visibles su silueta, las seis puntas y el núcleo, sin acumular partículas encima de los textos.

Se empleará un solo escenario abstracto y continuo. Cada movimiento transforma la misma obra. La primera visita es secuencial porque cada etapa incorpora un elemento que utiliza la siguiente.

## 3. Recursos y alcance

| Elemento | Decisión |
|---|---|
| Arte | Geometrías, curvas, partículas, materiales, gradientes e iconos creados por código. |
| Personajes, paisajes, sprites, fotografías y modelos importados | No forman parte de esta versión. |
| Música | Un MP3 aportado por Aarón y servido junto a la página. |
| Sonidos adicionales | Ninguno; se conserva el carácter de la pista escogida. |
| Tipografías | Cormorant Garamond y Manrope, archivos locales. |
| Texto | Español neutro; seis mensajes, dedicatoria y carta base completa. |
| Persistencia | En el mismo navegador y origen; sin cuenta ni sincronización entre dispositivos. |
| Publicación prevista | Sitio estático preparado para GitHub Pages. La publicación no se ejecuta por crear estos documentos. |
| Recuerdo | Una postal PNG descargable de la composición final. |
| Alternativa gráfica | SVG generado por código, con el mismo recorrido y menos efectos. |

No se necesitan referencias artísticas creadas por el usuario. Las fuentes estándar y la canción son los únicos archivos de contenido externo previstos; ninguna ilustración es obligatoria.

## 4. Portada y comienzo

La portada muestra un fondo azul noche, una pequeña luz central, el título, “Para Auriana, de Aarón” y “Seis meses contigo”. El botón principal dice **Abrir mi regalo**.

Ese botón solicita la reproducción de música y abre la experiencia. El éxito del audio no bloquea el avance visual. Si el navegador impide reproducirlo, se ofrece **Activar música** y el regalo continúa.

La apertura dura 2 segundos en movimiento normal. Una onda suave descubre la profundidad del espacio y encuadra el núcleo. No hay un túnel largo, un vídeo introductorio ni una carga ficticia.

Cuando exista progreso válido, la portada ofrece **Continuar mi regalo** como acción principal y **Empezar de nuevo** como secundaria. Reiniciar solicita una confirmación sencilla porque borra el progreso de esta experiencia; solo elimina su clave de almacenamiento.

## 5. Estructura común de cada movimiento

La pantalla contiene el título del movimiento, una instrucción breve, el área interactiva, el progreso “n de 6” y controles discretos de música y ajustes.

El flujo es: instrucción → gesto o acción equivalente → transformación → mensaje romántico → **Continuar**. Una acción completada se guarda antes de mostrar el mensaje. No hay avance automático mientras ella está leyendo.

Las transformaciones principales duran entre 1 y 3 segundos, salvo la apertura final. La transición de una etapa a otra dura 0,8 segundos. La cámara permanece quieta durante la manipulación.

Cada acción tiene una alternativa visible dentro de “Prefiero tocar un botón”, utilizable también con teclado. Obtener el resultado mediante esa alternativa tiene el mismo valor y produce el mismo progreso.

## 6. Los seis movimientos

### I. El comienzo

**Entrada:** una pequeña luz sobre el fondo oscuro.  
**Gesto:** tocar o hacer clic en la luz.  
**Alternativa:** botón **Encender nuestra luz**.

Las partículas cercanas despiertan, describen trayectorias curvas y forman una esfera abierta alrededor de un núcleo cálido. La expansión queda contenida en la zona central y no llena la pantalla de blanco.

**Elemento conservado:** núcleo y primera envoltura de partículas.  
**Finalización:** el controlador registra el movimiento una sola vez al terminar la formación de 2 segundos.  
**Mensaje:** se utiliza el texto exacto M1 de Contenido.

### II. La conexión

**Entrada:** dos puntos luminosos a ambos lados del núcleo, uno lavanda y otro rosa.  
**Gesto:** arrastrar el punto rosa hasta el punto lavanda.  
**Alternativa:** tocar ambos puntos en cualquier orden, o **Unir nuestras luces**.

Los extremos tienen un área táctil mínima de 48 píxeles CSS y una zona de atracción de 42 píxeles CSS. Al unirse aparece una doble curva entrelazada; ambos colores permanecen distinguibles.

Si el gesto se interrumpe, el punto vuelve suavemente a su posición y se conserva el estado previo. No aparece un error ni se pierde progreso.

**Elemento conservado:** dos filamentos entrelazados alrededor del núcleo.  
**Finalización:** conexión aceptada y animación de 1,6 segundos completada.  
**Mensaje:** M2.

### III. La armonía

**Entrada:** tres anillos alrededor de la composición.  
**Gesto:** seleccionar un anillo y arrastrar horizontalmente para cambiar su inclinación dentro del rango previsto.  
**Alternativa:** controles **Girar a la izquierda**, **Girar a la derecha** y un selector accesible de anillo.

Cada anillo tiene una orientación base y un ajuste personal de −35° a +35°. Los botones modifican ese ajuste en pasos de 5°. El rango está acotado para conservar una composición legible. No hay una orientación correcta que deba adivinarse.

El botón **Conservar esta armonía** está disponible desde el comienzo y acepta tanto una disposición modificada como la composición inicial. La obra queda realmente personalizada por los ajustes que ella conserve.

**Elemento conservado:** los tres ajustes angulares.  
**Finalización:** pulsar Conservar; breve asentamiento de 1 segundo.  
**Mensaje:** M3.

### IV. La complicidad

**Entrada:** un plano de dibujo claramente delimitado delante de la escultura.  
**Gesto:** dibujar una forma en un solo trazo.  
**Alternativa:** **Usar una estrella**, que coloca un trazado preparado y generado por código.

El trazo se ve mientras se dibuja. Al soltarlo, se suaviza y se convierte en una cinta luminosa. Hay dos acciones: **Volver a dibujar** y **Conservar mi trazo**. Cualquier dibujo es válido; no se reconoce escritura ni se evalúa su belleza.

Un toque muy corto se representa como un pequeño círculo. El almacenamiento conserva como máximo 128 puntos normalizados, no una imagen en base64. El dibujo mantiene su silueta reconocible cuando se presenta en el final.

Una interrupción del puntero descarta solo el gesto incompleto y recupera el último trazo válido. El último trazo terminado se guarda aunque todavía no se haya pulsado Conservar.

**Elemento conservado:** dibujo y tipo de origen —personal o estrella preparada—.  
**Finalización:** Conservar mi trazo; transformación de 1,5 segundos.  
**Mensaje:** M4.

### V. El crecimiento

**Entrada:** la esfera, los filamentos, los anillos y la cinta ya existentes.  
**Gesto:** mantener pulsado el núcleo.  
**Alternativa:** **Hacer crecer nuestra flor**.

Durante 3 segundos acumulados, seis formas nacaradas nacen alrededor del núcleo. Se estiran y adquieren volumen, pero quedan como pétalos parcialmente cerrados. La apertura completa se reserva para el final.

Soltar el núcleo detiene el crecimiento en su punto actual. No lo reinicia. Cambiar de pestaña o perder el puntero también lo detiene. La alternativa por botón ejecuta la misma secuencia automáticamente y respeta la pausa general.

**Elemento conservado:** flor de seis pétalos preparada para abrirse.  
**Finalización:** crecimiento igual a 1 y asentamiento de 1 segundo.  
**Mensaje:** M5.

### VI. Nosotros

**Entrada:** todos los elementos anteriores y un aro exterior de interacción, temporal, con seis luces. Ese aro desaparece tras cumplir su función; no añade un cuarto anillo permanente.  
**Gesto:** acercar el aro exterior al núcleo arrastrándolo hasta su halo.  
**Alternativa:** **Unir nuestra sinfonía**.

La zona de llegada tiene una atracción de 48 píxeles CSS. Al aceptarla, las seis luces recorren la estructura y cada una ocupa un pétalo. El movimiento queda completo, aparece M6 y el botón siguiente cambia a **Ver nuestra sinfonía**.

La composición mantiene el dibujo y los ajustes de los anillos. Reunir los elementos no los borra ni sustituye por una figura genérica.

## 7. Desenlace, carta y galería

### Secuencia final

Al pulsar Ver nuestra sinfonía comienza una secuencia de 10 segundos:

1. Segundos 0–2: los filamentos rodean el núcleo y los anillos encuentran su encuadre final.
2. Segundos 2–6: los seis pétalos se abren; sus bordes se iluminan de forma escalonada.
3. Segundos 6–8: la cinta de Auriana aparece con claridad como firma de la composición.
4. Segundos 8–10: la cámara se asienta y aparecen “Aarón y Auriana” y “Seis meses contigo”.

Existe **Ver el resultado** para saltar al estado final. El salto aplica el mismo estado terminal y no ejecuta nuevamente recompensas. En movimiento reducido se muestra una transición breve de opacidad y la figura ya abierta.

Después aparece **Leer mi carta**. La carta está en texto HTML, con desplazamiento natural, dentro de un panel marfil suave. La escultura permanece detrás con movimiento mínimo. No se escribe letra por letra ni se impide avanzar en la lectura.

### Galería final

Al terminar la carta, la galería permite:

- **Contemplar nuestra sinfonía:** girar la vista en un rango limitado, manteniendo la escultura encuadrada.
- **Guardar este recuerdo:** generar una postal PNG.
- **Repetir el final:** reproducir la secuencia conservando los parámetros guardados.
- **Volver a leer la carta.**

Un menú secundario permite repetir las transformaciones de movimientos completados como reproducciones de la obra guardada. Esa repetición no modifica el dibujo, los ángulos ni el progreso. Para hacer una obra nueva se utiliza Empezar de nuevo.

La postal se compone a 1080 × 1350 píxeles, con fondo, escultura, firma, nombres y “Seis meses contigo”. Usa una vista frontal preparada y no incluye botones, barra de progreso o carta. Los detalles de exportación y su alternativa están definidos en Arquitectura.

## 8. Música

Aarón aporta un archivo MP3. La ruta final será `audio/musica.mp3`, relativa a la base pública del sitio. Mientras no exista el archivo, la configuración usa `null`: no se realizan solicitudes a un recurso inexistente.

La pista se inicia con el gesto de apertura, a volumen de aplicación 35 %, y permanece continua entre movimientos. La persona puede pausarla, reanudarla, silenciarla o ajustar el volumen. La página no altera el volumen físico del dispositivo. Cuando la ruta musical sea nula, se omiten controles de audio que no puedan realizar ninguna acción.

La canción se repite mediante reproducción normal al terminar. No se promete un empalme musical imperceptible: depende de cómo empiece y termine la pista. No hay un salto a un estribillo, un cambio de tempo ni un evento que espere una duración musical concreta.

La intensidad analizada puede variar suavemente el resplandor y hasta un 4 % la escala del núcleo. No controla el avance. Con música pausada, silenciada, ausente o no analizable, permanece un movimiento ambiental autónomo. La intensidad de la música nunca mueve textos, cámara o controles.

Al ocultarse la pestaña se pausa audio y animación. Al volver aparece Continuar; el gesto retoma lo que estuviera activo. Un silencio elegido manualmente se respeta. En una visita nueva se espera de nuevo el gesto de apertura.

## 9. Interfaz, dispositivos y accesibilidad

La experiencia debe estar optimizada tanto para PC como para móvil, con composiciones propias para escritorio, móvil vertical y móvil horizontal. El requisito incluye fluidez, consumo gráfico, precisión de controles y uso con teclado o pantalla táctil; no basta con adaptar el ancho. La obra conserva una zona central libre; los controles no se superponen a los extremos que deben tocarse. No obliga a pantalla completa ni a girar el teléfono.

Los textos y botones se renderizan en HTML. El dibujo visual en canvas o SVG tiene una descripción breve equivalente por etapa. Los controles tienen foco visible, etiquetas, áreas táctiles de 48 píxeles CSS y contraste suficiente. El lector de pantalla anuncia cambios de etapa, no actualizaciones de cada fotograma.

Todos los gestos necesarios se completan con toques simples y teclado mediante las alternativas descritas. El zoom del navegador y el desplazamiento de la carta siguen funcionando. El bloqueo de gestos táctiles se limita a la zona que está recibiendo una manipulación gráfica.

Se respeta `prefers-reduced-motion`, junto con un ajuste manual para activar movimiento reducido. Se suprimen órbitas continuas, viajes de cámara, escala reactiva y transformaciones largas; permanecen respuestas de opacidad y cambios de estado. La música conserva sus controles independientes.

## 10. Progreso, pausa y recuperación

Se guarda el progreso al completar una etapa, al pulsar Continuar, al confirmar un dibujo, al terminar un trazo y al cambiar una preferencia. El crecimiento parcial se guarda al soltar el núcleo o suspender la experiencia. Los ajustes de anillos se guardan al finalizar el gesto.

Una recarga vuelve a la portada y ofrece continuar en el último punto estable. Si ocurrió durante una transformación de los movimientos I–VI, se reconstruye su estado inicial o confirmado según el checkpoint, sin conceder una etapa que no se hubiera confirmado. Si ocurrió durante el desenlace, se permite volver a verlo desde el principio o mostrar su resultado.

Los datos se mantienen en el mismo navegador y origen. No se promete conservación si se borran sus datos ni sincronización entre teléfonos. Una denegación del almacenamiento permite completar el regalo en memoria y muestra una nota discreta una sola vez.

Un contexto WebGL perdido se intenta recuperar una vez. Si no es posible, se reconstruye la misma obra en SVG con el progreso intacto. Un dispositivo que no soporte WebGL 2 entra directamente en ese modo.

## 11. Condiciones de terminado

La versión se considera lista cuando:

- Los seis movimientos funcionan en secuencia y por sus alternativas accesibles.
- El final conserva exactamente el dibujo y los ajustes aceptados.
- Recargar, pausar, repetir o hacer doble toque no rompe el progreso.
- La música real se ha probado, incluyendo bloqueo de reproducción y archivo ausente.
- La carta se lee en móvil sin recortes ni efectos sobre el texto.
- La postal puede descargarse o abrirse para guardarla.
- La versión SVG permite completar todo el recorrido.
- El build funciona tanto en raíz como en una subcarpeta.
- Se han revisado los criterios visuales y los presupuestos en los dispositivos realmente disponibles, registrando cualquier verificación física pendiente.

La ausencia de errores de consola no sustituye la revisión visual. La emulación móvil no sustituye una medición en teléfono. Las condiciones detalladas están en [Pruebas de aceptación](docs/PRUEBAS_ACEPTACION.md).
