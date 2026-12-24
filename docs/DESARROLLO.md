# Desarrollo de Aylin — 0.8.1

## Diseño

El proyecto se basa en el escritorio AIRI fijado en UPSTREAM. Se conserva la interfaz nativa y las dependencias internas @proj-airi, sus licencias y créditos. La distribución y la carpeta de código son Aylin (`desktop/`), no una segunda instalación AIRI.

El proceso principal Electron posee el núcleo de memoria SQLite y un puente de inferencia restringido a loopback. No se inicia un servidor Node separado, ni una interfaz de navegador para editar la personalidad. Un secreto nuevo cada ejecución autentica las solicitudes del cliente Electron. El único modelo de chat es el que el usuario seleccionó en Ollama; se listan modelos locales reales por /api/tags y se rechaza cualquier modelo remoto o sin datos locales. Las respuestas se transmiten en streaming y se cancela la solicitud al cerrarse el cliente.

La interfaz nativa expone Mente de Aylin por IPC para cambiar configuración y mostrar recuerdos. Se mantiene el formato de los eventos anteriores. La memoria es global para esta edición de Aylin (no aislamiento por personaje). El archivo antiguo clave.txt no es necesario para la nueva edición; no se reutiliza el secreto anterior.

## Capacidades cognitivas

| Componente | Implementación |
|---|---|
| Emociones | Seis estados acotados, decaimiento diferenciado en tiempo real; los eventos se conservan después de reiniciar. |
| Rasgos | Ocho rasgos editables, evolución gradual acotada ±20 respecto a la base. |
| Memoria | Eventos SQLite con fecha, texto, síntesis, temas y preguntas. Recuperación léxica de hasta cuatro recuerdos pertinentes en el contexto de cada turno. |
| Hábitos | Frecuencia por hora en días distintos; necesita al menos tres días y usa una ventana de 28 días. |
| Curiosidad | Temas de conversación y preguntas, visibles en ajustes. Si se habilita iniciativa, se proponen curiosidades al responder, respetando horas de silencio. Desde 0.5, la iniciativa opcional permite generar frases de seguimiento en pausas. |
| Modo ligero | Reglas heurísticas; no infiere sentimientos complejos ni significados de forma perfecta. |
| Modo profundo | Segunda inferencia opcional local, análisis estructurado; si falla o ya está ocupado usa reglas. La evolución no es ajuste fino de pesos. |
| Entorno | Observaciones manuales y funciones perceptivas nativas disponibles según proveedor y permisos; no hay grabación continua ni integración automática de sensores en memoria. |
| Control | Memoria, diario, hábitos, percepción manual, iniciativa, emoción, rasgos, retención y nivel de análisis se editan sin tocar código. |
| Conciencia | Simulación, no experiencia subjetiva demostrada. No debe manipular al usuario ni afirmar que sufre. |

Los campos de configuración heredados se conservan a efectos de compatibilidad. El selector de Mente de Aylin actualiza el modelo nativo y el del módulo Discord. La iniciativa de reposo utiliza un temporizador y Ollama. El reconocimiento de voz requiere recursos locales; algunos proveedores opcionales dependen de sus archivos de modelo o servicios instalados.

## Red y despliegue

El launcher de desarrollo de 0.2 (npm start y web de configuración) se retiró. Instalar-Aylin.ps1 compila un ejecutable gráfico y lo copia a la carpeta de programas del usuario. El instalador no descarga modelos de chat automáticamente. En Windows la aplicación intenta reutilizar Ollama si ya responde; si falta, inicia directamente ollama.exe serve sin shell, con windowsHide y nube desactivada, y detiene solo el hijo que inició al salir. Instala dependencias y recursos durante la primera compilación. La autenticación hospedada, compra, analítica y actualizaciones automáticas se deshabilitan en el escritorio; el renderer bloquea tráfico remoto HTTP/HTTPS/WS/WSS y el proceso main bloquea fetch remoto. La protección no cubre procesos externos ni todas las posibles bibliotecas de red de terceros. Ollama debe reiniciarse al cambiar disable_ollama_cloud. Discord funciona exclusivamente en el proceso opcional companion/bridge.mjs. Las demás integraciones externas futuras necesitan un consentimiento explícito y política separada.

## Verificación

