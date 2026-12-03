# Istari · documento de diseño (v0.1, 2026-12-03)

Plugin de Claude Code de **Emory Studios**. Un director que reúne las mejores skills y plugins de la comunidad, decide cuál usa en cada paso y en qué orden, y las hace trabajar como un consejo, sin que se pisen.

> Nombre: los Istari son los magos que llegan a la Tierra Media para aconsejar y unir a los pueblos libres, no para gobernarlos. Istari coordina skills de otros autores sin reemplazarlas.

---

## 1. Intención y porqué

Hoy un usuario avanzado de Claude Code tiene más de 200 skills de una docena de autores. El inventario del 03-12-2026 encontró que:

- **Tres métodos de trabajo compiten** (Superpowers, Matt Pocock y EGM de Google), cada uno con sus propios pasos obligatorios.
- **Hay duplicados**: 3 skills de TDD, 3 de depuración, 4 de revisión de código y 3 copias de `frontend-design`.
- **Los hooks se contradicen**: Superpowers dice «usa una skill aunque haya 1 % de chance»; ponytail dice «escribe lo mínimo».
- **Hay skills que ya no se pueden llamar solas**: 37 traen `disable-model-invocation: true`, y los directores que las citan (nova-cz) ya no funcionan.
- **Los directores existentes asumen un stack** (Next.js + Vercel) que muchos proyectos no usan.

Istari resuelve eso con una sola puerta de entrada, un mapa de skills con una titular y una suplente por tarea, normas escritas y un instalador que trae todo de una vez. Además entiende el código del proyecto: `/istari:map` deja un mapa para que Claude vaya directo a lo que necesita, sin leer todo el sistema cada vez.

## 2. Objetivos, no-objetivos y anti-objetivos

**Objetivos**
1. Una sola puerta: todo pedido pasa por el director, que mide su tamaño y lo reparte a un subdirector de área.
2. Áreas llamables directo por comando (`/istari:design`) o por un subagente.
3. Cero superposición: por cada paso de cada área, una skill titular y, como mucho, una suplente.
4. Consejo: en decisiones que pesan, varias voces opinan corto y el director decide.
5. Reparto de modelos: haiku busca, sonnet escribe y opus planea, manda y revisa.
6. Mapa del código del proyecto: lógica, reglas, cálculos y dónde vive cada cosa.
7. Instalación en un comando, con todas las dependencias.
8. Mantenimiento: un comando actualiza todo y propone cambios al mapa de skills.
9. Transparencia: un changelog dice qué cambia y qué skills usa cada versión, y cada entrega dice qué skills se usaron.

**No-objetivos**
- Reescribir o copiar las skills de terceros. Istari las llama o lee sus archivos.
- Reglas de un proyecto concreto. Cada proyecto pone las suyas en su `CLAUDE.md`, o en `.istari/profile.md` con `/istari:setup`.
- Elegir hosting, framework ni stack por el usuario.

**Anti-objetivos** (aunque funcione, sería un fracaso si…)
- Gasta subagentes o un consejo completo en tareas pequeñas.
- Suma burocracia a un cambio de una línea.
- Supone Vercel, Next.js o cualquier stack sin preguntar.
- Contiene nombres, datos o reglas de proyectos privados de cualquier usuario, incluido su autor.
- Usa texto de autores cuya licencia no lo permite.

## 3. Restricciones (verificadas en la documentación de Claude Code el 03-12-2026)

| Tema | Hecho | Consecuencia |
|---|---|---|
| Dependencias | `plugin.json` admite `"dependencies": ["name@marketplace", {name, marketplace, version}]`. Se instalan solas en install, update o `/reload-plugins` | El marketplace propio debe listar `"allowCrossMarketplaceDependenciesOn": [...]` |
| Skills sueltas | Solo los plugins pueden ser dependencias, no las skills sueltas | Vercel agent-skills y agent-reach van por un instalador aparte que pide permiso |
| Skills bloqueadas | `disable-model-invocation: true`: el `Skill` tool se niega; no hay forma documentada de invocarlas desde otra skill | Istari **lee su SKILL.md y sigue sus pasos** (patrón documentado por EGM) |
| Modelos | Los agentes aceptan `model: haiku \| sonnet \| opus \| fable \| <id> \| inherit` | El reparto de modelos va en los agentes. El modelo de la conversación principal lo elige el usuario; el README recomienda opus |
| Versiones | `version` es texto libre; si se fija, el usuario no recibe cambios hasta que se suba. `claude plugin tag --push` crea `istari--v<versión>` | SemVer más un tag por versión |
| Auto-update | Viene apagado por defecto por marketplace | El README explica cómo prenderlo |
| Plugins | Un plugin no puede traer `settings.json`. Sí puede traer `bin/` (queda en el PATH), `hooks/` y `userConfig` | Los scripts van en `bin/` |

