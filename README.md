# Aylin — escritorio local

**Versión 1.8.0 · Windows 10/11 x64 · Español por defecto**

Aylin es una compañera digital personal basada en el escritorio de código abierto de AIRI, conservando su avatar, chat, voz, selector de modelo y ajustes. Esta edición no requiere una cuenta de AIRI, créditos Flux ni suscripción. La generación de texto se realiza mediante Ollama instalado en la misma computadora.

## Estilo conversacional adaptativo

Los cambios de esta rama unifican el estilo de Aylin en el chat del escritorio y en Discord (texto y voz). La intención es que se exprese de forma suave, delicada, amable y espontánea, sin sonar brusca, excesivamente informal ni como una respuesta genérica de asistente.

- **Adaptación al contexto:** ajusta el tono a la intención y situación. En conversaciones cotidianas puede ser casual y cercana; ante problemas, correcciones o tareas técnicas prioriza claridad, cuidado y precisión.
- **Variación natural:** las pautas orientan la generación, no son frases fijas. Se busca reformular de verdad, alternar estructuras y evitar repetir comienzos, muletillas, preguntas o cierres.
- **Conversación equilibrada:** no fuerza una pregunta al final de cada turno; puede expresar dudas o discrepar con tacto y responder brevemente cuando corresponde.
- **Estado emocional simulado:** el estado de ánimo interno se incorpora como contexto de estilo y se sincroniza con el proceso de Discord. Es una simulación de comportamiento, no una afirmación de sentimientos humanos reales.
- **Integración compartida:** el chat del escritorio y Discord texto/voz reciben las mismas pautas adaptativas. Discord mantiene una copia local del módulo de estilo para su proceso independiente; una prueba verifica que permanezca sincronizada con la versión del escritorio.
- **Control de repeticiones:** se consideran respuestas recientes y señales de similitud para solicitar reformulaciones. Esto reduce patrones repetitivos, pero no garantiza que cada respuesta sea única; el resultado también depende del modelo y del contexto.

**Implementación principal:** `desktop/apps/stage-tamagotchi/src/main/aylin/chat-style.mjs`, `mind.mjs` y `social.ts`; integración de Discord en `companion/chat-style.mjs`, `companion/discord-text.mjs` y `companion/bridge.mjs`. Las pruebas relacionadas están en `desktop/apps/stage-tamagotchi/src/main/aylin/chat-style.test.ts`, `tests/chat-style.test.mjs` y `tests/discord-style.test.mjs`.

**Validación:** se añadieron y ampliaron pruebas para variación, contexto serio, estado emocional simulado e integración de Discord. La documentación de estos cambios no implica que las pruebas hayan pasado: hay que ejecutar la suite y comprobar GitHub Actions para el commit más reciente, además de probar chat y Discord en el equipo de destino.

