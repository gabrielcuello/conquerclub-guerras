// worker.js - Ejecuta cc_guerra.py con Pyodide (Python compilado a WebAssembly)
// en un hilo aparte, para que la página no se congele mientras calcula.

const PYODIDE = "https://cdn.jsdelivr.net/pyodide/v0.27.2/full/";
importScripts(PYODIDE + "pyodide.js");

// Puente entre JavaScript y el script: devuelve los resultados como JSON.
const PUENTE = `
import json
import cc_guerra

def calcular_guerra(a, d, m, dist):
    r = cc_guerra.guerra(int(a), int(d), int(m), dist_batallas=bool(dist))
    return json.dumps({
        "atacante": r.atacante, "defensor": r.defensor, "m": r.max_dados_defensor,
        "p_atacante": r.p_atacante, "p_defensor": r.p_defensor,
        "perdidas_atacante": r.perdidas_atacante, "perdidas_defensor": r.perdidas_defensor,
        "restantes_atacante": r.restantes_atacante, "restantes_defensor": r.restantes_defensor,
        "batallas": r.batallas,
        "dist_atacante": r.dist_atacante, "dist_defensor": r.dist_defensor,
        "dist_batallas": r.dist_batallas,
    })

def calcular_tabla(a, d, m):
    t = cc_guerra.tabla(int(a), int(d), int(m))
    return json.dumps({
        "max_atacante": t.max_atacante, "max_defensor": t.max_defensor,
        "m": t.max_dados_defensor,
        "p": [fila[1:] for fila in t.p_atacante[2:]],   # a = 2.., d = 1..
    })
`;

let listo = (async () => {
  const py = await loadPyodide({ indexURL: PYODIDE });
  const resp = await fetch(new URL("../cc_guerra.py", self.location), { cache: "no-cache" });
  if (!resp.ok) throw new Error("No se encontró cc_guerra.py (" + resp.status + ")");
  py.FS.writeFile("cc_guerra.py", await resp.text());
  py.runPython(PUENTE);
  const version = py.runPython("cc_guerra.__version__");
  return { py, version };
})();

listo.then(
  ({ version }) => postMessage({ tipo: "listo", version }),
  (e) => postMessage({ tipo: "error_carga", mensaje: String(e.message || e) })
);

onmessage = async ({ data }) => {
  const { id, orden, args } = data;
  try {
    const { py } = await listo;
    const t0 = performance.now();
    const f = py.globals.get(orden === "tabla" ? "calcular_tabla" : "calcular_guerra");
    const json = f(...args);
    f.destroy();
    postMessage({ tipo: "resultado", id, orden, datos: JSON.parse(json),
                  ms: performance.now() - t0 });
  } catch (e) {
    // Los ValueError de cc_guerra.py llegan como PythonError: nos quedamos con
    // la última línea ("ValueError: El atacante necesita...").
    const lineas = String(e.message || e).trim().split("\n");
    const msg = lineas[lineas.length - 1].replace(/^\w+Error:\s*/, "");
    postMessage({ tipo: "error", id, mensaje: msg });
  }
};