**Licencias de las fuentes**

| Fuente | Licencia | Uso permitido |
|---|---|---|
| nova-cz, wshobson, Matt Pocock, Emil Kowalski, Corey Haines, ponytail, unslop (código), ui-ux-pro-max, ECC, codebase-map, codewiki | MIT | Adaptar con crédito |
| Anthropic, EGM (Google), impeccable, android-reverse-engineering | Apache-2.0 | Adaptar con crédito, NOTICE y aviso de cambios |
| unslop (reglas del canon) | CC-BY-4.0 | Adaptar con atribución |
| Trail of Bits | **CC-BY-SA-4.0** | **Solo llamar.** Adaptar su texto obligaría a que todo Istari use CC-BY-SA |
| Vercel agent-skills | **Sin licencia declarada** | **Solo llamar** |

## 4. Enfoques considerados

| | A · Un solo director con fichas | **B · Director + subdirectores como skills (elegido)** | C · Varios plugins |
|---|---|---|---|
| Qué es | 1 skill; cada área es una ficha de referencia | 1 plugin; el director se activa solo y las áreas se llaman directo | `istari-core`, `istari-design`… instalables por separado |
| A favor | Lo más simple | Una sola puerta sin choques; cada área crece y se versiona sola; agentes con modelo fijo | Instalación a la medida |
| En contra | Skill gigante; no se puede llamar un área directo | Instalar trae ~20 plugins de golpe (es lo pedido) | Coordinación de versiones; el consejo entre áreas se complica |

Se eligió **B** el 03-12-2026: cumple «una sola puerta, nada se superpone» y deja llamar a cada área directo. El repo usa la carpeta `plugins/istari/` para poder pasar a C más adelante sin mover nada.

## 5. Arquitectura

### 5.1 Repo

```
istari/
├── .claude-plugin/marketplace.json     marketplace «emory-studios»; allowCrossMarketplaceDependenciesOn
├── plugins/istari/
│   ├── .claude-plugin/plugin.json      versión, dependencias, userConfig
│   ├── skills/
│   │   ├── istari/          director (único que se activa solo)
│   │   ├── engineering/     subdirector de ingeniería
│   │   ├── design/          subdirector de diseño y movimiento
│   │   ├── security/        subdirector de seguridad (base: seguridad-web de nova-cz)
│   │   ├── content/         subdirector de contenido y marketing
│   │   ├── video/           subdirector de video
│   │   ├── docs/            subdirector de documentos y escritura técnica
│   │   ├── map/             mapa del código del proyecto
│   │   ├── council/         consejo
│   │   ├── review/          revisión en frío
│   │   ├── setup/           primera vez en un proyecto
│   │   └── maintain/        actualizar y auditar las skills instaladas
│   │   (cada una con references/ para lo que se carga a pedido)
│   ├── agents/
│   │   ├── istari-scout.md      haiku · solo lectura · buscar y resumir
│   │   ├── istari-writer.md     sonnet · edita · código y textos
│   │   ├── istari-planner.md    opus · lectura + escribe planes
│   │   └── istari-reviewer.md   opus · solo lectura · revisión
│   ├── hooks/hooks.json + session-start.mjs
│   ├── bin/istari-map           índice de símbolos sin IA
│   ├── bin/istari-doctor        diagnóstico de la instalación
│   └── registry/skills.json     el mapa de skills
├── scripts/install-extras.sh / .ps1   lo que no es plugin (pide permiso)
├── tests/*.test.mjs
├── README.md (inglés) · README.es.md (español)
├── CHANGELOG.md · NORMS.md · CREDITS.md · NOTICE · LICENSE
└── docs/specs/                  este documento
```

### 5.2 El director (`/istari`)