**Estado:** cambios propuestos en la rama `improve/aylin-natural-writing-style` y en el [PR #1](https://github.com/Jack253iF/Aylin-/pull/1); no fusionados en `main`.

## 1.8 · Personalidad, memoria contextual y OpenSky natural
### Refuerzo de naturalidad conversacional

Se reforzó el sistema de escritura para que la personalidad se note en la conversación real, no solo en adjetivos o muletillas. El chat local y Discord aplican ahora reglas más explícitas para:

- Responder de forma proporcional: saludos y comentarios sencillos suelen resolverse con una frase o dos, sin párrafos, ofrecimientos de ayuda ni preguntas de relleno.
- Mantener el registro suave, delicado, informal y espontáneo descrito en los ejemplos de conversación, usando minúsculas, alargamientos y expresiones coloquiales solo cuando encajan.
- No inventar parentescos, significados de apodos, apariencia, peinados, actividades, anécdotas ni experiencias compartidas.
- Aceptar una corrección sin dramatizar ni justificar en exceso, y continuar desde la interpretación correcta.
- Evitar que recuerdos, rasgos, estados de ánimo o ejemplos secundarios desplacen la intención del mensaje actual.

Los ejemplos orientan el ritmo y la voz; no son respuestas fijas. Se ampliaron las pruebas de estilo del escritorio y Discord para cubrir respuestas proporcionales y evitar suposiciones inventadas. La validación de ejecución y las pruebas manuales con modelos locales siguen siendo necesarias.


Esta versión reúne mejoras de conversación, memoria y comprensión de peticiones para el escritorio.


### Estilo conversacional adaptativo en chat y Discord

La versión incorpora una guía de escritura compartida para el chat del escritorio y Discord (mensajes de texto y respuestas de voz). Aylin adapta su forma de expresarse al contexto en lugar de repetir ejemplos como frases prefabricadas.

- **Voz natural:** tono suave, delicado, amable y espontáneo en conversaciones cotidianas, evitando respuestas bruscas, demasiado varoniles, genéricas o excesivamente informales.
- **Adaptación contextual:** en conversaciones casuales puede expresarse con soltura; ante problemas, correcciones o tareas técnicas prioriza claridad, cuidado y precisión.
- **Menos repeticiones:** varía comienzos, estructuras, muletillas, preguntas y cierres. Considera respuestas recientes para solicitar reformulaciones cuando detecta formulaciones demasiado parecidas.
- **Conversación equilibrada:** no fuerza una pregunta al final de cada mensaje y puede expresar dudas o discrepar con tacto.
- **Estado emocional simulado:** el estado de ánimo de Aylin se incorpora como contexto para ajustar el tono y se sincroniza con el proceso de Discord. Es una simulación de comportamiento, no una afirmación de sentimientos humanos reales.
- **Integración:** el chat local, Discord por texto y Discord por voz utilizan las mismas pautas. Discord incluye una copia local del módulo de estilo para funcionar de forma independiente; las pruebas comprueban que se mantenga sincronizada con la versión del escritorio.

La detección de similitud ayuda a reducir respuestas repetitivas, pero no garantiza que cada respuesta sea única: el resultado también depende del modelo y del contexto. Se añadieron pruebas para la variación, el tono serio, el estado emocional simulado y la integración de Discord. **La ejecución de las pruebas y la validación manual en el equipo de destino siguen siendo necesarias; esta documentación no afirma que hayan pasado.**


- **Personalidad:** Se corrigio timidez moderada, trato amable y menos orgullo, sarcasmo y picardía. Se abre de forma gradual sin fingir sufrimiento ni exigir atención.
- **Conversación:** se reducen las muletillas, el slang forzado, las preguntas automáticas y el uso repetitivo de emojis. El registro casual se adapta al contexto y deja paso a respuestas precisas en tareas técnicas.
- **Memoria:** la recuperación local pondera coincidencias de frase, temas, relevancia y antigüedad. Los recuerdos siguen almacenados en SQLite y se limitan por la retención configurada. La búsqueda es léxica y contextual, no un sistema de embeddings ni una promesa de recuerdo perfecto.
- **OpenSky:** se amplía el reconocimiento de peticiones naturales como «mira qué está pasando aquí», «organiza estos archivos» y «abre Chrome y busca documentación». Se conservan las rutas rápidas existentes y la separación entre conversación y órdenes de escritorio.
- **Percepción:** si activas **Percepción** e **Inicio automático**, Aylin actualiza la escena local como máximo cada 60 segundos mientras usas el equipo. El contexto textual de la escena dura hasta cinco minutos. No se guarda una captura en el diario. La función permanece desactivada de forma predeterminada.
- **Privacidad y control:** el interruptor **PC activo** y el botón de parada siguen siendo obligatorios. Las acciones rutinarias de lectura, observación y cambio de ventana reducen confirmaciones repetidas. Borrar, mover, escribir, enviar, instalar, descargar y otras acciones sensibles conservan confirmación.
- **Pruebas:** se añaden pruebas para el reconocimiento de intenciones y la recuperación contextual.

La edad de Aylin es un dato del personaje, no una afirmación de emociones humanas. Su relación conversacional se mantiene amistosa y no romántica.

### Actualización y comprobación

Cierra Aylin desde la bandeja y actualiza el repositorio. Ejecuta el instalador habitual con la misma carpeta de destino para conservar la memoria y los entornos existentes. Comprueba el resultado con `npm test` usando Node 24. La automatización real de Windows, la percepción continua y el comportamiento de modelos locales requieren pruebas en el equipo de destino.

## 1.7 · Estilo de conversación y memoria emocional

Esta versión incorpora los cambios de personalidad y recuperación de recuerdos introducidos con Grok.

- El chat informal usa frases más breves, minúsculas y expresiones variadas cuando el contexto lo permite.
- La voz interior y las muestras de escritura ofrecen un estilo más cálido y casual. Se mantienen los ajustes personalizados.
- La recuperación de recuerdos pondera el tono y los cambios de ánimo entre los eventos que ya coinciden con la consulta. Los eventos sin relación siguen excluidos.

### Correcciones de compatibilidad

- La edad predeterminada del personaje es 24 años y la configuración admite edades desde los 18 años.
- El texto de instrucciones incluye la edad configurada y conserva el criterio propio del personaje.
- Se sustituyó el saludo íntimo del ejemplo predeterminado por un saludo neutral.

### Actualización y comprobación

Cierra Aylin desde la bandeja, actualiza el repositorio y ejecuta el instalador habitual con la misma carpeta de destino. Conserva la memoria y los entornos existentes. Si Qwen-TTS ya está instalado, no hace falta repetir su instalación opcional.

Ejecuta `npm test` con Node 24 para comprobar las pruebas automatizadas. La voz, la GPU y las integraciones externas requieren comprobación en el equipo de destino.

## 1.6 · OpenSky Desktop y participación social

Actualiza Aylin con el instalador habitual. La actualización del controlador de botones de 1.5 por sí sola no instala el escritorio completo.

### OpenSky con tu modelo de Ollama

1. En **Módulos → Modelo**, elige un modelo local. Para tareas visuales usa uno con capacidad de visión, por ejemplo Qwen3-VL 8B. Prueba primero que responda en el chat. En automático se usa el último modelo activo disponible o la selección local de Aylin. No se descarga otro modelo.
2. En **Módulos → Control del PC**, pulsa **Instalar o restaurar OpenSky Desktop**. Se descarga [OpenSky 0.9.20](https://github.com/saadkamal/opensky/tree/092e73f1ffbb65c25d993932897c1a9cabb53350) de Saad Kamal y colaboradores, conservando la licencia MIT. Requiere Windows x64, tar de Windows, Node 24 con npm, .NET Framework, espacio para Electron y acceso a GitHub y npm. El progreso se muestra en el módulo. No cierres la aplicación durante la instalación. Instalar ejecuta código externo localmente. La actualización manual propone una revisión posterior que puede no estar probada. Si no funciona, restaura la versión inicial.
3. Comprueba el estado **Instalado**, selecciona OpenSky y activa **PC activo**. En el chat local prueba `/pc abre la Calculadora`. Luego prueba `/pc abre el Bloc de notas y escribe Hola desde Aylin` con un documento vacío. Para voz, empieza por «OpenSky» o «usa la computadora y…». Las tareas se autorizan antes de empezar. Muestra el destino durante la cuenta de cuatro segundos. La aplicación original puede requerir que confirmes pasos adicionales en su barra.
4. La aplicación se inicia por tarea en un proceso Electron con un perfil propio. El adaptador conecta la entrada de comandos de OpenSky, conserva sus validaciones y dirige la inferencia al modelo local de Aylin. Puede capturar la pantalla, cambiar de ventana, escribir o pulsar controles con tus permisos. No expongas datos sensibles ni dejes tareas importantes sin supervisión. La red de las aplicaciones que abras sigue operativa. Los mensajes de Discord no tienen acceso al escritorio.
5. OpenSky decide los pasos según su motor y las capacidades del modelo. La ejecución termina al recibir resultado, al revocar el permiso o tras unos 170 segundos. No hay garantía de éxito. Comprueba el resultado antes de repetir una acción. **Detener** o **Ctrl + Mayús + F9** cancelan el control pendiente, sin deshacer lo ya realizado. Algunas aplicaciones elevadas o protegidas no permiten automatización.
6. Se conservan las rutas rápidas para pestañas y botones por nombre. Para pedir una tarea al motor completo, usa el prefijo `/pc` o el campo **Ejecutar objetivo con OpenSky**. La voz sigue a cargo de Aylin. No se abre una segunda sesión de escucha de forma automática.

### Discord por texto

Los privados y las menciones funcionan como en 1.5. Para participar sin mención en un canal de servidor:

1. En [Discord Developer Portal](https://discord.com/developers/applications), abre la aplicación del bot y activa **Bot → Privileged Gateway Intents → Message Content Intent**. Si Discord requiere aprobación, solicítala o conserva el modo de menciones.
2. En **Módulos → Discord**, activa **Participación espontánea**, guarda, desconecta y conecta el bot. Elige el canal de texto y pulsa **Activar en este canal**. La elección dura la sesión. El bot necesita ver y enviar mensajes allí.
3. Cada amigo escribe **@Aylin participar**. En el canal elegido Aylin puede responder sin mención a esos participantes. Evalúa preguntas, bromas y conversación grupal, puede decidir quedarse callada y espera al menos 90 segundos entre intentos espontáneos. No envía mensajes de fondo sin actividad. **@Aylin silencio** cancela la intervención y retira el permiso de esa persona. El botón de detener participación vacía el contexto grupal.
4. **@Aylin personalizar** activa por persona y canal el recuerdo local de ritmo, familiaridad y tono. Aprende con frases como «sin bromas», «puedes bromear» y «habla normal». Con **@Aylin recuerda broma: campeón del sofá** guarda una expresión explícita. También admite **preferencia** y **plan**. En privado omite la mención. No incluyas información confidencial. Los datos agregados y notas caducan tras 30 días de inactividad o desde la última actualización de la nota. **@Aylin olvida** borra el perfil, notas y contexto de esa persona en ese canal. El historial de Discord permanece.
5. Si una respuesta reproduce una anterior, el chat de Discord intenta reformular una vez y puede omitir la respuesta. El chat local en streaming también comprueba repeticiones de respuestas recientes en conversaciones sencillas. Los filtros pueden descartar respuestas legítimas. Pide expresamente «repite» si lo necesitas.

Las pruebas automatizadas usan transportes, audio y procesos simulados. Comprueba las operaciones reales en el equipo de destino antes de confiar tareas a OpenSky.

## 1.5 · Discord por texto y control del navegador

Actualiza el escritorio y los archivos de companion con el mismo instalador. Reinicia la aplicación y vuelve a conectar el bot.

### Probar Discord sin entrar en llamadas

1. Abre **Módulos → Modelo** y comprueba el modelo local en una conversación. Abre **Módulos → Discord** y conecta el bot. Si ya lo invitaste al servidor, no es necesario repetir la invitación.
2. Tu amigo y el bot deben poder coincidir en un servidor. Desde la lista de miembros, selecciona a Aylin y abre **Mensaje**. En privado basta escribir «hola». En un canal de texto menciona al bot seleccionándolo de la lista, por ejemplo «@Aylin hola». Concede Ver canal y Enviar mensajes. No se necesita iniciar una llamada ni activar lectura general de mensajes.
3. Si Discord rechaza el envío antes de que aparezca, comprueba el servidor común, permisos de mensajes directos de ese servidor y bloqueos. Si el mensaje se entrega pero no hay respuesta, pulsa **Actualizar canales y estado**, verifica Ollama, el modelo y la conexión. El PC debe estar encendido y Aylin conectada.
4. El contexto de texto se separa por usuario y canal. Se conservan en RAM hasta cuatro intercambios y caduca su uso después de 30 minutos. Escribe «olvida» o «@Aylin olvida» en ese canal para limpiarlo. Desconectar elimina el contexto. Los mensajes publicados permanecen en Discord. Quienes puedan contactar al bot podrán usar su chat local. Ningún mensaje de Discord ejecuta acciones del PC.
5. Las órdenes de llamada siguen dentro de **Llamadas y permisos de voz**. Las notas públicas del chat de llamada son independientes. El bot responde por texto a mensajes privados y menciones. No interviene por iniciativa propia en todos los canales.

### Probar el control del PC

- En **Módulos → Control del PC**, pulsa **Instalar o restaurar OpenSky**. Comprueba que esté seleccionado y activa el permiso **PC activo**. La instalación del componente no abre una segunda aplicación. En la prueba rápida, cambia al navegador durante los cuatro segundos de espera.
- En el chat local, prueba «abre una pestaña nueva». Cuando el botón de la ventana activa sea accesible, OpenSky puede pulsarlo con permiso. Si no está disponible o pides varias, se propone abrir el navegador desde Windows. Para elegirlo prueba «abre dos pestañas en Chrome», «abre Firefox» o «abre tres pestañas en Edge». Se admiten entre una y cinco. Sin número, el plural pide dos. Windows busca instalaciones habituales, por orden Chrome, Edge y Firefox. El navegador decide si agrupa las pestañas en otra ventana.
- Para otros objetivos prueba «usa la computadora y borra el último dígito» con la Calculadora visible. Ollama selecciona un botón. Para varios pasos conocidos usa nombres exactos separados por →. Se verifican y confirman uno a uno. El componente de OpenSky instalado aquí es el de accesibilidad de Windows. No ejecuta instrucciones arbitrarias ni controla cualquier aplicación.
- Discord en modo solo texto permite órdenes locales de botones. La captura de pantalla y las acciones visuales siguen bloqueadas con el bot conectado. Sal de la llamada y cancela las entradas automáticas para habilitar el control de botones.

## 1.4 · Autonomía, investigación y permisos

Actualiza con el mismo instalador. Puedes probar la planificación local sin contratar servicios ni conectar cuentas.

### Primera prueba sin publicar

1. Elige un modelo instalado en **Módulos → Modelo**. En **Autonomía**, escribe dos o tres temas públicos atemporales separados por punto y coma. Por ejemplo, Fotografía nocturna; Aprender música; Dibujo con lápices.
2. Deja **Solo borradores locales** y la investigación web apagada. Guarda los cambios y pulsa **Probar ahora**. Comprueba el tema elegido y la redacción. Esta prueba nunca publica. Archiva el borrador antes de iniciar otro ciclo.
3. Activa la iniciativa de segundo plano y guarda. Aylin evalúa el objetivo al cabo de uno o dos minutos y después según el intervalo elegido. Puede decidir esperar. Un borrador pendiente o un envío sin verificar detiene el ciclo. Revisa también el horario de silencio y la autonomía general en Mente y Taller.
4. Funciona en el proceso principal mientras Aylin siga ejecutándose. Puedes minimizarla y cerrar el navegador. El trabajo con APIs puede continuar con la pantalla bloqueada. Las acciones de escritorio requieren una sesión desbloqueada. Con Aylin cerrada, Windows suspendido o el PC apagado no hay ejecución. Al volver, se evalúa el próximo ciclo pendiente sin acumular publicaciones. Se necesita internet para Brave y X. El modo de borradores sin búsqueda usa solo Ollama.
5. Comprueba **Detener** en el chat. Debe bloquear el PC, cancelar las tareas actuales y dejar las publicaciones en modo borrador. No puede retirar solicitudes ya recibidas por X, borrar publicaciones ni revocar la cuenta. Para reanudar, configura de nuevo los permisos. **Ctrl + Mayús + F9** también pausa Visión e iniciativa si Windows permite registrar el atajo. Despausa desde Visión.

### Control de la computadora

El botón **PC bloqueado / PC activo** del chat normal, flotante y del módulo Control del PC funciona independientemente de la publicación en X. El permiso empieza apagado y se guarda. Al revocarlo se cancela el control pendiente. La observación de pantalla tiene un permiso propio en Visión.

Con OpenSky instalado y elegido, activa el PC y abre la Calculadora. Di «en esta ventana, borra el último dígito» o escribe `/pc borra el último dígito`. Muestra la ventana en cuatro segundos y permite la lectura de controles. Ollama selecciona un índice de una lista de hasta 50 botones. OpenSky verifica la identidad del botón y de la ventana antes de pulsarlo con tu autorización. Si no hay un candidato claro, usa la orden por nombre exacto. No hay ejecución de código del modelo ni navegación libre en segundo plano.

### Búsqueda web

En **Módulos → Búsqueda web**, guarda una clave de [Brave Search API](https://api-dashboard.search.brave.com/). Haz una consulta sin información personal. Se comparan fragmentos de dos o tres sitios distintos, no artículos completos. Confirma los datos abriendo las fuentes. La búsqueda manual no se guarda en el diario. El panel original de AIRI continúa accesible con su restricción de red.

En Autonomía, la investigación es opcional. Brave recibe el tema elegido de la lista autorizada. Ollama recibe los fragmentos y redacta en local. Los borradores con fuentes siempre requieren revisión. El registro de actividad conserva localmente hasta 40 propuestas con sus fuentes, incluido lo archivado, aparte del diario. La planificación usa temas y propuestas previas, sin enviar el historial privado de conversación ni las capturas a estas APIs.

### Conectar X de forma opcional

1. En el [portal de desarrolladores](https://developer.x.com/) configura una aplicación pública de escritorio o nativa, OAuth 2.0 con lectura y escritura. Registra exactamente `http://127.0.0.1:8766/callback` como URL de retorno. Necesitas acceso a lectura de cuenta, creación y consulta de posts. X y Brave pueden cobrar por el uso.
2. En **Autonomía → Cuenta de X** pega solo el Client ID público y pulsa Conectar. Autoriza en el navegador. Aylin usa PKCE y solicita tweet.read, tweet.write, users.read y offline.access. Verifica el nombre de la cuenta. Los tokens renovables y la clave de búsqueda se cifran mediante Electron safeStorage en Windows. Retirar la cuenta elimina los tokens locales. Para revocar también el permiso externo, hazlo desde X.
3. Empieza en **Pedir autorización**. Solo pulsa Publicar si deseas un envío real. **Automático** admite reflexiones originales sin búsqueda de los temas configurados. Este permiso da al modelo capacidad de publicar sin revisión individual. Los filtros de palabras y similitud pueden fallar. Evita temas privados, de riesgo o de actualidad. No configures tendencias. Respeta las [reglas de automatización de X](https://help.x.com/en/rules-and-policies/x-automation) y la identificación de cuentas automatizadas que corresponda.
4. El límite local es un intento de publicación en 24 horas. X se usa mediante su API oficial, sin automatizar su página. Aylin comprueba ID, autor y texto. Los éxitos se registran como recuerdo si el diario y la memoria están activos y los filtros lo permiten. Si el resultado es incierto, revisa la cuenta antes de archivar. Verificar no reenvía. Las publicaciones automáticas pendientes de revisión no se liberan por cambiar el permiso.
5. Si hay error de conexión comprueba el puerto local 8766, el tipo de aplicación, el retorno y los permisos. Ante un error de Ollama, revisa que el modelo seleccionado soporte respuestas JSON y que esté disponible localmente. La autonomía se aplaza durante el chat, el control del escritorio o la conexión a Discord.

## 1.3 · Control del PC e interrupciones

1. En **Módulos → Control del PC** pulsa **Instalar o restaurar OpenSky**. Acepta la revisión mostrada si confías en el origen. Aylin descarga el [componente de Windows](https://github.com/saadkamal/opensky/blob/84ee4f2b6bd3c631559d2ec45c95e89c88c0cf6a/app/controls/windows-helper.cs) y su licencia MIT, verifica ambos con SHA-256 y compila con .NET Framework de Windows. La primera instalación activa el motor. Puedes volver a Windows incluido desde el selector. No necesitas otra IA, una cuenta ni instalar el escritorio completo de OpenSky.
2. Abre la Calculadora. Pide «lista los controles», vuelve a la Calculadora en cuatro segundos y autoriza la lectura. Prueba «pulsa el botón» seguido del nombre exacto de un botón visible. Confirma solo si reconoces el destino. La ventana debe recuperar el foco. Cada orden admite un único botón accesible con InvokePattern. Si el nombre se repite, cambia el control o se interrumpe la lectura, se cancela. Comprueba el resultado antes de repetir una acción incierta. Los controles pueden contener datos privados.
3. **Haz clic en el botón** usa OpenSky cuando está seleccionado. **Señala** sigue usando el cursor de Windows y el modelo de visión. **Mira mi pantalla** requiere un modelo visual local. Las secuencias por nombre siguen disponibles con el motor Windows. No hay navegación autónoma de varias aplicaciones.
4. **Buscar actualización en GitHub** consulta la rama pública main de OpenSky a petición tuya. Compara el componente, verifica los archivos contra GitHub y comprueba indicadores básicos de protocolo y licencia. Una revisión nueva es código externo que se ejecutará con tus permisos. Estos controles no equivalen a una auditoría. Puedes cancelar o restaurar la revisión inicial. El cambio de versión ocurre después de compilar. Sin conexión puedes seguir usando el controlador instalado. La instalación y la actualización usan api.github.com y raw.githubusercontent.com, sin enviar capturas, conversaciones ni claves.
5. En **Módulos → Oído**, la opción **Interrumpir hablando** está activa por defecto. Usa el micrófono del avatar. Mientras te responde, empieza otra frase, por ejemplo «espera, me refería al otro». La detección requiere unos 256 ms de señal sostenida por encima del umbral reforzado. Conserva esos bloques de audio y corta la respuesta anterior. No equivale a conversación simultánea de audio nativo. Prueba con auriculares si el eco la interrumpe. Si cortas a Qwen durante la síntesis, puede tardar en volver a cargar.

## 1.2 · Visión y controles desde el avatar

Usa el **micrófono del avatar** o el chat escrito. El módulo Oído permite escoger la entrada y probar Whisper. Se retiró el botón adicional Hablar. El menú de micrófono abre Oído. En una consulta sobre la pantalla, Aylin espera cuatro segundos para que muestres la ventana en el monitor principal.

| Petición directa | Qué hace |
|---|---|
| «Aylin, ¿qué ves en mi pantalla?» | Consulta una captura actual con el modelo activo de Ollama. |
| «Mira mi pantalla y explica el mensaje de error» | Envía la pregunta junto a la imagen. |
| «Lista los controles» | Solicita permiso para enumerar nombres únicos de controles nativos de la ventana activa. Con voz puede leer los cinco primeros. |
| «Pulsa el botón Guardar» | Busca por nombre accesible exacto en Windows. Comprueba la ventana y pide autorización. |
| «Señala el botón Guardar» | Usa el modelo visual para mover el cursor. El clic es opcional y se cancela por defecto. |

Son peticiones concretas, no navegación autónoma. Un modelo visual no recibe la pantalla en cada mensaje. Si el permiso permanente está apagado, puedes permitir una consulta puntual sin activar la observación de fondo. Selecciona un modelo que admita imágenes y oculta datos privados. La captura no se añade al diario. El texto de respuesta puede quedar en el historial del chat. La pausa de privacidad, Discord y el bloqueo de pantalla impiden estas operaciones. Para reanudar usa **Visión → Pausar o reanudar**.

Prueba con la Calculadora de Windows. Di «Lista los controles», cambia a la calculadora y autoriza la consulta. Elige un nombre de la lista y di «Pulsa el botón» seguido del nombre. Verifica el programa y el objetivo antes de aceptar. En la vía visual comprueba dónde está el puntero y usa el teclado para confirmar sin moverlo. Un cambio en torno al objetivo, cambios grandes en pantalla o un movimiento del cursor pueden cancelar la acción. Algunas ventanas elevadas y aplicaciones sin controles accesibles no son compatibles.

Se vuelve a mostrar **Búsqueda web**, con la configuración original de AIRI. El bloqueo de red externa del panel original continúa activo. Esta versión no habilita navegación autónoma ni comparte capturas con buscadores.

## 1.1 · Módulos locales

Para actualizar, cierra Aylin desde la bandeja y usa [el mismo instalador](#instalar-o-actualizar). Conserva tus parámetros de ubicación. Haz una copia del código personalizado y la base de datos antes de actualizar. El instalador guarda una copia de los archivos de companion que va a reemplazar y que difieren de esta versión en una carpeta respaldo con fecha. No combina cambios de otras versiones. Si ya tienes Qwen-TTS operativo, no necesitas repetir el parámetro opcional para instalar sus dependencias.

| Ajustes → Módulos | Qué encontrarás |
|---|---|
| Modelo | Modelos locales de Ollama, tamaño en disco, memoria de GPU y contexto |
| Oído | Micrófono, umbral de detección, transcripción y conversación local en español |
| Voz | Piper, Kokoro, Windows o Qwen3-TTS con una referencia autorizada |
| Visión | Permiso de captura y preguntas al modelo elegido |
| Mente | Identidad, personalidad, emociones, expresiones y autocrítica |
| Memoria | Diario, recuerdos, hábitos, análisis y retención |
| Iniciativa y taller | Ideas, proyectos, intervalos y horario de silencio |
| Control del PC | Controles de Windows, señalamiento y acciones con confirmación |
| Discord | Bot opcional. Este módulo requiere conexión externa |

### Primera conversación

1. Abre **Modelo → Detectar de nuevo**. Selecciona un modelo y pulsa **Usar este modelo**. La lista consulta Ollama en 127.0.0.1:11434. Se filtran entradas remotas, embeddings y modelos de clasificación conocidos. Un modelo local personalizado debe admitir chat. Si faltan modelos, compara con `ollama list` en el mismo perfil y comprueba que ambos usen el mismo servidor.
2. En **Voz**, elige un motor y pulsa **Guardar voz y escuchar**. Piper ofrece una referencia ligera. Para la muestra opcional consulta [Qwen-TTS](#voz-opcional-con-una-muestra). El proceso de Qwen conserva la referencia durante tres minutos sin uso. Al cambiar de modelo pesado, espera a que libere la GPU si falta memoria.
3. Abre **Oído → Preparar modelo y voz**. Esta precarga opcional solicita a Ollama 4096 tokens de contexto y diez minutos de permanencia, prepara Whisper y, si está seleccionado, Qwen-TTS. Después pulsa **Iniciar conversación**. También puedes usar el micrófono del avatar. Comprueba que el medidor se mueve. Si usas auriculares Bluetooth, selecciona la entrada correcta. Windows debe permitir el micrófono a aplicaciones de escritorio.
4. Habla, deja medio segundo de silencio y espera la respuesta. Cada intervención admite unos 28 segundos. Si desactivas las interrupciones se ignora la entrada durante la respuesta. Pulsa **Detener** para cortar. Al ocultar la página o cerrar el módulo se detiene la captura. El modo hablado lee sus respuestas aunque esté deshabilitada la lectura del chat escrito. Usa un hilo separado de cuatro intercambios recientes que se limpia al detener la sesión. El diario mantiene los turnos que superan sus filtros si está activado. El micrófono privado requiere desconectar el bot.

### GPU y visión

En **Modelo** pulsa **Actualizar GPU y contexto** con el modelo cargado. Ollama informa del tamaño cargado y la parte asignada a VRAM. La lectura no mide utilización instantánea ni incluye el avatar o la voz. Si ves CPU, contrasta con `ollama ps` y `nvidia-smi`. Comprueba el controlador NVIDIA y la VRAM libre. Prueba con Piper y un modelo más pequeño. Si Aylin arranca su propio Ollama configura una petición simultánea, un modelo residente y caché q8_0 por defecto. Si ya hay servidor, conserva su configuración. Whisper usa CPU int8 con tres hilos. Qwen-TTS opcional necesita CUDA. La velocidad real depende del modelo y del equipo.

Para capturas usa un modelo cuyo panel indique **Admite imágenes**. Visión envía la imagen al modelo activo sin cargar otro modelo visual. Guarda el permiso antes de pulsar **Mirar en 4 segundos**. Si el servidor no informa de capacidades, la compatibilidad se confirma al intentar la petición.

### Qué cambia al actualizar

Al crear o migrar un perfil se activan una vez autonomía, autocrítica reversible, taller, ideas privadas y trabajo en ausencia. Puedes desactivarlos y guardar. Se mantienen tus permisos de pantalla y ajustes de iniciativa pública. El micrófono requiere pulsar el botón. Las notas históricas siguientes pueden mencionar rutas o valores predeterminados anteriores.

## Instalar o actualizar

**Si ya instalaste la edición anterior:** cierra AIRI/Aylin y sus antiguas ventanas de PowerShell o CMD (incluido el servidor de memoria del puerto 8765). Descarga o actualiza este repositorio. No borres la carpeta `%USERPROFILE%\.aylin`: contiene la memoria de la edición anterior.

1. Ten instalado [Python 3.11 x64](https://www.python.org/downloads/windows/) con el lanzador py, [Node.js 24 LTS](https://nodejs.org/), pnpm 11.24.0 y [Ollama](https://ollama.com/download/windows). Si falta pnpm, ejecuta una vez `npm install -g pnpm@11.24.0`.
2. Instala un modelo de Ollama si no tienes ninguno. Para una RTX 3060 de 12 GB y 16 GB de RAM, empieza con un modelo de 4B–8B cuantizado a 4 bits; el tamaño y uso de VRAM varían por arquitectura/contexto. Ejemplo: `ollama pull qwen3:4b`. No necesitas descargar otro si ya tienes uno local compatible.
3. Abre PowerShell en la raíz del repositorio y ejecuta **una sola vez**:

   ```powershell
   powershell -NoProfile -ExecutionPolicy Bypass -File .\Instalar-Aylin.ps1
   ```

   La primera compilación necesita Internet para las dependencias y los recursos locales incluidos, espacio de disco y tiempo. El script no exige privilegios de administrador. El cambio de política se limita al proceso que lo ejecuta. Si Ollama estaba abierto al desactivar su nube, sal de Ollama desde su bandeja y vuelve a abrirlo desde Inicio (no hace falta reiniciar Windows).
4. Cierra PowerShell. Abre **Aylin** desde el escritorio o Inicio, o ejecuta `%LOCALAPPDATA%\Programs\Aylin\Aylin.exe`. Si Ollama ya está abierto, Aylin lo reutiliza. Si no, intenta arrancar Ollama en segundo plano sin CMD, limitado a esta PC; al salir detiene únicamente el proceso que ella inició.

No uses `npm start`, `pnpm dev` ni el antiguo panel. La aplicación empaquetada es una aplicación gráfica, no un servidor de desarrollo. Electron y Ollama tienen sus procesos normales de fondo; los ajustes y chat mantienen sus ventanas nativas cuando los abras.

**Para actualizar:** cierra Aylin, actualiza el repositorio y vuelve a ejecutar el mismo instalador. No vuelvas a instalar tus modelos.

### Primer inicio

Sigue [Primera conversación](#primera-conversación). No necesitas cuenta ni clave de API.

### Privacidad realista

| Componente | Política de esta edición |
|---|---|
| Cuenta, Flux, pagos | No se inicia el mecanismo de autenticación hospedada; no se ofrece compra. |
| Modelos de chat | Solo Ollama local en `127.0.0.1:11434`; catálogo de modelos instalados, rechazo de modelos cloud. |
| Memoria y estado | Una base SQLite en `%USERPROFILE%\.aylin\memoria.sqlite`, reutiliza la creada por la edición 0.2. |
| Puertos internos | El puente de memoria es parte del proceso principal, escucha solo en la propia PC (8765) y usa una clave efímera interna. El canal nativo también se limita a loopback. No se abre una web de configuración. |
| Red | Se bloquean solicitudes HTTP/HTTPS/WS/WSS externas del renderer y HTTP/HTTPS mediante fetch del proceso principal; se desactivan reportes, analítica hospedada, políticas remotas y actualizaciones automáticas. No es un cortafuegos de Windows. |
| Ollama | El instalador establece `disable_ollama_cloud: true` en `%USERPROFILE%\.ollama\server.json`, respetando otras propiedades; reinicia Ollama para aplicar. |
| Integraciones | Discord es opcional y se activa por sesión. Las demás APIs externas, marketplace, descargas externas en tiempo de ejecución y sincronización cloud no forman parte del modo local. Herramientas MCP externas iniciadas voluntariamente son procesos independientes: no las habilites si quieres aislamiento. |

El modo local no requiere Internet **para chat con un modelo ya descargado y los recursos instalados**. El instalador sí. No se promete aislamiento de todo el sistema operativo. Si se desea esa garantía, configura un cortafuegos saliente para los ejecutables después de comprobar que se permite el tráfico loopback.

### Rendimiento

- **Modo ligero (predeterminado):** una sola generación del modelo por turno; extracción local de temas/curiosidades, cambios de ánimo y rasgos mediante reglas ligeras, sin una segunda generación.
- **Análisis profundo (opcional):** permite una segunda inferencia de corta duración con el mismo modelo elegido en Ollama; puede competir por VRAM y aumentar la latencia.
- Sin precarga automática de inferencia ni ping de chat periódico para Ollama. Las comprobaciones de conectividad y catálogo sí se realizan.
- Configuración sugerida para 16 GB de RAM: no actives análisis profundo al principio; utiliza un modelo 4B–8B Q4, avatar Live2D y no cargues simultáneamente reconocimiento/TTS pesados si no los necesitas. El uso real depende de los modelos y controladores.
- El modelo generativo no es una conciencia real. La personalidad, memoria, hábitos, curiosidad y emociones son estados de software editables. No se afirma que sienta experiencias.

### Solución de problemas

- **No aparecen modelos**: espera unos segundos a que Ollama arranque; si no arranca, abre Ollama desde Inicio, ejecuta `ollama list` una vez para confirmar los modelos descargados y vuelve a comprobar la conexión en Aylin.
- **Puerto 8765 ocupado**: cierra la antigua versión y su servidor de memoria antes de iniciar Aylin; no se mata automáticamente ningún otro programa.
- **Faltan voces**: usa un proveedor local y archivos de modelo ya disponibles. Los modelos de voz que precisan una descarga externa no pueden descargarse mientras Aylin está en modo local.
- **Datos anteriores**: la memoria SQLite se conserva. El escritorio Aylin tiene una identidad propia de aplicación y sus ajustes nativos pueden empezar de cero. La carpeta de datos anterior no se borra. Exporta/importa personajes desde la interfaz nativa si lo necesitas.
- Eliminar recuerdos de Mente de Aylin no elimina el historial de chats nativo. Administra ese historial aparte desde Datos.
- La conexión opcional de Discord se ejecuta en un módulo aparte que requiere Internet. Sin conectar el bot puedes usar el chat y Piper sin Internet tras instalar los recursos.

## Organización

- `desktop/`: código fuente completo del escritorio y sus paquetes, basado en AIRI; se mantienen sus identificadores técnicos internos por compatibilidad y su licencia MIT.
- `desktop/apps/stage-tamagotchi/src/main/aylin/`: memoria cognitiva, almacenamiento y puente local.
- `desktop/apps/stage-tamagotchi/src/renderer/pages/settings/aylin.vue`: ajustes de personalidad dentro del escritorio.
- `Instalar-Aylin.ps1`: único instalador para Windows; compila y crea accesos directos.
- `tests/`: pruebas automáticas del núcleo de memoria y comunicación local.
- `docs/DESARROLLO.md`: estado técnico, limitaciones y siguientes pasos.
- `UPSTREAM`: versión de la base AIRI y trazabilidad de licencia.

Pruebas del núcleo: `npm test` con Node 24, sin descargar modelos.


## Historial de versiones

## 1.0 · Autocrítica y taller en tu ausencia

Las dos opciones nuevas están desactivadas de fábrica. Abre **Mente de Aylin**, marca las que quieras y pulsa **Guardar ajustes**. Para ver cambios pulsa **Actualizar**. No hace falta instalar otro modelo ni cambiar la carpeta de datos.

### Aprender de las conversaciones

Con memoria y diario, el panel revisa hasta ocho respuestas breves y recientes del último mes. Detecta tres inicios repetidos, tres ofertas de servicio, tres acuerdos automáticos o cuatro cierres con pregunta. Son indicios aproximados, no un juicio sobre la calidad de la conversación.

Activa **Chat informal** y **Probar ajustes de conversación reversibles** para permitir un ensayo a la vez. El sistema solo selecciona entre instrucciones fijas de estilo. No cambia código, permisos, datos del modelo ni los controles de la computadora. Las tareas y conversaciones delicadas detectadas no reciben el ensayo.

- Si te gustó el cambio, responde «así sí». Dos aprobaciones en turnos consecutivos a respuestas de prueba permiten adoptar la pauta. Se cuenta el registro siguiente dentro de 30 minutos. Una risa aislada no es un voto.
- Di «así no» o «prefiero como antes» inmediatamente después para revertirlo. También se retira si tras seis intentos faltan aprobaciones. El periodo de pausa es de siete días desde el último intento.
- Desmarca **Probar ajustes de conversación reversibles** y guarda para reiniciar la evaluación. No borra el diario. El aprendizaje se reconstruye a partir de la evidencia conservada durante un máximo de 30 días.

### Tener una sorpresa al volver

Activa memoria, diario, **Permitir proyectos creativos propios**, **Guardar ideas creativas en las pausas aunque no intervenga** y **Avanzar en privado tras cinco minutos de ausencia**. Guarda y deja Aylin abierta. Para mantener el resto de las intervenciones en privado, desactiva la iniciativa pública. No desactives el bloqueo de seguridad del PC.

El taller usa el modelo local para un boceto, un giro y un resultado. Mantiene una restricción creativa durante las tres etapas y la cambia en el siguiente proyecto. Respeta el horario de silencio, las pausas, Discord, el bloqueo y el límite de seis etapas automáticas en 24 horas. El intervalo entre etapas es al menos 15 minutos y puede ser mayor según tus ajustes. No hay aviso ni lectura en voz alta de las etapas generadas en ausencia. Los borradores se ven en el taller.

Para probarlo hoy, guarda y pulsa **Avanzar una etapa** tres veces, esperando cada respuesta. Si un resultado se descarta, repite esa etapa. En el chat pregunta «¿Qué hiciste mientras no estaba?» o «Sorpréndeme». Aylin recibe el último resultado terminado disponible. El modelo decide cómo presentarlo. **Borrar taller** elimina las piezas, no las conversaciones anteriores donde se comentaron.

### Filtros y alcance

La memoria de Aylin descarta turnos con indicadores de posibles secretos, correos, números largos, enlaces y peticiones como «no guardes esto». Algunos textos legítimos también pueden descartarse. Las piezas y reflexiones pasan controles adicionales de instrucciones sospechosas, manipulación, caracteres invisibles y repeticiones. Los filtros son heurísticos y no garantizan confidencialidad. No introduzcas secretos. El turno actual sigue llegando a Ollama para poder contestar. Estos controles no borran datos históricos ni sustituyen los controles del historial del chat. El ritmo, las pruebas y la autocrítica funcionan sin llamadas adicionales al modelo. El taller sí consume recursos al generar.

## 0.9.2 · Expresiones compartidas

Abre **Mente de Aylin → Expresiones de Aylin**. Mantén activados Memoria, Diario, Chat informal y Aprender expresiones. Para adaptar la extensión también se requiere Hábitos. El panel muestra hasta 24 expresiones, su origen y las reacciones detectadas. Solo se usa el diario privado del escritorio. El bot de Discord no recibe estas frases.

- En una conversación de broma sobre un tema repetido en días distintos, el modelo puede inventar un apodo para la situación. Si se ríen de algo ocasional, también se evalúan frases cortas de sus respuestas.
- La reacción del turno siguiente cuenta si llega dentro de 30 minutos y los registros son consecutivos. Una risa es una pista débil. Un «me encantó» o repetir la frase tiene más peso. Las señales se atenúan con el tiempo. Es una estimación y puede confundir una reacción irónica.
- Una frase con apoyo repetido en dos días distintos puede volverse propia. Las compartidas y propias se sugieren de una en una, tras dos días sin usarlas, cuando coincide el tema y el tono lo permite. El modelo decide si encajan. Pregunta «¿qué bromas internas tenemos?» para consultar las que reconoce.
- Para retirar una expresión, escribe «no repitas» seguido de la frase. Esto deja de recomendarla mientras se conserve el rechazo. No es un filtro literal de lo que el modelo puede generar. Para borrar los datos usa los controles del diario.
- Si en al menos tres días de los últimos 90 apruebas explícitamente cómo contestó, por ejemplo «así sí me gusta cómo respondes», se compara la longitud de las respuestas de hasta cinco días recientes. Una mayoría orienta el ritmo de la charla. Las preferencias explícitas de extensión tienen prioridad.
- La voz suaviza risas, emojis y vocales prolongadas sin cambiar el texto del chat. La pronunciación efectiva depende de la voz instalada.

El aprendizaje se recalcula a partir de los registros conservados. Desactivar la función suspende su uso y borrar las fuentes elimina su contribución. Horizonte máximo de 180 días sujeto al límite de registros (500 por defecto, entre 20 y 3000). A 20 registros diarios, 500 cubren unos 25 días. Aumentar el límite requiere más procesamiento y no recupera registros eliminados. No hay entrenamiento de pesos, ejecución de código generado ni un segundo modelo.

### Prueba opcional de cinco turnos en Ollama

Desde la raíz del proyecto con Node 24 y Ollama en marcha, ejecuta lo siguiente para probar el comportamiento sin tocar tu diario.

```powershell
node tests/comprobar-ollama.mjs qwen3-vl:8b --historia
```

La prueba usa SQLite en memoria y dos anécdotas ficticias. Muestra las respuestas y los tiempos del modelo. Revisa si reconoce el apodo de la impresora, cambia de tono al solicitar ayuda y deja de recomendar la expresión retirada. El resultado del modelo requiere evaluación humana. No reproduce audio.

## 0.9.1 · Chat informal

En Mente de Aylin puedes desmarcar **Chat informal** y guardar para desactivar las expresiones coloquiales y los ejemplos sin borrarlos. Con la opción activa, Aylin tiene en cuenta hasta tres respuestas recientes del chat para variar la longitud, las risas y los cierres con pregunta. Solo se revisan mensajes del turno enviado, sin otro modelo ni un nuevo registro. La detección de temas delicados y encargos formales usa patrones de texto que pueden fallar. Estas indicaciones orientan al modelo, sin garantizar una respuesta concreta.

Se renovaron los 80 ejemplos de charla. Al instalar se actualiza automáticamente el TXT original de 0.9.0 si coincide byte por byte. Si modificaste tu copia o cambiaste los saltos de línea, se conserva. Puedes copiar solo las líneas que empiezan por `charla|` desde el nuevo TXT. Las muestras personalizadas del panel se conservan. Discord usa instrucciones propias para conversación oral.

## 0.9 · Conversación, visión y voz de referencia

### Personalizar cómo habla

[Dialogos-Aylin.txt](Dialogos-Aylin.txt) contiene 2.130 intercambios sintéticos, incluidos patrones repetidos con diferentes temas. Puedes sustituirlos por tus propios ejemplos. Es un filtro de estilo por recuperación local, sin entrenamiento de pesos. Evita introducir datos privados en GitHub.

La primera instalación copia el TXT junto a Aylin.exe. **Edita esa copia** en UTF-8. Si modificas el repositorio después, copia el archivo manualmente al actualizar, ya que el instalador conserva el existente. Una línea por intercambio, máximo 220 caracteres contando separadores. El tema sirve para ordenar. Las palabras del usuario determinan la selección. Las líneas que empiezan con # se ignoran.

```text
charla|me salió|SÍÍ por fin
charla|no quiero consejos|ya, te escucho
```

Se comprueban cambios al conversar cada cinco segundos como máximo. Límite de lectura de 4 MB y 30.000 líneas. Se incluye como máximo una referencia por turno, además de tus muestras breves en ajustes. Los tonos delicados detectados omiten las muestras. El modelo puede apartarse del ejemplo. Para desactivar el banco, cambia el nombre del archivo. El catálogo local se reutiliza durante 15 segundos para modelos conocidos. Se limita la generación en saludos breves. No se aumenta el contexto de Ollama automáticamente.

### Preguntar por la pantalla

Elige qwen3-vl:8b en Mente de Aylin y envía un mensaje con ese modelo. Activa **Permitir análisis del monitor principal con Ollama local**, guarda y deja desactivada la observación al iniciar si solo quieres capturas manuales. Escribe una pregunta como «¿Qué significa el error de esta ventana?» y pulsa **Mirar en 4 segundos**. Cambia de ventana. Se procesa el monitor completo, así que oculta información privada. El resultado aparece en ajustes y se lee si está habilitada la voz y no hay bot conectado. La descripción dura tres minutos. Este botón no ejecuta acciones.

### Voz opcional con una muestra

1. Cierra Aylin. Usa Python 3.11 x64, una GPU NVIDIA compatible con CUDA 12.6, controlador actualizado y los requisitos generales del instalador. La descarga inicial requiere Internet y varios GB. Desde la raíz ejecuta el instalador habitual añadiendo el parámetro siguiente. Si ya usas parámetros de ubicación, consérvalos.

```powershell
.\Instalar-Aylin.ps1 -ConVozQwen
```

2. Junto al ejecutable abre la carpeta **companion**. Guarda allí **mi-voz.wav** con 3 a 15 segundos de una sola persona, sin música, eco ni ruido. Usa tu voz o una voz con permiso explícito. No subas la muestra al repositorio.
3. Opcionalmente guarda **mi-voz.txt** en UTF-8 con las palabras exactas del audio para usar el modo con transcripción. Al cambiar de audio actualiza o elimina el TXT. Sin texto se usa únicamente la identidad vocal.
4. En voz, desactiva la voz directa de Windows, marca **Qwen3-TTS** y **Leer respuestas en voz alta**. Pulsa **Guardar voz y escuchar**. Comprueba qué motor terminó la prueba. Si falla Qwen, se intenta Kokoro si está marcado, después Piper y Windows. Discord conserva su voz independiente de la muestra.
5. La primera frase carga el modelo [Qwen3-TTS 0.6B Base](https://huggingface.co/Qwen/Qwen3-TTS-12Hz-0.6B-Base). Se reutiliza la referencia y se cierra el proceso tras 180 segundos de inactividad. Se exigen 3 GiB libres al iniciar como precaución, sin garantía de que alcancen. Si la generación tarda más de 48 segundos por fragmento se cancela. Si la RTX 3060 se satura con el modelo visual, desmarca Qwen y prueba Piper en CPU. Para retirar la muestra, cierra Aylin y elimina ambos archivos locales.

## 0.8.1 · Recuperar el chat y la lectura en Windows

**Si actualizas una instalación portátil**, cierra Aylin desde la bandeja y conserva el lanzador y el directorio de datos. Instala sobre la carpeta que contiene el Aylin.exe que realmente usas. El script admite rutas distintas para la aplicación y la memoria. El directorio de datos es el padre de `.aylin`, nunca el propio archivo SQLite. Haz una copia de la carpeta de datos con Aylin cerrada antes de actualizar.

Para la instalación estándar ejecuta `Instalar-Aylin.ps1` igual que antes. Para la portátil en E: puedes localizar primero el ejecutable con PowerShell. Si aparecen varias rutas, comprueba cuál utiliza tu acceso directo. No selecciones una carpeta de compilación temporal.

```powershell
Get-ChildItem -LiteralPath 'E:\Locales IA\Aylin' -Filter 'Aylin.exe' -Recurse -File |
  Select-Object -ExpandProperty FullName
```

Desde la raíz del repositorio actualizado, usa el procedimiento siguiente cuando haya un único ejecutable instalado fuera de las compilaciones. Si tu instalación usa un script personalizado para compilar, aplica estos mismos cambios en ese procedimiento.

```powershell
$base = 'E:\Locales IA\Aylin'
$exe = @(Get-ChildItem -LiteralPath $base -Filter 'Aylin.exe' -Recurse -File |
  Where-Object { $_.FullName -notmatch '\\(dist|out|node_modules|win-unpacked)\\' })
if ($exe.Count -ne 1) { throw 'Revisa el destino de tu lanzador antes de actualizar.' }
$datos = Join-Path $base 'datos\home'
if (!(Test-Path (Join-Path $datos '.aylin\memoria.sqlite'))) { throw 'Comprueba la ruta de memoria anterior.' }
.\Instalar-Aylin.ps1 -InstallDir $exe[0].DirectoryName -DataHome $datos -NoShortcuts
```

El instalador usa Node 24 y pnpm 11.24.0. Conserva el perfil real de Windows al compilar. El indicador `-DataHome` guarda una ruta en `aylin-home.txt` junto al ejecutable y dirige la memoria cognitiva, sin redirigir todas las cachés de Windows. Conserva tu lanzador portátil para el resto del perfil. La instalación usa Internet para las dependencias y desactiva la nube de Ollama en la configuración del perfil de instalación. Reinicia Ollama si se solicita.

### Prueba de cinco minutos

Para comprobar el modelo desde la raíz del repositorio con Ollama abierto, ejecuta `node tests/comprobar-ollama.mjs qwen3-vl:8b`. También admite otro nombre instalado o ninguno para elegir uno disponible. Usa tres mensajes sintéticos y una memoria temporal independiente. No descarga nada, no activa el micrófono y no modifica tu diario. Comprueba la lectura en la aplicación.

1. Abre **Ajustes → Mente de Aylin**. Pulsa **Detectar de nuevo** y selecciona `qwen3-vl:8b` si está instalado. Pulsa **Usar este modelo**. La lista procede de Ollama. No se descarga automáticamente un modelo ni se exige qwen3.5:9b.
2. Inicia un chat nuevo y escribe «uh». Después continúa una conversación larga. Si el servicio rechaza el contexto, Aylin reintenta con menos historial y ejemplos. El último mensaje y su imagen permanecen completos. Si ese mensaje solo ya supera lo que cabe, recibirás un aviso en español. Prueba con una imagen más pequeña o menos texto antes de elevar el contexto de Ollama.
3. En **Voz local**, activa **Leer respuestas en voz alta**. Para aislar problemas prueba primero **Usar directamente la voz instalada de Windows**. Pulsa **Guardar voz y escuchar**. Luego quita esa selección y prueba Kokoro. Consulta **Ver estado de la lectura** para comprobar cuál respondió. Evita encender a la vez el sintetizador heredado del avatar. La prueba local usa el dispositivo de salida predeterminado de Windows.
4. Escribe «Cuéntame qué te parece mi idea de dormir dos horas y trabajar todo el día». Comprueba que la respuesta se escucha una sola vez. Si el programa dice que terminó y no oyes nada, revisa la salida y el mezclador de Windows. Si muestra un fallo, conserva el mensaje completo.
5. En **Personalidad** ajusta la edad y los ejemplos de diálogo antes de guardar. Son ejemplos de estilo locales que se incorporan a la conversación cuando hay espacio. No entrenan los pesos de Ollama. Las muestras privadas de escritorio no se envían a Discord. La edad corresponde a un personaje de ficción.

El botón **Detener lectura** cancela la cola. La lectura de escritorio se alimenta de la respuesta del chat local. Una operación de herramientas o una respuesta estructurada puede no generar lectura. Si el micrófono corta la voz al oír los altavoces, prueba sensibilidad cero y auriculares.

## 0.8 · Prueba de hoy

Cierra Aylin desde la bandeja. Actualiza la copia de GitHub y ejecuta el mismo `Instalar-Aylin.ps1`. Conserva los datos de 0.7. El nuevo taller está apagado al actualizar para evitar consumo inesperado. Abre **Ajustes → Mente de Aylin**. Elige un modelo de Ollama que ya tengas descargado. Para una RTX 3060 de 12 GB con 16 GB de RAM, empieza con un único modelo, sin análisis detallado ni visión periódica. Si quieres comparar dos modelos, usa las mismas frases en chats nuevos.

### Ver el comportamiento sin esperar varios días

1. **Iniciativa propia.** Activa memoria, diario y **Permitir proyectos creativos propios**. Guarda los ajustes. Pulsa **Avanzar una etapa** tres veces, esperando cada resultado. Aylin elige un reto según su carácter, esboza una premisa, le busca un giro y escribe una pieza final. Sal y vuelve a entrar entre dos pasos para comprobar la continuidad. Pregúntale «¿Qué inventaste en tu taller y qué cambiarías?». El taller genera ficción local y no realiza acciones externas.
2. **Criterio y adaptación.** Dile «No me des la razón por costumbre», luego propón una idea discutible y pídele su opinión. Prueba «Sé más breve» y después «Quiero más detalle». Guarda primero los ajustes pendientes y pulsa **Actualizar**. En **Cómo he cambiado al conversar** revisa la regla detectada y el número de recuerdo. La preferencia más reciente de cada tipo sustituye a la anterior. Eliminar ese recuerdo retira su efecto y puede recuperar una preferencia previa.
3. **Iniciativa en reposo.** Activa *Guardar ideas creativas* para que trabaje en privado. Activa *Retomar temas por mi cuenta* si deseas que pueda intervenir. Empieza con 15 minutos. El taller respeta el silencio, la pausa, la actividad de entrada, la conversación en curso y la conexión del bot de Discord. Los borradores del taller no producen avisos. Solo se puede anunciar la pieza final si está habilitada la iniciativa y el ciclo decide compartirla. Los recuerdos normales pueden generar sus propias intervenciones.
4. **Voz y gestos.** Con auriculares, activa el micrófono del chat y la lectura local. Prueba sensibilidad 45. Interrumpe una respuesta y comprueba que no se lea la cola anterior. Pídele una pregunta y luego una broma. Un avatar compatible puede pasar de la emoción de entrada a un gesto de curiosidad o alegría antes de volver al reposo. Expresividad en cero desactiva los gestos adaptativos de Aylin. Las animaciones disponibles dependen del avatar.
5. **Discord.** Guarda las opciones antes de conectar el bot y usa un canal de prueba. Cada participante puede mencionar al bot con `@Aylin libre` si habilitaste charla libre. Pregúntale algo usando su nombre. Si Aylin te devuelve una pregunta, prueba contestar «Sí, claro» sin repetirlo. Hay una ventana de 18 segundos para una continuación breve por la misma persona en modo libre. Para cortar sin réplica usa `@Aylin silencio absoluto`. Para retirar la escucha usa `@Aylin parar`.

### Qué cambia en Discord

Cada participante puede guardar explícitamente una preferencia, una broma y un plan por bot y canal. Sustituir una categoría conserva las otras dos. Las notas pueden leerse en voz alta y se guardan como texto local hasta 30 días de uso, con depuración al consultar. Los mensajes originales de Discord permanecen en el servicio. No introduzcas secretos.

- `@Aylin recuerda público prefiero el jazz`
- `@Aylin recuerda público broma: el ascensor cósmico`
- `@Aylin recuerda público plan: aprender piano`
- `@Aylin olvida` borra las tres notas de esa persona en el canal, vacía su contexto y detiene su escucha.

Con las réplicas juguetonas habilitadas, «Aylin, silencio» puede producir una ocurrencia generada a partir del intercambio público reciente. Ante demora o texto inadecuado usa una frase corta predefinida. La orden absoluta y la retirada de permiso tienen prioridad. Discord utiliza Internet. Las notas, el taller y el diario del escritorio son independientes.

### Qué observar al probar

Anota modelo exacto, voz, frase de entrada, respuesta literal, qué esperabas y segundos hasta el primer audio. Para un fallo de memoria anota si ocurrió antes o después de reiniciar. Para voz o Discord especifica si continuó hablando, perdió tu frase o respondió dos veces. Evita publicar tokens o conversaciones ajenas. Los tiempos y el comportamiento real en Windows requieren esta prueba.

## 0.7 · Identidad e iniciativa

Cierra Aylin desde la bandeja y ejecuta el mismo `Instalar-Aylin.ps1` desde la copia actualizada. La migración conserva preferencias y recuerdos. En **Ajustes → Mente de Aylin** selecciona un modelo de Ollama ya descargado. Si mantienes una conversación antigua, abre un chat nuevo para separar las instrucciones antiguas del historial. La memoria cognitiva se conserva.

### Primera prueba en una RTX 3060 de 12 GB y 16 GB de RAM

1. Elige **Traviesa y directa**. En **Vida interior → Ajustar mi carácter** prueba timidez 15, picardía 85, persistencia 55 e independencia 80. Guarda. Deja apagados el análisis detallado y la observación automática al principio. Usa un solo modelo. Un 8B cuantizado con visión es un candidato si quieres ver la pantalla. Compara Piper y Kokoro por separado.
2. Conversa sobre un tema concreto. Por ejemplo, «Mañana voy a probar el telescopio». Activa memoria, diario y autonomía. Guarda y pulsa **Retomar un recuerdo**. Consulta la historia y los intereses al actualizar el diario. Las ideas dependen del modelo y del historial. No hay respuestas exactas garantizadas.
3. Para ver emociones, prueba «Gracias por ayudarme», «Eres pesada» y después «Perdón, me pasé contigo». Abre de nuevo el panel tras cada turno. El estado puede combinar reserva y cercanía. Reactividad controla la intensidad al registrar un evento. Persistencia modifica cuánto dura su efecto. Timidez modera el orgullo exterior y la probabilidad de iniciar un tema. Expresividad regula la intensidad de los gestos compatibles con el avatar. El tono detectado se puede equivocar. Elimina el recuerdo concreto para retirar su influencia. El chat conserva su historial independiente.
4. **Para que tome la iniciativa**, activa *Retomar temas por mi cuenta durante pausas*. Para que también forme notas sin notificar, activa *Guardar ideas creativas*. Puedes dejar activa solo la segunda opción. Prueba un intervalo de 15 minutos y ajusta las horas de silencio. Deben pasar al menos cinco minutos sin charla y entre 15 segundos y cinco minutos sin actividad de entrada. La iniciativa puede decidir esperar. Se pausa con Discord conectado, al bloquear el PC o con Ctrl+Mayús+F9. Las notificaciones podrían revelar datos privados en pantalla.
5. Solo para el detector anterior del chat, usa auriculares, activa la lectura local y el micrófono del chat. En Voz local prueba sensibilidad 45. Cero desactiva el corte por sonido. El detector utiliza el flujo de micrófono ya abierto, sin crear grabaciones. Si hay ruido o eco, reduce la sensibilidad. La lectura puede tardar en detenerse si el motor aún sintetiza. El reconocimiento de tu siguiente frase depende del proveedor configurado.

### Probar con amigos en Discord

Conecta un bot siguiendo la guía inferior. Guarda las opciones antes de conectarlo. Para aplicar cambios durante una llamada vuelve a conectar. El audio y los mensajes viajan por Discord. La transcripción y el modelo se ejecutan localmente. Cada persona elige cómo participar en el chat del canal de voz.

| Mensaje con mención al bot | Efecto |
|---|---|
| @Aylin ayuda | Muestra los comandos |
| @Aylin escuchar | Autoriza transcribir tu voz en esa llamada. Di «Aylin» al preguntar |
| @Aylin libre | Si el propietario habilitó la charla libre, autoriza intervenciones ocasionales sin decir el nombre. Límite compartido de una cada 45 segundos, con comprobación de pausa |
| @Aylin silencio | Interrumpe. Puede haber una réplica corta si activaste bromas. Una segunda petición inmediata se respeta sin réplica |
| @Aylin silencio absoluto | Corta la salida sin réplica. Inhibe la iniciativa durante 90 segundos. Una petición nueva dirigida al bot puede obtener respuesta |
| @Aylin parar | Retira tu escucha y elimina tu contexto temporal |
| @Aylin recuerda público me gusta el jazz | Guarda voluntariamente una frase por categoría para esa persona, bot y canal, hasta 140 caracteres. Reemplaza la anterior. Puede repetirse en voz alta |
| @Aylin olvida | Elimina tus notas de ese canal, corta tu escucha y borra tu contexto temporal. Los mensajes publicados en Discord permanecen allí |

Las notas públicas se guardan como texto local en `companion/discord-notes.sqlite` dentro de la instalación. Se excluyen tras 30 días y se depuran al consultar. No guardes secretos. El comando de borrado del diario de escritorio es independiente. Para no recibir ninguna otra intervención, usa **Salir y cancelar entradas**. Las órdenes habladas requieren transcripción. Si falla, usa el chat o sal del canal.

### Control de Windows

Pulsa **Enumerar controles visibles**, cambia a la ventana de destino en cuatro segundos y revisa el permiso. Los nombres pueden contener datos privados. La consulta muestra hasta 35 nombres únicos compatibles. Escribe un nombre o una secuencia como `Preferencias → Mostrar detalles`. La flecha separa hasta cuatro operaciones en la misma ventana. Confirma cada paso. Una casilla cambia su estado actual, incluso si ya estaba marcada. La secuencia se detiene si cambia la ventana, el nombre es ambiguo, se cancela, vence el tiempo o no se puede verificar la acción. Un botón que solo expone la acción de pulsar termina la secuencia. Revisa el resultado antes de repetir. Los pasos previos no se deshacen. Prueba primero con casillas reversibles en una ventana sin información sensible.

El control es manual y acotado. No hay navegación general autónoma por instrucciones de voz. La visión usa el monitor principal con permiso y un modelo compatible. La detección de pequeños cambios puede omitir detalles. Usa **Mirar** para forzar una actualización.

## 0.6 · Qué probar primero

Cierra Aylin desde la bandeja y actualiza con el mismo `Instalar-Aylin.ps1`. En **Ajustes → Mente de Aylin**, elige un único modelo local y guarda los ajustes. Para empezar con 16 GB de RAM y 12 GB de VRAM, deja el análisis detallado y la observación periódica apagados. Prueba primero la voz Piper y después Kokoro con Dora para comparar el tiempo hasta la primera frase. La rutina nueva usa los eventos locales existentes y no carga otro modelo.

1. **Conversación y expresión.** Prueba «Estoy preocupado», «Ya estoy bien» y «Jajaja, lo logré». Observa el tono y las expresiones que admita el avatar. Un mensaje nuevo intenta cortar la lectura anterior. La voz modifica ligeramente el ritmo por puntuación y tono. El reconocimiento de una interrupción por micrófono depende de que el chat llegue a iniciar otro turno.
2. **Qué he aprendido.** Habla del mismo tema en tres días distintos en la misma franja de seis horas. Abre de nuevo los ajustes. El panel muestra días y frecuencia reciente. Una mención en diez días mantiene vigente el patrón dentro de una ventana de 28 días. Prueba «Me gusta el café» y «Ya no me gusta el café». Las preferencias explícitas reconocen frases cortas con esa estructura. Desactivar hábitos detiene el análisis de rutinas y preferencias. Borrar el recuerdo elimina su contribución. El diario puede seguir mostrando temas con dos días de historia si está activo.
3. **Evolución e iniciativa.** Pregunta «¿Cómo has cambiado desde que hablamos?». Los rasgos usan señales de días distintos con influencia limitada y decreciente. Retomar un recuerdo prioriza temas recurrentes y evita reutilizar el mismo turno. Los matices y la introspección son simulados. No hay evidencia de conciencia.
4. **Windows sin captura.** Abre una ventana de prueba con una casilla reversible. En Aylin escribe el nombre accesible exacto, pulsa **Windows · Activar por nombre exacto** y vuelve a la ventana en cuatro segundos. Revisa el nombre del programa y el control. Prueba primero cancelar y luego aceptar. Comprueba el resultado en la ventana. Windows UI Automation requiere controles accesibles compatibles. Los nombres repetidos se rechazan entre los controles admitidos. Las casillas y selecciones se vuelven a consultar. Un botón solo confirma el envío. Evita operaciones sensibles. El control visual de la versión anterior sigue disponible por separado.
5. **Discord.** Tras activar la escucha, di «Aylin, silencio» durante la reproducción. También puedes mencionar al bot con «silencio» en el chat del canal. La interrupción por voz depende de transcripción y detección de fin de frase. Se procesa una consulta a la vez. Para retirar el permiso usa «@Aylin parar».

## 0.5 · Presencia, visión y voz

Actualiza con el mismo Instalar-Aylin.ps1. Cierra Aylin primero. La instalación intenta descargar Kokoro y sus voces, además de Piper. Elige en **Ajustes → Mente de Aylin** un modelo local que acepte imágenes. Para probar con 12 GB de VRAM recomiendo descargar con `ollama pull qwen3-vl:8b` y pulsar **Usar este modelo**. El rendimiento depende del equipo, del contexto y de los modelos abiertos.

- **Historia compartida.** El diario incluye fragmentos de ambas partes de la conversación desde la actualización. Agrupa sesiones separadas por 45 minutos o por cambio de fecha. El tema principal se elige por relevancia. Los recuerdos se recuperan mediante coincidencias de palabras, su frecuencia, importancia y fecha. Se pueden consultar hasta 40 episodios recientes. Eliminar recuerdos borra sus ideas asociadas. El chat nativo mantiene su propio historial.
- **Iniciativa.** Con memoria y diario activos, habilita Retomar temas por mi cuenta. Ajusta el intervalo y las horas de silencio. Guarda y prueba Retomar un recuerdo. La iniciativa automática intenta generar una frase sobre un turno anterior durante pausas de 15 segundos a 5 minutos de actividad del PC, después de al menos 5 minutos sin charla. No siempre interviene. Puede aparecer una notificación privada y sonar la voz si está activa. La percepción y la iniciativa se pausan con el bot de Discord conectado. Evita mostrar notificaciones al compartir pantalla.
- **Ánimo.** Reconoce señales de preocupación, alivio, humor, corrección y límites. Las reglas son aproximadas. Pregunta cómo ha cambiado su personalidad para contextualizar la evolución. Es una simulación de comportamiento.
- **Visión local.** Activa el permiso del monitor principal y guarda. Para mirar al iniciar, activa también la comprobación periódica. La app intenta observar tras 12 segundos y, mientras hay actividad, vuelve a comprobar cambios cada 90 segundos como mínimo. Envía la imagen entera al modelo local. No escribe las capturas en el diario. La descripción temporal puede influir en respuestas que queden en el historial. Cuidado con información confidencial. El botón Pausar o reanudar y Ctrl+Mayús+F9 (si Windows permite registrar el atajo) detienen la observación y la iniciativa hasta reanudar o reiniciar. Desmarca y guarda para desactivar permanentemente.
- **Puntero experimental en Windows.** Escribe el elemento que buscas y pulsa Señalar. Cambia a la ventana de destino en cuatro segundos. Verifica el punto antes de confirmar mediante teclado, sin mover el cursor. Cancela si dudas. Se intenta un solo clic y se cancela si cambia la pantalla o el puntero. No uses esta prueba en operaciones sensibles. Los controles avanzados abren los ajustes MCP heredados y requieren permisos aparte. La observación ambiental no ejecuta acciones.
- **Voz de escritorio.** Prueba Kokoro con Dora, 100 %. Alterna con Piper si buscas menor carga. La lectura intenta comenzar con la primera frase completa del flujo de texto. La primera carga puede tardar y la latencia depende del equipo. Evita habilitar simultáneamente la voz nativa y esta lectura.

## Cambios de la versión 0.4

Abre **Ajustes → Mente de Aylin**. Detectar de nuevo consulta los modelos de Ollama en tu PC y muestra su tamaño en disco. Elige uno y pulsa **Usar este modelo** para aplicarlo también a Discord. Se filtran modelos remotos y nombres habituales de embeddings o reranking. El filtro no garantiza que cada modelo admita conversación. Si pruebas varios, usa un chat nuevo con las mismas preguntas. Los personajes personalizados pueden conservar instrucciones antiguas.

Elige **Traviesa y directa** o **Tranquila y reflexiva**, ajusta los controles de franqueza, ocurrencias y brevedad y guarda. La memoria reciente se usa para retomar conversaciones. Pedir seriedad o silencio reduce la iniciativa y el humor. Los cambios se simulan con reglas y contexto. La evolución depende del modelo y de los ajustes.

**Voz local** incluye dos voces de Piper Sharvard y velocidad ajustable. Guarda y escucha ambas. Activa Leer respuestas para usarla durante las respuestas y desactiva la voz nativa anterior si se superponen. Esta salida de escritorio usa el dispositivo predeterminado de Windows sin sincronización labial propia. Se ejecuta en CPU y mantiene el modelo cargado tras el primer uso. La instalación descarga los modelos de voz y reconocimiento. El módulo usa Node y Python en segundo plano sin consolas visibles.

### Discord opcional

1. En Módulos abre Discord. Pulsa Abrir portal y crea una aplicación llamada Aylin en tu cuenta de Discord. En Bot genera el token del bot y pégalo en Aylin. No uses tu contraseña ni compartas el token. Aylin no lo guarda en configuración. Se vuelve a introducir al iniciar otra sesión.
2. Pulsa Conectar bot y luego Invitar al servidor. Autoriza la invitación en Discord o pide al administrador del servidor que lo haga. Vuelve y pulsa Actualizar canales y estado. Necesita permisos para ver, conectar, hablar y enviar mensajes en el canal. No necesita administrador.
3. Solo para llamadas, elige un canal de voz de servidor. **Entrar ahora** es una entrada manual. **Activar para esta sesión** habilita preguntar o entrar automáticamente en el canal elegido si el propietario de la aplicación y al menos otra persona están allí. Usa una aplicación de tu propiedad. El modo automático no se conserva tras cerrar. Si sales, Aylin sale también. Si vuelves puede entrar de nuevo. Pulsa Salir y cancelar entradas para detenerlo.
4. Menciona al bot en el chat del canal de voz para que responda por texto y voz. Para hablar, cada participante debe mencionar al bot y escribir escuchar. Tras recibir confirmación, debe decir Aylin antes de su pregunta. Se transcribe localmente el audio de quienes aceptaron para reconocer el nombre, incluso cuando no se pronuncia. Se procesa un turno a la vez, hasta unos 15 segundos. Para retirar permiso menciona al bot y escribe parar. Al salir de la llamada se vacía la memoria temporal de la sesión del bot. Los mensajes enviados a Discord pueden permanecer allí.

El bot no usa tu cuenta personal ni controla el ratón. No entra en llamadas privadas de mensajes directos. El modelo y la transcripción se ejecutan en tu PC. Discord transporta mensajes y audio por Internet. La conversación pública no recibe los recuerdos de escritorio, el diario ni el texto privado del estilo. El modo de voz de Discord es experimental y requiere verificación con tu servidor y equipo.

