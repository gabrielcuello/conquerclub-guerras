// app.js - Interfaz de la calculadora. Los cálculos los hacen cc_guerra.py y
// cc_avance.py dentro de js/worker.js; aquí sólo se leen los datos y se dibujan.

const $ = (id) => document.getElementById(id);

// Textos de la interfaz. El idioma lo fija <html lang> en cada página:
// index.html (inglés), es.html (español) y fr.html (francés).
const TEXTOS = {
  es: {
    python: "Python en el navegador con Pyodide",
    listoGuerra: "Listo. Introduce las tropas y pulsa «Calcular guerra».",
    listoAvance: "Listo. Introduce las tropas y pulsa «Calcular avance».",
    errorCarga: "No se pudo cargar Python: ",
    minAtacante: "El atacante necesita al menos 2 tropas.",
    minDefensor: "El defensor necesita al menos 1 tropa.",
    maxTropas: (n) => `Máximo ${n} tropas por bando.`,
    maxTabla: (n) => `La tabla admite hasta ${n} tropas por bando.`,
    sinRegiones: "Escribe las tropas de al menos una región.",
    malRegiones: "Escribe las regiones como números enteros mayores que 0 separados por comas, por ejemplo: 5, 3, 2.",
    separa: "Separa las regiones con comas o espacios.",
    resumen: (n, t) => `${n} ${n === 1 ? "región" : "regiones"}, ${t} ${t === 1 ? "tropa defensora" : "tropas defensoras"} en total.`,
    omitida: (n) => ` (distribución de batallas omitida: sólo hasta ${n} tropas en total)`,
    faltan: (n) => `. Para conquistar ${n} ${n === 1 ? "región" : "regiones"} hacen falta al menos ${n + 1} tropas`,
    calculando: "Calculando…",
    calculandoTabla: "Calculando la tabla…",
    calculado: (t) => `Calculado en ${t}`,
    tablaCalculada: (t) => `Tabla calculada en ${t}.`,
    tituloGuerra: (a, d, m) => `Atacante ${a} contra defensor ${d} · defensor con hasta ${m} dado${m > 1 ? "s" : ""}`,
    tituloAvance: (a, n, t, m) => `Atacante ${a} contra ${n} ${n === 1 ? "región" : "regiones"} (${t} ${t === 1 ? "tropa" : "tropas"}) · defensor con hasta ${m} dado${m > 1 ? "s" : ""}`,
    tituloTabla: (a, d, m) => `P(gana el atacante) · atacante 2–${a}, defensor 1–${d} · hasta ${m} dado${m > 1 ? "s" : ""} en defensa`,
    perdidasAt: "Tropas perdidas por el atacante",
    perdidasDef: "Tropas perdidas por el defensor",
    ejePerdidas: "tropas perdidas",
    duracion: "Duración de la guerra",
    ejeBatallas: "número de batallas",
    sinDist: (m, s) => `Media ${m} ± ${s} batallas.<br>
      Marca la casilla para ver la distribución completa.`,
    subGrafico: (m, s) => `Media ${m} · σ ${s} (línea discontinua; banda ±σ)`,
    dura: (k) => `${k} batalla${k === 1 ? "" : "s"}`,
    pierde: (k) => `pierde ${k} tropa${k === 1 ? "" : "s"}`,
    colAt: "P(atacante pierde k)", colDef: "P(defensor pierde k)", colBat: "P(dura k batallas)",
    celda: (a, d) => `Atacante ${a} vs defensor ${d}`,
  },
  en: {
    python: "Python in the browser with Pyodide",
    listoGuerra: "Ready. Enter the troops and press “Calculate war”.",
    listoAvance: "Ready. Enter the troops and press “Calculate advance”.",
    errorCarga: "Could not load Python: ",
    minAtacante: "The attacker needs at least 2 troops.",
    minDefensor: "The defender needs at least 1 troop.",
    maxTropas: (n) => `Maximum ${n} troops per side.`,
    maxTabla: (n) => `The table allows up to ${n} troops per side.`,
    sinRegiones: "Enter the troops of at least one region.",
    malRegiones: "Enter the regions as whole numbers greater than 0 separated by commas, for example: 5, 3, 2.",
    separa: "Separate the regions with commas or spaces.",
    resumen: (n, t) => `${n} region${n === 1 ? "" : "s"}, ${t} defending troop${t === 1 ? "" : "s"} in total.`,
    omitida: (n) => ` (battle distribution omitted: only up to ${n} troops in total)`,
    faltan: (n) => `. Conquering ${n} region${n === 1 ? "" : "s"} takes at least ${n + 1} troops`,
    calculando: "Calculating…",
    calculandoTabla: "Calculating the table…",
    calculado: (t) => `Calculated in ${t}`,
    tablaCalculada: (t) => `Table calculated in ${t}.`,
    tituloGuerra: (a, d, m) => `Attacker ${a} vs defender ${d} · defender rolls up to ${m} ${m > 1 ? "dice" : "die"}`,
    tituloAvance: (a, n, t, m) => `Attacker ${a} vs ${n} region${n === 1 ? "" : "s"} (${t} troop${t === 1 ? "" : "s"}) · defender rolls up to ${m} ${m > 1 ? "dice" : "die"}`,
    tituloTabla: (a, d, m) => `P(attacker wins) · attacker 2–${a}, defender 1–${d} · up to ${m} defending ${m > 1 ? "dice" : "die"}`,
    perdidasAt: "Troops lost by the attacker",
    perdidasDef: "Troops lost by the defender",
    ejePerdidas: "troops lost",
    duracion: "Length of the war",
    ejeBatallas: "number of battles",
    sinDist: (m, s) => `Mean ${m} ± ${s} battles.<br>
      Tick the box to see the full distribution.`,
    subGrafico: (m, s) => `Mean ${m} · σ ${s} (dashed line; ±σ band)`,
    dura: (k) => `${k} battle${k === 1 ? "" : "s"}`,
    pierde: (k) => `loses ${k} troop${k === 1 ? "" : "s"}`,
    colAt: "P(attacker loses k)", colDef: "P(defender loses k)", colBat: "P(lasts k battles)",
    celda: (a, d) => `Attacker ${a} vs defender ${d}`,
  },
  fr: {
    python: "Python dans le navigateur avec Pyodide",
    listoGuerra: "Prêt. Saisissez les troupes et cliquez sur « Calculer la guerre ».",
    listoAvance: "Prêt. Saisissez les troupes et cliquez sur « Calculer l’avancée ».",
    errorCarga: "Impossible de charger Python : ",
    minAtacante: "L’attaquant a besoin d’au moins 2 troupes.",
    minDefensor: "Le défenseur a besoin d’au moins 1 troupe.",
    maxTropas: (n) => `Maximum ${n} troupes par camp.`,
    maxTabla: (n) => `Le tableau accepte jusqu’à ${n} troupes par camp.`,
    sinRegiones: "Saisissez les troupes d’au moins une région.",
    malRegiones: "Saisissez les régions sous forme de nombres entiers supérieurs à 0 séparés par des virgules, par exemple : 5, 3, 2.",
    separa: "Séparez les régions par des virgules ou des espaces.",
    resumen: (n, t) => `${n} région${n === 1 ? "" : "s"}, ${t} troupe${t === 1 ? "" : "s"} en défense au total.`,
    omitida: (n) => ` (distribution des batailles omise : seulement jusqu’à ${n} troupes au total)`,
    faltan: (n) => `. Pour conquérir ${n} région${n === 1 ? "" : "s"}, il faut au moins ${n + 1} troupes`,
    calculando: "Calcul en cours…",
    calculandoTabla: "Calcul du tableau…",
    calculado: (t) => `Calculé en ${t}`,
    tablaCalculada: (t) => `Tableau calculé en ${t}.`,
    tituloGuerra: (a, d, m) => `Attaquant ${a} contre défenseur ${d} · défenseur avec ${m > 1 ? `jusqu’à ${m} dés` : "1 dé"}`,
    tituloAvance: (a, n, t, m) => `Attaquant ${a} contre ${n} région${n === 1 ? "" : "s"} (${t} troupe${t === 1 ? "" : "s"}) · défenseur avec ${m > 1 ? `jusqu’à ${m} dés` : "1 dé"}`,
    tituloTabla: (a, d, m) => `P(l’attaquant gagne) · attaquant 2–${a}, défenseur 1–${d} · ${m > 1 ? `jusqu’à ${m} dés` : "1 dé"} en défense`,
    perdidasAt: "Troupes perdues par l’attaquant",
    perdidasDef: "Troupes perdues par le défenseur",
    ejePerdidas: "troupes perdues",
    duracion: "Durée de la guerre",
    ejeBatallas: "nombre de batailles",
    sinDist: (m, s) => `Moyenne ${m} ± ${s} batailles.<br>
      Cochez la case pour voir la distribution complète.`,
    subGrafico: (m, s) => `Moyenne ${m} · σ ${s} (ligne en tirets ; bande ±σ)`,
    dura: (k) => `${k} bataille${k === 1 ? "" : "s"}`,
    pierde: (k) => `perd ${k} troupe${k === 1 ? "" : "s"}`,
    colAt: "P(l’attaquant perd k)", colDef: "P(le défenseur perd k)", colBat: "P(dure k batailles)",
    celda: (a, d) => `Attaquant ${a} contre défenseur ${d}`,
  },
};
const IDIOMA = document.documentElement.lang in TEXTOS ? document.documentElement.lang : "en";
const TXT = TEXTOS[IDIOMA];
const PCT = IDIOMA === "en" ? "%" : " %";