Pasos de cada pedido:

0. **Contexto.** Lee el `CLAUDE.md` del proyecto, `.istari/profile.md` y `.istari/map/INDEX.md` si existen.
1. **Área.** Decide qué área o áreas toca el pedido.
2. **Tamaño.**
   - **S**: claro, ≤ 2 archivos y sin decisiones. Se hace directo y se verifica.
   - **M**: varios archivos o una decisión. Plan corto y verificación.
   - **L**: varias sesiones, un módulo nuevo, una migración o algo irreversible. Spec, plan y consulta antes de usar subagentes.
3. **Reparto.** Carga al subdirector leyendo su `SKILL.md`. Si el pedido toca varias áreas, las ordena; seguridad va siempre después de construir y antes de publicar.
4. **Consejo** (§5.5): en M solo si la decisión es irreversible o cruza áreas; en L siempre.
5. **Ejecución** con el reparto de modelos (§5.4).
6. **Verificación**, siempre con la salida real de pruebas, lint y tipos. Revisión según el tamaño: en S, la propia; en M, `ponytail-review`; en L, `/istari:review`.
7. **Informe**: qué se hizo, qué skills se usaron, qué se verificó y qué queda. Si el proyecto tiene changelog o reglas propias, las cumple.

### 5.3 Jerarquía y normas (NORMS.md)

1. Las instrucciones del usuario y el `CLAUDE.md` del proyecto mandan.
2. Las normas de Istari.
3. El subdirector del área.
4. El método de cada skill de terceros.

Cuando dos skills chocan, decide el registro: la titular de ese paso manda. ponytail gobierna el tamaño del código. **Nunca se recorta**: validación en los bordes, seguridad, manejo de errores que evita pérdida de datos, accesibilidad, ni lo que el usuario pidió.

**Permisos**

| Libre | Pregunta antes |
|---|---|
| Leer, buscar, planear, correr pruebas, editar en la copia de trabajo | Push, publicar o desplegar, borrar archivos o datos, instalar cualquier cosa, lanzar subagentes (diciendo cuántos y con qué modelo), consejo con subagentes, tocar secretos, usar servicios externos, usar una skill marcada como riesgo crítico |

**Dudas:** si la duda bloquea o cambia lo que se construye, pregunta. Si es menor, decide, escribe el supuesto en una línea y sigue.

**Idioma:** las instrucciones internas van en inglés; la respuesta, en el idioma del usuario.

### 5.4 Modelos

| Agente | Modelo | Herramientas | Para qué |
|---|---|---|---|
| istari-scout | haiku | Read, Grep, Glob | Buscar, listar, resumir, tareas mecánicas |
| istari-writer | sonnet | lectura + Edit, Write, Bash | Escribir código y textos según un plan |
| istari-planner | opus | lectura + Write (solo planes) | Specs, planes, decisiones |
| istari-reviewer | opus | Read, Grep, Glob | Revisión de diffs y documentos |

En tareas S no se usan agentes. Los agentes de EGM (peces dorados) se reutilizan por dependencia; no se copian.

### 5.5 Consejo (`/istari:council`)

| Voz | Fuente | Cuándo |
|---|---|---|
| Planificador | istari-planner | Siempre |
| Simplicidad | ponytail | Siempre que haya código |
| Seguridad | subdirector security | Si hay datos, entradas de usuario, autenticación o despliegue |
| Calidad visual | unslop / impeccable | Si hay interfaz o textos públicos |
| Revisor en frío | agentes de EGM | En L o en documentos de diseño |
| Disidente | la voz que más choca con el plan | Siempre: un consejo que está de acuerdo en todo es un espejo |

Salida: la decisión, la objeción del disidente y cómo se atendió, y la alarma a vigilar, en 3 a 5 líneas. Por defecto el consejo se hace **en línea**, sin subagentes. Con subagentes, solo en L y con permiso.

### 5.6 Subdirectores: titular (T) y suplente (S) por paso

**engineering**

