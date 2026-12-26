#!/usr/bin/env python3
"""
cc_avance.py - Cálculo exacto de una guerra avanzando por varias regiones, con
las reglas de Conquer Club.

Un atacante con A tropas ataca, una tras otra, las regiones del defensor, que
tienen D1, D2, ..., Dn tropas. Cada vez que conquista una región deja 1 tropa
en la región de la que sale y avanza con todas las demás; desde allí ataca la
siguiente. La guerra termina cuando conquista la última región (gana el
atacante) o cuando se queda con 1 sola tropa en la región desde la que ataca y
al defensor aún le quedan regiones de la lista (gana el defensor).

Es una cadena de Markov absorbente sobre los estados (i, a, d): región atacada,
tropas del atacante en la región desde la que ataca y tropas que defienden la
región i. Ningún estado se repite, así que se resuelve exactamente, sin
simulación, con coste ~ A x (D1 + ... + Dn).

Necesita cc_guerra.py en la misma carpeta y sólo usa la biblioteca estándar de
Python (>= 3.8).

  Línea de comandos:      ./cc_avance.py 20 5 3 2
                          python3 cc_avance.py 20 5,3,2 --distribuciones
  Desde Python/Jupyter:   from cc_avance import avance
                          r = avance(20, [5, 3, 2])
                          print(r)                    # resumen
                          r.p_atacante                # conquistarlas todas
                          r.perdidas_atacante         # (media, sigma)
                          r.regiones[0].p_conquista   # sólo la primera

Las tropas que el atacante deja por el camino NO cuentan como perdidas. Como en
cc_guerra.py, sigma es la desviación típica del resultado de UNA guerra, no un
error: el cálculo es exacto.
"""

from __future__ import annotations

import argparse
import math
import sys
from dataclasses import dataclass, field
from typing import List, Optional, Sequence

from cc_guerra import MediaSigma, _comprobar, _media_sigma, _sumar, _transiciones

__all__ = ["avance", "ResultadoAvance", "Region"]
__version__ = "1.0"


@dataclass
class Region:
    """Lo que ocurre en una de las regiones atacadas.

    defensor      : tropas que la defienden.
    p_conquista   : probabilidad de conquistarla (y, por tanto, todas las anteriores).
    tropas_avance : (media, sigma) de las tropas que entran en ella, sabiendo que
                    se conquista; None si es imposible conquistarla.
    dist_avance[k]: P(conquistarla y entrar con k tropas); suma p_conquista.
    """
    defensor: int
    p_conquista: float
    tropas_avance: Optional[MediaSigma]
    dist_avance: List[float] = field(repr=False)


@dataclass
class ResultadoAvance:
    """Resultado exacto de una guerra avanzando por varias regiones.

    p_atacante : probabilidad de conquistar todas las regiones.
    p_defensor : probabilidad de que el defensor conserve al menos una.
    perdidas_atacante, perdidas_defensor, batallas : (media, sigma), en total.
    regiones   : lista de Region, en el orden de ataque.
    dist_atacante[k] : P(el atacante pierde k tropas), k = 0..atacante-1
    dist_defensor[k] : P(el defensor pierde k tropas), k = 0..defensor
    dist_batallas[t] : P(la guerra dura t batallas); sólo con dist_batallas=True
    """
    atacante: int
    defensores: List[int]
    max_dados_defensor: int
    p_atacante: float
    p_defensor: float
    perdidas_atacante: MediaSigma
    perdidas_defensor: MediaSigma
    batallas: MediaSigma
    regiones: List[Region]
    dist_atacante: List[float] = field(repr=False)
    dist_defensor: List[float] = field(repr=False)
    dist_batallas: Optional[List[float]] = field(default=None, repr=False)

    @property
    def defensor(self) -> int:
        """Total de tropas del defensor."""
        return sum(self.defensores)

    @property
    def restantes_atacante(self) -> MediaSigma:
        """Tropas vivas del atacante al final, contando las que dejó por el camino."""
        m, s = self.perdidas_atacante
        return self.atacante - m, s

    @property
    def restantes_defensor(self) -> MediaSigma:
        """Tropas que le quedan al defensor al final (media, sigma)."""
        m, s = self.perdidas_defensor
        return self.defensor - m, s

    def __str__(self) -> str:
        filas = [
            ("P(gana atacante)", self.p_atacante, None),
            ("P(gana defensor)", self.p_defensor, None),
            ("Pérdidas atacante", *self.perdidas_atacante),
            ("Pérdidas defensor", *self.perdidas_defensor),
            ("Tropas restantes atacante", *self.restantes_atacante),
            ("Tropas restantes defensor", *self.restantes_defensor),
            ("Batallas", *self.batallas),
        ]
        txt = [f"Atacante {self.atacante} vs regiones "
               f"{' + '.join(map(str, self.defensores))} = {self.defensor}"
               f"   (defensor máx. {self.max_dados_defensor} dados)"]
        for nombre, v, s in filas:
            txt.append(f"  {nombre:26s} = {v:9.4f}" + ("" if s is None else f" ± {s:.4f}"))
        txt.append("\n  región  defensor  P(conquista)  tropas que entran si la conquista")
        for i, r in enumerate(self.regiones, 1):
            t = "-" if r.tropas_avance is None else "{:.4f} ± {:.4f}".format(*r.tropas_avance)
            txt.append(f"  {i:6d}  {r.defensor:8d}  {r.p_conquista:12.4f}  {t}")
        txt.append("\n  (± = desviación típica de la distribución en una guerra; "
                   "el cálculo es exacto)")
        return "\n".join(txt)

    def _repr_pretty_(self, p, cycle):             # bonito en Jupyter/IPython
        p.text(str(self))


