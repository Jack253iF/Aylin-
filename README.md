# Aylin — escritorio local

**Versión 0.3.0 · Windows 10/11 x64 · Español por defecto**

Aylin es una compañera digital personal basada en el escritorio de código abierto de AIRI, conservando su avatar, chat, voz, selector de modelo y ajustes. Esta edición no requiere una cuenta de AIRI, créditos Flux ni suscripción. La generación de texto se realiza mediante Ollama instalado en la misma computadora.

## Instalar o actualizar

**Si ya instalaste la edición anterior:** cierra AIRI/Aylin y sus antiguas ventanas de PowerShell o CMD (incluido el servidor de memoria del puerto 8765). Descarga o actualiza este repositorio. No borres la carpeta `%USERPROFILE%\.aylin`: contiene la memoria de la edición anterior.

1. Ten instalado [Node.js 24 LTS](https://nodejs.org/), pnpm 11.24.0 y [Ollama](https://ollama.com/download/windows). Si falta pnpm, ejecuta una vez `npm install -g pnpm@11.24.0`.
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
| Integraciones | Discord, APIs externas, marketplace, descargas externas en tiempo de ejecución y sincronización cloud no forman parte del modo local. Herramientas MCP externas iniciadas voluntariamente son procesos independientes: no las habilites si quieres aislamiento. |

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
- En modo local no se inicia sesión por Discord ni se usan llamadas de Discord. Esa integración debe ser futura/optativa, porque Discord no funciona desconectado.

## Organización

- `desktop/`: código fuente completo del escritorio y sus paquetes, basado en AIRI; se mantienen sus identificadores técnicos internos por compatibilidad y su licencia MIT.
- `desktop/apps/stage-tamagotchi/src/main/aylin/`: memoria cognitiva, almacenamiento y puente local.
- `desktop/apps/stage-tamagotchi/src/renderer/pages/settings/aylin.vue`: ajustes de personalidad dentro del escritorio.
- `Instalar-Aylin.ps1`: único instalador para Windows; compila y crea accesos directos.
- `tests/`: pruebas automáticas del núcleo de memoria y comunicación local.
- `docs/DESARROLLO.md`: estado técnico, limitaciones y siguientes pasos.
- `UPSTREAM`: versión de la base AIRI y trazabilidad de licencia.

Pruebas del núcleo: `npm test` con Node 24, sin descargar modelos.
