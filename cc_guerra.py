#!/usr/bin/env python3
"""
cc_guerra.py - Cálculo exacto de guerras de Risk con las reglas de Conquer Club.

Una guerra enfrenta a un atacante con A tropas y a un defensor con D tropas,
batalla tras batalla, hasta que el defensor se queda sin tropas (gana el
atacante) o el atacante se queda con 1 tropa (gana el defensor). En cada
batalla el atacante tira min(3, a-1) dados y el defensor min(2, d); se
comparan los dados ordenados de mayor a menor y los empates los gana el
defensor.

La guerra es una cadena de Markov absorbente sobre los estados (a, d). Como
a + d disminuye en cada batalla, ningún estado se repite y la cadena se
resuelve exactamente recorriendo los estados en orden, con coste ~ A x D y sin
simulación (ver informe/markov_guerras.tex).

Sólo usa la biblioteca estándar de Python (>= 3.8): no necesita numpy.

Tres formas de uso (detalles en README.md):

  Línea de comandos:      ./cc_guerra.py 20 20
                          python3 cc_guerra.py 20 20 --distribuciones
                          ./cc_guerra.py 20 20 --lang en     (o fr)
  Desde Python:           from cc_guerra import guerra
                          r = guerra(20, 20)
                          print(r)                    # resumen
                          r.p_atacante                # 0.5775
                          r.perdidas_atacante         # (media, sigma)
  Tablas para muchos pares (una sola pasada):
                          from cc_guerra import tabla
                          t = tabla(100, 100)
                          t.p_atacante[a][d]          # para todo a <= 100, d <= 100

Los textos salen en español; idioma("en") o idioma("fr") los cambia a inglés o
francés (en la línea de comandos, --lang).

Las magnitudes aleatorias (tropas perdidas, número de batallas) se dan como
(media, sigma), donde sigma es la desviación típica de su distribución en UNA
guerra: no es un error, porque el cálculo es exacto.
"""

from __future__ import annotations

import argparse
import math
import sys
from dataclasses import dataclass, field
from fractions import Fraction
from functools import lru_cache
from itertools import product
from typing import List, Optional, Tuple

__all__ = ["guerra", "tabla", "prob_batalla", "idioma", "Resultado", "Tabla"]
__version__ = "1.1"

MediaSigma = Tuple[float, float]