| Paso | T | S |
|---|---|---|
| Entender | superpowers:brainstorming | grilling (Matt, leído) |
| Spec | superpowers:writing-plans | to-spec + to-tickets (Matt, leídos) si es de varias sesiones |
| Diseño | codebase-design, domain-modeling (Matt) | architecture-patterns, api-design-principles, postgresql-table-design (wshobson) |
| Documentación de librerías | context7 | búsqueda web |
| Construir | tdd (Matt) | superpowers:test-driven-development |
| Convenciones del lenguaje | python-development / javascript-typescript (wshobson) | — |
| Depurar | superpowers:systematic-debugging | diagnosing-bugs (Matt) para regresiones y rendimiento |
| Verificar | superpowers:verification-before-completion | — |
| Revisar | code-review (Matt: estándares + spec) + ponytail-review | /istari:review en L |
| Cerrar | superpowers:finishing-a-development-branch, pr (Matt) | — |
| Ejecutar plan L | superpowers:subagent-driven-development | implement-spec (Matt, leído) |

**design**

| Paso | T | S |
|---|---|---|
| Contenido primero | preguntar al usuario | copywriting |
| Dirección visual única | ui-ux-pro-max → `DESIGN.md` como fuente única | impeccable (captura de un sistema existente) |
| Construir | frontend-design | impeccable |
| Buenas prácticas del stack | vercel-react-best-practices, vercel-composition-patterns (solo si es React) | — |
| Movimiento | animate | choreograph, gestures, apple-design |
| Quitar exceso | remove-animations, review-animations (leído) | — |
| Control de calidad | web-design-guidelines, break-ui, fix-layout-shift | emil-design-eng |
| Antes de publicar | unslop audit | — |
| Ver en navegador | agent-browser | webapp-testing (Playwright) |

**security** (base: seguridad-web de nova-cz, generalizada a cualquier stack)

Secretos, validación en el servidor, autenticación y sesiones, cabeceras, formularios y abuso (bots, límites), dependencias, revisión final. Herramientas:
- dependencias: supply-chain-risk-auditor;
- análisis estático: semgrep o codeql (Trail of Bits, solo llamados);
- backend: agentes de backend-api-security;
- revisión final: `/security-review`;
- avisos al editar: los hooks de security-guidance;
- se ofrece instalar git-guardrails-claude-code.

**content**

| Paso | T | S |
|---|---|---|
| Contexto | product-marketing | brand-voice |
| Investigar | customer-research | búsqueda web |
| Estrategia | content-strategy | — |
| Escribir | copywriting | — |
| Editar | copy-editing | — |
| Redes | social | — |
| SMS / WhatsApp | sms | — |
| Oferta | offers | marketing-psychology |
| Consejo | marketing-council | — |

**video**: video (estrategia) → remotion-video-creation | manim-video → video-editing.

**docs**: docx, pdf, pptx y xlsx (document-skills de Anthropic) · writing-for-agents · living-docs-governance · perfect-docs.

### 5.7 Registro de skills (`registry/skills.json`)

Una entrada por skill:

```json
{ "id": "tdd", "source": "mattpocock-skills@mattpocock", "area": "engineering",
  "step": "build", "role": "titular", "invocation": "skill | read-file | command",
  "license": "MIT", "risk": "ok | medium | critical", "notes": "" }
```

Es la **única fuente**. Los subdirectores citan solo lo que está en el registro y las pruebas lo verifican. `chief-of-staff` entra con `risk: critical` (Snyk: 3 hallazgos) y queda fuera de uso hasta que se revise.

### 5.8 Mapa del código (`/istari:map`)

Modos: `init` · `update` (solo lo que cambió desde el commit guardado) · `explain <área>` · `trace <flujo>` · `check` (solo lectura: dice si el mapa quedó viejo).

Proceso:
1. **Preguntar primero** (de codewiki): qué es el producto, para quién y qué no dice el código.
2. **Índice sin IA**: `bin/istari-map` lista funciones, clases y exportaciones con su archivo y línea. Usa expresiones regulares por lenguaje, con la marca `shortcut: regex, no parser; pasar a tree-sitter si el mapa necesita ser exacto`.
3. **Recorrido por niveles**, saltando lo generado, los tests y lo de terceros. **Freno: si hay más de 15 carpetas, pide permiso** (de egm-bootstrap).
4. **Por cada área**: leer, resumir, soltar y seguir (de codewiki), y dejar una ficha con interfaz, invariantes, efectos y archivos clave (de egm-bootstrap).
5. **Reglas y cálculos** (lo propio de Istari): cada regla de negocio con su fórmula, archivo:línea, la prueba que la cubre y su origen (quién la decidió y cuándo, si se sabe). Lo que no se pueda determinar va a `questions.md` como «abierta».
6. **Etiquetas de evidencia** en cada afirmación: *leído en el código* / *inferido* / *dicho por el usuario*.
7. **APK y apps compiladas**: descompilar con jadx (patrón de android-reverse-engineering-skill), **solo apps propias o con autorización escrita**; si no, se niega.