def avance(atacante: int, defensores: Sequence[int], max_dados_defensor: int = 2,
           dist_batallas: bool = False) -> ResultadoAvance:
    """Calcula exactamente el ataque sucesivo a las regiones `defensores`.

    atacante   : tropas en la región de partida (>= 2).
    defensores : tropas de cada región, en el orden en que se atacan.
    dist_batallas=True añade la distribución completa del número de batallas.

    Con una sola región equivale a cc_guerra.guerra().

    >>> r = avance(20, [5, 3, 2])
    >>> len(r.regiones), r.defensor
    (3, 10)
    """
    if isinstance(defensores, (str, bytes)):
        raise TypeError("defensores debe ser una lista de enteros, p. ej. [5, 3, 2].")
    try:
        lista = list(defensores)
    except TypeError:
        lista = [defensores]                        # un solo número: una región
    if not lista:
        raise ValueError("Hace falta al menos una región que atacar.")
    Ds = [_comprobar(atacante, d, max_dados_defensor)[1] for d in lista]
    A, _, m = _comprobar(atacante, lista[0], max_dados_defensor)
    trans = _transiciones(m)
    total, n = sum(Ds), len(Ds)

    dist_at = [0.0] * A
    dist_def = [0.0] * (total + 1)
    finales = []                     # (peso, media de t, peso x varianza de t)
    regiones = []
    # Para cada a: peso con que se empieza a atacar la región con a tropas, y
    # media y peso x varianza del número de batallas libradas hasta entonces.
    entrada = {A: (1.0, 0.0, 0.0)}
    caidas = 0                       # defensores muertos en regiones anteriores

    for i, D in enumerate(Ds):
        # Misma propagación hacia delante que cc_guerra.guerra(), pero partiendo
        # de todos los valores posibles de a a la vez.
        A_i = A - i                                 # tope: i tropas dejadas atrás
        P = [[0.0] * (D + 1) for _ in range(max(A_i, 1) + 1)]
        NU = [[0.0] * (D + 1) for _ in P]
        S = [[0.0] * (D + 1) for _ in P]
        for a, (p, nu, s) in entrada.items():
            P[a][D], NU[a][D], S[a][D] = p, nu, s
        for a in range(A_i, 1, -1):
            na = min(3, a - 1)
            for d in range(D, 0, -1):
                p = P[a][d]
                if p == 0.0:
                    continue
                nu1, sv = NU[a][d] + 1, S[a][d]
                for la, ld, q in trans[(na, min(m, d))]:
                    a2, d2 = a - la, d - ld
                    w = q * p
                    if w == 0.0:                    # subdesbordamiento
                        continue
                    W0 = P[a2][d2]
                    W = W0 + w
                    delta = nu1 - NU[a2][d2]
                    NU[a2][d2] += delta * w / W
                    S[a2][d2] += q * sv + delta * delta * W0 * w / W
                    P[a2][d2] = W

        # El atacante se queda con 1 tropa. Vivas: ésa y las i que dejó atrás.
        for d in range(1, D + 1):
            if P[1][d] > 0.0:
                dist_at[A - 1 - i] += P[1][d]
                dist_def[caidas + D - d] += P[1][d]
                finales.append((P[1][d], NU[1][d], S[1][d]))
        caidas += D

        # Conquista con a tropas: deja 1 y entra con a - 1.
        dist_avance = [0.0] * A
        entrada = {}
        for a in range(2, A_i + 1):
            p = P[a][0]
            if p == 0.0:
                continue
            dist_avance[a - 1] = p
            if i < n - 1 and a - 1 >= 2:            # puede atacar la siguiente
                entrada[a - 1] = (p, NU[a][0], S[a][0])
            else:                                   # última región, o se atasca
                dist_at[A - a - i] += p
                dist_def[caidas] += p
                finales.append((p, NU[a][0], S[a][0]))
        pc = sum(dist_avance)
        regiones.append(Region(
            defensor=D, p_conquista=pc,
            tropas_avance=_media_sigma([p / pc for p in dist_avance]) if pc > 0 else None,
            dist_avance=dist_avance))

    p_at = regiones[-1].p_conquista
    et = sum(p * nu for p, nu, _ in finales)        # ley de la varianza total
    vt = sum(s + p * (nu - et) ** 2 for p, nu, s in finales)
    return ResultadoAvance(
        atacante=A, defensores=Ds, max_dados_defensor=m,
        p_atacante=p_at, p_defensor=sum(dist_def[:total]),
        perdidas_atacante=_media_sigma(dist_at),
        perdidas_defensor=_media_sigma(dist_def),
        batallas=(et, math.sqrt(vt)), regiones=regiones,
        dist_atacante=dist_at, dist_defensor=dist_def,
        dist_batallas=_distribucion_batallas(A, Ds, m) if dist_batallas else None,
    )