# --------------------------------------------------------------------------
# Textos en español, inglés y francés
# --------------------------------------------------------------------------
_TEXTOS = {
    "es": {
        "titulo": "Atacante {} vs defensor {}", "dados": "(defensor máx. {} dados)",
        "p_at": "P(gana atacante)", "p_def": "P(gana defensor)",
        "perd_at": "Pérdidas atacante", "perd_def": "Pérdidas defensor",
        "rest_at": "Tropas restantes atacante", "rest_def": "Tropas restantes defensor",
        "batallas": "Batallas",
        "sigma": "(± = desviación típica de la distribución en una guerra; "
                 "el cálculo es exacto)",
        "tabla": "Tabla exacta: atacante 2..{}, defensor 1..{} (defensor máx. {} dados)",
        "campos": "campos",
        "tabla_ejes": "P(gana atacante): filas = tropas del atacante, columnas = del defensor",
        "dist_at": "P(atacante pierde k)", "dist_def": "P(defensor pierde k)",
        "dist_bat": "P(la guerra dura t batallas)",
        "e_entero": "{} debe ser un entero (recibido {!r})",
        "e_atacante": "El atacante necesita al menos 2 tropas para atacar.",
        "e_defensor": "El defensor necesita al menos 1 tropa.",
        "e_dados": "max_dados_defensor debe ser 1, 2 o 3.",
        "h_guerra": "Cálculo exacto (cadena de Markov) de una guerra de Risk con las "
                    "reglas de Conquer Club: probabilidad de ganar, tropas perdidas "
                    "y número de batallas.",
        "h_ejemplos": "Ejemplos:",
        "h_atacante": "tropas del atacante (>= 2)", "h_defensor": "tropas del defensor (>= 1)",
        "h_dados": "máximo de dados del defensor (def. 2, regla de Conquer Club)",
        "h_dist": "mostrar también las distribuciones de pérdidas y de batallas",
        "h_tabla": "mostrar P(gana atacante) para todos los pares a <= atacante, d <= defensor",
        "h_lang": "idioma de los textos: es (español), en (inglés) o fr (francés)",
        "av_titulo": "Atacante {} vs regiones {} = {}",
        "av_region": "región", "av_defensor": "defensor", "av_conquista": "P(conquista)",
        "av_entran": "tropas que entran si la conquista",
        "e_lista": "defensores debe ser una lista de enteros, p. ej. [5, 3, 2].",
        "e_vacia": "Hace falta al menos una región que atacar.",
        "e_texto": "lista de tropas no válida: {!r}",
        "h_avance": "Cálculo exacto (cadena de Markov) de una guerra de Conquer Club en la "
                    "que el atacante conquista varias regiones seguidas, avanzando cada vez "
                    "con todas las tropas menos una.",
        "h_defensores": "tropas de cada región del defensor, en el orden de ataque "
                        "(separadas por espacios o comas)",
    },
    "en": {
        "titulo": "Attacker {} vs defender {}", "dados": "(defender max. dice: {})",
        "p_at": "P(attacker wins)", "p_def": "P(defender wins)",
        "perd_at": "Attacker losses", "perd_def": "Defender losses",
        "rest_at": "Attacker troops remaining", "rest_def": "Defender troops remaining",
        "batallas": "Battles",
        "sigma": "(± = standard deviation of the distribution in one war; "
                 "the calculation is exact)",
        "tabla": "Exact table: attacker 2..{}, defender 1..{} (defender max. dice: {})",
        "campos": "fields",
        "tabla_ejes": "P(attacker wins): rows = attacking troops, columns = defending troops",
        "dist_at": "P(attacker loses k)", "dist_def": "P(defender loses k)",
        "dist_bat": "P(the war lasts t battles)",
        "e_entero": "{} must be an integer (got {!r})",
        "e_atacante": "The attacker needs at least 2 troops to attack.",
        "e_defensor": "The defender needs at least 1 troop.",
        "e_dados": "max_dados_defensor must be 1, 2 or 3.",
        "h_guerra": "Exact calculation (Markov chain) of a Risk war under Conquer Club "
                    "rules: probability of winning, troops lost and number of battles.",
        "h_ejemplos": "Examples:",
        "h_atacante": "attacking troops (>= 2)", "h_defensor": "defending troops (>= 1)",
        "h_dados": "maximum number of defender dice (default 2, the Conquer Club rule)",
        "h_dist": "also show the distributions of losses and of battles",
        "h_tabla": "show P(attacker wins) for all pairs a <= atacante, d <= defensor",
        "h_lang": "language of the texts: es (Spanish), en (English) or fr (French)",
        "av_titulo": "Attacker {} vs regions {} = {}",
        "av_region": "region", "av_defensor": "defender", "av_conquista": "P(conquest)",
        "av_entran": "troops moving in if conquered",
        "e_lista": "defensores must be a list of integers, e.g. [5, 3, 2].",
        "e_vacia": "At least one region to attack is needed.",
        "e_texto": "invalid list of troops: {!r}",
        "h_avance": "Exact calculation (Markov chain) of a Conquer Club war in which the "
                    "attacker conquers several regions in a row, advancing each time with "
                    "all troops but one.",
        "h_defensores": "troops in each of the defender's regions, in order of attack "
                        "(separated by spaces or commas)",
    },
    "fr": {
        "titulo": "Attaquant {} contre défenseur {}", "dados": "(défenseur : max. {} dés)",
        "p_at": "P(l'attaquant gagne)", "p_def": "P(le défenseur gagne)",
        "perd_at": "Pertes attaquant", "perd_def": "Pertes défenseur",
        "rest_at": "Restantes attaquant", "rest_def": "Restantes défenseur",
        "batallas": "Batailles",
        "sigma": "(± = écart type de la distribution pour une guerre ; "
                 "le calcul est exact)",
        "tabla": "Tableau exact : attaquant 2..{}, défenseur 1..{} (défenseur : max. {} dés)",
        "campos": "champs",
        "tabla_ejes": "P(l'attaquant gagne) : lignes = troupes de l'attaquant, "
                      "colonnes = du défenseur",
        "dist_at": "P(attaquant perd k)", "dist_def": "P(défenseur perd k)",
        "dist_bat": "P(la guerre dure t batailles)",
        "e_entero": "{} doit être un entier (reçu {!r})",
        "e_atacante": "L'attaquant a besoin d'au moins 2 troupes pour attaquer.",
        "e_defensor": "Le défenseur a besoin d'au moins 1 troupe.",
        "e_dados": "max_dados_defensor doit être 1, 2 ou 3.",
        "h_guerra": "Calcul exact (chaîne de Markov) d'une guerre de Risk selon les règles "
                    "de Conquer Club : probabilité de gagner, troupes perdues et nombre "
                    "de batailles.",
        "h_ejemplos": "Exemples :",
        "h_atacante": "troupes de l'attaquant (>= 2)", "h_defensor": "troupes du défenseur (>= 1)",
        "h_dados": "maximum de dés du défenseur (2 par défaut, règle de Conquer Club)",
        "h_dist": "afficher aussi les distributions des pertes et des batailles",
        "h_tabla": "afficher P(l'attaquant gagne) pour toutes les paires a <= atacante, "
                   "d <= defensor",
        "h_lang": "langue des textes : es (espagnol), en (anglais) ou fr (français)",
        "av_titulo": "Attaquant {} contre régions {} = {}",
        "av_region": "région", "av_defensor": "troupes", "av_conquista": "P(conquête)",
        "av_entran": "troupes qui y entrent si elle est conquise",
        "e_lista": "defensores doit être une liste d'entiers, p. ex. [5, 3, 2].",
        "e_vacia": "Il faut au moins une région à attaquer.",
        "e_texto": "liste de troupes non valide : {!r}",
        "h_avance": "Calcul exact (chaîne de Markov) d'une guerre de Conquer Club où "
                    "l'attaquant conquiert plusieurs régions à la suite, en avançant chaque "
                    "fois avec toutes ses troupes sauf une.",
        "h_defensores": "troupes de chaque région du défenseur, dans l'ordre d'attaque "
                        "(séparées par des espaces ou des virgules)",
    },
}
_idioma = "es"