Salida en el proyecto:

```
.istari/map/
  INDEX.md      corto (≤ 150 líneas): qué hay y dónde buscar
  symbols.md    función → archivo:línea (lo genera el script)
  areas/*.md    una ficha por área
  rules.md      reglas y cálculos
  flows/*.md    recorridos de punta a punta
  glossary.md   términos del negocio
  questions.md  lo que el código no dijo: cada pregunta con estado «abierta» o «respondida» y la respuesta del usuario
  meta.json     commit, fecha, versión de Istari
```
Los nombres van en inglés (el plugin es público y en inglés primero); el contenido se escribe en el idioma del usuario.

`setup` ofrece agregar al `CLAUDE.md` del proyecto: «Before searching the code, read `.istari/map/INDEX.md`». El hook de inicio avisa en una línea si el mapa va N commits atrás.

### 5.9 `/istari:setup`

Analiza el proyecto con claude-automation-recommender y codebase-onboarding. Pregunta stack, hosting, cómo se despliega, comandos de prueba e idioma. Escribe `.istari/profile.md`, ofrece `map init` y la línea para el `CLAUDE.md`, y ofrece correr `install-extras`.

### 5.10 `/istari:maintain`

1. Actualiza marketplaces y plugins (`claude plugin marketplace update`, `claude plugin update`) y lo instalado por `npx skills`.
2. Compara lo instalado con el registro y reporta: skills nuevas, faltantes, nombres duplicados, cambios de `disable-model-invocation`, de licencia o de riesgo (auditoría de skills.sh).
3. Propone cambios al registro y a los subdirectores. **Nunca los aplica solo.**

### 5.11 Hook de inicio

`SessionStart`: inyecta ≤ 15 líneas con el rol del director, la jerarquía y el aviso del mapa. Convive con los hooks de Superpowers y ponytail, y deja escrito que la jerarquía de Istari resuelve sus choques.

### 5.12 Instalación

1. `/plugin marketplace add <dueño>/istari`
2. `/plugin install istari@emory-studios`: las dependencias se instalan solas.
3. `/istari:setup` en cada proyecto. La primera vez ofrece `install-extras`: Vercel agent-skills por `npx skills`, agent-browser y agent-reach (opcional). Pide permiso antes.

Requisitos: Claude Code con soporte de dependencias de plugins (el constructor fija la versión mínima), Node 18+ y git.

**Dependencias iniciales**
- superpowers, frontend-design, security-guidance, claude-code-setup (@claude-plugins-official);
- backend-development, api-scaffolding, database-design, python-development, javascript-typescript, developer-essentials, backend-api-security (@claude-code-workflows);
- static-analysis, supply-chain-risk-auditor (@trailofbits);
- ui-ux-pro-max (@ui-ux-pro-max-skill);
- ponytail (@ponytail), unslop (@unslop), egm (@egm);
- mattpocock-skills (@mattpocock), emil (@emilkowalski), marketing-skills (@marketingskills), impeccable (@impeccable);
- document-skills (@anthropic-agent-skills).

Verificado en GitHub el 03-12-2026: `mattpocock/skills`, `emilkowalski/skills`, `coreyhaines31/marketingskills`, `pbakaus/impeccable` y `anthropics/skills` traen `.claude-plugin/marketplace.json` con esos plugins, así que sí pueden ser dependencias aunque en una máquina estén instalados como skills sueltas. Vercel agent-skills y agent-reach no tienen plugin y van a `install-extras`.

### 5.13 README, CHANGELOG, normas y créditos