const LIMITE_GUERRA = 2000;      // tropas por bando
const LIMITE_BATALLAS = 800;     // A + D máximo para la distribución de batallas
const LIMITE_TABLA = 100;        // tamaño máximo del mapa

const worker = new Worker("js/worker.js");
let siguienteId = 0;
const pendientes = new Map();

function pedir(orden, args) {
  return new Promise((resolver, rechazar) => {
    const id = ++siguienteId;
    pendientes.set(id, { resolver, rechazar });
    worker.postMessage({ id, orden, args });
  });
}

worker.onmessage = ({ data }) => {
  if (data.tipo === "listo") {
    pythonListo = true;
    $("version").textContent = `cc_guerra.py v${data.version} · ${TXT.python}`;
    estado(TXT.listoGuerra);
    estado(TXT.listoAvance, false, false, "av-estado");
    ocupado(false);
    calcularPestana();                      // muestra un primer ejemplo
    return;
  }
  if (data.tipo === "error_carga") {
    for (const id of ["estado", "av-estado"])
      estado(TXT.errorCarga + data.mensaje, true, false, id);
    return;
  }
  const p = pendientes.get(data.id);
  if (!p) return;
  pendientes.delete(data.id);
  data.tipo === "error" ? p.rechazar(new Error(data.mensaje)) : p.resolver(data);
};

