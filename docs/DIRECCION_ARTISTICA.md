# Dirección artística y optimización visual

**La sinfonía de nosotros · v1.0.0**

Este documento es la fuente principal de los valores de color, composición, movimiento y calidad. Son decisiones de diseño y presupuestos iniciales; no representan resultados medidos de una aplicación existente.

## 1. Identidad

La sensación buscada es la de abrir una pequeña joya de luz que responde a las manos. El ambiente combina intimidad, profundidad y sorpresa. La imagen principal es una flor abstracta de seis pétalos, construida con curvas limpias y materiales nacarados.

El escenario es oscuro y espacial, sin representar un lugar real. Hay una neblina radial suave y puntos lejanos que sirven de escala. La escultura concentra la luz; el fondo permanece sobrio.

No se necesitan personajes, paisajes, flores fotografiadas, imágenes de IA, sprites, texturas descargadas, mapas HDR externos ni modelos 3D importados. Las formas, reflejos estilizados, gradientes y estrellas se crean mediante código. Las dos tipografías estándar se incorporan como archivos locales.

## 2. Paleta cerrada

| Uso | Color |
|---|---|
| Fondo principal | `#080815` |
| Profundidad y panel oscuro | `#151127` |
| Luz lavanda | `#B69CFF` |
| Luz rosa | `#F2B6D6` |
| Núcleo y acento cálido | `#F6D8A8` |
| Texto principal y luz marfil | `#F7F2FF` |
| Texto secundario | `#C5B9D7` |
| Fondo de carta | `#F5EEF8` |
| Texto de carta | `#30243E` |

Lavanda y rosa identifican los dos filamentos sin asignar rasgos de personalidad o género. El cálido aparece en el núcleo y en instantes de cierre. La personalización de los anillos y el dibujo modifica formas, no esta paleta.

No hay cambios de tema entre movimientos. La progresión se expresa mediante cantidad de elementos, apertura y luz, no mediante seis estilos incompatibles.

## 3. Tipografía e interfaz

- Los títulos y la firma emplean **Cormorant Garamond** de peso 600, con redonda y cursiva en WOFF2 locales.
- Cuerpo y controles: **Manrope**, pesos 400, 500 y 600; un archivo variable local cuando esté disponible en la distribución elegida.
- Sustitución si una fuente falla: Georgia para títulos; `system-ui` para cuerpo. Su fallo no bloquea la experiencia ni la postal.
- El título de portada varía entre 38 y 88 píxeles CSS según el espacio disponible. Los títulos de movimiento van de 36 a 58.
- Texto de lectura: 17–19 píxeles CSS, interlineado 1,6. La carta limita su línea a unas 60–65 letras.
- Instrucciones: 15–17 píxeles CSS, máximo dos líneas en el ancho mínimo.
- Botones: área mínima 48 × 48 píxeles CSS. Las etiquetas no se reducen para forzar una sola línea.

Los controles son ligeros, con bordes suaves y estados de foco visibles. El botón principal usa marfil sobre fondo oscuro, o texto oscuro sobre un relleno marfil. Los iconos son SVG simples escritos en el proyecto y siempre tienen nombre accesible.

El progreso dibuja seis puntos sobre una pauta musical. Cada punto adquiere una plica al llegar a su movimiento. La indicación «n de 6» comunica el mismo avance en texto. La música y los ajustes se encuentran en el encabezado, con etiquetas disponibles para teclado y lector de pantalla.

El texto HTML queda fuera del postprocesado gráfico. No se aplica bloom, desenfoque, distorsión o escala musical a palabras y controles.

La portada y el taller comparten un sello de líneas cruzadas junto a la dedicatoria y cinco líneas tenues al pie. La segunda parte de cada título se compone en cursiva. Una línea fina y una flecha identifican la acción principal. En el taller, el icono, la etiqueta y el subrayado del modo activo permiten distinguir el giro de los anillos del dibujo.

## 4. Geometría final

Se usa una escala lógica en la que el núcleo tiene radio 0,18 y la flor completamente abierta cabe en un radio de 1,45.