def idioma(codigo: Optional[str] = None) -> str:
    """Elige el idioma de los textos ("es", "en" o "fr") y devuelve el actual.

    Vale también para cc_avance.py. Sin argumento, sólo devuelve el actual.
    """
    global _idioma
    if codigo is not None:
        if codigo not in _TEXTOS:
            raise ValueError("idioma / language / langue: es, en, fr")
        _idioma = codigo
    return _idioma


def _t(clave: str, *args) -> str:
    """Texto en el idioma actual, con sus valores."""
    return _TEXTOS[_idioma][clave].format(*args)


def _con_idioma(programa, argv) -> int:
    """Ejecuta programa(argv) en el idioma de --lang y restaura el anterior.

    --lang se lee antes que el resto, para que la ayuda salga ya traducida.
    """
    previo = argparse.ArgumentParser(add_help=False, allow_abbrev=False)
    previo.add_argument("-l", "--lang", nargs="?")
    pedido = previo.parse_known_args(argv)[0].lang
    anterior = idioma()
    try:
        if pedido in _TEXTOS:                       # si no, lo rechaza programa()
            idioma(pedido)
        return programa(argv)
    finally:
        idioma(anterior)



# --------------------------------------------------------------------------
# Una batalla
# --------------------------------------------------------------------------
@lru_cache(maxsize=None)
def prob_batalla(dados_atacante: int, dados_defensor: int) -> dict:
    """Probabilidades exactas de una batalla, como fracciones.

    Devuelve {(pierde_atacante, pierde_defensor): Fraction} enumerando las
    6**(dados_atacante + dados_defensor) tiradas posibles.

    >>> prob_batalla(3, 2)[(0, 2)]
    Fraction(1445, 3888)
    """
    na, nd = dados_atacante, dados_defensor
    k = min(na, nd)
    cuenta = {}
    for tiro in product(range(1, 7), repeat=na + nd):
        a = sorted(tiro[:na], reverse=True)
        d = sorted(tiro[na:], reverse=True)
        pierde_def = sum(a[i] > d[i] for i in range(k))
        clave = (k - pierde_def, pierde_def)
        cuenta[clave] = cuenta.get(clave, 0) + 1
    total = 6 ** (na + nd)
    return {c: Fraction(n, total) for c, n in sorted(cuenta.items())}


@lru_cache(maxsize=None)
def _transiciones(max_dados_defensor: int) -> dict:
    """{(dados_at, dados_def): [(pierde_at, pierde_def, prob_float), ...]}"""
    return {(na, nd): [(la, ld, float(q)) for (la, ld), q in prob_batalla(na, nd).items()]
            for na in range(1, 4) for nd in range(1, max_dados_defensor + 1)}