function estado(texto, error = false, girando = false, id = "estado") {
  const e = $(id);
  e.classList.toggle("error", error);
  e.innerHTML = (girando ? '<span class="girador" aria-hidden="true"></span> ' : "") + texto;
}

function ocupado(si) {
  $("btn-guerra").disabled = si;
  $("btn-tabla").disabled = si;
  $("btn-avance").disabled = si;
}

// --------------------------------------------------------------- pestañas
let pythonListo = false;
let pestana = "guerra";                     // "guerra" o "avance"
const urls = {};                            // enlace del último cálculo de cada una

function guardarURL(cual, url) {
  urls[cual] = url;
  if (cual === pestana) ponerURL(url);
}

// Las banderas llevan a las otras páginas con el mismo cálculo.
function ponerURL(url) {
  history.replaceState(null, "", url);
  enlazarIdioma();
}
function enlazarIdioma() {
  for (const a of document.querySelectorAll(".idiomas a"))
    a.href = a.getAttribute("href").split("?")[0] + location.search;
}

function calcularPestana() {
  pestana === "avance" ? calcularAvance() : calcularGuerra();
}

function abrirPestana(cual) {
  pestana = cual;
  for (const p of ["guerra", "avance"]) {
    $("panel-" + p).hidden = p !== cual;
    $("tab-" + p).setAttribute("aria-selected", p === cual);
    $("tab-" + p).tabIndex = p === cual ? 0 : -1;
  }
  ocultarTooltip();
  if (urls[cual]) ponerURL(urls[cual]);
  else if (pythonListo) calcularPestana();  // primera visita: muestra un ejemplo
}

function leerEntradas() {
  const a = Number($("atacante").value), d = Number($("defensor").value);
  const m = Number($("dados").value);
  if (!Number.isInteger(a) || a < 2) throw new Error(TXT.minAtacante);
  if (!Number.isInteger(d) || d < 1) throw new Error(TXT.minDefensor);
  return { a, d, m };
}

function actualizarURL(extra = "") {
  const { a, d, m } = leerEntradas();
  guardarURL("guerra", `?a=${a}&d=${d}&m=${m}${extra}`);
}