| Pieza | Construcción |
|---|---|
| Núcleo | Esfera de radio 0,18, superficie cálida y halo pequeño. |
| Envoltura inicial | Distribución de puntos sobre esfera de radio 0,62; no es una carcasa opaca que oculte el centro. |
| Filamentos | Dos curvas paramétricas entrelazadas, de grosor visual constante, lavanda y rosa. |
| Anillos | Tres toros de radios 0,82; 1,02 y 1,22, con sección de radio 0,012. |
| Pétalos | Seis superficies curvas construidas con la misma geometría base y distribuidas cada 60°. |
| Firma | Una cinta basada en el dibujo, en un plano ligeramente posterior y desplazado hacia arriba para distinguirse de los pétalos. |
| Luces finales | Seis acentos pequeños, uno por pétalo. |

Las orientaciones base de los anillos, en grados XYZ, son `(65, 0, 0)`, `(20, 55, 0)` y `(0, 20, 55)`. Cada toro descansa en el plano XZ de su grupo base para que el giro local Z cambie su inclinación. El ajuste personal va de −35° a +35° y se guarda como ángulo.

El pétalo base es una superficie paramétrica. Su longitud abierta es 1,20 y la anchura de referencia pasa de 0,38 en el capullo a 0,72 al abrirse. El borde se curva hacia la luz y las vetas siguen los pliegues del nácar. Durante el crecimiento se despliegan tres pares opuestos. En el desenlace se abre cada pétalo por turno y un reflejo recorre su borde. La representación reducida utiliza el mismo contorno con menos subdivisiones. La malla emplea 32 × 16 subdivisiones en Alto, 24 × 12 en Estándar y 12 × 6 en Ligero. Las posiciones y normales de los dos extremos del movimiento se calculan una vez y se interpolan con morph targets.

La firma conserva su contorno frontal. Se suaviza y añade una profundidad pequeña, pero no se retuerce alrededor de toda la flor. En la postal puede separarse ligeramente hacia la zona superior para permanecer legible como dibujo.

En la portada, dos cintas de seda forman un corazón alrededor de la perla. Al abrir el regalo se separan, un reflejo recorre el borde y la luz queda disponible para el primer toque. Una corona de ramas doradas enmarca la invitación, se atenúa durante los gestos y vuelve a iluminarse con los nombres. La misma corona acompaña la flor en la postal. En escritorio amplio, la invitación ocupa la izquierda y la obra conserva su posición a la derecha durante los seis movimientos. En móvil vertical, el texto se lee debajo de la obra.

Los pétalos tienen bordes asimétricos y vetas que nacen en el pliegue central. Durante el florecimiento, cada pétalo gira ligeramente al desplegarse y vuelve a su orientación final. WebGL y SVG comparten contornos, vetas y trayectoria. Al dibujar, baja la intensidad de toda la obra para que la línea de Auriana se distinga del fondo.

El núcleo mantiene un brillo más contenido antes del crecimiento para que se vea su relieve. En «Nosotros», el aro temporal se lee como una elipse baja que deja espacio libre alrededor de la firma. Sus seis luces parten de la posición en que se acercó el aro y se asientan en los pétalos.

Seis notas sobre un pentagrama indican el progreso. Tras encender la luz, dos bandas de líneas finas dan volumen a la envoltura de partículas. Su intensidad baja cuando llegan los filamentos, los anillos y los pétalos. En «La conexión», cada luz lleva una cinta de hebras que cambia de dirección y longitud con el arrastre. En «La armonía», una estrella y una escala corta identifican el anillo seleccionado. Cuatro esquinas doradas delimitan el plano de dibujo y la punta de la línea brilla mientras se dibuja. El núcleo muestra el avance al mantener el toque. El último aro responde con luz al entrar en la zona de unión y sus seis destellos viajan en arcos hacia los pétalos.

En pantallas de altura suficiente, el desenlace reúne la escultura, los nombres y la dedicatoria sobre un mismo eje vertical. Entre los segundos seis y ocho, la firma vuelve a aparecer siguiendo la longitud del trazo guardado. Su plano final queda centrado sobre el espacio entre los dos pétalos superiores. La carta ocupa una hoja marfil hasta el borde derecho en escritorio y a todo el ancho en móvil vertical. La capitular, la flor grabada y la firma de Aarón distinguen el saludo, la lectura y el cierre.

## 5. Materiales e iluminación

El acabado elegido es **cristal estilizado con superficie nacarada**. Se consigue mediante reflejos de borde, variación suave del color según el ángulo, luces amplias y emisividad contenida. No exige refracción físicamente exacta ni transparencias superpuestas de pantalla completa.