def _comprobar(atacante, defensor, max_dados_defensor):
    for nombre, v in (("atacante", atacante), ("defensor", defensor),
                      ("max_dados_defensor", max_dados_defensor)):
        if not isinstance(v, int) or isinstance(v, bool):
            try:                                    # acepta enteros de numpy
                if int(v) != v:
                    raise ValueError
            except (TypeError, ValueError):
                raise TypeError(_t("e_entero", nombre, v))
    if atacante < 2:
        raise ValueError(_t("e_atacante"))
    if defensor < 1:
        raise ValueError(_t("e_defensor"))
    if max_dados_defensor not in (1, 2, 3):
        raise ValueError(_t("e_dados"))
    return int(atacante), int(defensor), int(max_dados_defensor)


def _media_sigma(dist) -> MediaSigma:
    # Varianza centrada (dos pasadas): sin la cancelación de E[k^2] - E[k]^2,
    # que da errores de ~1e-8 cuando sigma es casi nula.
    m = sum(k * p for k, p in enumerate(dist))
    return m, math.sqrt(sum(p * (k - m) ** 2 for k, p in enumerate(dist)))


# --------------------------------------------------------------------------
# Una guerra: propagación hacia delante
# --------------------------------------------------------------------------
@dataclass
class Resultado:
    """Resultado exacto de una guerra atacante vs defensor.

    p_atacante, p_defensor : probabilidad de ganar de cada bando.
    perdidas_atacante, perdidas_defensor, batallas : (media, sigma).
    dist_atacante[k] : P(el atacante pierde k tropas), k = 0..atacante-1
    dist_defensor[k] : P(el defensor pierde k tropas), k = 0..defensor
    dist_batallas[t] : P(la guerra dura t batallas), t = 0..atacante+defensor-2
                       (sólo con guerra(..., dist_batallas=True); si no, None)
    """
    atacante: int
    defensor: int
    max_dados_defensor: int
    p_atacante: float
    p_defensor: float
    perdidas_atacante: MediaSigma
    perdidas_defensor: MediaSigma
    batallas: MediaSigma
    dist_atacante: List[float] = field(repr=False)
    dist_defensor: List[float] = field(repr=False)
    dist_batallas: Optional[List[float]] = field(default=None, repr=False)

    @property
    def restantes_atacante(self) -> MediaSigma:
        """Tropas que le quedan al atacante al final (media, sigma)."""
        m, s = self.perdidas_atacante
        return self.atacante - m, s

    @property
    def restantes_defensor(self) -> MediaSigma:
        """Tropas que le quedan al defensor al final (media, sigma)."""
        m, s = self.perdidas_defensor
        return self.defensor - m, s

    def __str__(self) -> str:
        filas = [
            (_t("p_at"), self.p_atacante, None),
            (_t("p_def"), self.p_defensor, None),
            (_t("perd_at"), *self.perdidas_atacante),
            (_t("perd_def"), *self.perdidas_defensor),
            (_t("rest_at"), *self.restantes_atacante),
            (_t("rest_def"), *self.restantes_defensor),
            (_t("batallas"), *self.batallas),
        ]
        txt = [_t("titulo", self.atacante, self.defensor) + "   "
               + _t("dados", self.max_dados_defensor)]
        for nombre, v, s in filas:
            txt.append(f"  {nombre:26s} = {v:9.4f}" + ("" if s is None else f" ± {s:.4f}"))
        txt.append("  " + _t("sigma"))
        return "\n".join(txt)

    def _repr_pretty_(self, p, cycle):             # bonito en Jupyter/IPython
        p.text(str(self))