// ------------------------------------------------------------------ guerra
async function calcularGuerra() {
  let e;
  try {
    e = leerEntradas();
    if (e.a > LIMITE_GUERRA || e.d > LIMITE_GUERRA)
      throw new Error(TXT.maxTropas(LIMITE_GUERRA));
  } catch (err) { return estado(err.message, true); }

  let conBatallas = $("con-batallas").checked;
  let aviso = "";
  if (conBatallas && e.a + e.d > LIMITE_BATALLAS) {
    conBatallas = false;
    aviso = TXT.omitida(LIMITE_BATALLAS);
  }
  ocupado(true);
  estado(TXT.calculando, false, true);
  try {
    const r = await pedir("guerra", [e.a, e.d, e.m, conBatallas]);
    mostrarGuerra(r.datos);
    $("res-tabla").hidden = true;
    actualizarURL();
    estado(`${TXT.calculado(formatoMs(r.ms))}${aviso}.`);
  } catch (err) {
    estado(err.message, true);
  } finally { ocupado(false); }
}

const pct = (p) => {
  const v = p * 100;
  if (v > 0 && v < 0.01) return "< " + num(0.01) + PCT;
  if (v < 100 && v > 99.99) return "> " + num(99.99) + PCT;
  return num(v) + PCT;
};
const num = (x, dec = 2) => x.toLocaleString(IDIOMA, { minimumFractionDigits: dec, maximumFractionDigits: dec });
const ms = ([m, s]) => `${num(m)} <small>± ${num(s)}</small>`;
const formatoMs = (t) => t < 1000 ? `${Math.max(1, Math.round(t))} ms` : `${num(t / 1000, 1)} s`;

function mostrarGuerra(r) {
  $("res-guerra").hidden = false;
  $("titulo-guerra").textContent =
    TXT.tituloGuerra(r.atacante, r.defensor, r.m);
  mostrarResumen(r, "");
}

// Cifras, gráficos y tabla comunes a las dos pestañas; `pre` es el prefijo de
// los id de la página ("" o "av-").
function mostrarResumen(r, pre) {
  const $ = (id) => document.getElementById(pre + id);
  $("p-at").textContent = pct(r.p_atacante);
  $("p-def").textContent = pct(r.p_defensor);
  $("barra-at").style.width = (r.p_atacante * 100) + "%";
  $("barra-def").style.width = (r.p_defensor * 100) + "%";
  $("c-pa").innerHTML = ms(r.perdidas_atacante);
  $("c-pd").innerHTML = ms(r.perdidas_defensor);
  $("c-ra").innerHTML = ms(r.restantes_atacante);
  $("c-rd").innerHTML = ms(r.restantes_defensor);
  $("c-b").innerHTML = ms(r.batallas);

  grafico($("g-at"), r.dist_atacante, r.perdidas_atacante, "--atacante",
          TXT.perdidasAt, TXT.ejePerdidas, "pierde");
  grafico($("g-def"), r.dist_defensor, r.perdidas_defensor, "--defensor",
          TXT.perdidasDef, TXT.ejePerdidas, "pierde");
  if (r.dist_batallas) {
    grafico($("g-bat"), r.dist_batallas, r.batallas, "--texto-2",
            TXT.duracion, TXT.ejeBatallas, "dura");
  } else {
    $("g-bat").innerHTML = `<figcaption>${TXT.duracion}</figcaption>
      <div class="vacio">${TXT.sinDist(num(r.batallas[0]), num(r.batallas[1]))}</div>`;
  }
  tablaDistribuciones(r, $("tabla-dist"));
}

