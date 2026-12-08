# Cómo actualizar el liquidador (guía corta)

## Qué hay en esta carpeta

| Archivo | Para qué sirve |
|---|---|
| `index.html` | **El programa.** Un solo archivo. Se abre con doble clic en Chrome o Edge. Guarda todo en el navegador de tu PC. |
| `_index.json` | **El aviso de paritarias.** Lista las escalas con su período, fuente e importes (5 convenios, 119 categorías, dic-2026). Es lo único que se publica online. No tiene datos de personas. |
| `LEEME_escalas.md` | Detalle técnico del formato del índice, para cuando quieras editarlo a mano. |

---

## Paso 1 — Usar el programa en la PC

1. Bajá `index.html` a una carpeta (por ejemplo `Documentos\Liquidador`).
2. Doble clic. Se abre en el navegador.
3. Cargá empresa y empleados. Todo queda guardado en ese navegador.
4. **Una vez por mes**: botón `⬇ Exportar datos (JSON)` y guardá el archivo en tu carpeta de Drive.
   El nombre ya sale con empresa y fecha: `LiquidadorAR_Mi_Empresa_2026-12-08_0022.json`.

> El programa **no necesita internet** para liquidar. Solo lo usa si apretás `🔄 Buscar actualizaciones`.

---

## Paso 2 — Actualizar los importes cuando sale una paritaria (tres caminos)

### A) Con un porcentaje (lo más rápido, 30 segundos)

Convenios → **Actualizar importes a mano**

1. Período que se actualiza: `2027-01`
2. % de aumento: `1,6`
3. `Aplicar %`

Actualiza básico y suma NR de todas las categorías del convenio **solo para ese período**.
Los meses ya liquidados no se tocan.

### B) Con la planilla oficial del sindicato

Convenios → `📥 Subir planilla de escala (CSV/TSV)`

1. Copiá la tabla de la escala a Excel y guardala como CSV.
2. Columnas: `Categoria;Basico;Suma NR;Periodo`
3. Subila. El programa reconoce categorías por nombre o por número (`11 - Cocinero`),
   entiende comas y puntos decimales, y te avisa si alguna fila no la pudo mapear.

### C) Con el índice publicado (automático con aprobación)

Convenios → **🔄 Actualización automática**

1. Pegá la dirección del índice (una sola vez) y `Guardar dirección`.
2. `🔄 Buscar actualizaciones`.
3. Si hay algo nuevo: `Revisar` → mirás la variación por categoría y las validaciones → `Aplicar`.
4. Si no hay nada nuevo, dice **"No hay escalas nuevas"** y lista lo que ya está aplicado.

---

## Paso 3 — Publicar el índice en GitHub (una sola vez)

Solo si querés usar el camino C.

1. GitHub → **New repository** → nombre `liquidador` → **Public** → Create.
2. **Add file → Upload files** → subí `_index.json` dentro de una carpeta llamada `escalas`.
3. **Settings → Pages** → Source: `Deploy from a branch` → Branch `main`, carpeta `/root` → Save.
4. En un minuto la URL queda así:
   `https://TUUSUARIO.github.io/liquidador/escalas/_index.json`
5. Pegala en el programa y `Guardar dirección`.

Verificado: GitHub Pages y `raw.githubusercontent.com` devuelven `access-control-allow-origin: *`,
así que la app puede leer el índice incluso abierta como archivo local.

---

## Paso 4 — Agregar una escala nueva al índice

Abrí `_index.json` en GitHub (lápiz), y dentro de `"escalas": [ ... ]` agregá un bloque:

```json
{
  "id": "servicios-rapidos-2027-01",
  "convenio": "servicios rapidos",
  "periodo": "2027-01",
  "fuente": {
    "tipo": "escala sindical",
    "url": "https://pasteleros.org/escalas",
    "publicado": "2026-12-20",
    "homologada": false
  },
  "categorias": [
    { "nro": 11, "categoria": "11 - Cocinero", "basico": 2060000.50, "valor_hora": 10842.11, "nr": 45320 }
  ]
}
```

