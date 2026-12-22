# Aylin — escritorio local

**Versión 0.4.0 · Windows 10/11 x64 · Español por defecto**

Aylin es una compañera digital personal basada en el escritorio de código abierto de AIRI, conservando su avatar, chat, voz, selector de modelo y ajustes. Esta edición no requiere una cuenta de AIRI, créditos Flux ni suscripción. La generación de texto se realiza mediante Ollama instalado en la misma computadora.

## Cambios de la versión 0.4

Abre **Ajustes → Mente de Aylin**. Detectar de nuevo consulta los modelos de Ollama en tu PC y muestra su tamaño en disco. Elige uno y pulsa **Usar este modelo** para aplicarlo también a Discord. Se filtran modelos remotos y nombres habituales de embeddings o reranking. El filtro no garantiza que cada modelo admita conversación. Si pruebas varios, usa un chat nuevo con las mismas preguntas. Los personajes personalizados pueden conservar instrucciones antiguas.

Elige **Traviesa y directa** o **Tranquila y reflexiva**, ajusta los controles de franqueza, ocurrencias y brevedad y guarda. La memoria reciente se usa para retomar conversaciones. Pedir seriedad o silencio reduce la iniciativa y el humor. Los cambios se simulan con reglas y contexto. La evolución depende del modelo y de los ajustes.

**Voz local** incluye dos voces de Piper Sharvard y velocidad ajustable. Guarda y escucha ambas. Activa Leer respuestas para usarla después de cada respuesta completa y desactiva la voz nativa anterior si se superponen. Esta salida de escritorio usa el dispositivo predeterminado de Windows sin sincronización labial propia. Se ejecuta en CPU y mantiene el modelo cargado tras el primer uso. La instalación descarga los modelos de voz y reconocimiento. El módulo usa Node y Python en segundo plano sin consolas visibles.

### Discord opcional

1. En Mente de Aylin abre Discord. Pulsa Abrir portal y crea una aplicación llamada Aylin en tu cuenta de Discord. En Bot genera el token del bot y pégalo en Aylin. No uses tu contraseña ni compartas el token. Aylin no lo guarda en configuración. Se vuelve a introducir al iniciar otra sesión.
2. Pulsa Conectar bot y luego Invitar al servidor. Autoriza la invitación en Discord o pide al administrador del servidor que lo haga. Vuelve y pulsa Actualizar canales y estado. Necesita permisos para ver, conectar, hablar y enviar mensajes en el canal. No necesita administrador.
3. Elige un canal de voz de servidor. **Entrar ahora** es una entrada manual. **Activar para esta sesión** habilita preguntar o entrar automáticamente en el canal elegido si el propietario de la aplicación y al menos otra persona están allí. Usa una aplicación de tu propiedad. El modo automático no se conserva tras cerrar. Si sales, Aylin sale también. Si vuelves puede entrar de nuevo. Pulsa Salir y cancelar entradas para detenerlo.
4. Menciona al bot en el chat del canal de voz para que responda por texto y voz. Para hablar, cada participante debe mencionar al bot y escribir escuchar. Tras recibir confirmación, debe decir Aylin antes de su pregunta. Se transcribe localmente el audio de quienes aceptaron para reconocer el nombre, incluso cuando no se pronuncia. Se procesa un turno a la vez, hasta unos 15 segundos. Para retirar permiso menciona al bot y escribe parar. Al salir de la llamada se vacía la memoria temporal de la sesión del bot. Los mensajes enviados a Discord pueden permanecer allí.

El bot no usa tu cuenta personal ni controla el ratón. No entra en llamadas privadas de mensajes directos. El modelo y la transcripción se ejecutan en tu PC. Discord transporta mensajes y audio por Internet. La conversación pública no recibe los recuerdos de escritorio, el diario ni el texto privado del estilo. El modo de voz de Discord es experimental y requiere verificación con tu servidor y equipo.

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

- Pulsa **Configurar modelo local**. Elige Ollama, conecta y selecciona un modelo de los que ya están descargados.
- No necesitas una API key, introducir una URL, iniciar sesión ni configurar un segundo modelo.
- Ajusta voz/avatar en la interfaz original. Para reconocimiento local de voz, selecciona Sherpaw con el modelo multilingüe incluido en la compilación. Algunos modelos neuronales opcionales de voz requieren archivos adicionales que se deben obtener antes de trabajar sin Internet.
- Abre Ajustes → **Mente de Aylin** para editar rasgos, emociones base, memoria, aprendizaje, diario y uso de recursos. Los cambios se guardan con el botón Guardar cambios; la memoria también se puede consultar o eliminar.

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