Los pétalos y anillos usan materiales estándar/físicos de Three.js con rugosidad suficiente para evitar brillos duros. Las diferencias por calidad se limitan a complejidad de material y resolución. Un entorno de iluminación de estudio generado en memoria aporta reflejos; no se descarga una imagen HDR.

Punto de partida de los pétalos: rugosidad 0,24; metalness 0,08; clearcoat 0,7; iridiscencia 0,45. La transmisión física permanece en 0. El halo y partículas aportan transparencia limitada y controlada.

Se colocan tres luces direccionales: principal marfil en (−3, 4, 3), intensidad 2,0; relleno lavanda en (3, 1, 2), intensidad 0,8; acento rosa en (0, 2, −3), intensidad 1,2. Una luz hemisférica tenue aporta intensidad 0,25. No se activan sombras dinámicas: la separación se logra con color, profundidad, oclusión geométrica y luz de borde.

El pipeline de calidad completa usa RenderPass, UnrealBloomPass y OutputPass. Bloom inicial: fuerza 0,55; radio 0,45; umbral 1,0. Exposición inicial 1,0. El texto nunca entra en ese pipeline. La intensidad final puede calibrarse dentro de ±20 % para conservar bordes, sin cambiar la estética.

En la sección representativa se calibró la fuerza a 0,46, el radio a 0,38, el umbral a 1,16 y la exposición a 0,84. Estos valores conservan la luz del núcleo y el relieve de los pétalos que se perdía con la primera calibración.

## 6. Movimiento

| Acción | Duración normal |
|---|---:|
| Apertura de portada | 2 s |
| Cambio entre movimientos | 0,8 s |
| Formación inicial | 2 s |
| Unión de filamentos | 1,6 s |
| Asentamiento de anillos | 1 s |
| Conversión de dibujo | 1,5 s |
| Crecimiento acumulado | 3 s |
| Asentamiento tras crecimiento | 1 s |
| Secuencia final | 10 s |
| Respuesta pequeña de interfaz | 0,15–0,25 s |
| Transición con movimiento reducido | 0,2 s de opacidad |

La interpolación principal es `power2.inOut`; las entradas suaves usan `power3.out`. No se usan rebotes largos, sacudidas o elasticidad excesiva. El ambiente completa ciclos lentos de 8–14 segundos.

La cámara es perspectiva, con campo de visión vertical de 35°, planos 0,1 y 50. Se calcula su distancia mediante la caja de la escultura y el área gráfica útil, dejando al menos 15 % de margen. No se fija una distancia que recorte la flor en un móvil estrecho.

Durante los gestos, la cámara queda estable. En la galería se permite un giro de vista de hasta ±35° horizontal y ±15° vertical, sin zoom obligatorio ni desplazamiento que saque la figura de cuadro. No se utiliza el giroscopio.

La música modifica hasta un 4 % la escala del núcleo y hasta un 20 % su brillo relativo. No provoca destellos de pantalla completa ni mueve la cámara. En modo reducido desaparece esta variación de escala.

## 7. PC y móvil: composiciones propias

**La optimización para PC y móvil es un requisito de aceptación.** No basta con que la página se abra en ambos.

### Móvil vertical

El encabezado ocupa su altura real; la obra utiliza el espacio restante antes del panel de interacción. El panel inferior puede crecer si una instrucción ocupa dos líneas. Se respetan áreas seguras y barras del navegador mediante unidades de viewport dinámicas y márgenes de seguridad.

Los puntos manipulables mantienen 48 píxeles CSS de área activa. Los botones alternativos caben sin ocultar la escultura. La carta tiene desplazamiento nativo y no bloquea el zoom del navegador.

### Móvil horizontal y ventanas bajas

Cuando la altura disponible es menor de 500 píxeles CSS y el ancho lo permite, se usa una composición lateral: obra a la izquierda y panel a la derecha. En ventanas estrechas donde esa distribución no quepa, se conserva el flujo vertical con desplazamiento natural. Nunca se obliga a rotar el dispositivo.

### PC y pantallas amplias

La zona gráfica gana amplitud, profundidad y separación entre planos. El panel de instrucciones tiene ancho máximo de 420 píxeles CSS y la carta de 720. No se estira el texto de lado a lado.

El ratón permite manipular la obra con el mismo controlador de puntero. La navegación principal es completa mediante teclado. No se capturan globalmente la rueda ni los atajos habituales del navegador.