def guerra(atacante: int, defensor: int, max_dados_defensor: int = 2,
           dist_batallas: bool = False) -> Resultado:
    """Calcula exactamente una guerra de `atacante` contra `defensor` tropas.

    Propaga hacia delante la probabilidad pi(a, d) de pasar por cada estado,
    junto con la media y la varianza del número de batallas con que se llega
    a él.
    Coste ~ atacante x defensor (menos de 0.5 s para 1000 contra 1000).

    dist_batallas=True calcula además la distribución completa del número de
    batallas; cuesta ~ atacante x defensor x (atacante + defensor), aunque
    en la práctica son unos 2-4 s para 1000 contra 1000.

    >>> r = guerra(20, 20)
    >>> round(r.p_atacante, 4), round(r.batallas[0], 2)
    (0.5775, 16.87)
    """
    A, D, m = _comprobar(atacante, defensor, max_dados_defensor)
    trans = _transiciones(m)

    # P[a][d]  = prob. de pasar por (a, d)
    # NU[a][d] = media de t condicionada a pasar por (a, d), con t el número de
    #            batallas con que se llega a (a, d)
    # S[a][d]  = P[a][d] * varianza de t condicionada a pasar por (a, d)
    # Las contribuciones que llegan a un estado se combinan con la fórmula de
    # Chan et al. (medias y varianzas de grupos), que sólo suma términos
    # positivos: sin la cancelación de E[t^2] - E[t]^2.
    P = [[0.0] * (D + 1) for _ in range(A + 1)]
    NU = [[0.0] * (D + 1) for _ in range(A + 1)]
    S = [[0.0] * (D + 1) for _ in range(A + 1)]
    P[A][D] = 1.0
    # Los sucesores de (a, d) tienen a' <= a y d' <= d: recorriendo a y d de
    # mayor a menor, cada estado está completo cuando se procesa.
    for a in range(A, 1, -1):
        na = min(3, a - 1)
        Pa, NUa, Sa = P[a], NU[a], S[a]
        for d in range(D, 0, -1):
            p = Pa[d]
            if p == 0.0:
                continue
            nu1, sv = NUa[d] + 1, Sa[d]                  # t -> t + 1
            for la, ld, q in trans[(na, min(m, d))]:
                a2, d2 = a - la, d - ld
                w = q * p                                # peso que llega
                if w == 0.0:                             # subdesbordamiento
                    continue
                W0 = P[a2][d2]                           # peso ya acumulado
                W = W0 + w
                delta = nu1 - NU[a2][d2]
                NU[a2][d2] += delta * w / W
                S[a2][d2] += q * sv + delta * delta * W0 * w / W
                P[a2][d2] = W

    # Estados finales: (a, 0) con a >= 2 (gana atacante), (1, d) con d >= 1.
    p_at = sum(P[a][0] for a in range(2, A + 1))
    p_def = sum(P[1][d] for d in range(1, D + 1))
    dist_at = [0.0] * A                       # pierde k = A - a_final
    for a in range(2, A + 1):
        dist_at[A - a] = P[a][0]
    dist_at[A - 1] = p_def                    # si pierde, le queda 1 tropa
    dist_def = [0.0] * (D + 1)                # pierde k = D - d_final
    for d in range(1, D + 1):
        dist_def[D - d] = P[1][d]
    dist_def[D] = p_at                        # si gana el atacante, pierde todo

    # Duración: T = t del estado final. Ley de la varianza total sobre los
    # estados finales: Var(T) = sum S + sum P (NU - E[T])^2.
    finales = [(a, 0) for a in range(2, A + 1)] + [(1, d) for d in range(1, D + 1)]
    et = sum(P[a][d] * NU[a][d] for a, d in finales)
    vt = sum(S[a][d] + P[a][d] * (NU[a][d] - et) ** 2 for a, d in finales)

    return Resultado(
        atacante=A, defensor=D, max_dados_defensor=m,
        p_atacante=p_at, p_defensor=p_def,
        perdidas_atacante=_media_sigma(dist_at),
        perdidas_defensor=_media_sigma(dist_def),
        batallas=(et, math.sqrt(vt)),
        dist_atacante=dist_at, dist_defensor=dist_def,
        dist_batallas=_distribucion_batallas(A, D, m) if dist_batallas else None,
    )


def _sumar(fila, d, off, vec):
    """Suma el vector `vec` (que empieza en t = off) a fila[d] = (off, vec)."""
    e = fila[d]
    if e is None:
        fila[d] = (off, vec)
        return
    o2, v2 = e
    lo = min(off, o2)
    res = [0.0] * (max(off + len(vec), o2 + len(v2)) - lo)
    for i, v in enumerate(v2):
        res[o2 - lo + i] += v
    for i, v in enumerate(vec):
        res[off - lo + i] += v
    fila[d] = (lo, res)


