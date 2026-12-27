# cc_guerra.py — exact calculation of Conquer Club wars

**English** · [Español](README.es.md) · [Français](README.fr.md)

**Browser calculator:** https://gabrielcuello.github.io/conquerclub-guerras/
(nothing to install). The home page is in English; it is also available in
[Spanish](https://gabrielcuello.github.io/conquerclub-guerras/es.html) and
[French](https://gabrielcuello.github.io/conquerclub-guerras/fr.html).

`cc_guerra.py` calculates the **exact** outcome of a Risk war under Conquer Club rules:
an attacker with *A* troops assaults a defender with *D* troops, battle after battle,
until the defender has no troops left or the attacker is down to one. There is no
simulation: the war is solved as an absorbing Markov chain. Since every battle reduces
the total number of troops a + d, no state (a, d) is ever repeated, and the chain is
solved exactly by visiting the states in order, at a cost proportional to A × D.

For each war it gives:

| Quantity | Form |
| --- | --- |
| Probability that the attacker / the defender wins | number |
| Troops lost by the attacker / by the defender | (mean, σ) and full distribution |
| Troops remaining on each side | (mean, σ) |
| Length of the war, in battles (dice rolls) | (mean, σ) and full distribution |

**σ is not an error.** The calculation is exact, with no uncertainty. σ is the standard
deviation of the distribution: how much the result varies from one war to another.

Rules: in each battle the attacker rolls min(3, a − 1) dice and the defender min(2, d).
Dice are compared from highest to lowest, and the defender wins ties. The variant with up
to 3 defending dice is selected with `max_dados_defensor=3` (or `-m 3`).

The scripts print their results, help and error messages in Spanish (the default), English
or French: use `--lang en` on the command line, or `idioma("en")` in Python. The names of
functions, attributes and options are always in Spanish. The most common words are *guerra*
(war), *avance* (advance), *tabla* (table), *atacante* (attacker), *defensor* (defender),
*perdidas* (losses), *restantes* (remaining), *batallas* (battles) and *dados* (dice).

## Several regions in a row: `cc_avance.py`

`cc_avance.py` calculates, also exactly, an assault on **several regions one after
another**. After each conquest the attacker leaves 1 troop in the region it came from and
advances with all the others. The attacker wins by conquering every region in the list,
and loses if left with a single troop in the region it is attacking from before finishing.
It needs `cc_guerra.py` in the same folder.

```bash
./cc_avance.py 20 5 3 2         # 20 troops against regions with 5, 3 and 2, in that order
./cc_avance.py 20 5,3,2 -d      # the same, with the distributions
```

```python
from cc_avance import avance

r = avance(20, [5, 3, 2])       # avance(atacante, defensores, max_dados_defensor=2, dist_batallas=False)
r.p_atacante                    # 0.9494: probability of conquering them all
r.perdidas_atacante             # (mean, σ), in total
r.regiones[1].p_conquista       # probability of getting to conquer the second one
r.regiones[1].tropas_avance     # (mean, σ) of the troops moving into it, if conquered
```

The result has the same fields as that of `guerra()` (see the quick reference), plus
`defensores` and `regiones`. Troops the attacker leaves behind along the way do not count
as lost: they are included in `restantes_atacante`. The notebook
`guerras_avanzando_en.ipynb` contains examples with plots.

On the web page, this calculation is in the “Several regions, advancing” tab.
To share it with a link: `?a=20&r=5,3,2&m=2`.

## Installation

The web calculator needs no installation. To use the script on your computer, the file
`cc_guerra.py` is all you need. It requires **Python 3.8 or later** and uses only the
standard library: there is no need to install numpy or anything else. The plots in the
Jupyter examples also need `numpy` and `matplotlib`.

Download the whole repository:

```bash
git clone https://github.com/gabrielcuello/conquerclub-guerras.git
cd conquerclub-guerras
```

or just the script, from the “Download cc_guerra.py” link on the web page or with:

```bash
curl -O https://gabrielcuello.github.io/conquerclub-guerras/cc_guerra.py
```

Check your Python version:

```bash
python3 --version
```

In the examples below, “the script folder” is the folder containing `cc_guerra.py`
(for example, `conquerclub-guerras`).

## 0. From the browser (web page)

Open https://gabrielcuello.github.io/conquerclub-guerras/, enter the troops on each side
and press “Calculate war” or “Probability table”. The first time, Python takes a few
seconds to load; after that each calculation is almost instantaneous. Nothing is sent to
any server: everything is calculated in your browser.

You can share a specific calculation with a link: add `?a=20&d=20&m=2` to the address
(attacker, defender and maximum number of defender dice), plus `&tabla=1` for the table.

### How it works

`index.html` is a web calculator that runs **this very `cc_guerra.py`** in the browser
with [Pyodide](https://pyodide.org) (Python compiled to WebAssembly). There is no server
and no translation to JavaScript: if you change the script, the page uses the new version.

Files: `index.html` (English), `es.html` (Spanish), `fr.html` (French), `img/` (flags), `css/estilo.css`, `js/app.js`
(interface and charts, with the texts in all three languages) and `js/worker.js` (loads Python
and calls `guerra()`, `tabla()` and `avance()`).

To try it on your computer you need a local server (opening the file with a double click
does not work, because the browser does not allow reading `cc_guerra.py` from `file://`).
From the repository folder:

```bash
python3 -m http.server 8000
# then open http://localhost:8000
```

## 1. From the command line (executable)

Once only, from the script folder, make it executable:

```bash
chmod +x cc_guerra.py
```

You can then run it directly from that folder:

```bash
./cc_guerra.py 20 20 --lang en
```

```text
Attacker 20 vs defender 20   (defender max. dice: 2)
  P(attacker wins)           =    0.5775
  P(defender wins)           =    0.4225
  Attacker losses            =   15.2482 ± 4.1075
  Defender losses            =   17.5646 ± 3.6019
  Attacker troops remaining  =    4.7518 ± 4.1075
  Defender troops remaining  =    2.4354 ± 3.6019
  Battles                    =   16.8711 ± 1.8410
  (± = standard deviation of the distribution in one war; the calculation is exact)
```

Options:

| Option | Effect |
| --- | --- |
| `-d`, `--distribuciones` | adds the distribution of troops lost and of battles |
| `-t`, `--tabla` | table of P(attacker wins) for all pairs a ≤ A, d ≤ D |
| `-m N`, `--max-dados-defensor N` | maximum number of defender dice: 1, 2 (default) or 3 |
| `-l`, `--lang` | language of the texts: `es` (default), `en` or `fr` |
| `-h`, `--help` | help |
| `--version` | version |

```bash
./cc_guerra.py 10 8 -d          # with distributions
./cc_guerra.py 12 10 --tabla    # P(attacker wins) for 2..12 against 1..10
./cc_guerra.py 12 9 -m 3        # variant with 3 defending dice
```

### Using it from any folder (optional)

Create a link in a folder on your `PATH`, for example `~/bin`:

```bash
mkdir -p ~/bin
ln -s "$PWD/cc_guerra.py" ~/bin/cc_guerra      # run this from the script folder
```

If `~/bin` is not on your `PATH`, add it to your shell's startup file (`~/.zshrc` for zsh,
the default macOS shell; `~/.bash_profile` for bash) and open a new terminal:

```bash
echo 'export PATH="$HOME/bin:$PATH"' >> ~/.zshrc
```

From then on, in any folder:

```bash
cc_guerra 20 20
```

The first line of the script (`#!/usr/bin/env python3`) makes it run with the first
`python3` on the `PATH`. Since it needs no external packages, any Python 3.8 or later
will do.

## 2. As a Python script

### Running it with the interpreter

This works without `chmod` and with the same options as in section 1:

```bash
python3 cc_guerra.py 20 20
python3 cc_guerra.py 10 8 --distribuciones
```

### Importing it from another script

Put `cc_guerra.py` in the same folder as your script (or in a folder on the `PYTHONPATH`)
and import it:

```python
# my_analysis.py
from cc_guerra import guerra, idioma, tabla

idioma("en")                              # summaries and errors in English
r = guerra(20, 20)
print(r)                                  # the same summary as in the terminal

mean, sigma = r.perdidas_atacante
print(f"P(attacker wins) = {r.p_atacante:.4f}")
print(f"The attacker loses {mean:.2f} ± {sigma:.2f} troops")
print(f"The war lasts {r.batallas[0]:.2f} ± {r.batallas[1]:.2f} battles")

# How many troops do I need to win with P >= 0.9 against 15 defenders?
t = tabla(60, 15)
a = next(a for a in range(2, 61) if t.p_atacante[a][15] >= 0.9)
print(f"You need {a} troops (P = {t.p_atacante[a][15]:.3f})")
```

If `cc_guerra.py` is in another folder, add that folder to the search path before
importing it:

```python
import sys
sys.path.append("/path/to/the/script/folder")
from cc_guerra import guerra
```

## 3. In a Jupyter notebook

With the notebook in the same folder as `cc_guerra.py` (otherwise, use the
`sys.path.append` from the previous section):

```python
from cc_guerra import guerra, idioma, tabla

idioma("en")
guerra(20, 20)            # as the last line of the cell, displays the summary
```

Results are used just as in a script:

```python
r = guerra(50, 70, dist_batallas=True)
r.p_atacante, r.perdidas_defensor, r.batallas
```

You can also run it as from the terminal, with the `%run` magic command:

```python
%run cc_guerra.py 20 20 -d --lang en
```

If you modify `cc_guerra.py` while the notebook is open, reload it (or restart the
kernel):

```python
import importlib, cc_guerra
importlib.reload(cc_guerra)
from cc_guerra import guerra, tabla
```

### Example: distribution of losses and of battles

```python
import numpy as np
import matplotlib.pyplot as plt
from cc_guerra import guerra

r = guerra(20, 20, dist_batallas=True)

fig, axs = plt.subplots(1, 3, figsize=(15, 4))
for ax, dist, (m, s), label in [
        (axs[0], r.dist_atacante, r.perdidas_atacante, "troops lost by the attacker"),
        (axs[1], r.dist_defensor, r.perdidas_defensor, "troops lost by the defender"),
        (axs[2], r.dist_batallas, r.batallas, "number of battles")]:
    ax.bar(np.arange(len(dist)), dist)
    ax.axvline(m, color="k", lw=1, label=f"mean = {m:.2f}, σ = {s:.2f}")
    ax.axvspan(m - s, m + s, color="gray", alpha=0.2)
    ax.set_xlabel(label); ax.set_ylabel("probability"); ax.legend()
plt.tight_layout(); plt.show()
```

### Example: maps for all pairs at once

`tabla(A, D)` calculates all pairs (a, d) with a ≤ A and d ≤ D in one go. It is much
faster than calling `guerra()` for each pair: 100 × 100 takes about 0.02 s.

```python
import numpy as np
import matplotlib.pyplot as plt
from cc_guerra import tabla

t = tabla(100, 100)
a = np.arange(2, 101)                 # valid rows: a = 2..100
d = np.arange(1, 101)                 # valid columns: d = 1..100

fig, axs = plt.subplots(1, 3, figsize=(18, 5))
for ax, field, title in [(axs[0], t.p_atacante, "P(attacker wins)"),
                         (axs[1], t.perdidas_atacante, "Attacker losses (mean)"),
                         (axs[2], t.batallas, "Battles (mean)")]:
    Z = np.array(field)[2:, 1:]       # matrix [a, d] without the trivial rows/columns
    m = ax.pcolormesh(a, d, Z.T, shading="auto", cmap="viridis")
    ax.set_xlabel("attacking troops"); ax.set_ylabel("defending troops")
    ax.set_title(title); fig.colorbar(m, ax=ax)
plt.tight_layout(); plt.show()
```

## Quick reference

### `guerra(atacante, defensor, max_dados_defensor=2, dist_batallas=False)`

Returns a `Resultado` object with these attributes:

| Attribute | Contents |
| --- | --- |
| `p_atacante`, `p_defensor` | probability of winning |
| `perdidas_atacante`, `perdidas_defensor` | (mean, σ) of the troops lost |
| `restantes_atacante`, `restantes_defensor` | (mean, σ) of the troops remaining |
| `batallas` | (mean, σ) of the number of battles |
| `dist_atacante[k]` | P(the attacker loses k troops), k = 0 … A − 1 |
| `dist_defensor[k]` | P(the defender loses k troops), k = 0 … D |
| `dist_batallas[t]` | P(the war lasts t battles), t = 0 … A + D − 2; only with `dist_batallas=True` (otherwise `None`) |

If the defender wins, the attacker is left with 1 troop in the home region, so its maximum
losses are A − 1. On conquering, the attacker must move at least one troop and leave at
least one behind.

### `tabla(max_atacante, max_defensor, max_dados_defensor=2)`

Returns a `Tabla` object. Each field is a list of lists indexed `[a][d]`;
`np.array(field)` has shape `(max_atacante + 1, max_defensor + 1)`:

`p_atacante`, `perdidas_atacante`, `sigma_perdidas_atacante`, `perdidas_defensor`,
`sigma_perdidas_defensor`, `batallas`, `sigma_batallas`.

Row `a = 0` is meaningless (`nan`). Row `a = 1` and column `d = 0` are wars that are
already over, with P = 0 or 1 and zero losses and battles.

### `prob_batalla(dados_atacante, dados_defensor)`

Exact probabilities of a single battle, as fractions:

```python
>>> from cc_guerra import prob_batalla
>>> prob_batalla(3, 2)
{(0, 2): Fraction(1445, 3888), (1, 1): Fraction(2611, 7776), (2, 0): Fraction(2275, 7776)}
```

The key is (troops lost by the attacker, troops lost by the defender).

### `idioma(codigo=None)`

Sets the language of the texts (`"es"`, `"en"` or `"fr"`) for both scripts and returns the
current one. Without an argument, it just returns it.

## Performance and accuracy

| Calculation | 100 against 100 | 1000 against 1000 |
| --- | --- | --- |
| `guerra()` | 0.01 s | 0.3–0.4 s |
| `guerra(..., dist_batallas=True)` | 0.01 s | 2–4 s |
| `tabla()`, all pairs | 0.02 s | about 2 s |

Times measured on a Mac with Python 3.11 and 3.15. On the web page, Python runs in
WebAssembly and is somewhat slower (about 2–3 times).

The results were validated against a Monte Carlo simulation and against an earlier version
of the exact calculation (they agree to ~1e−11), and `tabla()` agrees with `guerra()` to
~1e−13. The σ values are calculated in a numerically stable way, without subtracting
E[X²] − E[X]².
