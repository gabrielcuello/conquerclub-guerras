// app.js - Interfaz de la calculadora. Los cálculos los hace cc_guerra.py
// dentro de js/worker.js; aquí sólo se leen los datos y se dibujan.

const $ = (id) => document.getElementById(id);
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
    $("version").textContent = `cc_guerra.py v${data.version} · Python en el navegador con Pyodide`;
    estado("Listo. Introduce las tropas y pulsa «Calcular guerra».");
    ocupado(false);
    calcularGuerra();                       // muestra un primer ejemplo
    return;
  }
  if (data.tipo === "error_carga") {
    estado("No se pudo cargar Python: " + data.mensaje, true);
    return;
  }
  const p = pendientes.get(data.id);
  if (!p) return;
  pendientes.delete(data.id);
  data.tipo === "error" ? p.rechazar(new Error(data.mensaje)) : p.resolver(data);
};

function estado(texto, error = false, girando = false) {
  const e = $("estado");
  e.classList.toggle("error", error);
  e.innerHTML = (girando ? '<span class="girador" aria-hidden="true"></span> ' : "") + texto;
}

function ocupado(si) {
  $("btn-guerra").disabled = si;
  $("btn-tabla").disabled = si;
}

function leerEntradas() {
  const a = Number($("atacante").value), d = Number($("defensor").value);
  const m = Number($("dados").value);
  if (!Number.isInteger(a) || a < 2) throw new Error("El atacante necesita al menos 2 tropas.");
  if (!Number.isInteger(d) || d < 1) throw new Error("El defensor necesita al menos 1 tropa.");
  return { a, d, m };
}

function actualizarURL(extra = "") {
  const { a, d, m } = leerEntradas();
  history.replaceState(null, "", `?a=${a}&d=${d}&m=${m}${extra}`);
}

// ------------------------------------------------------------------ guerra
async function calcularGuerra() {
  let e;
  try {
    e = leerEntradas();
    if (e.a > LIMITE_GUERRA || e.d > LIMITE_GUERRA)
      throw new Error(`Máximo ${LIMITE_GUERRA} tropas por bando.`);
  } catch (err) { return estado(err.message, true); }

  let conBatallas = $("con-batallas").checked;
  let aviso = "";
  if (conBatallas && e.a + e.d > LIMITE_BATALLAS) {
    conBatallas = false;
    aviso = ` (distribución de batallas omitida: sólo hasta ${LIMITE_BATALLAS} tropas en total)`;
  }
  ocupado(true);
  estado("Calculando…", false, true);
  try {
    const r = await pedir("guerra", [e.a, e.d, e.m, conBatallas]);
    mostrarGuerra(r.datos);
    $("res-tabla").hidden = true;
    actualizarURL();
    estado(`Calculado en ${formatoMs(r.ms)}${aviso}.`);
  } catch (err) {
    estado(err.message, true);
  } finally { ocupado(false); }
}

