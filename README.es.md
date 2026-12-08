# Istari

*de Emory Studios* · [Read in English](README.md)

Un plugin director para Claude Code. Seguramente tienes decenas de skills de distintos autores y compiten entre sí: tres métodos con sus propios pasos obligatorios, duplicados, reglas inyectadas por hooks que se contradicen. Istari pone un solo director delante de todas. Mide cada tarea, la manda al área correcta y a **una sola skill titular por paso**, convoca un consejo cuando la decisión pesa, verifica con resultados reales y te dice qué skills usó.

> Los Istari fueron enviados a la Tierra Media para aconsejar y unir a los pueblos libres, no para gobernarlos. Istari coordina las skills de otros autores sin reemplazarlas.

## Instalación

0. Agrega los marketplaces de los que depende Istari. Claude Code solo instala las dependencias de un plugin desde marketplaces que ya agregaste, e Istari no carga hasta tenerlas todas. Pega estas líneas (sáltate las que ya tengas):
   ```
   /plugin marketplace add DietrichGebert/ponytail
   /plugin marketplace add google/elephant-goldfish-model
   /plugin marketplace add mattpocock/skills
   /plugin marketplace add wshobson/agents
   /plugin marketplace add trailofbits/skills
   /plugin marketplace add nextlevelbuilder/ui-ux-pro-max-skill
   /plugin marketplace add emilkowalski/skills
   /plugin marketplace add pbakaus/impeccable
   /plugin marketplace add 0design/unslop-skill
   /plugin marketplace add coreyhaines31/marketingskills
   /plugin marketplace add anthropics/skills
   ```
1. Agrega el marketplace de Istari:
   ```
   /plugin marketplace add Robertsrf/istari
   ```
2. Instala Istari. Sus dependencias (Superpowers, ponytail, EGM, unslop, las skills de Matt Pocock, Emil Kowalski y Corey Haines, UI UX Pro Max, impeccable, frontend-design, las skills de documentos de Anthropic, los agentes de wshobson y Trail of Bits) se instalan con él:
   ```
   /plugin install istari@emory-studios
   ```
3. Recarga:
   ```
   /reload-plugins
   ```
4. Comprueba la instalación: corre `istari-doctor` en la terminal que usa Claude (el `bin/` de Istari queda en ese PATH).
5. En cada proyecto, corre `/istari:setup` una vez. Te ofrece las extras opcionales (las guías web de Vercel, agent-browser, Context7 y algunas skills de ECC y de Matt Pocock) y el mapa del proyecto.

**Requisitos:** Claude Code 2.1.323 o posterior, Node.js 18+ y git.

## Primer uso

Pide lo que necesites. En cualquier tarea que no sea trivial, primero se carga el director de Istari: decide el tamaño (S, M o L) y el área, y sigue la tabla de esa área. Para saltarte el director, llama al área directo.

## Comandos (v0.2)

| Comando | Qué hace |
|---|---|
| `/istari:engineering` | Construir o cambiar código: entender, spec, diseño, construir con pruebas primero, depurar, revisar, cerrar |
| `/istari:security` | Secretos, validación en el servidor, autenticación, formularios y abuso, cabeceras, dependencias, revisión final |
| `/istari:design` | Páginas y apps con una sola dirección visual (`DESIGN.md`), movimiento con criterio, controles de calidad, revisión en el navegador |
| `/istari:content` | Contexto del producto, investigación, estrategia, textos, edición, redes, SMS/WhatsApp, ofertas, consejo de marketing |
| `/istari:video` | Enfoque del video, video con código, explicadores animados, edición |
| `/istari:docs` | Word, PDF, presentaciones, hojas de cálculo, documentos para agentes, documentación viva, sitios de documentación |
| `/istari:council` | Opiniones cortas sobre una decisión que pesa, con un disidente |
| `/istari:review` | Revisión en frío de un diff, una rama o un documento, con veredicto |
| `/istari:map` | Un mapa del proyecto para Claude: símbolos, áreas, reglas de negocio y cálculos, flujos, glosario, preguntas abiertas (`init`, `update`, `explain`, `trace`, `check`) |
| `/istari:setup` | Primera vez en un proyecto: preguntas de stack y hosting, `.istari/profile.md`, limpieza, extras, mapa |
| `/istari:maintain` | Actualiza todo, revisa lo instalado y propone cambios al registro |
| `istari-doctor` (terminal) | Skills que faltan, duplicados, directores que compiten, skills de riesgo crítico, bloqueadas y candidatas |
| `istari-map` (terminal) | `symbols`, `meta`, `stale`, `check` y `html` (mapa interactivo) para `.istari/map/` |
| `istari-extras` (terminal) | Muestra las extras opcionales; `--yes` las instala |
| `istari-usage` (terminal) | Tokens y parte del límite semanal que gastó la tarea, por modelo, subagente y skill activa; `istari-usage session` lista todas las tareas. Lee los registros locales de Claude Code; nada sale de tu equipo |
| `istari-locate <id>` (terminal) | Ruta del SKILL.md de una skill |


## Actualizar

```
/plugin marketplace update emory-studios
claude plugin update istari@emory-studios
/reload-plugins
```
Para que se actualice solo: `/plugin` → Marketplaces → emory-studios → activa la actualización automática.

## Desinstalar

```
claude plugin uninstall istari@emory-studios
claude plugin prune
```
`prune` quita las dependencias que solo Istari necesitaba.

## Problemas frecuentes

| Problema | Qué hacer |
|---|---|
| «istari will not load without them» al instalar | Faltaba el marketplace de una dependencia. Agrégalo (paso 0) y corre `/reload-plugins`: las dependencias que faltan se instalan solas. |
| Una dependencia no se instaló | Corre `istari-doctor`; instala el plugin que falta con `/plugin install <nombre>@<marketplace>` y luego `/reload-plugins`. |
| Skills duplicadas (una copia suelta y otra del plugin) | `istari-doctor` las lista. Borra la copia suelta de `~/.claude/skills/` si ya no la necesitas. |
| Hay otro plugin director instalado (por ejemplo nova-cz) | Compite con Istari. Istari le indica a Claude que lo ignore; desinstálalo con `claude plugin uninstall <nombre>`. |
| `context7` no responde | Necesita autorización: corre `/mcp` en una sesión interactiva. Mientras tanto Istari usa la búsqueda web. |
| Rutas con espacios | Están soportadas. Si un comando falla, pon la ruta entre comillas. |
| `istari-extras` dice que falta `claude` en el PATH | Usas Claude Code solo desde la extensión de VS Code. Agrega la carpeta `resources/native-binary` de la extensión al PATH para ese comando, o corre los comandos listados con `/plugin` dentro de Claude Code. |
| agent-browser se cuelga (pasa en Windows) | Istari usa Playwright (`webapp-testing`) y lo avisa. |
| El mapa quedó viejo | Al iniciar la sesión se avisa cuántos commits atrás va; corre `/istari:map update`. |
| Una skill dice que no se puede invocar | Es normal en las skills con `disable-model-invocation`. Istari las lee con `istari-locate`. |

## Cómo decide

- [`plugins/istari/NORMS.md`](plugins/istari/NORMS.md): jerarquía, permisos, lo que nunca se recorta, modelos y licencias.
- `plugins/istari/registry/skills.json`: qué skill es titular, suplente o herramienta en cada paso. La tabla de cada área se genera desde ahí.

## Créditos

Istari se apoya en el trabajo de muchos autores. Ver [CREDITS.md](CREDITS.md).

## Licencia

MIT © 2026 Emory Studios. Las skills de terceros conservan sus propias licencias.