// Diagrama de barras en SVG con línea de la media, banda ±σ y tooltip.
function grafico(fig, dist, [media, sigma], varColor, titulo, ejeX, verbo) {
  const max = Math.max(...dist);
  // Recorta las colas despreciables para centrar la vista.
  let i0 = dist.findIndex((p) => p > max * 1e-4);
  let i1 = dist.length - 1;
  while (i1 > i0 && dist[i1] <= max * 1e-4) i1--;
  i0 = Math.max(0, Math.min(i0, Math.floor(media - 3 * sigma)));
  i1 = Math.min(dist.length - 1, Math.max(i1, Math.ceil(media + 3 * sigma)));

  const W = 340, H = 210, ml = 40, mr = 6, mt = 8, mb = 34;
  const n = i1 - i0 + 1, ancho = (W - ml - mr) / n;
  const hueco = ancho > 6 ? 2 : ancho > 3 ? 1 : 0;
  const pasoY = [0.001, 0.002, 0.005, 0.01, 0.02, 0.05, 0.1, 0.2, 0.25].find((p) => max / p <= 5) || 0.25;
  const nY = Math.ceil(max / pasoY), yMax = nY * pasoY;
  const x = (k) => ml + (k - i0) * ancho;
  const y = (p) => mt + (H - mt - mb) * (1 - p / yMax);
  const radio = Math.min(4, (ancho - hueco) / 2);

  let s = `<svg viewBox="0 0 ${W} ${H}" role="img" aria-label="${titulo}">`;
  for (let j = 0; j <= nY; j++) {                      // rejilla y eje Y
    const v = pasoY * j, yy = y(v);
    s += `<line class="${j ? "rejilla" : "eje"}" x1="${ml}" x2="${W - mr}" y1="${yy}" y2="${yy}"/>`;
    s += `<text x="${ml - 6}" y="${yy + 4}" text-anchor="end">${(v * 100).toLocaleString(IDIOMA, { maximumFractionDigits: 1 })}${PCT}</text>`;
  }
  const xm = ml + (media - i0 + 0.5) * ancho;
  s += `<rect class="banda" x="${xm - sigma * ancho}" y="${mt}" width="${2 * sigma * ancho}" height="${H - mt - mb}"/>`;
  for (let k = i0; k <= i1; k++) {                     // barras
    const p = dist[k];
    if (p <= 0) continue;
    const bx = x(k) + hueco / 2, bw = ancho - hueco, by = y(p), base = y(0);
    const r = Math.min(radio, base - by);
    s += `<path class="barra" data-k="${k}" fill="var(${varColor})" d="M${bx},${base} V${by + r} Q${bx},${by} ${bx + r},${by} H${bx + bw - r} Q${bx + bw},${by} ${bx + bw},${by + r} V${base} Z"/>`;
  }
  s += `<line class="media" x1="${xm}" x2="${xm}" y1="${mt}" y2="${H - mb}"/>`;
  const paso = pasoTicks(n);                           // eje X
  for (let k = Math.ceil(i0 / paso) * paso; k <= i1; k += paso)
    s += `<text x="${x(k) + ancho / 2}" y="${H - mb + 16}" text-anchor="middle">${k}</text>`;
  s += `<text x="${ml + (W - ml - mr) / 2}" y="${H - 2}" text-anchor="middle">${ejeX}</text>`;
  for (let k = i0; k <= i1; k++)                       // zonas de hover
    s += `<rect class="zona" data-k="${k}" x="${x(k)}" y="${mt}" width="${ancho}" height="${H - mt - mb}" fill="transparent"/>`;
  s += "</svg>";

  fig.innerHTML = `<figcaption>${titulo}</figcaption>
    <div class="sub">${TXT.subGrafico(num(media), num(sigma))}</div>${s}`;

  fig.querySelectorAll(".zona").forEach((z) => {
    const k = +z.dataset.k;
    const barra = fig.querySelector(`.barra[data-k="${k}"]`);
    z.addEventListener("mousemove", (ev) => {
      barra && barra.classList.add("activa");
      const texto = TXT[verbo](k);
      mostrarTooltip(ev, `<b>${texto}</b>: ${pct(dist[k])}`);
    });
    z.addEventListener("mouseleave", () => { barra && barra.classList.remove("activa"); ocultarTooltip(); });
  });
}

function pasoTicks(n) {
  return [1, 2, 5, 10, 20, 25, 50, 100, 200, 250, 500].find((p) => n / p <= 8) || 1000;
}

function tablaDistribuciones(r, destino) {
  const n = Math.max(r.dist_atacante.length, r.dist_defensor.length,
                     r.dist_batallas ? r.dist_batallas.length : 0);
  let h = `<table><thead><tr><th>k</th><th>${TXT.colAt}</th><th>${TXT.colDef}</th>${r.dist_batallas ? `<th>${TXT.colBat}</th>` : ""}</tr></thead><tbody>`;
  const f = (arr, k) => (k < arr.length && arr[k] > 0) ? arr[k].toPrecision(6) : "";
  for (let k = 0; k < n; k++)
    h += `<tr><th>${k}</th><td>${f(r.dist_atacante, k)}</td><td>${f(r.dist_defensor, k)}</td>${r.dist_batallas ? `<td>${f(r.dist_batallas, k)}</td>` : ""}</tr>`;
  destino.innerHTML = h + "</tbody></table>";
}

