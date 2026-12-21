# Aylin · 0.2.0

Compañera digital para escritorio con personalidad editable, recuerdos locales y humor existencial opcional. Versión de desarrollo. **[Manual para Windows y Codex (PDF)](docs/Aylin.pdf)** · [Guía técnica y evolución](docs/DESARROLLO.md) · [Código original](airi/README.md)

## Qué incluye

- **AIRI Desktop** en [airi/](airi/), copia de los archivos de [moeru-ai/airi en a3f112a](https://github.com/moeru-ai/airi/tree/a3f112a2990fb16828fb1c333023d026e995e61e). Conserva la [licencia MIT](airi/LICENSE), su nombre y su interfaz. Es una instantánea sin el historial original. El proyecto y el personaje nuevos se llaman Aylin.
- **Estudio local** en [aylin/](aylin/). Edita ocho rasgos, seis dimensiones de ánimo, ritmo de aprendizaje, horarios, retención, curiosidad y límites. Los perfiles Exploradora, Serena e Irónica cambian solo algunos controles. Confirma con Guardar cambios.
- **Diario con fuentes**. Contrasta la interpretación del modelo con el texto del turno, busca por tema y elimina recuerdos. Las estadísticas y los estados se recalculan desde los registros conservados.
- **Puente a Ollama**. Añade el estado del personaje al chat de AIRI mediante OpenAI Compatible. Se puede utilizar el panel de forma independiente. El código de AIRI queda separado para facilitar las actualizaciones.

## Instalación en Windows con PowerShell

Necesitas Git, Node.js 24 LTS actualizado (24.2 o superior de la serie 24), pnpm 11.24.0 y Ollama en ejecución. Usa una ruta corta, por ejemplo una carpeta de proyectos en la raíz del disco. Autoriza GitHub desde Git para acceder al repositorio privado. Evita incluir credenciales en comandos o archivos.

```powershell
git clone https://github.com/Jack253iF/Aylin-.git
cd Aylin-
node --version
pnpm --version
ollama list
npm test
```

Si falta pnpm, instala la versión del proyecto con `npm install -g pnpm@11.24.0`. Si falta el modelo y tienes espacio, ejecuta `ollama pull qwen3.5:9b`. Para una primera prueba más ligera puedes usar `ollama pull qwen3.5:4b` y cambiar Modelo en el panel. Usa una etiqueta local que aparezca en `ollama list`. Evita modelos cloud para conversaciones privadas.

### Prueba rápida del personaje

Ejecuta `npm run panel` en la raíz. No requiere instalar paquetes de Node adicionales. Abre http://127.0.0.1:8765/ y pega la clave local que aparece en la terminal. Es privada. No la incluyas en capturas, conversaciones ni commits. Selecciona un perfil, guarda, conversa y espera a que termine el análisis. Si no hay modelo, podrás editar el perfil pero el chat no responderá. Detén el panel con Ctrl+C antes del arranque conjunto.

### Escritorio completo

Una vez, desde la raíz, descarga las dependencias de AIRI. Puede ocupar varios GB y tardar. El monorepo de AIRI incluye scripts de compilación propios.

```powershell
cd airi
pnpm install --frozen-lockfile
cd ..
npm start
```

El comando final lanza el servicio y AIRI en modo de desarrollo. No incluye un EXE empaquetado. Las siguientes veces basta con `npm start`. El panel sigue disponible en el navegador. Si falla Electron, revisa la terminal y prueba `pnpm dev:tamagotchi` dentro de airi para aislar el problema.

1. En el escritorio crea o selecciona un personaje llamado Aylin. Elige un avatar y una voz en los ajustes propios de AIRI. Evita instrucciones de identidad contradictorias.
2. En los ajustes del proveedor de conversación elige **OpenAI Compatible** y el protocolo **Chat Completions**. Base URL `http://127.0.0.1:8765/v1/`. API Key es la clave local del panel. Escoge el modelo configurado en el estudio. El puente utiliza siempre ese modelo.
3. Envía desde AIRI una frase ficticia única. Espera unos segundos y pulsa Actualizar estado en el panel. Busca esa frase en Diario. Si falta, revisa proveedor, puerto, clave, etiqueta de Ollama y estado del análisis.
4. Prueba una conversación nueva sobre ese mismo tema, revisa el original y bórralo. El historial que guarda AIRI es independiente. Comprueba ambos antes de compartir el equipo.

Si recibes un error de origen, usa el escritorio de desarrollo con origen HTTP local. No desactives la seguridad de Electron. No se admite Responses API. Usa una sola persona y un solo perfil privado por base de datos.

## Límites importantes

La personalidad y el estado afectivo son simulaciones. El análisis puede equivocarse. La memoria está activada de inicio y se guarda sin cifrado propio en `~/.aylin/memoria.sqlite`. La clave se guarda en `~/.aylin/clave.txt`. Pausar la memoria deja de usarla en el prompt y detiene los nuevos registros. Para eliminarla usa Borrar toda la memoria. La retención borra los registros más antiguos al reducirla. No conectes salas de terceros al perfil privado.

No hay escucha ni captura automática en el módulo nuevo. Las preguntas espontáneas se muestran solo en el panel visible cuando se autorizan. El avatar, cámara, voz, Discord y herramientas tienen configuración propia en AIRI. Aylin aún no integra RVC, acciones autónomas del PC ni conversaciones grupales aisladas. No se ha validado la combinación Windows + Electron + modelo real en esta versión.

## Instrucción para Codex en el equipo de destino

> Lee README.md y docs/DESARROLLO.md. Verifica el entorno y el espacio, respeta la instalación existente, usa una sola instancia del servicio y ejecuta npm test. Instala únicamente las dependencias que falten. Arranca el escritorio y valida el recorrido AIRI → Aylin → Ollama → Diario con datos ficticios. No publiques secretos ni actives cámara, micrófono, Discord o control del escritorio sin mi autorización. Registra versiones, errores y resultados reales.
