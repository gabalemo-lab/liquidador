# 🤖 El robot que avisa cuando hay escala nueva

Esto es lo que te avisa **sin que tengas que acordarte de buscar nada**: todos los días a las 9 de la
mañana (hora Argentina) un robot entra a las fuentes de los 5 convenios, compara con la última escala que ya
conocés y, si hay algo nuevo, **te lo avisa en el programa y por mail de GitHub**.

Nadie aplica importes por vos: el robot **sólo mira y avisa**. Vos abrís el liquidador, mirás el detalle,
comparás con el PDF oficial y recién ahí apretás **Aplicar**.

---

## Lo que ya está armado (y probado)

| Pieza | Qué hace |
|---|---|
| `bot/actualizar-escalas.js` | Lee las 5 fuentes, compara con `bot/estado.json` y escribe el índice `escalas/_index.json` si hay novedad. Valida que la variación esté entre −2 % y +30 %: si salta más, **no publica** y avisa que hay que revisar. |
| `bot/estado.json` | La foto de la última escala conocida de cada convenio. **No borrar.** |
| `bot/escalas.json` | Las 5 direcciones que revisa. Si mañana cambia una página, se edita acá. |
| `.github/workflows/escalas.yml
| `index.html` → *🔄 Actualización automática* | Consulta el índice, muestra el cartel y el detalle con variación y validaciones. |

**Corrida real de hoy (8/12/2026):** leyó bien los 5 convenios y no encontró novedades, porque las escalas
que ya tiene el programa (dic-2026) son las últimas publicadas. Para probar el circuito completo se simuló
que faltaba una escala: el robot la detectó, la publicó en el índice y el programa mostró el cartel de aviso
con el número al lado del logo. Después se restauró el estado real.

---

## Probarlo en tu PC (2 minutos)

Necesitás Node 18 o superior (https://nodejs.org → versión LTS).

```bash
cd C:\ruta\al\liquidador
node bot/actualizar-escalas.js
```

- Si dice **“Sin novedades”**, todo al día.
- Si dice **“NOVEDAD …”**, aparece la escala nueva y se actualiza `escalas/_index.json`.

Para que lo revise Windows todos los días sin abrir GitHub, creá una tarea programada
(Programador de tareas → Crear tarea básica → Diariamente → Iniciar un programa):

```
Programa:   C:\Program Files\nodejs\node.exe
Argumentos: C:\ruta\al\liquidador\bot\actualizar-escalas.js
Iniciar en: C:\ruta\al\liquidador
```

---

## Que el aviso llegue a tu mail (GitHub Actions)

1. Creá un repositorio **público** en GitHub (ej. `liquidador`).
2. Subí estas carpetas/archivos:

```
index.html
escalas/_index.json
bot/actualizar-escalas.js
bot/estado.json
bot/escalas.json
.github/workflows/escalas.yml      ← la carpeta .github va en la RAÍZ del repo
```

En la carpeta `paquete_actualizacion` ya viene todo con esa estructura: arrastrás el contenido a GitHub y
queda bien. (El archivo del robot está en `bot/`, y `actualizar-escalas.js` busca el índice en `../escalas/`,
o sea en la raíz.)

3. Una vez subido, andá a **Settings → Actions → General → Workflow permissions** y marcá
   **Read and write permissions** (lo necesita para publicar el índice y abrir el aviso).
4. Probá a mano: pestaña **Actions → Aviso de escalas nuevas → Run workflow**.
5. Listo: corre solo todos los días **12:15 UTC (9:15 de Argentina)**.

**Cómo te enterás:**
- GitHub te abre un *issue* con el título **🚨 Escala nueva detectada** y el detalle (convenio, categoría,
  importe, desde cuándo, variación). Si ya había uno abierto, comenta ahí en vez de abrir otro.
- GitHub te manda mail de ese issue (tenés las notificaciones por mail activadas por defecto). En la app de
  GitHub en el celular te llega como notificación push.
- Cuando la revisás y aplicás (o descartás), al día siguiente el robot ve que ya está y **cierra el issue solo**.
- Si una página no se puede leer, el issue dice **“⚠️ problema”** con el convenio: es el aviso de que hay que
  mirar a mano, no de que haya aumento.

**Y en el programa:** al abrirlo consulta el índice (una vez por día) y muestra:

- un **chip amarillo al lado del logo** con la cantidad de escalas nuevas sin revisar;
- una **banda arriba del contenido**: *🔔 Escala nueva detectada — Empleados de Comercio 2027-01*, con
  **Revisar ahora** y **Ahora no**;
- al revisar: la tabla de categorías con importe vigente, importe nuevo y variación, más las validaciones
  (categorías leídas, variación fuera de banda, valor hora ≠ básico ÷ 190, homologación);
- **Aplicar** guarda con historial (sólo ese período, los meses ya liquidados no se tocan) o **Descartar**,
  que la marca como revisada y no vuelve a molestar.

Si no hay internet o el índice no responde, el programa **no dice nada** y sigue funcionando con lo cargado.
Nunca se queda esperando.

---

## Lo importante (leelo una vez)

- La fuente del robot es una página de **referencia** (asistentelaboralargentino.com), **no la resolución
  oficial**. Sirve para enterarte rápido; el número que se liquida se confirma contra el PDF del sindicato o
  del CNTCP. Por eso todo lo que detecta entra **sin homologar** y con la aclaración de que hay que verificar.
- En **casas particulares** el robot detecta bien los **mínimos mensuales** (las 9 categorías salen de una
  tabla ordenada), pero **el valor hora no se puede derivar del mensual**: ese se carga a mano desde el anexo
  del CNTCP. El índice lo dice expresamente en la nota de la escala.
- En los otros convenios el robot trae, por ahora, **la categoría de referencia** (la primera de la tabla:
  Maestro Pastelero en fast food, Maestranza A en comercio, Cat. 1-D en gastronómicos, Oficial Especializado
  Zona A en construcción). Alcanza para saber que salió la paritaria; el resto de las categorías se cargan con
  **📈 Actualizar importes a mano** (ponés el % y se aplica a todo) o con la planilla CSV.
- **GitHub no actualiza nada por sí solo**: lo que corre es el workflow de Actions. Sin ese archivo, el repo es
  sólo un lugar donde el índice tiene una dirección pública.
- Nada de esto reemplaza tu control: si el robot se equivoca de categoría o de decimales, las validaciones y
  el botón *Descartar* están para eso.

---

## Cuando cambie una fuente

Editá `bot/escalas.json`: cada convenio tiene `convenio`, `nombre` y `url`. Las claves de `convenio` tienen
que ser **exactamente** `servicios rapidos`, `comercio`, `gastronomicos`, `construccion`, `casas particulares`
(así las reconoce el programa). Después corré el bot a mano una vez y fijate que diga “Sin novedades”: si dice
“no pude leer”, la página cambió de formato y hay que ajustar la lectura.