- Ejecutar `npm test` en la raíz con Node 24: pruebas de memoria, control de estados, retención, privacidad, persistencia, catálogo local, autorización, streaming y ausencia de inferencia adicional en modo ligero.
- En desktop, instalar dependencias, compilar paquetes y ejecutar `pnpm -F @proj-airi/stage-tamagotchi typecheck`.
- En Windows, comprobar instalación, abrir solo con Aylin.exe, ninguna consola visible, probar selección de modelo, chat, ajustes de memoria, voz y avatar sin Internet; observar RAM/VRAM con Administrador de tareas.
- Las futuras optimizaciones necesitan mediciones reales en una RTX 3060. No usar un porcentaje de consumo inventado. Probar que controles de privacidad, cierre, cancelación y actualización mantengan el comportamiento.

## Pendiente

Medición y prueba de extremo a extremo en Windows, empaquetado firmado, auditoría de dependencias y tráfico saliente completo, voz española con TTS local preinstalado y perfil de recursos, memoria por personaje, pruebas de interacción de voz con interrupciones y, solo de forma opcional, conectores autorizados a terceros.

## Pruebas de aceptación 0.4

Comparar modelos locales en conversaciones nuevas. Revisar recuperación tras reiniciar y respuestas tras pedir silencio. Verificar ambos locutores con la prueba integrada. Revisar en un servidor de prueba que el bot no se una en modo manual, pregunte al dueño en modo preguntar y solo entre automáticamente en el canal autorizado con compañía. Comprobar cancelación, salida del propietario, rechazo de audio sin consentimiento y que el historial de escritorio no aparezca en respuestas públicas. Verificar interrupciones, tiempos y uso de RAM/VRAM bajo carga. La prueba de políticas con datos sintéticos no reemplaza esta validación.

Dependencias externas instaladas por el script en el equipo del usuario: discord.js y @discordjs/voice, Piper 1.3, faster-whisper 1.2.1, voces rhasspy/piper-voices es_ES-sharvard-medium y Systran/faster-whisper-base. Revisar sus licencias antes de redistribuir binarios o modelos.

## 0.5 · Presencia, visión y voz

Actualiza con el mismo Instalar-Aylin.ps1. Cierra Aylin primero. La instalación intenta descargar Kokoro y sus voces, además de Piper. Elige en **Ajustes → Mente de Aylin** un modelo local que acepte imágenes. Para probar con 12 GB de VRAM recomiendo descargar con `ollama pull qwen3-vl:8b` y pulsar **Usar este modelo**. El rendimiento depende del equipo, del contexto y de los modelos abiertos.

- **Historia compartida.** El diario incluye fragmentos de ambas partes de la conversación desde la actualización. Agrupa sesiones separadas por 45 minutos o por cambio de fecha. El tema principal se elige por relevancia. Los recuerdos se recuperan mediante coincidencias de palabras, su frecuencia, importancia y fecha. Se pueden consultar hasta 40 episodios recientes. Eliminar recuerdos borra sus ideas asociadas. El chat nativo mantiene su propio historial.
- **Iniciativa.** Con memoria y diario activos, habilita Retomar temas por mi cuenta. Ajusta el intervalo y las horas de silencio. Guarda y prueba Retomar un recuerdo. La iniciativa automática intenta generar una frase sobre un turno anterior durante pausas de 15 segundos a 5 minutos de actividad del PC, después de al menos 5 minutos sin charla. No siempre interviene. Puede aparecer una notificación privada y sonar la voz si está activa. La percepción y la iniciativa se pausan con el bot de Discord conectado. Evita mostrar notificaciones al compartir pantalla.
- **Ánimo.** Reconoce señales de preocupación, alivio, humor, corrección y límites. Las reglas son aproximadas. Pregunta cómo ha cambiado su personalidad para contextualizar la evolución. Es una simulación de comportamiento.
- **Visión local.** Activa el permiso del monitor principal y guarda. Para mirar al iniciar, activa también la comprobación periódica. La app intenta observar tras 12 segundos y, mientras hay actividad, vuelve a comprobar cambios cada 90 segundos como mínimo. Envía la imagen entera al modelo local. No escribe las capturas en el diario. La descripción temporal puede influir en respuestas que queden en el historial. Cuidado con información confidencial. El botón Pausar o reanudar y Ctrl+Mayús+F9 (si Windows permite registrar el atajo) detienen la observación y la iniciativa hasta reanudar o reiniciar. Desmarca y guarda para desactivar permanentemente.
- **Puntero experimental en Windows.** Escribe el elemento que buscas y pulsa Señalar. Cambia a la ventana de destino en cuatro segundos. Verifica el punto antes de confirmar mediante teclado, sin mover el cursor. Cancela si dudas. Se intenta un solo clic y se cancela si cambia la pantalla o el puntero. No uses esta prueba en operaciones sensibles. Los controles avanzados abren los ajustes MCP heredados y requieren permisos aparte. La observación ambiental no ejecuta acciones.
- **Voz de escritorio.** Prueba Kokoro con Dora, 100 %. Alterna con Piper si buscas menor carga. La lectura intenta comenzar con la primera frase completa del flujo de texto. La primera carga puede tardar y la latencia depende del equipo. Evita habilitar simultáneamente la voz nativa y esta lectura.


