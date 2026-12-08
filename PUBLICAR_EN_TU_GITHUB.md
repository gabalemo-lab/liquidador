# Publicar el liquidador en tu GitHub (gabalemo-lab)

Ya tenés la cuenta con 3 repos públicos (`factura`, `cotizador`, `sorteoscoope7sm`), así que no hay que
crear nada nuevo de cero: **un repositorio público más, sólo para el liquidador**, y listo.

---

## Paso 1 — Crear el repositorio

1. En GitHub: **+** (arriba a la derecha) → **New repository**.
2. Nombre: **`liquidador`** (así queda la dirección prolija).
3. **Public** (importante: GitHub Pages en repos privados necesita plan Enterprise).
4. **No** marques "Add a README" (subimos los archivos nosotros).
5. **Create repository**.

Te va a quedar: `https://github.com/gabalemo-lab/liquidador`

---

## Paso 2 — Subir los archivos

Subí **el contenido** de la carpeta `paquete_actualizacion` (no la carpeta en sí). En GitHub:
**Add file → Upload files** y arrastrá todo. La estructura tiene que quedar así:

```
index.html
.github/workflows/escalas.yml      ← el robot diario
bot/actualizar-escalas.js
bot/escalas.json
bot/aportes.json
bot/estado.json
escalas/_index.json                ← el índice que lee el programa
COMO_ACTUALIZAR.md
GUIA_AVISO_AUTOMATICO.md
LEEME_escalas.md
```

> Ojo con `.github`: es una carpeta oculta y el cargador de archivos a veces la saltea. Si no aparece,
> creala a mano con **Add file → Create new file** y escribí la ruta completa:
> `.github/workflows/escalas.yml`, pegando el contenido del archivo.

---

## Paso 3 — Activar GitHub Pages

**Settings → Pages** → en *Source* elegí **Deploy from a branch** → Branch: **main** → carpeta **/ (root)**
→ **Save**. Tarda un minuto. Queda publicado en:

```
https://gabalemo-lab.github.io/liquidador/
```

Y el índice (el que necesita el programa) queda en:

```
https://gabalemo-lab.github.io/liquidador/escalas/_index.json
```

*(Hoy ese dominio da 404 porque ningún repo tiene Pages activado; recién existe cuando lo activás.)*

---

## Paso 4 — Enchufar el programa

1. Abrí `index.html` (el del disco, no el de la web).
2. Pestaña **📋 Convenios & escalas** → **🔄 Actualización automática**.
3. Pegá: `https://gabalemo-lab.github.io/liquidador/escalas/_index.json`
4. **Guardar dirección** → **🔄 Buscar actualizaciones**.
5. Tiene que decir *"No hay escalas nuevas para los convenios cargados"*: es lo correcto, porque las
   escalas dic-2026 ya están en el programa.

---

## Paso 5 — Darle permisos al robot

**Settings → Actions → General → Workflow permissions** → **Read and write permissions** → **Save**.

Sin eso el robot puede leer las fuentes pero no puede publicar el índice ni abrir el aviso.

Después: pestaña **Actions** → *Aviso de escalas nuevas* → **Run workflow** (a mano, para la primera prueba).
De ahí en adelante corre solo todos los días a las 9:15 de Argentina.

---

## Qué NO poner en ese repo

- **Tus datos**: empresas, sueldos de la empleada, CUIL, recibos. Nada de eso va acá. Vive en tu navegador
  y en el JSON que exportás. El repo público tiene **sólo el programa y las escalas**.
- **El repo `factura`**: ahí tenés `arca-server.js` y `package.json` (un servidor Node). Si activás Pages
  sobre ese repo, GitHub va a intentar publicar un sitio que no es y te va a mezclar las cosas. Dejalo como
  está y usá el repo nuevo.

---

## Si querés separar todavía más

Se puede hacer **dos repos**: `liquidador` (la app) y `liquidador-escalas` (el índice + el robot). Sirve si
más adelante querés actualizar las escalas sin tocar la app, o compartir el índice con otros liquidadores.
El único cambio es la dirección que pegás en el paso 4:

```
https://gabalemo-lab.github.io/liquidador-escalas/escalas/_index.json
```

Pero para lo que necesitás hoy, **un solo repo es más simple y menos cosas para que se desincronicen**.