def _distribucion_batallas(A: int, D: int, m: int) -> List[float]:
    """P(la guerra dura exactamente t batallas), t = 0..A+D-2.

    Como la propagación de guerra(), pero cada estado guarda la distribución
    del número de batallas con que se llega a él (como ventana (inicio, lista)).
    Una fila a sólo recibe de las filas a, a+1 y a+2, así que se procesa fila a
    fila y se descarta al terminarla.
    """
    trans = _transiciones(m)
    dist = [0.0] * (A + D - 1)
    filas = {A: [None] * (D + 1)}
    filas[A][D] = (0, [1.0])
    for a in range(A, 1, -1):
        fila = filas.pop(a, None)
        if fila is None:
            continue
        na = min(3, a - 1)
        for d in range(D, 0, -1):
            e = fila[d]
            if e is None:
                continue
            off, vec = e
            fila[d] = None
            for la, ld, q in trans[(na, min(m, d))]:
                a2, d2 = a - la, d - ld
                nuevo = [q * v for v in vec]
                if d2 == 0 or a2 == 1:                   # estado final
                    for i, v in enumerate(nuevo):
                        dist[off + 1 + i] += v
                else:
                    destino = fila if a2 == a else filas.setdefault(a2, [None] * (D + 1))
                    _sumar(destino, d2, off + 1, nuevo)
    return dist


# --------------------------------------------------------------------------
# Todos los pares a la vez: análisis del primer paso (hacia atrás)
# --------------------------------------------------------------------------
@dataclass
class Tabla:
    """Resultados exactos para todos los pares (a, d) con a <= max_atacante,
    d <= max_defensor. Cada campo es una lista de listas indexada [a][d]
    (np.array(campo) da una matriz de forma (max_atacante+1, max_defensor+1)).

    Fila a = 0 sin sentido (nan). Fila a = 1 y columna d = 0 son guerras ya
    terminadas: P = 0 o 1 y pérdidas y batallas = 0.
    """
    max_atacante: int
    max_defensor: int
    max_dados_defensor: int
    p_atacante: List[List[float]] = field(repr=False)
    perdidas_atacante: List[List[float]] = field(repr=False)
    sigma_perdidas_atacante: List[List[float]] = field(repr=False)
    perdidas_defensor: List[List[float]] = field(repr=False)
    sigma_perdidas_defensor: List[List[float]] = field(repr=False)
    batallas: List[List[float]] = field(repr=False)
    sigma_batallas: List[List[float]] = field(repr=False)

    def __str__(self) -> str:
        return (_t("tabla", self.max_atacante, self.max_defensor, self.max_dados_defensor)
                + "\n  " + _t("campos") + " [a][d]: p_atacante, perdidas_atacante, sigma_perdidas_atacante,\n"
                "                 perdidas_defensor, sigma_perdidas_defensor, batallas, "
                "sigma_batallas")

    def _repr_pretty_(self, p, cycle):
        p.text(str(self))


def tabla(max_atacante: int, max_defensor: int, max_dados_defensor: int = 2) -> Tabla:
    """Resuelve la cadena hacia atrás para TODOS los pares (a, d) a la vez.

    Condicionando en la primera batalla, para cada magnitud X = suma de un
    incremento x por batalla (tropas perdidas, o 1 para contar batallas):
        mu(a, d)  = sum_q q * (x + mu(a', d'))
        var(a, d) = sum_q q * (var(a', d') + (x + mu(a', d') - mu(a, d))^2)
    (ley de la varianza total: sólo suma términos positivos, numéricamente
    estable) y P(gana atacante)(a, d) = sum_q q * P(a', d').
    Coste ~ max_atacante x max_defensor: 0.02 s para 100 x 100 y unos 2 s
    para 1000 x 1000.

    >>> t = tabla(20, 20)
    >>> round(t.p_atacante[20][20], 4)
    0.5775
    """
    A, D, m = _comprobar(max_atacante, max_defensor, max_dados_defensor)
    trans = _transiciones(m)
    nan = float("nan")

    def matriz():
        M = [[0.0] * (D + 1) for _ in range(A + 1)]
        M[0] = [nan] * (D + 1)
        return M

    h = matriz()
    for a in range(2, A + 1):
        h[a][0] = 1.0
    # medias (La, Ld, T) y varianzas (VLa, VLd, VT) desde cada estado inicial
    La, VLa, Ld, VLd, T, VT = (matriz() for _ in range(6))
    # Los sucesores de (a, d) tienen a' <= a, d' <= d y son distintos de
    # (a, d): recorriendo a y d de menor a mayor ya están calculados.
    for a in range(2, A + 1):
        na = min(3, a - 1)
        for d in range(1, D + 1):
            tr = trans[(na, min(m, d))]
            ph = ma = md = mt = 0.0
            for la, ld, q in tr:
                a2, d2 = a - la, d - ld
                ph += q * h[a2][d2]
                ma += q * (la + La[a2][d2])
                md += q * (ld + Ld[a2][d2])
                mt += q * (1 + T[a2][d2])
            va = vd = vt = 0.0
            for la, ld, q in tr:
                a2, d2 = a - la, d - ld
                va += q * (VLa[a2][d2] + (la + La[a2][d2] - ma) ** 2)
                vd += q * (VLd[a2][d2] + (ld + Ld[a2][d2] - md) ** 2)
                vt += q * (VT[a2][d2] + (1 + T[a2][d2] - mt) ** 2)
            h[a][d] = ph
            La[a][d], VLa[a][d] = ma, va
            Ld[a][d], VLd[a][d] = md, vd
            T[a][d], VT[a][d] = mt, vt

    def raiz(V):
        return [[math.sqrt(v) if v == v else v for v in fila] for fila in V]  # nan sigue

    return Tabla(max_atacante=A, max_defensor=D, max_dados_defensor=m,
                 p_atacante=h,
                 perdidas_atacante=La, sigma_perdidas_atacante=raiz(VLa),
                 perdidas_defensor=Ld, sigma_perdidas_defensor=raiz(VLd),
                 batallas=T, sigma_batallas=raiz(VT))