// ------------------------------------------------------------------- tabla
async function calcularTabla() {
  let e;
  try {
    e = leerEntradas();
    if (e.a > LIMITE_TABLA || e.d > LIMITE_TABLA)
      throw new Error(TXT.maxTabla(LIMITE_TABLA));
  } catch (err) { return estado(err.message, true); }
  ocupado(true);
  estado(TXT.calculandoTabla, false, true);
  try {
    const r = await pedir("tabla", [e.a, e.d, e.m]);
    mostrarTabla(r.datos);
    $("res-guerra").hidden = true;
    actualizarURL("&tabla=1");
    estado(TXT.tablaCalculada(formatoMs(r.ms)));
  } catch (err) {
    estado(err.message, true);
  } finally { ocupado(false); }
}

function hexARgb(hex) {
  const h = hex.trim().replace("#", "");
  return [0, 2, 4].map((i) => parseInt(h.slice(i, i + 2), 16));
}
function mezcla(c1, c2, t) { return c1.map((v, i) => Math.round(v + (c2[i] - v) * t)); }

function mostrarTabla(t) {
  $("res-tabla").hidden = false;
  $("titulo-tabla").textContent =
    TXT.tituloTabla(t.max_atacante, t.max_defensor, t.m);
  const css = getComputedStyle(document.documentElement);
  const cAt = hexARgb(css.getPropertyValue("--atacante"));
  const cDef = hexARgb(css.getPropertyValue("--defensor"));
  const cMid = hexARgb(css.getPropertyValue("--mitad"));

  let h = '<table class="mapa"><thead><tr><th>A \\ D</th>';
  for (let d = 1; d <= t.max_defensor; d++) h += `<th>${d}</th>`;
  h += "</tr></thead><tbody>";
  t.p.forEach((fila, i) => {
    const a = i + 2;
    h += `<tr><th>${a}</th>`;
    fila.forEach((p, j) => {
      const c = p >= 0.5 ? mezcla(cMid, cAt, (p - 0.5) * 2) : mezcla(cMid, cDef, (0.5 - p) * 2);
      const lum = (0.299 * c[0] + 0.587 * c[1] + 0.114 * c[2]) / 255;
      h += `<td data-a="${a}" data-d="${j + 1}" data-p="${p}" style="background:rgb(${c});color:${lum > 0.6 ? "#191919" : "#fff"}">${p.toFixed(2)}</td>`;
    });
    h += "</tr>";
  });
  $("mapa").innerHTML = h + "</tbody></table>";
}

$("mapa").addEventListener("mousemove", (ev) => {
  const td = ev.target.closest("td");
  if (!td) return ocultarTooltip();
  mostrarTooltip(ev, `${TXT.celda(td.dataset.a, td.dataset.d)}: <b>${pct(+td.dataset.p)}</b>`);
});
$("mapa").addEventListener("mouseleave", ocultarTooltip);
$("mapa").addEventListener("click", (ev) => {      // clic en una celda: calcula esa guerra
  const td = ev.target.closest("td");
  if (!td) return;
  $("atacante").value = td.dataset.a;
  $("defensor").value = td.dataset.d;
  ocultarTooltip();
  calcularGuerra();
});

// ------------------------------------------------------------------ avance
function leerRegiones() {
  const partes = $("av-regiones").value.split(/[\s,;+]+/).filter(Boolean);
  if (!partes.length) throw new Error(TXT.sinRegiones);
  return partes.map((t) => {
    if (!/^\d+$/.test(t) || Number(t) < 1)
      throw new Error(TXT.malRegiones);
    return Number(t);
  });
}

function leerAvance() {
  const a = Number($("av-atacante").value), m = Number($("av-dados").value);
  if (!Number.isInteger(a) || a < 2) throw new Error(TXT.minAtacante);
  const regiones = leerRegiones();
  const total = regiones.reduce((s, d) => s + d, 0);
  if (a > LIMITE_GUERRA || total > LIMITE_GUERRA)
    throw new Error(TXT.maxTropas(LIMITE_GUERRA));
  return { a, regiones, total, m };
}

function resumirRegiones() {
  let texto = "";
  try {
    const r = leerRegiones();
    texto = TXT.resumen(r.length, r.reduce((s, d) => s + d, 0));
  } catch (err) { texto = TXT.separa; }
  $("av-resumen").textContent = texto;
}