`Commit changes` y listo: en la app aparece como **nueva** y te ofrece `Revisar`.

Campos: `convenio` alcanza con una parte del nombre (`comercio`, `casas particulares`,
`servicios rapidos`, `gastronomicos`, `construccion`). En casas particulares, además del
`basico` (valor hora) se puede cargar `mensual` con el mínimo de 48 hs.

---

## Qué valida antes de dejarte aplicar

- Cantidad de categorías leídas contra las que tiene el convenio.
- Variación contra la escala vigente: avisa si alguna supera el 15 % o baja.
- En fast food: que el valor hora coincida con básico ÷ 190 (±1 %).
- Si la escala está homologada o es provisoria.

## Dos cosas para no olvidar

- **Los datos de tus empleados nunca salen de tu PC.** El repo solo tiene escalas.
- **El navegador puede borrar los datos** si limpiás caché o usás modo incógnito.
  Exportá el JSON una vez por mes y guardalo en Drive. El PDF del recibo, en la misma carpeta.

---

## 🤖 Que te avise solo cuando sale una escala nueva

Está armado y probado: un robot revisa a diario las fuentes de los 5 convenios y te avisa **en el programa**
(chip al lado del logo + banda de aviso) y **por mail de GitHub**. Nunca aplica nada solo: vos revisás y aprobás.

Guía paso a paso: **GUIA_AVISO_AUTOMATICO.md**.

---

## 💾 ¿Qué pasa con mis datos si bajo una versión nueva del programa?

**No se pierden.** Los datos (empresa, empleados, casa particular, escalas que cargaste) **no están dentro
del archivo `index.html`**: el navegador los guarda aparte, en el almacenamiento local (`localStorage`) de
ese navegador. Podés reemplazar el archivo todas las veces que quieras y los datos siguen ahí.

Lo importante:

| Situación | ¿Se ven los datos? |
|---|---|
| Bajo `index.html` nuevo a la misma carpeta, con el mismo nombre (Chrome / Edge / Safari) | ✅ Sí, no hay que hacer nada |
| Lo guardo con otro nombre o en otra carpeta (Chrome / Edge / Safari) | ✅ Sí: esos navegadores comparten un único almacén para los archivos abiertos desde el disco |
| Uso **Firefox** | ⚠️ Firefox guarda por ruta de archivo: si lo movés o lo renombrás, el programa nuevo arranca vacío (los datos siguen en la ruta vieja). Guardá antes el respaldo |
| Abro el programa en **otro navegador**, modo incógnito u otra PC | ❌ No: el almacenamiento es de cada navegador y de cada equipo |
| Lo abro desde la vista previa del chat (http) en vez del archivo del disco | ❌ Son dos lugares distintos: la vista previa tiene sus propios datos |

### Red de seguridad (nueva)

- **Respaldo automático:** cada vez que abrís una versión nueva del archivo, el programa guarda una copia
  completa de lo que había antes. Si algo sale mal, pestaña **🏢 Empresa → 🛟 Respaldo** te dice qué
  contiene y te lo baja para volver atrás con **⬆ Importar datos**.
- **Aviso al actualizar:** la primera vez que abrís una versión nueva aparece una banda verde:
  *«Actualizaste el programa. Tus datos siguen acá: 1 empresa, 2 empleados…»* con el botón para bajar el respaldo.
- **Copia propia:** antes de cambiar de versión, aunque sea por las dudas, **⬇ Exportar datos (JSON)**.
  Ese archivo es la garantía real: sirve en cualquier navegador y en cualquier PC, y se recupera con
  **⬆ Importar datos** (que además te muestra una vista previa antes de pisar nada).

---

## 👨‍👩‍👧 Obra social: adherentes del grupo familiar (casas particulares)

Valores vigentes **desde el 1/8/2026 y hasta el período diciembre 2026** (se actualizan en febrero y agosto
con el IPC del semestre anterior):