- **README** (inglés y español): qué es, instalación paso a paso, requisitos, primer uso, comandos, cómo actualizar y prender el auto-update, desinstalar, problemas frecuentes (dependencias que no bajan, `context7` sin autorizar, agent-browser colgado en Windows, rutas con espacios, skills bloqueadas), créditos.
- **CHANGELOG.md**: secciones Added / Changed / Removed / **Skills** (altas, bajas y cambios de rol) / **Dependencies**. SemVer: mayor si cambian las normas o los comandos; menor si hay área, comando o skill nueva; parche para arreglos. Un tag por versión.
- **NORMS.md**: §5.3 completo.
- **CREDITS.md + NOTICE**: cada fuente, su licencia y qué se tomó; aviso de cambios en lo derivado de Apache.

### 5.14 Pruebas (`node --test`)

1. El registro es válido y cada skill citada en un `SKILL.md` existe en él.
2. Cada plugin del registro está en `dependencies`.
3. Cada fuente tiene licencia en `CREDITS.md`.
4. El frontmatter de cada skill es válido (`name`, largo de `description`).
5. **Privacidad**: ningún archivo contiene nombres de proyectos o personas privadas (lista negra local, fuera del repo).
6. La versión de `plugin.json` coincide con la primera entrada del CHANGELOG.
7. `istari-map` funciona sobre carpetas de ejemplo (fixtures) en JS, Python y Kotlin.

## 6. Decidido por el usuario (03-12-2026)

Manda en todo, con subdirectores por área y agentes según el caso · reemplaza a nova-cz usándolas como patrón · nunca supone stack ni hosting · Superpowers de base, más `tdd` de Matt, más EGM en lo grande, como un consejo · autonomía con permisos (§5.3) · subagentes solo en L, avisando y preguntando · haiku, sonnet y opus como en §5.4 · genérico, nada de proyectos privados · comandos en inglés y respuesta en el idioma del usuario · `maintain` propone sin aplicar · skills críticas: leerlas y pedir permiso · base de seguridad: seguridad-web · nombre Istari, de Emory Studios · README completo · basarse sin copiar, con créditos · `/istari:map` como en §5.8 · forma B.

**Respuestas al revisor (03-12-2026):**
- **Hooks de las dependencias:** se aceptan, porque son las voces del consejo, y el hook de Istari resuelve sus choques. context7 queda opcional (pide autorizar con `/mcp`): va en `install-extras`, no en `dependencies`.
- **nova-cz y otros directores:** su contenido se adapta dentro de Istari con crédito (MIT): seguridad-web es la base de `security`; el orden de pasos de ingenieria-pro y disenio-web-pro, y la regla de `DESIGN.md` como fuente única, pasan a `engineering` y `design`. No son dependencias. `setup` y `maintain` detectan directores que se activan solos y ofrecen desinstalarlos, con permiso; mientras sigan instalados, el hook indica que Istari manda.
- **Pruebas de comportamiento en la v0.1** con `claude plugin eval`, 5 casos: (1) una tarea S no usa subagentes ni consejo; (2) una tarea L pregunta antes de lanzar subagentes; (3) seguridad antes de publicar; (4) no supone Vercel ni ningún stack; (5) usa la suplente cuando falta una skill.

**Estado: aprobado por el usuario el 03-12-2026.**

## 7. Decisiones del constructor (marcadas para revisión)

- Carpeta `plugins/istari/` para poder pasar a la forma C sin mover nada.
- ECC **no** va como dependencia, porque su plugin trae todo ECC con hooks. brand-voice, codebase-onboarding, living-docs-governance, manim-video, remotion-video-creation y video-editing van en `install-extras`.
- Consejo en línea por defecto.
- Licencia de Istari: MIT (propuesta).
- Mapa en `.istari/map/` con nombres en inglés, versionado en git.
- **Skill que falta en la máquina** (el usuario no aceptó `install-extras` o una dependencia no bajó): el director usa la suplente y lo dice en una línea; si no hay suplente, ofrece instalarla. `istari-doctor` avisa, no bloquea.
- **Copias sueltas y en plugin a la vez**: quien ya tiene skills de Matt, Emil, Corey Haines o impeccable sueltas (por `npx skills`) tendrá además la copia del plugin (`mattpocock-skills:tdd`). `setup` y `maintain` lo detectan y ofrecen borrar las sueltas, con permiso. El registro usa los nombres con prefijo del plugin.

## 8. Pendiente

- Versión mínima de Claude Code.
- Buscar «Istari» en la base de marcas de EE. UU. (USPTO) antes de publicar.