Las pantallas 1440p y 4K mantienen texto nítido, pero el canvas limita su resolución interna. El tamaño de la ventana no determina la potencia disponible.

### Matriz de composición

Revisar como mínimo: 320 × 568, 360 × 800, 390 × 844, 412 × 915, 844 × 390, 768 × 1024, 1366 × 768, 1920 × 1080 y 2560 × 1440. Las cifras son tamaños de viewport de prueba, no una lista cerrada de dispositivos compatibles.

## 8. Presupuestos de rendimiento

| Perfil | Partículas máximas | Triángulos visibles máximos | DPR máximo | Píxeles internos máximos | Draw calls por fotograma, incluyendo pases |
|---|---:|---:|---:|---:|---:|
| Alto | 3200 | 90000 | 1,75 | 2400000 | 55 |
| Estándar | 1400 | 55000 | 1,25 | 1400000 | 45 |
| Ligero | 500 | 25000 | 1,00 | 850000 | 30 |

Los límites de píxeles prevalecen sobre el DPR. La escala efectiva es el mínimo entre DPR del dispositivo, límite del perfil y raíz cuadrada de píxeles permitidos / área CSS del canvas. El texto HTML conserva la resolución normal del navegador.

El perfil ligero elimina bloom y simplifica materiales; mantiene los seis pétalos, el dibujo y los tres anillos. El SVG utiliza hasta 80 puntos decorativos, gradientes y curvas, sin representar volumen real.

Objetivo de dibujo: 60 FPS cuando el equipo lo permita. Criterio mínimo del perfil adecuado: mediana de al menos 30 FPS y percentil 95 del intervalo entre fotogramas no mayor de 50 ms durante la muestra activa definida en Pruebas. Estos valores se medirán; no se prometen para todo equipo.

### Selección automática

1. Empezar en Estándar y omitir de la medición los primeros 2 segundos de calentamiento.
2. Medir ventanas de 2 segundos solo cuando la pestaña esté visible y el recorrido activo. Excluir exportación y pausa.
3. Si dos ventanas consecutivas tienen mediana inferior a 45 FPS o percentil 95 superior a 33 ms, bajar un perfil. Esperar 6 segundos antes de otro cambio.
4. Se admite una única prueba de perfil Alto cuando la primera muestra de 6 segundos sostenga al menos 55 FPS y el coste JS de actualización/dibujo, percentil 95, sea menor de 6 ms. Mantener Alto solo si los siguientes 6 segundos conservan al menos 50 FPS. Si falla, volver a Estándar y no volver a subir automáticamente en esa visita.
5. En Ligero, si dos ventanas consecutivas quedan por debajo de 28 FPS o superan 50 ms en el percentil 95, cambiar a SVG conservando el estado.
6. El ajuste “Efectos suaves” selecciona Ligero y desactiva la subida automática. El movimiento reducido es una preferencia independiente.

No se decide por modelo de teléfono, nombre del navegador o tipo de puntero. Estas señales no equivalen a capacidad gráfica. Tampoco se intenta detectar la temperatura del dispositivo.

## 9. Carga y energía

El presupuesto inicial para JavaScript, CSS y fuentes comprimidos es 1,5 MB en conjunto, excluyendo la canción. Es un objetivo de build que debe medirse; un exceso obliga a revisar imports y recursos antes de aprobar la fase.

La música se prepara con `preload="metadata"` y la reproducción se solicita tras el gesto de apertura. Su descarga no retiene la carga visual. Se recomienda una copia de distribución MP3 de hasta 15 MB; si el archivo proporcionado supera ese presupuesto, se optimiza una copia conservando el original, sin alterar la elección musical.

Solo existe una escena y una instancia de audio. No se renderizan seis escenarios ocultos. Al ocultar la pestaña se detienen el dibujo, las animaciones de experiencia y el audio; la reanudación espera un gesto.

## 10. Revisión artística de salida

La pieza final debe parecer una única composición. La prueba visual debe comprobar que se distinguen los seis pétalos, los dos filamentos, el contorno del dibujo y el núcleo; que las luces no destruyen sus bordes; que no hay cambios de grosor involuntarios; y que los controles no quedan ocultos.

El mismo encuadre se revisa en alto, estándar, ligero y SVG. El objetivo del fallback es continuidad y claridad, no afirmar que produce el mismo acabado tridimensional.
