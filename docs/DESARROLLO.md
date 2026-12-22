# Desarrollo de Aylin — 0.4.0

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
| Curiosidad | Temas de conversación y preguntas, visibles en ajustes. Si se habilita iniciativa, se proponen curiosidades al responder, respetando horas de silencio. No se genera conversación de fondo ni se ejecutan acciones autónomas sin un turno. |
| Modo ligero | Reglas heurísticas; no infiere sentimientos complejos ni significados de forma perfecta. |
| Modo profundo | Segunda inferencia opcional local, análisis estructurado; si falla o ya está ocupado usa reglas. La evolución no es ajuste fino de pesos. |
| Entorno | Observaciones manuales y funciones perceptivas nativas disponibles según proveedor y permisos; no hay grabación continua ni integración automática de sensores en memoria. |
| Control | Memoria, diario, hábitos, percepción manual, iniciativa, emoción, rasgos, retención y nivel de análisis se editan sin tocar código. |
| Conciencia | Simulación, no experiencia subjetiva demostrada. No debe manipular al usuario ni afirmar que sufre. |

Los campos de configuración heredados se conservan a efectos de compatibilidad. El selector de Mente de Aylin actualiza el modelo nativo y el del módulo Discord. No existe un proceso de curiosidad en reposo. El reconocimiento de voz requiere recursos locales; algunos proveedores opcionales dependen de sus archivos de modelo o servicios instalados.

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
