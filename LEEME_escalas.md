# Actualización automática de escalas — cómo publicar el índice

El liquidador consulta **un solo archivo JSON público** (el "índice") cuando apretás
*🔄 Buscar actualizaciones*. Nada se aplica solo: el programa te muestra qué escala
nueva hay, la variación contra la vigente y las validaciones, y vos aprobás.

## 1. Dónde vive el índice

Cualquier URL `https://` que devuelva JSON sirve:

- **GitHub Pages** (gratis, repo público): `https://TUUSUARIO.github.io/liquidador/escalas/_index.json`
- **Cloudflare Pages / Netlify** (gratis, admite repo privado)
- **Google Drive**: el archivo tiene que estar publicado como "cualquiera con el enlace"
  y usás la URL de descarga directa. Ojo: las URLs de Drive cambian si se reemplaza el
  archivo, así que para producción conviene GitHub Pages.

En la app: pestaña **Convenios → Actualización automática → Dirección del índice**, pegás
la URL y apretás *Guardar dirección*. Queda guardada en el navegador.

## 2. Formato del índice

```json
{
  "actualizado": "2026-12-08",
  "escalas": [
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
      ],
      "parametros": { "nr_pct": 0.022, "premio_concurrencia": 0.14 }
    }
  ]
}
```

Campos por categoría:

| Campo | Obligatorio | Qué es |
|---|---|---|
| `categoria` o `nro` | sí | Nombre tal como figura en la escala, o número de categoría. El programa lo mapea con el nombre cargado (acepta coincidencia parcial y por número). |
| `basico` | sí | Básico mensual (o valor hora en casas particulares). |
| `valor_hora` | no | Se usa para el control básico ÷ 190 en 329/2000. |
| `nr` | no | Suma no remunerativa del período. |
| `mensual` | no | **Solo casas particulares**: mínimo mensual de 48 hs. Va aparte del valor hora, porque la CNTCP publica los dos pisos. |

`convenio` se compara con el nombre del convenio cargado: alcanza con una parte
("servicios rapidos", "comercio", "casas particulares").

## 3. Qué valida el programa antes de dejarte aplicar

1. Cantidad de categorías leídas contra las que tiene el convenio.
2. Variación contra la escala vigente: avisa si alguna supera el 15 % o es negativa
   (señal típica de decimales mal leídos).
3. En 329/2000: que el valor hora coincida con básico ÷ 190 (±1 %).
4. Si la escala está homologada o es provisoria.
5. Al aplicar, solo escribe **ese período**: los meses ya liquidados no se tocan.

## 4. Ejemplo listo para probar

En `escalas_ejemplo/_index.json` hay un índice de muestra con dos escalas
(enero 2027 de Servicios Rápidos y de Casas Particulares) con importes **inventados**,
solo para ver el circuito funcionando. Subilo a un repo, activá Pages y pegá la URL.

## 5. El siguiente paso (el scraper)

Este índice lo puede escribir a mano una persona, o generarlo un robot. El robot,
cuando se implemente, corre en **GitHub Actions** una vez por día: baja el PDF o la
página oficial de cada convenio, extrae las tablas, normaliza a este mismo JSON,
pasa las validaciones del punto 3 y lo publica. Si algo no cierra, no publica y avisa.