async function calcularAvance() {
  const decir = (texto, error = false, girando = false) => estado(texto, error, girando, "av-estado");
  let e;
  try { e = leerAvance(); } catch (err) { return decir(err.message, true); }

  let conBatallas = $("av-con-batallas").checked;
  let aviso = "";
  if (conBatallas && e.a + e.total > LIMITE_BATALLAS) {
    conBatallas = false;
    aviso = TXT.omitida(LIMITE_BATALLAS);
  }
  const n = e.regiones.length;
  if (e.a < n + 1)                          // deja 1 tropa en cada región
    aviso += TXT.faltan(n);
  ocupado(true);
  decir(TXT.calculando, false, true);
  try {
    const r = await pedir("avance", [e.a, e.regiones, e.m, conBatallas]);
    mostrarAvance(r.datos);
    guardarURL("avance", `?a=${e.a}&r=${e.regiones.join(",")}&m=${e.m}`);
    decir(`${TXT.calculado(formatoMs(r.ms))}${aviso}.`);
  } catch (err) {
    decir(err.message, true);
  } finally { ocupado(false); }
}

function mostrarAvance(r) {
  const n = r.defensores.length;
  const total = r.defensores.reduce((s, d) => s + d, 0);
  $("res-avance").hidden = false;
  $("av-titulo").textContent =
    TXT.tituloAvance(r.atacante, n, total, r.m);
  $("av-regiones-res").innerHTML = r.regiones.map((x, i) => `<tr>
    <th>${i + 1}</th><td>${x.defensor}</td>
    <td><div class="medidor"><div class="pista"><div class="relleno" style="width:${x.p * 100}%"></div></div><span class="cifra-p">${pct(x.p)}</span></div></td>
    <td>${x.avance ? ms(x.avance) : "–"}</td></tr>`).join("");
  mostrarResumen(r, "av-");
}

// ----------------------------------------------------------------- tooltip
function mostrarTooltip(ev, html) {
  const t = $("tooltip");
  t.innerHTML = html;
  t.hidden = false;
  const w = t.offsetWidth;
  const x = Math.min(ev.clientX + 14, window.innerWidth - w - 8);
  t.style.left = x + "px";
  t.style.top = (ev.clientY - 36) + "px";
}
function ocultarTooltip() { $("tooltip").hidden = true; }

// ------------------------------------------------------------------ inicio
$("formulario").addEventListener("submit", (ev) => { ev.preventDefault(); calcularGuerra(); });
$("btn-tabla").addEventListener("click", calcularTabla);
$("form-avance").addEventListener("submit", (ev) => { ev.preventDefault(); calcularAvance(); });
$("av-regiones").addEventListener("input", resumirRegiones);
for (const p of ["guerra", "avance"]) {
  $("tab-" + p).addEventListener("click", () => abrirPestana(p));
  $("tab-" + p).addEventListener("keydown", (ev) => {      // flechas entre pestañas
    if (ev.key !== "ArrowLeft" && ev.key !== "ArrowRight") return;
    const otra = p === "guerra" ? "avance" : "guerra";
    abrirPestana(otra);
    $("tab-" + otra).focus();
  });
}

// Permite compartir un cálculo con un enlace: ?a=20&d=20&m=2 (una región) o
// ?a=20&r=5,3,2&m=2 (varias regiones)
(() => {
  enlazarIdioma();
  const q = new URLSearchParams(location.search);
  if (q.has("r")) {
    $("av-regiones").value = q.get("r").split(",").join(", ");
    if (q.has("a")) $("av-atacante").value = q.get("a");
    if (["1", "2", "3"].includes(q.get("m"))) $("av-dados").value = q.get("m");
    resumirRegiones();
    abrirPestana("avance");
    return;
  }
  resumirRegiones();
  if (q.has("a")) $("atacante").value = q.get("a");
  if (q.has("d")) $("defensor").value = q.get("d");
  if (["1", "2", "3"].includes(q.get("m"))) $("dados").value = q.get("m");
  if (q.get("tabla") === "1") {
    // al estar listo se calcula la guerra; si el enlace pedía la tabla, se pide después
    const original = worker.onmessage;
    worker.onmessage = (msg) => {
      original(msg);
      if (msg.data.tipo === "listo") { worker.onmessage = original; calcularTabla(); }
    };
  }
})();