def _distribucion_batallas(A: int, Ds: List[int], m: int) -> List[float]:
    """P(la guerra dura exactamente t batallas), t = 0..A+sum(Ds)-2.

    Cada estado guarda la distribución del número de batallas con que se llega
    a él, como ventana (inicio, lista); véase cc_guerra._distribucion_batallas.
    """
    trans = _transiciones(m)
    dist = [0.0] * (A + sum(Ds) - 1)
    entrada = {A: (0, [1.0])}
    for i, D in enumerate(Ds):
        filas = {}
        for a, e in entrada.items():
            filas[a] = [None] * D + [e]
        conquista = [None] * (A + 1)                # por tropas al conquistar
        for a in range(A - i, 1, -1):
            fila = filas.pop(a, None)
            if fila is None:
                continue
            na = min(3, a - 1)
            for d in range(D, 0, -1):
                if fila[d] is None:
                    continue
                off, vec = fila[d]
                fila[d] = None
                for la, ld, q in trans[(na, min(m, d))]:
                    a2, d2 = a - la, d - ld
                    nuevo = [q * v for v in vec]
                    if d2 == 0:
                        _sumar(conquista, a2, off + 1, nuevo)
                    elif a2 == 1:
                        for t, v in enumerate(nuevo, off + 1):
                            dist[t] += v
                    else:
                        destino = fila if a2 == a else filas.setdefault(a2, [None] * (D + 1))
                        _sumar(destino, d2, off + 1, nuevo)
        entrada = {}
        for a, e in enumerate(conquista):
            if e is None:
                continue
            if i < len(Ds) - 1 and a - 1 >= 2:
                entrada[a - 1] = e
            else:
                for t, v in enumerate(e[1], e[0]):
                    dist[t] += v
    return dist


# --------------------------------------------------------------------------
# Línea de comandos
# --------------------------------------------------------------------------
def _lista(texto: str) -> List[int]:
    """'5', '5,3,2' o '[5, 3, 2]' -> lista de enteros."""
    try:
        return [int(x) for x in texto.strip("[] ,").replace(",", " ").split()]
    except ValueError:
        raise argparse.ArgumentTypeError(f"lista de tropas no válida: {texto!r}")


def main(argv=None) -> int:
    ap = argparse.ArgumentParser(
        prog="cc_avance.py",
        description="Cálculo exacto (cadena de Markov) de una guerra de Conquer Club en la "
                    "que el atacante conquista varias regiones seguidas, avanzando cada vez "
                    "con todas las tropas menos una.",
        epilog="Ejemplos:  cc_avance.py 20 5 3 2    cc_avance.py 20 5,3,2 -d")
    ap.add_argument("atacante", type=int, help="tropas del atacante (>= 2)")
    ap.add_argument("defensores", type=_lista, nargs="+",
                    help="tropas de cada región del defensor, en el orden de ataque "
                         "(separadas por espacios o comas)")
    ap.add_argument("-m", "--max-dados-defensor", type=int, default=2, choices=[1, 2, 3],
                    help="máximo de dados del defensor (def. 2, regla de Conquer Club)")
    ap.add_argument("-d", "--distribuciones", action="store_true",
                    help="mostrar también las distribuciones de pérdidas y de batallas")
    ap.add_argument("--version", action="version", version=f"%(prog)s {__version__}")
    args = ap.parse_args(argv)

    try:
        r = avance(args.atacante, [d for grupo in args.defensores for d in grupo],
                   args.max_dados_defensor, dist_batallas=args.distribuciones)
    except (ValueError, TypeError) as e:
        ap.error(str(e))
    print(r)
    if args.distribuciones:
        from cc_guerra import _imprimir_distribuciones
        _imprimir_distribuciones(r)
    return 0


if __name__ == "__main__":
    sys.exit(main())