# --------------------------------------------------------------------------
# Línea de comandos
# --------------------------------------------------------------------------
def _imprimir_distribuciones(r: Resultado) -> None:
    print(f"\n  k   {_t('dist_at'):>20s}   {_t('dist_def'):>20s}")
    for k in range(max(len(r.dist_atacante), len(r.dist_defensor))):
        pa = r.dist_atacante[k] if k < len(r.dist_atacante) else 0.0
        pd = r.dist_defensor[k] if k < len(r.dist_defensor) else 0.0
        print(f"{k:4d}   {pa:20.6g}   {pd:20.6g}")
    print("\n  t   " + _t("dist_bat"))
    for t, p in enumerate(r.dist_batallas):
        if p > 0:
            print(f"{t:4d}   {p:20.6g}")


def _imprimir_tabla(t: Tabla) -> None:
    D = t.max_defensor
    print(_t("tabla_ejes"))
    print("  A\\D " + "".join(f"{d:7d}" for d in range(1, D + 1)))
    for a in range(2, t.max_atacante + 1):
        print(f"{a:5d} " + "".join(f"{t.p_atacante[a][d]:7.3f}" for d in range(1, D + 1)))


def main(argv=None) -> int:
    return _con_idioma(_main, argv)


def _main(argv) -> int:
    ap = argparse.ArgumentParser(
        prog="cc_guerra.py",
        description=_t("h_guerra"),
        epilog=_t("h_ejemplos") + "  cc_guerra.py 20 20    cc_guerra.py 10 8 -d    "
               "cc_guerra.py 12 10 --tabla")
    ap.add_argument("atacante", type=int, help=_t("h_atacante"))
    ap.add_argument("defensor", type=int, help=_t("h_defensor"))
    ap.add_argument("-m", "--max-dados-defensor", type=int, default=2, choices=[1, 2, 3],
                    help=_t("h_dados"))
    ap.add_argument("-d", "--distribuciones", action="store_true",
                    help=_t("h_dist"))
    ap.add_argument("-t", "--tabla", action="store_true",
                    help=_t("h_tabla"))
    ap.add_argument("-l", "--lang", choices=list(_TEXTOS), help=_t("h_lang"))
    ap.add_argument("--version", action="version", version=f"%(prog)s {__version__}")
    args = ap.parse_args(argv)

    try:
        if args.tabla:
            _imprimir_tabla(tabla(args.atacante, args.defensor, args.max_dados_defensor))
        else:
            r = guerra(args.atacante, args.defensor, args.max_dados_defensor,
                       dist_batallas=args.distribuciones)
            print(r)
            if args.distribuciones:
                _imprimir_distribuciones(r)
    except (ValueError, TypeError) as e:
        ap.error(str(e))
    return 0


if __name__ == "__main__":
    sys.exit(main())
