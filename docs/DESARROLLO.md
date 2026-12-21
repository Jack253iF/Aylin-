# Cómo evoluciona Aylin

## 0.2 · Primera entrega en GitHub

Se sustituyó el prototipo Python de la conversación anterior por módulos Node.js con SQLite integrado. El escritorio y el estudio comparten la misma instalación de Node. No hay migración automática de datos de prototipos. AIRI permanece en airi/ con el árbol original fijado en UPSTREAM. Al actualizar, compara la licencia, el protocolo de chat, el arranque de Electron y los requisitos de pnpm antes de reemplazar la copia.

## Ciclo de conversación

1. El proveedor recibe un turno compatible con chat completions. Añade un mensaje de sistema con identidad, rasgos, ánimo y recuerdos relevantes. Conserva el resto de los mensajes y reenvía la respuesta por fragmentos o JSON desde Ollama local.
2. Tras responder, el servidor toma hasta 2.000 caracteres del texto del último mensaje de usuario. Puede incluir texto de contexto añadido por el cliente. No persiste la respuesta completa del asistente, imágenes ni audio en la tabla de eventos.
3. Una segunda petición a Ollama pide temas, una pregunta, un apunte en primera persona y variaciones afectivas. La cola analiza un turno a la vez. Ante un fallo, conserva el texto sin valoración. El panel indica incidencias. Un borrado o cambio de configuración invalida los análisis pendientes para evitar que reaparezcan recuerdos anteriores.
4. El diario conserva originales y anotaciones. El modelo puede interpretar mal una frase. Para corregir un dato elimina la entrada y guarda una experiencia corregida. Al borrar se recalculan señales derivadas, sin modificar historiales de otras aplicaciones.

## Controles y efectos

| Control | Comportamiento |
| --- | --- |
| Rasgos | Definen la base editable. La experiencia mueve cada rasgo hasta 20 puntos respecto a esa base. |
| Evolución | Escala las variaciones futuras. El máximo por evento es 0,8 puntos. Los efectos se reducen exponencialmente con una constante de 90 días. |
| Reactividad | Regula el impacto de nuevos acontecimientos. La confianza cambia con una constante de 72 horas, la energía de 4 y los otros estados de 2. |
| Hábitos | Solo registra horarios de conversación. Muestra una franja tras tres días distintos en las últimas cuatro semanas. |
| Intereses | Ordena temas por frecuencia con pérdida gradual de peso y una constante de 14 días. |
| Memoria | Recupera hasta cuatro textos por coincidencias léxicas. Es sensible a la forma de escribir. No hay búsqueda semántica todavía. |
| Espontaneidad | Modula el estilo y la probabilidad de mostrar una pregunta en el estudio. La curiosidad temática a cero impide las iniciativas. |
| Silencio | Horas locales de 0 a 23. El intervalo puede cruzar medianoche. Si los dos valores coinciden no hay franja de silencio. |
| Percepción | Acepta descripciones escritas mediante el panel. No habilita sensores físicos. |
| Retención | De 20 a 3.000 eventos. Al expulsar información antigua se pierde también su influencia en la personalidad. |

## Prueba guiada

Prueba con datos ficticios. Selecciona Exploradora, aplica los cambios y registra «Anoche hablamos de una biblioteca en la Luna». Espera el análisis. Anota la variación de ánimo, revisa el original y pregunta por la biblioteca desde un chat nuevo. Reinicia el servicio y confirma persistencia. Borra el evento y comprueba que desaparezca de la lista. La redacción y la valoración del modelo no son deterministas.

Repite con memoria apagada. Un turno nuevo no debe generar otra entrada. Comprueba que una observación sea rechazada con percepción apagada. Con autonomía activada y el panel visible, espera el intervalo configurado fuera del horario silencioso. La pregunta es probabilística. No se envía a otra persona.

## Próximas versiones y criterios de aceptación

### 1. Escritorio y voz

Integrar el estudio en una vista de ajustes nativa de AIRI. Asociar cada identidad con un espacio de almacenamiento independiente. Verificar chat, interrupción y voz en español con Electron y Ollama. Conectar el ánimo al avatar y a la prosodia. Para RVC usar voces autorizadas, conservar la opción de deshabilitarlo y medir demora y VRAM frente a la voz normal.

### 2. Memoria autobiográfica y aprendizaje

Añadir vínculos entre episodios, búsqueda semántica local, contradicciones, resúmenes con referencias y restauración de perfiles. Ensayar meses de eventos sintéticos, olvido y reinicios. Un recuerdo borrado tampoco debe reaparecer en índices ni resúmenes. Separar intereses del usuario y del personaje. Añadir una vista que explique por qué cambió cada rasgo y permita deshacer el cambio.

### 3. Curiosidad, percepción y presencia

Ampliar las preguntas hacia un plan de exploración con presupuesto de tiempo y descanso. Evitar repeticiones, detectar cuándo conviene guardar silencio y preguntar antes de consultar servicios externos. Integrar sensores por separado con indicador visible, pausa inmediata y retención mínima. La curiosidad filosófica es un recurso narrativo. No simular crisis ni reclamar atención.

### 4. Discord y control del equipo

Separar personas y canales. Probar con un bot oficial en un servidor de ensayo, con aviso y consentimiento para voz. Ningún canal grupal debe recibir recuerdos privados. Evaluar los permisos nativos de AIRI antes de integrar AUV o UltraDive. Toda acción con consecuencias requiere una vista previa y autorización. El módulo actual no concede permisos adicionales.

## Mantenimiento

Ejecuta npm test en la raíz. Las pruebas usan datos temporales y un servidor local simulado. Para validar AIRI ejecuta pnpm run build:packages y pnpm -F @proj-airi/stage-tamagotchi typecheck dentro de airi. Para una copia de seguridad detén el servicio y protege memoria.sqlite fuera de Git. No distribuyas clave.txt. Los respaldos anteriores al borrado pueden conservar información. Elimina esos respaldos si necesitas suprimirla definitivamente.
