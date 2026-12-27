# cc_guerra.py — cálculo exacto de guerras de Conquer Club

[English](README.md) · **Español** · [Français](README.fr.md)

**Calculadora en el navegador:** https://gabrielcuello.github.io/conquerclub-guerras/
(no hace falta instalar nada). La página inicial está en inglés; también está en
[español](https://gabrielcuello.github.io/conquerclub-guerras/es.html) y en
[francés](https://gabrielcuello.github.io/conquerclub-guerras/fr.html).

`cc_guerra.py` calcula **de forma exacta** el resultado de una guerra de Risk con las
reglas de Conquer Club: un atacante con *A* tropas ataca a un defensor con *D* tropas,
batalla tras batalla, hasta que el defensor se queda sin tropas o el atacante se queda
con una sola. No hay simulación: la guerra se resuelve como una cadena de Markov
absorbente. Como en cada batalla disminuye el total de tropas a + d, ningún estado
(a, d) se repite y la cadena se resuelve exactamente recorriendo los estados en orden,
con un coste proporcional a A × D.

Para cada guerra da:

| Magnitud | Forma |
| --- | --- |
| Probabilidad de que gane el atacante / el defensor | número |
| Tropas perdidas por el atacante / por el defensor | (media, σ) y distribución completa |
| Tropas restantes de cada bando | (media, σ) |
| Duración de la guerra, en batallas (tiradas de dados) | (media, σ) y distribución completa |

**σ no es un error.** El cálculo es exacto, sin incertidumbre. σ es la desviación típica
de la distribución: cuánto varía el resultado de una guerra a otra.

Reglas: en cada batalla el atacante tira min(3, a − 1) dados y el defensor min(2, d).
Se comparan los dados de mayor a menor y los empates los gana el defensor. La variante
con hasta 3 dados de defensa se elige con `max_dados_defensor=3` (o `-m 3`).

Los scripts muestran los resultados, la ayuda y los errores en español (por defecto), inglés
o francés: con `--lang en` o `--lang fr` en la línea de comandos, o con `idioma("en")` o
`idioma("fr")` en Python.

## Varias regiones seguidas: `cc_avance.py`

`cc_avance.py` calcula, también de forma exacta, un ataque a **varias regiones una tras
otra**. Tras cada conquista el atacante deja 1 tropa en la región de la que sale y avanza
con todas las demás. Gana si conquista todas las regiones de la lista; pierde si se queda
con 1 sola tropa en la región desde la que ataca antes de terminar. Necesita
`cc_guerra.py` en la misma carpeta.

```bash
./cc_avance.py 20 5 3 2         # 20 tropas contra regiones con 5, 3 y 2, en ese orden
./cc_avance.py 20 5,3,2 -d      # lo mismo, con las distribuciones
```

```python
from cc_avance import avance

r = avance(20, [5, 3, 2])       # avance(atacante, defensores, max_dados_defensor=2, dist_batallas=False)
r.p_atacante                    # 0.9494: probabilidad de conquistarlas todas
r.perdidas_atacante             # (media, σ), en total
r.regiones[1].p_conquista       # probabilidad de llegar a conquistar la segunda
r.regiones[1].tropas_avance     # (media, σ) de las tropas que entran en ella, si se conquista
```

El resultado tiene los mismos campos que el de `guerra()` (véase la referencia rápida),
más `defensores` y `regiones`. Las tropas que el atacante deja por el camino no cuentan
como perdidas: están incluidas en `restantes_atacante`. El notebook
`guerras_avanzando.ipynb` contiene ejemplos con gráficos.

En la página web, este cálculo está en la pestaña «Varias regiones, avanzando».
Para compartirlo con un enlace: `?a=20&r=5,3,2&m=2`.

## Instalación

Para usar la calculadora web no hace falta instalar nada. Para usar el script en tu
ordenador basta con el archivo `cc_guerra.py`. Necesita **Python 3.8 o posterior** y
sólo usa la biblioteca estándar: no hace falta instalar numpy ni nada más. Para los
gráficos de los ejemplos con Jupyter hacen falta además `numpy` y `matplotlib`.

Descarga el repositorio completo:

```bash
git clone https://github.com/gabrielcuello/conquerclub-guerras.git
cd conquerclub-guerras
```

o sólo el script, desde el enlace «Descargar cc_guerra.py» de la página web o con:

```bash
curl -O https://gabrielcuello.github.io/conquerclub-guerras/cc_guerra.py
```

Comprueba la versión de Python:

```bash
python3 --version
```

En los ejemplos siguientes, «la carpeta del script» es la carpeta donde está
`cc_guerra.py` (por ejemplo, `conquerclub-guerras`).

## 0. Desde el navegador (página web)

Abre https://gabrielcuello.github.io/conquerclub-guerras/es.html, introduce las tropas de cada
bando y pulsa «Calcular guerra» o «Tabla de probabilidades». La primera vez tarda unos
segundos en cargar Python; después cada cálculo es casi instantáneo. Nada se envía a
ningún servidor: todo se calcula en tu navegador.

Se puede compartir un cálculo concreto con un enlace: añade `?a=20&d=20&m=2` a la
dirección (atacante, defensor y máximo de dados del defensor), o `&tabla=1` para la
tabla.

### Cómo funciona

`index.html` es una calculadora web que ejecuta **este mismo `cc_guerra.py`** en el
navegador con [Pyodide](https://pyodide.org) (Python compilado a WebAssembly). No hay
servidor ni traducción a JavaScript: si cambias el script, la página usa la versión nueva.

Archivos: `index.html` (inglés), `es.html` (español), `fr.html` (francés), `img/` (banderas), `css/estilo.css`, `js/app.js` (interfaz y gráficos, con los textos en los tres idiomas) y
`js/worker.js` (carga Python y llama a `guerra()`, `tabla()` y `avance()`).

Para probarla en tu ordenador hace falta un servidor local (abrir el archivo con doble
clic no funciona, porque el navegador no deja leer `cc_guerra.py` desde `file://`).
Desde la carpeta del repositorio:

```bash
python3 -m http.server 8000
# y abre http://localhost:8000
```

## 1. Desde la línea de comandos (ejecutable)

Una sola vez, desde la carpeta del script, dale permiso de ejecución:

```bash
chmod +x cc_guerra.py
```

Desde esa carpeta ya se puede ejecutar directamente:

```bash
./cc_guerra.py 20 20
```

```text
Atacante 20 vs defensor 20   (defensor máx. 2 dados)
  P(gana atacante)           =    0.5775
  P(gana defensor)           =    0.4225
  Pérdidas atacante          =   15.2482 ± 4.1075
  Pérdidas defensor          =   17.5646 ± 3.6019
  Tropas restantes atacante  =    4.7518 ± 4.1075
  Tropas restantes defensor  =    2.4354 ± 3.6019
  Batallas                   =   16.8711 ± 1.8410
  (± = desviación típica de la distribución en una guerra; el cálculo es exacto)
```

Opciones:

| Opción | Efecto |
| --- | --- |
| `-d`, `--distribuciones` | añade la distribución de tropas perdidas y de batallas |
| `-t`, `--tabla` | tabla de P(gana atacante) para todos los pares a ≤ A, d ≤ D |
| `-m N`, `--max-dados-defensor N` | máximo de dados del defensor: 1, 2 (por defecto) o 3 |
| `-l`, `--lang` | idioma de los textos: `es` (por defecto), `en` o `fr` |
| `-h`, `--help` | ayuda |
| `--version` | versión |

```bash
./cc_guerra.py 10 8 -d          # con distribuciones
./cc_guerra.py 12 10 --tabla    # P(gana atacante) para 2..12 contra 1..10
./cc_guerra.py 12 9 -m 3        # variante con 3 dados de defensa
```

### Usarlo desde cualquier carpeta (opcional)

Crea un enlace en una carpeta del `PATH`, por ejemplo `~/bin`:

```bash
mkdir -p ~/bin
ln -s "$PWD/cc_guerra.py" ~/bin/cc_guerra      # ejecútalo desde la carpeta del script
```

Si `~/bin` no está en el `PATH`, añádelo al archivo de arranque de tu shell
(`~/.zshrc` en zsh, la shell por defecto de macOS; `~/.bash_profile` en bash) y abre una
terminal nueva:

```bash
echo 'export PATH="$HOME/bin:$PATH"' >> ~/.zshrc
```

Desde entonces, en cualquier carpeta:

```bash
cc_guerra 20 20
```

La primera línea del script (`#!/usr/bin/env python3`) hace que se ejecute con el
primer `python3` del `PATH`. Como no necesita paquetes externos, vale cualquier Python
3.8 o posterior.

## 2. Como script de Python

### Ejecutarlo con el intérprete

Funciona sin `chmod` y con las mismas opciones que en el apartado 1:

```bash
python3 cc_guerra.py 20 20
python3 cc_guerra.py 10 8 --distribuciones
```

### Importarlo desde otro script

Pon `cc_guerra.py` en la misma carpeta que tu script (o en una carpeta del
`PYTHONPATH`) e impórtalo:

```python
# mi_analisis.py
from cc_guerra import guerra, tabla

r = guerra(20, 20)
print(r)                                  # el mismo resumen que en la terminal

media, sigma = r.perdidas_atacante
print(f"P(gana atacante) = {r.p_atacante:.4f}")
print(f"El atacante pierde {media:.2f} ± {sigma:.2f} tropas")
print(f"La guerra dura {r.batallas[0]:.2f} ± {r.batallas[1]:.2f} batallas")

# ¿Cuántas tropas necesito para ganar con P >= 0.9 contra 15 defensores?
t = tabla(60, 15)
a = next(a for a in range(2, 61) if t.p_atacante[a][15] >= 0.9)
print(f"Hacen falta {a} tropas (P = {t.p_atacante[a][15]:.3f})")
```

Si `cc_guerra.py` está en otra carpeta, añádela al camino de búsqueda antes de
importarlo:

```python
import sys
sys.path.append("/ruta/a/la/carpeta/del/script")
from cc_guerra import guerra
```

## 3. En un notebook de Jupyter

Con el notebook en la misma carpeta que `cc_guerra.py` (si no, usa el `sys.path.append`
del apartado anterior):

```python
from cc_guerra import guerra, tabla

guerra(20, 20)            # como última línea de la celda, muestra el resumen
```

Los resultados se manejan igual que en un script:

```python
r = guerra(50, 70, dist_batallas=True)
r.p_atacante, r.perdidas_defensor, r.batallas
```

También se puede ejecutar como desde la terminal, con la orden mágica `%run`:

```python
%run cc_guerra.py 20 20 -d
```

Si modificas `cc_guerra.py` con el notebook abierto, vuelve a cargarlo (o reinicia el
kernel):

```python
import importlib, cc_guerra
importlib.reload(cc_guerra)
from cc_guerra import guerra, tabla
```

### Ejemplo: distribución de pérdidas y de batallas

```python
import numpy as np
import matplotlib.pyplot as plt
from cc_guerra import guerra

r = guerra(20, 20, dist_batallas=True)

fig, axs = plt.subplots(1, 3, figsize=(15, 4))
for ax, dist, (m, s), etiqueta in [
        (axs[0], r.dist_atacante, r.perdidas_atacante, "tropas perdidas por el atacante"),
        (axs[1], r.dist_defensor, r.perdidas_defensor, "tropas perdidas por el defensor"),
        (axs[2], r.dist_batallas, r.batallas, "número de batallas")]:
    ax.bar(np.arange(len(dist)), dist)
    ax.axvline(m, color="k", lw=1, label=f"media = {m:.2f}, σ = {s:.2f}")
    ax.axvspan(m - s, m + s, color="gray", alpha=0.2)
    ax.set_xlabel(etiqueta); ax.set_ylabel("probabilidad"); ax.legend()
plt.tight_layout(); plt.show()
```

### Ejemplo: mapas para todos los pares a la vez

`tabla(A, D)` calcula de una sola vez todos los pares (a, d) con a ≤ A y d ≤ D. Es mucho
más rápido que llamar a `guerra()` para cada par: 100 × 100 tarda unos 0.02 s.

```python
import numpy as np
import matplotlib.pyplot as plt
from cc_guerra import tabla

t = tabla(100, 100)
a = np.arange(2, 101)                 # filas válidas: a = 2..100
d = np.arange(1, 101)                 # columnas válidas: d = 1..100

fig, axs = plt.subplots(1, 3, figsize=(18, 5))
for ax, campo, titulo in [(axs[0], t.p_atacante, "P(gana atacante)"),
                          (axs[1], t.perdidas_atacante, "Pérdidas del atacante (media)"),
                          (axs[2], t.batallas, "Batallas (media)")]:
    Z = np.array(campo)[2:, 1:]       # matriz [a, d] sin las filas/columnas triviales
    m = ax.pcolormesh(a, d, Z.T, shading="auto", cmap="viridis")
    ax.set_xlabel("tropas del atacante"); ax.set_ylabel("tropas del defensor")
    ax.set_title(titulo); fig.colorbar(m, ax=ax)
plt.tight_layout(); plt.show()
```

## Referencia rápida

### `guerra(atacante, defensor, max_dados_defensor=2, dist_batallas=False)`

Devuelve un objeto `Resultado` con estos atributos:

| Atributo | Contenido |
| --- | --- |
| `p_atacante`, `p_defensor` | probabilidad de ganar |
| `perdidas_atacante`, `perdidas_defensor` | (media, σ) de las tropas perdidas |
| `restantes_atacante`, `restantes_defensor` | (media, σ) de las tropas que quedan |
| `batallas` | (media, σ) del número de batallas |
| `dist_atacante[k]` | P(el atacante pierde k tropas), k = 0 … A − 1 |
| `dist_defensor[k]` | P(el defensor pierde k tropas), k = 0 … D |
| `dist_batallas[t]` | P(la guerra dura t batallas), t = 0 … A + D − 2; sólo con `dist_batallas=True` (si no, `None`) |

Si gana el defensor, al atacante le queda 1 tropa en el territorio de origen, así que
sus pérdidas máximas son A − 1. Al conquistar, el atacante debe mover al menos una
tropa y dejar al menos una.

### `tabla(max_atacante, max_defensor, max_dados_defensor=2)`

Devuelve un objeto `Tabla`. Cada campo es una lista de listas indexada `[a][d]`;
`np.array(campo)` tiene forma `(max_atacante + 1, max_defensor + 1)`:

`p_atacante`, `perdidas_atacante`, `sigma_perdidas_atacante`, `perdidas_defensor`,
`sigma_perdidas_defensor`, `batallas`, `sigma_batallas`.

La fila `a = 0` no tiene sentido (`nan`). La fila `a = 1` y la columna `d = 0` son
guerras ya terminadas, con P = 0 o 1 y pérdidas y batallas nulas.

### `prob_batalla(dados_atacante, dados_defensor)`

Probabilidades exactas de una sola batalla, como fracciones:

```python
>>> from cc_guerra import prob_batalla
>>> prob_batalla(3, 2)
{(0, 2): Fraction(1445, 3888), (1, 1): Fraction(2611, 7776), (2, 0): Fraction(2275, 7776)}
```

La clave es (tropas que pierde el atacante, tropas que pierde el defensor).

### `idioma(codigo=None)`

Elige el idioma de los textos (`"es"`, `"en"` o `"fr"`) para los dos scripts y devuelve el
actual. Sin argumento, sólo lo devuelve.

## Rendimiento y precisión

| Cálculo | 100 contra 100 | 1000 contra 1000 |
| --- | --- | --- |
| `guerra()` | 0.01 s | 0.3–0.4 s |
| `guerra(..., dist_batallas=True)` | 0.01 s | 2–4 s |
| `tabla()`, todos los pares | 0.02 s | unos 2 s |

Tiempos medidos en un Mac con Python 3.11 y 3.15. En la página web, Python corre en
WebAssembly y es algo más lento (unas 2–3 veces).

Los resultados se validaron frente a una simulación Monte Carlo y frente a una versión
anterior del cálculo exacto (coinciden hasta ~1e−11), y `tabla()` coincide con
`guerra()` hasta ~1e−13. Las σ se calculan de forma numéricamente estable, sin restar
E[X²] − E[X]².