const pct = (p) => {
  const v = p * 100;
  if (v > 0 && v < 0.01) return "< 0,01 %";
  if (v < 100 && v > 99.99) return "> 99,99 %";
  return v.toLocaleString("es", { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + " %";
};
const num = (x, dec = 2) => x.toLocaleString("es", { minimumFractionDigits: dec, maximumFractionDigits: dec });
const ms = ([m, s]) => `${num(m)} <small>± ${num(s)}</small>`;
const formatoMs = (t) => t < 1000 ? `${Math.max(1, Math.round(t))} ms` : `${num(t / 1000, 1)} s`;

function mostrarGuerra(r) {
  $("res-guerra").hidden = false;
  $("titulo-guerra").textContent =
    `Atacante ${r.atacante} contra defensor ${r.defensor} · defensor con hasta ${r.m} dado${r.m > 1 ? "s" : ""}`;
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
          "Tropas perdidas por el atacante", "tropas perdidas", "pierde");
  grafico($("g-def"), r.dist_defensor, r.perdidas_defensor, "--defensor",
          "Tropas perdidas por el defensor", "tropas perdidas", "pierde");
  if (r.dist_batallas) {
    grafico($("g-bat"), r.dist_batallas, r.batallas, "--texto-2",
            "Duración de la guerra", "número de batallas", "dura");
  } else {
    $("g-bat").innerHTML = `<figcaption>Duración de la guerra</figcaption>
      <div class="vacio">Media ${num(r.batallas[0])} ± ${num(r.batallas[1])} batallas.<br>
      Marca la casilla para ver la distribución completa.</div>`;
  }
  tablaDistribuciones(r);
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
    s += `<text x="${ml - 6}" y="${yy + 4}" text-anchor="end">${(v * 100).toLocaleString("es", { maximumFractionDigits: 1 })} %</text>`;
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
    <div class="sub">Media ${num(media)} · σ ${num(sigma)} (línea discontinua; banda ±σ)</div>${s}`;

  fig.querySelectorAll(".zona").forEach((z) => {
    const k = +z.dataset.k;
    const barra = fig.querySelector(`.barra[data-k="${k}"]`);
    z.addEventListener("mousemove", (ev) => {
      barra && barra.classList.add("activa");
      const texto = verbo === "dura" ? `${k} batallas` : `pierde ${k} tropa${k === 1 ? "" : "s"}`;
      mostrarTooltip(ev, `<b>${texto}</b>: ${pct(dist[k])}`);
    });
    z.addEventListener("mouseleave", () => { barra && barra.classList.remove("activa"); ocultarTooltip(); });
  });
}

function pasoTicks(n) {
  return [1, 2, 5, 10, 20, 25, 50, 100, 200, 250, 500].find((p) => n / p <= 8) || 1000;
}

function tablaDistribuciones(r) {
  const n = Math.max(r.dist_atacante.length, r.dist_defensor.length,
                     r.dist_batallas ? r.dist_batallas.length : 0);
  let h = `<table><thead><tr><th>k</th><th>P(atacante pierde k)</th><th>P(defensor pierde k)</th>${r.dist_batallas ? "<th>P(dura k batallas)</th>" : ""}</tr></thead><tbody>`;
  const f = (arr, k) => (k < arr.length && arr[k] > 0) ? arr[k].toPrecision(6) : "";
  for (let k = 0; k < n; k++)
    h += `<tr><th>${k}</th><td>${f(r.dist_atacante, k)}</td><td>${f(r.dist_defensor, k)}</td>${r.dist_batallas ? `<td>${f(r.dist_batallas, k)}</td>` : ""}</tr>`;
  $("tabla-dist").innerHTML = h + "</tbody></table>";
}

// ------------------------------------------------------------------- tabla
async function calcularTabla() {
  let e;
  try {
    e = leerEntradas();
    if (e.a > LIMITE_TABLA || e.d > LIMITE_TABLA)
      throw new Error(`La tabla admite hasta ${LIMITE_TABLA} tropas por bando.`);
  } catch (err) { return estado(err.message, true); }
  ocupado(true);
  estado("Calculando la tabla…", false, true);
  try {
    const r = await pedir("tabla", [e.a, e.d, e.m]);
    mostrarTabla(r.datos);
    $("res-guerra").hidden = true;
    actualizarURL("&tabla=1");
    estado(`Tabla calculada en ${formatoMs(r.ms)}.`);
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
    `P(gana el atacante) · atacante 2–${t.max_atacante}, defensor 1–${t.max_defensor} · hasta ${t.m} dado${t.m > 1 ? "s" : ""} en defensa`;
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
  mostrarTooltip(ev, `Atacante ${td.dataset.a} vs defensor ${td.dataset.d}: <b>${pct(+td.dataset.p)}</b>`);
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

// Permite compartir un cálculo con un enlace: ?a=20&d=20&m=2
(() => {
  const q = new URLSearchParams(location.search);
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