## Validación de 0.6

- `adapt.mjs` reconstruye rutinas, preferencias y temas del diario en memoria a partir de eventos SQLite retenidos. No modifica el esquema. La retención por número de mensajes puede acortar las ventanas temporales. Se agrupa por palabras, sin equivalencia semántica garantizada.
- El ánimo se amortigua con saturación suave. El alivio atenúa señales negativas anteriores. La expresión del avatar usa señales textuales del turno y los movimientos existentes. No hay sincronización labial adicional.
- El control de Windows invoca PowerShell sin consola, recibe el nombre como dato y solicita autorización por operación. Probar cancelar, nombres duplicados, cambio de ventana, control deshabilitado y selección ya activa en Windows. No reintentar automáticamente si el resultado es incierto.
- Ejecutar `node --test tests/*.test.mjs` con Node 24. La compilación Electron en Linux no valida el instalador Windows. Medir en el PC de destino RAM, VRAM y tiempo hasta el primer audio con el mismo mensaje tras arranque y en caliente. Comprobar que la lectura anterior se corta y que retirar consentimiento en Discord interrumpe la recepción.

## 0.7 · Identidad, memoria y conversación

- El módulo `life.mjs` reconstruye el estado desde los eventos retenidos. Usa reglas en español, intensidad al registrar el turno, decaimiento por tiempo real, reparación y señales sociales de días diferentes. Las modificaciones de rasgos se acotan a 20 puntos de la base. La semivida del malestar va de 3 a 58 horas. El ritmo diario afecta la energía. La capa de personalidad orienta las respuestas y no reentrena los pesos. La autodescripción y las emociones son simulaciones.
- El diario elige un momento representativo por día. La memoria semanal requiere tres fechas del mismo día de semana en seis semanas. El olvido usa caducidad, menor peso y retención por número de mensajes. Las referencias de días y proyectos no son pruebas de que una actividad se haya realizado. Los proyectos creativos se forman por palabras y afinidad, con etapas de descubrimiento, contraste y creación. Requieren nuevos turnos para avanzar. Las propuestas pendientes de seguimiento son heurísticas. Aylin no realiza tareas externas por cuenta propia.
- La tabla `projects` enlaza ideas con el evento que las originó. El borrado de ese evento elimina su idea y su progreso. Las ideas derivadas de otras conversaciones pueden mencionar el mismo tema. Una nota privada se puede recuperar en el chat personal. No se envía al bot. Las intervenciones usan una consulta de Ollama bajo demanda. No hay un proceso de pensamiento continuo.
- La capa de imagen compara miniaturas para omitir cambios pequeños durante comprobaciones periódicas. Se vuelve a evaluar tras diez minutos de observación y al solicitar una captura manual. El puntero mantiene comparación exacta independiente. Windows UI Automation exige aprobación por operación. Probar el cambio de foco, cancelación, casillas repetidas y botones que abran cuadros de diálogo.
- Discord mantiene historial temporal de tres intercambios por participante. Las notas públicas voluntarias se separan por hash del bot, canal y usuario. Los nombres de los participantes no se almacenan en esa tabla. No hay cifrado adicional de los textos. La cola de reconocimiento tiene límites y puede descartar intervenciones durante sobrecarga. Una interrupción directa invalida la generación previa. No se garantiza dúplex completo.
- Para verificar, ejecutar `node --test tests/*.test.mjs` con Node 24. La prueba de sesión sustituye el transporte y el audio. Validar en Windows con auriculares, comprobando el corte de la lectura, el cambio del gesto y el retorno a reposo. Medir RAM, VRAM, tiempo de primera frase y carga durante las pausas. Repetir con una llamada real entre participantes informados. Evitar porcentajes de madurez sin un conjunto estable de pruebas de aceptación.

## 0.8 · Taller, aprendizaje y turnos