| Concepto | Importe |
|---|---|
| Aporte de obra social del titular en el régimen de casas particulares (16 hs o más) | **$ 25.694,55** |
| Por cada integrante del grupo familiar (cónyuge o hijo) | **$ 25.694,55** |
| Piso de aportes para acceder a las prestaciones (PMO) | $ 25.694,55 |

- El aporte de los adherentes es **voluntario** y **no va dentro de la cuota del F.102/RT**: se paga aparte con
  **F.575/RT o VEP**, y el 15 % se destina al Fondo Solidario de Redistribución (RG ARCA 5912/2026, art. 3 inc. b).
- Si la persona trabaja **menos de 16 hs semanales**, el aporte del tramo no llega al piso: la diferencia
  ($ 21.831,25 con 12 a 15 hs, $ 23.609,70 con menos de 12 hs) también es aporte voluntario, y es lo que
  habilita la cobertura.
- En el programa: **Datos del empleado → Adherentes obra social** (se toma el mayor entre ese campo y
  cónyuge + hijos, para no contarlos dos veces). El importe aparece en **🧾 F.102/RT casas** y como fila aparte
  en el anexo de costo del recibo, separado de la cuota del F.102/RT.


---

## 🧾 Códigos del F.575/RT (aportes voluntarios de casas particulares)

| Qué se paga | Impuesto | Concepto | Subconcepto | Descripción en el formulario |
|---|---|---|---|---|
| **Adherente / grupo familiar** | **947** | **894** | **894** | Adherentes |
| Diferencia de obra social (titular) hasta el piso de 16 hs | **947** | **895** | **895** | Diferencia de aportes y adherentes |
| Diferencia de jubilación hasta el piso de 16 hs | **946** | **896** | **896** | Diferencia de contribuciones |
| Aporte voluntario al régimen jubilatorio | 945 | 892 | 892 | Aporte voluntario (mínimo $ 33) |
| Intereses resarcitorios | igual que el concepto | | 051 | Intereses resarcitorios |
| Intereses capitalizables | igual que el concepto | | 052 | Intereses capitalizables |
| Cobertura grupo familiar primario (sólo hasta enero de 2006) | 947 | 893 | 893 | Cobertura grupo familiar primario |
| Diferencia de ART | 786 | 932 | 932 | Diferencia de Aseguradora de Riesgos del Trabajo |

- Los **mismos códigos** sirven para el **VEP**: *Presentación de DDJJ y Pagos → Nuevo VEP* → **CUIL de la
  trabajadora** (no el CUIT del empleador) → grupo «Casas Particulares - Ley 26.844» → «Pago otros
  conceptos» → Impuesto **947** / concepto **894** / subconcepto **894**.
- No se cargan en el mismo renglón: **947/895/895** es la diferencia del titular, **947/894/894** el adherente.
- Vencimientos: obligatorios del F.102/RT hasta el **día 10**; los voluntarios hasta el **día 15**.
- El **15 %** de los aportes voluntarios va al Fondo Solidario de Redistribución (RG ARCA 5912/2026).

## 🔄 Que se actualicen solos (febrero y agosto)

El robot revisa la tabla de aportes de ARCA junto con las escalas. Si sale una tabla nueva:
1. publica el bloque `aportesCasas` en `escalas/_index.json`;
2. abre el issue de aviso en GitHub;
3. en el programa aparece una banda **«🧾 ARCA publicó los aportes de casas particulares…»** con
   **Aplicar valores nuevos** / **Mantener los actuales**. Nada cambia hasta que lo apruebes.

También se pueden cargar a mano en **Empresa → Aportes de casas particulares** (los 3 tramos, obra social,
jubilación y ART), sin tocar el programa, con botón para volver a los valores de ARCA de nov-2026.

**Ojo con la fecha:** el robot lee la tabla de una página de referencia que muestra el período en curso, no la
fecha "vigente desde". Por eso, entre febrero y agosto puede avisar un cambio de mes antes de que rija. El
cartel muestra el período que leyó — si no coincide con el mes en que empieza a regir, usá **Mantener los
actuales** y cargalos a mano cuando corresponda (o esperá al PDF de ARCA).
