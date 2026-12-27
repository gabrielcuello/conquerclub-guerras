# cc_guerra.py — calcul exact des guerres de Conquer Club

[English](README.md) · [Español](README.es.md) · **Français**

**Calculateur dans le navigateur :** https://gabrielcuello.github.io/conquerclub-guerras/fr.html
(rien à installer). La page d'accueil est en
[anglais](https://gabrielcuello.github.io/conquerclub-guerras/) ; il existe aussi une version en
[espagnol](https://gabrielcuello.github.io/conquerclub-guerras/es.html).

`cc_guerra.py` calcule **de façon exacte** le résultat d'une guerre de Risk selon les
règles de Conquer Club : un attaquant avec *A* troupes attaque un défenseur avec *D*
troupes, bataille après bataille, jusqu'à ce que le défenseur n'ait plus de troupes ou que
l'attaquant n'en ait plus qu'une. Il n'y a pas de simulation : la guerre est résolue comme
une chaîne de Markov absorbante. Comme chaque bataille réduit le total de troupes a + d,
aucun état (a, d) ne se répète et la chaîne se résout exactement en parcourant les états
dans l'ordre, avec un coût proportionnel à A × D.

Pour chaque guerre, il donne :

| Grandeur | Forme |
| --- | --- |
| Probabilité que l'attaquant / le défenseur gagne | nombre |
| Troupes perdues par l'attaquant / par le défenseur | (moyenne, σ) et distribution complète |
| Troupes restantes de chaque camp | (moyenne, σ) |
| Durée de la guerre, en batailles (lancers de dés) | (moyenne, σ) et distribution complète |

**σ n'est pas une erreur.** Le calcul est exact, sans incertitude. σ est l'écart type de la
distribution : de combien le résultat varie d'une guerre à l'autre.

Règles : à chaque bataille, l'attaquant lance min(3, a − 1) dés et le défenseur min(2, d).
Les dés sont comparés du plus fort au plus faible et, en cas d'égalité, le défenseur gagne.
La variante avec jusqu'à 3 dés en défense se choisit avec `max_dados_defensor=3` (ou `-m 3`).

Les scripts affichent leurs résultats, leur aide et leurs messages d'erreur en espagnol (par
défaut), en anglais ou en français : utilisez `--lang fr` en ligne de commande, ou
`idioma("fr")` en Python. Les noms des fonctions, des attributs et des options restent en
espagnol. Les mots les plus courants sont *guerra* (guerre), *avance* (avancée), *tabla*
(tableau), *atacante* (attaquant), *defensor* (défenseur), *perdidas* (pertes), *restantes*
(restantes), *batallas* (batailles) et *dados* (dés).

## Plusieurs régions à la suite : `cc_avance.py`

`cc_avance.py` calcule, là aussi de façon exacte, une attaque contre **plusieurs régions
l'une après l'autre**. Après chaque conquête, l'attaquant laisse 1 troupe dans la région
d'où il part et avance avec toutes les autres. Il gagne s'il conquiert toutes les régions
de la liste ; il perd s'il ne lui reste qu'une seule troupe dans la région d'où il attaque
avant d'avoir terminé. Le script a besoin de `cc_guerra.py` dans le même dossier.

```bash
./cc_avance.py 20 5 3 2         # 20 troupes contre des régions de 5, 3 et 2, dans cet ordre
./cc_avance.py 20 5,3,2 -d      # la même chose, avec les distributions
```

```python
from cc_avance import avance

r = avance(20, [5, 3, 2])       # avance(atacante, defensores, max_dados_defensor=2, dist_batallas=False)
r.p_atacante                    # 0.9494 : probabilité de les conquérir toutes
r.perdidas_atacante             # (moyenne, σ), au total
r.regiones[1].p_conquista       # probabilité d'arriver à conquérir la deuxième
r.regiones[1].tropas_avance     # (moyenne, σ) des troupes qui y entrent, si elle est conquise
```

Le résultat a les mêmes champs que celui de `guerra()` (voir la référence rapide), plus
`defensores` et `regiones`. Les troupes que l'attaquant laisse en chemin ne comptent pas
comme perdues : elles sont incluses dans `restantes_atacante`. Le notebook
`guerras_avanzando_fr.ipynb` contient des exemples avec des graphiques.

Sur la page web, ce calcul se trouve dans l'onglet « Régions successives ».
Pour le partager avec un lien : `?a=20&r=5,3,2&m=2`.

## Installation

Le calculateur web ne demande aucune installation. Pour utiliser le script sur votre
ordinateur, le fichier `cc_guerra.py` suffit. Il nécessite **Python 3.8 ou plus récent** et
n'utilise que la bibliothèque standard : inutile d'installer numpy ou autre chose. Les
graphiques des exemples Jupyter demandent en plus `numpy` et `matplotlib`.

Téléchargez le dépôt complet :

```bash
git clone https://github.com/gabrielcuello/conquerclub-guerras.git
cd conquerclub-guerras
```

ou seulement le script, depuis le lien « Télécharger cc_guerra.py » de la page web ou avec :

```bash
curl -O https://gabrielcuello.github.io/conquerclub-guerras/cc_guerra.py
```

Vérifiez la version de Python :

```bash
python3 --version
```

Dans les exemples suivants, « le dossier du script » est le dossier où se trouve
`cc_guerra.py` (par exemple, `conquerclub-guerras`).

## 0. Depuis le navigateur (page web)

Ouvrez https://gabrielcuello.github.io/conquerclub-guerras/fr.html, saisissez les troupes
de chaque camp et cliquez sur « Calculer la guerre » ou « Tableau des probabilités ». La
première fois, le chargement de Python prend quelques secondes ; ensuite, chaque calcul est
presque instantané. Rien n'est envoyé à un serveur : tout est calculé dans votre navigateur.

Vous pouvez partager un calcul précis avec un lien : ajoutez `?a=20&d=20&m=2` à l'adresse
(attaquant, défenseur et maximum de dés du défenseur), et `&tabla=1` pour le tableau.

### Fonctionnement

La page est un calculateur web qui exécute **ce même `cc_guerra.py`** dans le navigateur
avec [Pyodide](https://pyodide.org) (Python compilé en WebAssembly). Il n'y a ni serveur ni
traduction en JavaScript : si vous modifiez le script, la page utilise la nouvelle version.

Fichiers : `index.html` (anglais), `es.html` (espagnol), `fr.html` (français), `img/`
(drapeaux), `css/estilo.css`, `js/app.js` (interface et graphiques, avec les textes dans les
trois langues) et `js/worker.js` (charge Python et appelle `guerra()`, `tabla()` et
`avance()`).

Pour l'essayer sur votre ordinateur, il faut un serveur local (ouvrir le fichier par un
double clic ne fonctionne pas, car le navigateur interdit de lire `cc_guerra.py` depuis
`file://`). Depuis le dossier du dépôt :

```bash
python3 -m http.server 8000
# puis ouvrez http://localhost:8000/fr.html
```

## 1. Depuis la ligne de commande (exécutable)

Une seule fois, depuis le dossier du script, rendez-le exécutable :

```bash
chmod +x cc_guerra.py
```

Vous pouvez ensuite le lancer directement depuis ce dossier :

```bash
./cc_guerra.py 20 20 --lang fr
```

```text
Attaquant 20 contre défenseur 20   (défenseur : max. 2 dés)
  P(l'attaquant gagne)       =    0.5775
  P(le défenseur gagne)      =    0.4225
  Pertes attaquant           =   15.2482 ± 4.1075
  Pertes défenseur           =   17.5646 ± 3.6019
  Restantes attaquant        =    4.7518 ± 4.1075
  Restantes défenseur        =    2.4354 ± 3.6019
  Batailles                  =   16.8711 ± 1.8410
  (± = écart type de la distribution pour une guerre ; le calcul est exact)
```

Options :

| Option | Effet |
| --- | --- |
| `-d`, `--distribuciones` | ajoute la distribution des troupes perdues et des batailles |
| `-t`, `--tabla` | tableau de P(l'attaquant gagne) pour toutes les paires a ≤ A, d ≤ D |
| `-m N`, `--max-dados-defensor N` | maximum de dés du défenseur : 1, 2 (par défaut) ou 3 |
| `-l`, `--lang` | langue des textes : `es` (par défaut), `en` ou `fr` |
| `-h`, `--help` | aide |
| `--version` | version |

```bash
./cc_guerra.py 10 8 -d          # avec les distributions
./cc_guerra.py 12 10 --tabla    # P(l'attaquant gagne) pour 2..12 contre 1..10
./cc_guerra.py 12 9 -m 3        # variante avec 3 dés en défense
```

### L'utiliser depuis n'importe quel dossier (facultatif)

Créez un lien dans un dossier du `PATH`, par exemple `~/bin` :

```bash
mkdir -p ~/bin
ln -s "$PWD/cc_guerra.py" ~/bin/cc_guerra      # à lancer depuis le dossier du script
```

Si `~/bin` n'est pas dans le `PATH`, ajoutez-le au fichier de démarrage de votre shell
(`~/.zshrc` pour zsh, le shell par défaut de macOS ; `~/.bash_profile` pour bash) et ouvrez
un nouveau terminal :

```bash
echo 'export PATH="$HOME/bin:$PATH"' >> ~/.zshrc
```

Dès lors, dans n'importe quel dossier :

```bash
cc_guerra 20 20
```

La première ligne du script (`#!/usr/bin/env python3`) le fait exécuter par le premier
`python3` du `PATH`. Comme il n'a besoin d'aucun paquet externe, n'importe quel Python 3.8
ou plus récent convient.

## 2. Comme script Python

### Le lancer avec l'interpréteur

Cela fonctionne sans `chmod` et avec les mêmes options qu'à la section 1 :

```bash
python3 cc_guerra.py 20 20
python3 cc_guerra.py 10 8 --distribuciones
```

### L'importer depuis un autre script

Placez `cc_guerra.py` dans le même dossier que votre script (ou dans un dossier du
`PYTHONPATH`) et importez-le :

```python
# mon_analyse.py
from cc_guerra import guerra, idioma, tabla

idioma("fr")                              # résumés et erreurs en français
r = guerra(20, 20)
print(r)                                  # le même résumé que dans le terminal

moyenne, sigma = r.perdidas_atacante
print(f"P(l'attaquant gagne) = {r.p_atacante:.4f}")
print(f"L'attaquant perd {moyenne:.2f} ± {sigma:.2f} troupes")
print(f"La guerre dure {r.batallas[0]:.2f} ± {r.batallas[1]:.2f} batailles")

# Combien de troupes faut-il pour gagner avec P >= 0.9 contre 15 défenseurs ?
t = tabla(60, 15)
a = next(a for a in range(2, 61) if t.p_atacante[a][15] >= 0.9)
print(f"Il faut {a} troupes (P = {t.p_atacante[a][15]:.3f})")
```

Si `cc_guerra.py` se trouve dans un autre dossier, ajoutez ce dossier au chemin de
recherche avant de l'importer :

```python
import sys
sys.path.append("/chemin/vers/le/dossier/du/script")
from cc_guerra import guerra
```

## 3. Dans un notebook Jupyter

Avec le notebook dans le même dossier que `cc_guerra.py` (sinon, utilisez le
`sys.path.append` de la section précédente) :

```python
from cc_guerra import guerra, idioma, tabla

idioma("fr")
guerra(20, 20)            # en dernière ligne de la cellule, affiche le résumé
```

Les résultats s'utilisent comme dans un script :

```python
r = guerra(50, 70, dist_batallas=True)
r.p_atacante, r.perdidas_defensor, r.batallas
```

On peut aussi le lancer comme dans le terminal, avec la commande magique `%run` :

```python
%run cc_guerra.py 20 20 -d --lang fr
```

Si vous modifiez `cc_guerra.py` pendant que le notebook est ouvert, rechargez-le (ou
redémarrez le noyau) :

```python
import importlib, cc_guerra
importlib.reload(cc_guerra)
from cc_guerra import guerra, tabla
```

### Exemple : distribution des pertes et des batailles

```python
import numpy as np
import matplotlib.pyplot as plt
from cc_guerra import guerra

r = guerra(20, 20, dist_batallas=True)

fig, axs = plt.subplots(1, 3, figsize=(15, 4))
for ax, dist, (m, s), label in [
        (axs[0], r.dist_atacante, r.perdidas_atacante, "troupes perdues par l'attaquant"),
        (axs[1], r.dist_defensor, r.perdidas_defensor, "troupes perdues par le défenseur"),
        (axs[2], r.dist_batallas, r.batallas, "nombre de batailles")]:
    ax.bar(np.arange(len(dist)), dist)
    ax.axvline(m, color="k", lw=1, label=f"moyenne = {m:.2f}, σ = {s:.2f}")
    ax.axvspan(m - s, m + s, color="gray", alpha=0.2)
    ax.set_xlabel(label); ax.set_ylabel("probabilité"); ax.legend()
plt.tight_layout(); plt.show()
```

### Exemple : cartes pour toutes les paires à la fois

`tabla(A, D)` calcule en une seule fois toutes les paires (a, d) avec a ≤ A et d ≤ D. C'est
bien plus rapide que d'appeler `guerra()` pour chaque paire : 100 × 100 prend environ 0.02 s.

```python
import numpy as np
import matplotlib.pyplot as plt
from cc_guerra import tabla

t = tabla(100, 100)
a = np.arange(2, 101)                 # lignes valides : a = 2..100
d = np.arange(1, 101)                 # colonnes valides : d = 1..100

fig, axs = plt.subplots(1, 3, figsize=(18, 5))
for ax, champ, titre in [(axs[0], t.p_atacante, "P(l'attaquant gagne)"),
                         (axs[1], t.perdidas_atacante, "Pertes de l'attaquant (moyenne)"),
                         (axs[2], t.batallas, "Batailles (moyenne)")]:
    Z = np.array(champ)[2:, 1:]       # matrice [a, d] sans les lignes/colonnes triviales
    m = ax.pcolormesh(a, d, Z.T, shading="auto", cmap="viridis")
    ax.set_xlabel("troupes de l'attaquant"); ax.set_ylabel("troupes du défenseur")
    ax.set_title(titre); fig.colorbar(m, ax=ax)
plt.tight_layout(); plt.show()
```

## Référence rapide

### `guerra(atacante, defensor, max_dados_defensor=2, dist_batallas=False)`

Renvoie un objet `Resultado` avec ces attributs :

| Attribut | Contenu |
| --- | --- |
| `p_atacante`, `p_defensor` | probabilité de gagner |
| `perdidas_atacante`, `perdidas_defensor` | (moyenne, σ) des troupes perdues |
| `restantes_atacante`, `restantes_defensor` | (moyenne, σ) des troupes restantes |
| `batallas` | (moyenne, σ) du nombre de batailles |
| `dist_atacante[k]` | P(l'attaquant perd k troupes), k = 0 … A − 1 |
| `dist_defensor[k]` | P(le défenseur perd k troupes), k = 0 … D |
| `dist_batallas[t]` | P(la guerre dure t batailles), t = 0 … A + D − 2 ; seulement avec `dist_batallas=True` (sinon `None`) |

Si le défenseur gagne, il reste à l'attaquant 1 troupe dans sa région de départ : ses pertes
maximales sont donc A − 1. Lors d'une conquête, l'attaquant doit déplacer au moins une
troupe et en laisser au moins une.

### `tabla(max_atacante, max_defensor, max_dados_defensor=2)`

Renvoie un objet `Tabla`. Chaque champ est une liste de listes indexée `[a][d]` ;
`np.array(champ)` a pour forme `(max_atacante + 1, max_defensor + 1)` :

`p_atacante`, `perdidas_atacante`, `sigma_perdidas_atacante`, `perdidas_defensor`,
`sigma_perdidas_defensor`, `batallas`, `sigma_batallas`.

La ligne `a = 0` n'a pas de sens (`nan`). La ligne `a = 1` et la colonne `d = 0` sont des
guerres déjà terminées, avec P = 0 ou 1 et des pertes et des batailles nulles.

### `prob_batalla(dados_atacante, dados_defensor)`

Probabilités exactes d'une seule bataille, sous forme de fractions :

```python
>>> from cc_guerra import prob_batalla
>>> prob_batalla(3, 2)
{(0, 2): Fraction(1445, 3888), (1, 1): Fraction(2611, 7776), (2, 0): Fraction(2275, 7776)}
```

La clé est (troupes perdues par l'attaquant, troupes perdues par le défenseur).

### `idioma(codigo=None)`

Choisit la langue des textes (`"es"`, `"en"` ou `"fr"`) pour les deux scripts et renvoie la
langue actuelle. Sans argument, elle la renvoie seulement.

## Performances et précision

| Calcul | 100 contre 100 | 1000 contre 1000 |
| --- | --- | --- |
| `guerra()` | 0.01 s | 0.3–0.4 s |
| `guerra(..., dist_batallas=True)` | 0.01 s | 2–4 s |
| `tabla()`, toutes les paires | 0.02 s | environ 2 s |

Temps mesurés sur un Mac avec Python 3.11 et 3.15. Sur la page web, Python s'exécute en
WebAssembly et est un peu plus lent (environ 2 à 3 fois).

Les résultats ont été validés par une simulation Monte-Carlo et par une version antérieure
du calcul exact (ils coïncident à ~1e−11 près), et `tabla()` coïncide avec `guerra()` à
~1e−13 près. Les σ sont calculés de façon numériquement stable, sans soustraire
E[X²] − E[X]².
