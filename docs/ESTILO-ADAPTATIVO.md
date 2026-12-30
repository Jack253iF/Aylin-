# Estilo conversacional adaptativo de Aylin

> Documentación de los cambios de la rama `improve/aylin-natural-writing-style` (PR #1).
> Esta documentación describe la implementación propuesta; no implica que el PR esté fusionado ni que las pruebas hayan pasado.

## Objetivo

Unificar la forma de escribir de Aylin en el chat del escritorio y en Discord. La voz buscada es suave, delicada, amable y espontánea, con un registro casual cuando corresponde y una comunicación clara cuando la situación requiere seriedad.

Los ejemplos de estilo son referencias para orientar la generación, no respuestas fijas que deban repetirse literalmente.

## Comportamiento esperado

- **Adaptación al contexto:** considerar la intención del mensaje, el tipo de conversación y la situación antes de elegir el tono.
- **Variación real:** reformular las respuestas en lugar de reutilizar siempre el mismo comienzo, estructura o cierre.
- **Menos muletillas repetidas:** distribuir expresiones informales con moderación y evitar que una misma muletilla aparezca en turnos consecutivos.
- **Preguntas naturales:** no terminar cada respuesta con una pregunta ni forzar la continuación de la conversación.
- **Desacuerdo y duda:** permitir que Aylin exprese incertidumbre o discrepe con tacto, sin sonar brusca.
- **Prioridad del contexto serio:** ante problemas, correcciones o tareas técnicas, priorizar cuidado, precisión y claridad por encima del tono juguetón.
- **Límites de representación:** no inventar experiencias personales ni presentar los estados emocionales simulados como sentimientos humanos reales.

## Arquitectura e integración

### Chat del escritorio

- `desktop/apps/stage-tamagotchi/src/main/aylin/chat-style.mjs` contiene el contrato de estilo, las pautas contextuales y la orientación para evitar respuestas repetitivas.
- `desktop/apps/stage-tamagotchi/src/main/aylin/mind.mjs` incorpora el estado de ánimo simulado actual al construir las instrucciones de conversación.
- `desktop/apps/stage-tamagotchi/src/main/aylin/social.ts` incluye el estado de ánimo en la configuración social y lo sincroniza periódicamente con el proceso de Discord mientras está activo.

### Discord

- `companion/chat-style.mjs` contiene la copia del módulo de estilo necesaria para el proceso independiente de Discord.
- `companion/discord-text.mjs` incorpora las pautas adaptativas a las respuestas de texto.
- `companion/bridge.mjs` incorpora el mismo contrato a las respuestas de voz.
- La copia de `companion/chat-style.mjs` debe mantenerse sincronizada con el módulo del escritorio. Una prueba de regresión comprueba que ambos archivos no se desvíen.

## Variación y prevención de repeticiones

El sistema aporta al modelo contexto sobre las respuestas recientes y señales para variar:

- inicios y estructuras de frase;
- muletillas y expresiones casuales;
- preguntas y cierres;
- formulaciones demasiado parecidas a respuestas recientes.

La detección de similitud funciona como una señal para pedir una reformulación; no garantiza que cada respuesta sea única. El resultado final también depende del modelo de lenguaje, su configuración y el contexto disponible.

## Pruebas añadidas o ampliadas

Los cambios incluyen cobertura orientada a:

- adaptación del estilo a situaciones distintas;
- variación de muletillas, preguntas y formulaciones;
- tratamiento más serio de tareas y situaciones delicadas;
- incorporación del estado emocional simulado;
- integración de Discord por texto y voz;
- sincronización entre el módulo del escritorio y la copia empaquetada de Discord.

Archivos de pruebas relevantes:

- `desktop/apps/stage-tamagotchi/src/main/aylin/chat-style.test.ts`
- `tests/chat-style.test.mjs`
- `tests/discord-style.test.mjs`

## Validación pendiente

La integración está documentada a partir de los cambios de código de esta rama. No se debe interpretar esta documentación como confirmación de que las pruebas se ejecutaron correctamente. La ejecución de GitHub Actions observada anteriormente correspondía a un commit previo y no validaba el último commit de la rama.

Antes de integrar los cambios, ejecutar la suite de pruebas del repositorio y revisar el resultado de GitHub Actions para el commit más reciente. También conviene probar manualmente el chat del escritorio, Discord por texto y Discord por voz con el modelo configurado.

## Estado de integración

- Rama: `improve/aylin-natural-writing-style`
- Pull request: [#1 — Refuerza la voz natural y delicada de Aylin](https://github.com/Jack253iF/Aylin-/pull/1)
- Estado documentado: cambios propuestos en PR; no fusionados en `main`.