- `workshop.mjs` propone retos originales dentro de seis familias creativas. El modelo genera el contenido. La selección se apoya en los rasgos, la fecha y los temas recientes. El taller no recibe la conversación, imágenes ni datos de Discord. La tabla `workshop` conserva hasta 36 etapas generadas. El panel muestra las seis últimas. Se valida la etapa y la referencia anterior antes de guardar. La similitud léxica filtra repeticiones. El taller puede reiniciarse desde su panel. El borrado global también lo vacía. El historial de chat sigue siendo independiente.
- La tarea de fondo respeta los filtros de presencia. Puede progresar sin nuevos mensajes. Máximo seis etapas automáticas en 24 horas, con una espera mínima de 15 minutos o el intervalo elegido si es mayor. Las etapas manuales cuentan para ese límite pero pueden solicitarse en cualquier momento si la aplicación está disponible. Una etapa requiere una sola consulta al mismo Ollama. Los temas del taller y las reflexiones basadas en recuerdos comparten el intervalo.
- Las señales de estilo de los últimos 30 días se reconstruyen desde el historial local retenido. Requieren memoria, diario y hábitos. El motor distingue preferencias de longitud, preguntas, humor y criterio. Las correcciones y las conexiones por tema influyen en el contexto. Son reglas lingüísticas en español, no una verificación factual ni un entrenamiento. Las notas generadas y la autodescripción son simuladas.
- La lectura divide frases sin cortar decimales o abreviaturas comunes. El proceso de voz usa un hilo de reproducción separado y un único trabajador de inferencia. El reconocimiento puede atender audio mientras se reproduce una frase de escritorio. La síntesis y el reconocimiento aún se turnan en CPU. No hay dúplex completo ni cancelación acústica de eco garantizada.
- Discord conserva tres categorías locales explícitas por participante y canal. El seguimiento de 18 segundos solo se abre si un usuario con modo libre obtiene una pregunta mediante una intervención dirigida. Las respuestas espontáneas requieren una pausa. Si se permiten bromas, se intenta generar una réplica de hasta diez palabras con límite de espera de 2,2 segundos para la consulta. La síntesis de voz puede añadir demora.
- Validación local con Node 24 mediante `node --test tests/*.test.mjs` y Python 3.11 o superior mediante `python tests/voice_test.py`. La sesión de Discord sustituye el transporte, el decodificador, la inferencia y el audio. La prueba del trabajador de voz usa dispositivos y modelos simulados. La compilación Linux y la revisión de tipos se complementan con pruebas en Windows, auriculares, avatar y servidor real.

## 0.8.1 · Diagnóstico del chat y la lectura

- El informe distingue problemas de preparación en Windows de un rechazo posterior de Ollama. El instalador separa `hooks:dev` de la compilación, comprueba las tres salidas de los paquetes y usa el modo no interactivo al instalar. `-InstallDir`, `-DataHome` y `-NoShortcuts` permiten conservar una ubicación personalizada. La versión no incluye los scripts privados de preparación de cada equipo.
- El puente local construye una única instrucción de Aylin en lugar de acumular los textos de identidad heredados. En este chat se omiten las instrucciones heredadas del personaje y los suplementos del sistema. Mantiene pares recientes completos y el último turno. Los topes de 6300, 2600 y 600 bytes son presupuestos aproximados de material opcional. No son el número de tokens del modelo ni un límite de tamaño sobre el mensaje actual. No se recorta una imagen del último turno. Una llamada de herramienta en curso conserva su cadena. Un catálogo opcional de herramientas demasiado grande puede omitirse para que el chat tenga espacio. La compatibilidad de tarjetas y herramientas personalizadas debe comprobarse por separado.
- Solo el HTTP 400 por longitud de contexto dispara hasta dos reintentos. No se duplican eventos de memoria ni se reintenta una respuesta ya transmitida. El modo más reducido puede perder contexto o ejemplos. Otros errores conservan el detalle que entrega el servicio.
- El proceso principal separa frases de texto visibles en respuestas SSE o JSON. La reproducción deja de depender de los eventos de voz de la ventana del avatar. Una única cola por turno descarta fragmentos pendientes al interrumpir. Kokoro puede recurrir a Piper y este a System.Speech de Windows. La voz del sistema recibe texto codificado por entrada estándar. No se interpola texto de chat en comandos. Un estado de reproducción completada indica retorno del motor, no que el altavoz estuviera encendido.
- Pruebas de regresión en `tests/hotfix81.test.mjs` y `tests/desktop-voice.test.mjs`. Se simulan el servidor Ollama y el reproductor nativo. Para una prueba física hacen falta el equipo Windows, la instalación de Ollama con sus modelos reales y salida de sonido. Mantener también `python tests/voice_test.py`.
