// Ruta desde la raíz del sitio: sirve con cualquier puerto o host.
const API_URL = "/health-me_backend-php";

// Pestañas y paneles
const tabPanel     = document.getElementById('tabPanel');
const tabAccesos   = document.getElementById('tabAccesos');
const tabUsuarios  = document.getElementById('tabUsuarios');
const tabBitacora  = document.getElementById('tabBitacora');
const tabConsultas = document.getElementById('tabConsultas');

const segPanel     = document.getElementById('segPanel');
const segAccesos   = document.getElementById('segAccesos');
const segUsuarios  = document.getElementById('segUsuarios');
const segBitacora  = document.getElementById('segBitacora');
const segConsultas = document.getElementById('segConsultas');

const panelPanel    = document.getElementById('panelPanel');
const panelAccesos  = document.getElementById('panelAccesos');
const panelUsuarios = document.getElementById('panelUsuarios');
const panelBitacora = document.getElementById('panelBitacora');
const panelConsultas = document.getElementById('panelConsultas');

// Usuarios DOM
const tbody        = document.querySelector('#tablaUsuarios tbody');
const msg          = document.getElementById('msgAdmin');
const resumen      = document.getElementById('resumen');
const btnPrev      = document.getElementById('btnPrev');
const btnNext      = document.getElementById('btnNext');
const fBusq        = document.getElementById('fBusqueda');
const fNivel       = document.getElementById('fNivel');
const fEstado      = document.getElementById('fEstado');

// Bitácora DOM
const tbodyBitacora   = document.querySelector('#tablaBitacora tbody');
const resumenBitacora = document.getElementById('resumenBitacora');
const btnPrevBitacora = document.getElementById('btnPrevBitacora');
const btnNextBitacora = document.getElementById('btnNextBitacora');

// Consultas Web DOM
const tbodyConsultas   = document.querySelector('#tablaConsultas tbody');
const resumenConsultas = document.getElementById('resumenConsultas');
const btnPrevConsultas = document.getElementById('btnPrevConsultas');
const btnNextConsultas = document.getElementById('btnNextConsultas');

// Modales
const modalCrear       = document.getElementById('modalCrear');
const btnAbrirCrear    = document.getElementById('btnAbrirCrear');
const btnCerrarCrear   = document.getElementById('btnCerrarCrear');
const formCrearUsuario  = document.getElementById('formCrearUsuario');
const msgModalCrear    = document.getElementById('msgModalCrear');

const modalEditar      = document.getElementById('modalEditar');
const btnCerrarEditar  = document.getElementById('btnCerrarEditar');
const formEditarUsuario = document.getElementById('formEditarUsuario');
const msgModalEditar   = document.getElementById('msgModalEditar');

const modalResetPass     = document.getElementById('modalResetPass');
const btnCerrarResetPass = document.getElementById('btnCerrarResetPass');
const formResetPass      = document.getElementById('formResetPass');
const msgModalResetPass  = document.getElementById('msgModalResetPass');

const modalVerConsulta       = document.getElementById('modalVerConsulta');
const btnCerrarVerConsulta   = document.getElementById('btnCerrarVerConsulta');
const btnResponderVerConsulta = document.getElementById('btnResponderVerConsulta');

const estado = { pagina: 1, porPagina: 15, total: 0, yo: null };
const estadoBitacora = { pagina: 1, porPagina: 15, total: 0 };
const estadoConsultas = { pagina: 1, porPagina: 15, total: 0 };
const estadoAccesos = { pagina: 1, porPagina: 15, total: 0 };

function mostrar(texto, esError = false) {
  msg.textContent = texto;
  msg.className = 'inv-mensaje ' + (esError ? 'inv-mensaje-error' : '');
}

async function llamar(url, opciones = {}) {
  const resp = await fetch(url, {
    credentials: 'include',
    ...opciones,
    headers: { 'X-Requested-With': 'XMLHttpRequest', ...(opciones.headers || {}) },
  });
  
  // Se lee como texto para poder mostrar qué respondió el servidor si no es JSON (un error de PHP, por ejemplo)
  const cuerpo = await resp.text();
  let datos = null;
  try { datos = JSON.parse(cuerpo); } catch {}

  if (resp.status === 401) { 
    window.location.href = '/health-me_frontend/src/views/login.html'; 
    throw new Error('401'); 
  }
  
  if (resp.status === 403 && !datos?.mensaje) { 
    window.location.href = 'user.php'; 
    throw new Error('403'); 
  }
  
  if (!datos) {
    const e = new Error(`El servidor respondió algo inesperado (HTTP ${resp.status}): ${cuerpo.replace(/<[^>]*>/g, ' ').replace(/\s+/g, ' ').trim().slice(0, 300) || 'respuesta vacía'}`);
    e.respuestaInvalida = true;
    throw e;
  }
  
  return datos;
}

function celda(texto) {
  const td = document.createElement('td');
  td.style.padding = '8px 6px';
  td.style.borderBottom = '1px solid #e2e8f0';
  td.textContent = texto ?? '—';
  return td;
}

function formatearFecha(valor) {
  if (!valor) return 'Nunca';
  const f = new Date(valor.replace(' ', 'T'));
  return isNaN(f) ? valor : f.toLocaleString('es-AR', { dateStyle: 'short', timeStyle: 'short' });
}

function nombreCompleto(u) {
  return `${u.nombre} ${u.apellido ?? ''}`.trim();
}

function confirmar({ titulo = 'Confirmar', mensaje = '', textoConfirmar = 'Aceptar', textoCancelar = 'Cancelar', peligro = false } = {}) {
  return new Promise((resolver) => {
    const previo = document.activeElement;

    const cerrar = (resultado) => {
      document.removeEventListener('keydown', alTeclear, true);
      overlay.remove();
      if (previo && typeof previo.focus === 'function') previo.focus();
      resolver(resultado);
    };

    const btnCancelar = document.createElement('button');
    btnCancelar.type = 'button';
    btnCancelar.className = 'inv-btn inv-btn-ghost';
    btnCancelar.textContent = textoCancelar;
    btnCancelar.addEventListener('click', () => cerrar(false));

    const btnConfirmar = document.createElement('button');
    btnConfirmar.type = 'button';
    btnConfirmar.className = 'inv-btn inv-btn-primary';
    btnConfirmar.textContent = textoConfirmar;
    if (peligro) {
      btnConfirmar.style.background = '#ef4444';
      btnConfirmar.style.borderColor = '#ef4444';
      btnConfirmar.style.color = '#fff';
    }
    btnConfirmar.addEventListener('click', () => cerrar(true));

    function alTeclear(e) {
      if (e.key === 'Escape') { e.preventDefault(); cerrar(false); return; }
      if (e.key === 'Tab') { // el foco queda dentro del cuadro
        e.preventDefault();
        const botones = [btnCancelar, btnConfirmar];
        const i = botones.indexOf(document.activeElement);
        botones[(i + (e.shiftKey ? -1 : 1) + 2) % 2].focus();
      }
    }

    const h3 = document.createElement('h3');
    h3.style.cssText = 'color:#2c3e50;margin-bottom:10px;';
    h3.textContent = titulo;

    const p = document.createElement('p');
    p.style.cssText = 'font-size:15px;color:#475569;line-height:1.5;white-space:pre-line;margin-bottom:20px;';
    p.textContent = mensaje; // textContent: un nombre o email raro no puede inyectar HTML

    const acciones = document.createElement('div');
    acciones.style.cssText = 'display:flex;justify-content:flex-end;gap:10px;';
    acciones.append(btnCancelar, btnConfirmar);

    const contenido = document.createElement('div');
    contenido.className = 'modal-content';
    contenido.setAttribute('role', 'alertdialog');
    contenido.setAttribute('aria-modal', 'true');
    contenido.append(h3, p, acciones);

    const overlay = document.createElement('div');
    overlay.className = 'modal-backdrop active';
    overlay.addEventListener('click', (e) => { if (e.target === overlay) cerrar(false); });
    overlay.appendChild(contenido);

    document.addEventListener('keydown', alTeclear, true);
    document.body.appendChild(overlay);
    (peligro ? btnCancelar : btnConfirmar).focus(); // en acciones destructivas el foco empieza en "Cancelar"
  });
}

// GESTIÓN DE PESTAÑAS
const pestanas = [
  { tab: tabPanel,     seg: segPanel,     panel: panelPanel,     alMostrar: () => cargarEstadisticas() },
  { tab: tabUsuarios,  seg: segUsuarios,  panel: panelUsuarios,  alMostrar: () => cargarUsuarios() },
  { tab: tabBitacora,  seg: segBitacora,  panel: panelBitacora,  alMostrar: () => cargarBitacora() },
  { tab: tabAccesos,   seg: segAccesos,   panel: panelAccesos,   alMostrar: () => cargarAccesos() },
  { tab: tabConsultas, seg: segConsultas, panel: panelConsultas, alMostrar: () => cargarConsultas() },
].filter((p) => p.tab && p.seg && p.panel);

pestanas.forEach((p) => {
  p.tab.addEventListener('click', () => {
    pestanas.forEach((o) => {
      const activa = o === p;
      o.tab.classList.toggle('active', activa);
      o.seg.classList.toggle('active', activa);
      o.panel.classList.toggle('active', activa);
    });
    p.alMostrar();
  });
});

// PANEL DE CONTROL
const panelSecciones = document.getElementById('panelSecciones');
const msgPanel = document.getElementById('msgPanel');

function mostrarPanel(texto, esError = false) {
  if (!msgPanel) return;
  msgPanel.textContent = texto;
  msgPanel.className = 'inv-mensaje ' + (esError ? 'inv-mensaje-error' : '');
}

function fmt(n, sufijo = '') {
  return n === null || n === undefined ? '—' : Number(n).toLocaleString('es-AR') + sufijo;
}

function fmtMb(mb) {
  if (mb === null || mb === undefined) return '—';
  return mb >= 1024 ? (mb / 1024).toLocaleString('es-AR', { maximumFractionDigits: 1 }) + ' GB' : Number(mb).toLocaleString('es-AR') + ' MB';
}

// ---- Gráficos del panel (SVG y CSS puros, sin librerías externas) ----
const SVG_NS = 'http://www.w3.org/2000/svg';
const COLORES = { teal: '#5cb8bc', verde: '#10b981', ambar: '#f59e0b', violeta: '#8b5cf6', rojo: '#ef4444', gris: '#94a3b8' };

function svgEl(tag, attrs = {}, ...hijos) {
  const el = document.createElementNS(SVG_NS, tag);
  Object.entries(attrs).forEach(([k, v]) => el.setAttribute(k, v));
  hijos.forEach((h) => el.append(h));
  return el;
}

function html(tag, estilo, texto) {
  const el = document.createElement(tag);
  if (estilo) el.style.cssText = estilo;
  if (texto !== undefined) el.textContent = texto;
  return el;
}

/** Tarjeta blanca con título. ancha=true ocupa todo el ancho de la grilla. */
function tarjetaPanel(titulo, subtitulo, ancha = false) {
  const caja = html('section', 'background:#fff;border:1px solid #e2e8f0;border-radius:14px;padding:16px 18px;box-shadow:0 1px 3px rgba(15,23,42,.05);min-width:0;' + (ancha ? 'grid-column:1/-1;' : ''));
  const h = html('h3', 'margin:0;font-size:16px;color:#2c3e50;', titulo);
  caja.appendChild(h);
  if (subtitulo) caja.appendChild(html('p', 'margin:2px 0 0;font-size:12px;color:#64748b;', subtitulo));
  const cuerpo = html('div', 'margin-top:12px;');
  caja.appendChild(cuerpo);
  return { caja, cuerpo };
}

function leyendaItem(color, texto) {
  const l = html('span', 'display:inline-flex;align-items:center;gap:6px;font-size:12px;color:#475569;');
  l.append(html('span', `width:10px;height:10px;border-radius:3px;background:${color};display:inline-block;`), texto);
  return l;
}

/** Anillo (donut) con el total en el centro y leyenda con cantidades y porcentajes. */
function graficoDonut(segmentos, textoCentro, etiquetaCentro) {
  const total = segmentos.reduce((a, s) => a + (Number(s.valor) || 0), 0);
  const R = 15.9155; // circunferencia = 100, así los valores son porcentajes directos
  const svg = svgEl('svg', { viewBox: '0 0 42 42', role: 'img', 'aria-label': `${etiquetaCentro}: ${textoCentro}`, style: 'width:150px;height:150px;flex-shrink:0;' });
  svg.appendChild(svgEl('circle', { cx: 21, cy: 21, r: R, fill: 'none', stroke: '#eef2f6', 'stroke-width': 6 }));
  let acumulado = 0;
  if (total > 0) {
    segmentos.forEach((s) => {
      const v = Number(s.valor) || 0;
      if (!v) return;
      const pct = (100 * v) / total;
      const c = svgEl('circle', {
        cx: 21, cy: 21, r: R, fill: 'none', stroke: s.color, 'stroke-width': 6,
        'stroke-dasharray': `${Math.max(pct - (segmentos.length > 1 ? 0.6 : 0), 0.1)} ${100 - pct + (segmentos.length > 1 ? 0.6 : 0)}`,
        'stroke-dashoffset': 25 - acumulado,
      }, svgEl('title', {}, `${s.etiqueta}: ${fmt(v)} (${Math.round(pct)}%)`));
      svg.appendChild(c);
      acumulado += pct;
    });
  }
  const t1 = svgEl('text', { x: 21, y: 22, 'text-anchor': 'middle', 'font-size': 8, 'font-weight': 800, fill: '#1e293b' });
  t1.textContent = textoCentro;
  const t2 = svgEl('text', { x: 21, y: 27.5, 'text-anchor': 'middle', 'font-size': 3.2, fill: '#64748b' });
  t2.textContent = etiquetaCentro;
  svg.append(t1, t2);

  const leyenda = html('div', 'display:flex;flex-direction:column;gap:8px;flex:1;min-width:150px;');
  segmentos.forEach((s) => {
    const fila = html('div', 'display:flex;align-items:center;gap:8px;font-size:14px;');
    const pct = total > 0 ? Math.round((100 * (Number(s.valor) || 0)) / total) : 0;
    fila.append(
      html('span', `width:12px;height:12px;border-radius:4px;background:${s.color};flex-shrink:0;`),
      html('span', 'flex:1;color:#334155;', s.etiqueta),
      html('strong', 'color:#1e293b;', fmt(s.valor)),
      html('span', 'width:42px;text-align:right;color:#64748b;font-size:12px;', pct + '%'),
    );
    leyenda.appendChild(fila);
  });
  const fila = html('div', 'display:flex;align-items:center;gap:18px;flex-wrap:wrap;justify-content:center;');
  fila.append(svg, leyenda);
  return fila;
}

/** Barras horizontales. items: [{etiqueta, valor, color, detalle?}]; max opcional (por defecto el mayor valor). */
function barrasHorizontales(items, max) {
  const tope = max || Math.max(1, ...items.map((i) => Number(i.valor) || 0));
  const lista = html('div', 'display:flex;flex-direction:column;gap:11px;');
  items.forEach((it) => {
    const v = Number(it.valor) || 0;
    const ancho = Math.min(100, (100 * v) / tope);
    const fila = html('div', '');
    const cab = html('div', 'display:flex;justify-content:space-between;gap:8px;font-size:13px;margin-bottom:4px;');
    cab.append(html('span', 'color:#475569;', it.etiqueta), html('strong', 'color:#1e293b;', it.detalle || fmt(v)));
    const pista = html('div', 'height:10px;border-radius:999px;background:#eef2f6;overflow:hidden;');
    pista.title = `${it.etiqueta}: ${it.detalle || fmt(v)}`;
    pista.appendChild(html('div', `height:100%;width:${v > 0 ? Math.max(ancho, 2) : 0}%;background:${it.color};border-radius:999px;transition:width .5s ease;`));
    fila.append(cab, pista);
    lista.appendChild(fila);
  });
  return lista;
}

/** Redondea hacia arriba a un máximo "lindo" para el eje (4, 5, 10, 20, 50...). */
function maximoEje(v) {
  if (v <= 4) return 4;
  const pasos = [5, 10, 20, 25, 50, 100, 200, 250, 500, 1000];
  for (const p of pasos) if (v <= p) return p;
  return Math.ceil(v / 1000) * 1000;
}

function fechaCorta(iso) {
  const [, m, d] = String(iso).split('-');
  return `${d}/${m}`;
}

function diaSemana(iso) {
  const f = new Date(iso + 'T00:00:00');
  return isNaN(f) ? '' : f.toLocaleDateString('es-AR', { weekday: 'short' }).replace('.', '');
}

/**
 * Gráfico de columnas por día. dias: [{fecha, ...}], series: [{clave, color, nombre}].
 * Con una sola serie muestra el valor sobre cada columna.
 */
function graficoColumnas(dias, series, opciones = {}) {
  const W = opciones.ancho || 600, H = opciones.alto || 210, mi = 30, md = 8, ms = 14, mb = 30;
  const area = { w: W - mi - md, h: H - ms - mb };
  const maxDato = Math.max(0, ...dias.flatMap((d) => series.map((s) => Number(d[s.clave]) || 0)));
  const maxY = maximoEje(maxDato);
  const svg = svgEl('svg', { viewBox: `0 0 ${W} ${H}`, role: 'img', 'aria-label': opciones.aria || 'Gráfico de columnas', style: 'width:100%;height:auto;display:block;' + (opciones.minAncho ? `min-width:${opciones.minAncho}px;` : '') });

  for (let i = 0; i <= 4; i++) {
    const y = ms + area.h - (area.h * i) / 4;
    svg.appendChild(svgEl('line', { x1: mi, x2: W - md, y1: y, y2: y, stroke: i === 0 ? '#cbd5e1' : '#eef2f6', 'stroke-width': 1 }));
    const t = svgEl('text', { x: mi - 6, y: y + 3.5, 'text-anchor': 'end', 'font-size': 10, fill: '#94a3b8' });
    t.textContent = String(Math.round((maxY * i) / 4));
    svg.appendChild(t);
  }

  const paso = area.w / dias.length;
  const gAncho = Math.min(paso * 0.72, 44 * series.length);
  const bAncho = gAncho / series.length;
  dias.forEach((d, idx) => {
    const x0 = mi + paso * idx + (paso - gAncho) / 2;
    const detalle = series.map((s) => `${Number(d[s.clave]) || 0} ${s.nombre.toLowerCase()}`).join(', ');
    series.forEach((s, j) => {
      const v = Number(d[s.clave]) || 0;
      const h = (area.h * v) / maxY;
      if (v > 0) {
        svg.appendChild(svgEl('rect', {
          x: x0 + bAncho * j + 1, y: ms + area.h - h, width: Math.max(bAncho - 2, 2), height: h, rx: 3, fill: s.color,
        }));
        if (series.length === 1) {
          const tv = svgEl('text', { x: x0 + bAncho / 2, y: ms + area.h - h - 4, 'text-anchor': 'middle', 'font-size': 11, 'font-weight': 700, fill: '#475569' });
          tv.textContent = String(v);
          svg.appendChild(tv);
        }
      }
    });
    const etiqueta = opciones.etiquetaDia ? opciones.etiquetaDia(d.fecha) : fechaCorta(d.fecha);
    const tx = svgEl('text', { x: mi + paso * idx + paso / 2, y: H - 10, 'text-anchor': 'middle', 'font-size': 10, fill: '#64748b' });
    tx.textContent = etiqueta;
    svg.appendChild(tx);
    // zona sensible para el tooltip del día completo
    svg.appendChild(svgEl('rect', { x: mi + paso * idx, y: ms, width: paso, height: area.h, fill: 'transparent' }, svgEl('title', {}, `${fechaCorta(d.fecha)}: ${detalle}`)));
  });

  if (maxDato === 0) {
    const t = svgEl('text', { x: W / 2, y: ms + area.h / 2, 'text-anchor': 'middle', 'font-size': 13, fill: '#94a3b8' });
    t.textContent = opciones.vacio || 'Sin datos en este período';
    svg.appendChild(t);
  }
  return svg;
}

function irAPestana(tab) { if (tab) tab.click(); }

function botonEnlace(texto, alClick) {
  const b = html('button', 'background:none;border:none;padding:0;color:#0f766e;font-weight:700;font-size:13px;cursor:pointer;text-decoration:underline;', texto);
  b.type = 'button';
  b.addEventListener('click', alClick);
  return b;
}

function renderPanelVisual(d) {
  const u = d.usuarios || {}, a = d.actividad || {}, uso = d.uso || {}, seg = d.seguridad || {}, sis = d.sistema || {};
  const ser = d.series || {};
  const totalUsuarios = Number((d.stats || {}).total_usuarios) || 0;
  const bloques = [];

  // Aviso: consultas del formulario web sin responder
  if (uso.consultas_nuevas > 0) {
    const aviso = html('div', 'grid-column:1/-1;display:flex;align-items:center;justify-content:space-between;gap:10px;flex-wrap:wrap;background:#fff7ed;border:1px solid #fed7aa;border-radius:12px;padding:12px 16px;color:#9a3412;font-size:14px;');
    aviso.append(
      html('span', '', `📩 Hay ${fmt(uso.consultas_nuevas)} consulta${uso.consultas_nuevas === 1 ? '' : 's'} de la web sin responder.`),
      botonEnlace('Ver consultas →', () => irAPestana(tabConsultas)),
    );
    bloques.push(aviso);
  }

  // 1) Usuarios (donut)
  {
    const { caja, cuerpo } = tarjetaPanel('Usuarios', 'Composición de las cuentas registradas');
    const segs = [
      { etiqueta: 'Afectados', valor: u.afectados, color: COLORES.teal },
      { etiqueta: 'Acompañantes', valor: u.acompanantes, color: COLORES.violeta },
      { etiqueta: 'Administradores', valor: u.administradores, color: COLORES.ambar },
      { etiqueta: 'Desactivados', valor: u.desactivados, color: COLORES.rojo },
    ];
    const suma = segs.reduce((x, s) => x + (Number(s.valor) || 0), 0);
    cuerpo.appendChild(graficoDonut(segs, fmt(totalUsuarios || suma), 'usuarios'));
    bloques.push(caja);
  }

  // 2) Actividad (barras de progreso sobre el total de usuarios)
  {
    const { caja, cuerpo } = tarjetaPanel('Actividad', 'Usuarios que ingresaron, según su última conexión');
    const base = totalUsuarios || 1;
    const det = (n) => `${fmt(n)} (${totalUsuarios ? Math.round((100 * (Number(n) || 0)) / base) : 0}%)`;
    cuerpo.appendChild(barrasHorizontales([
      { etiqueta: 'Últimas 24 horas', valor: a.ultimas_24h, detalle: det(a.ultimas_24h), color: COLORES.verde },
      { etiqueta: 'Últimos 7 días', valor: a.ultimos_7d, detalle: det(a.ultimos_7d), color: COLORES.teal },
      { etiqueta: 'Últimos 30 días', valor: a.ultimos_30d, detalle: det(a.ultimos_30d), color: COLORES.violeta },
    ], base));
    const chips = html('div', 'display:flex;gap:10px;flex-wrap:wrap;margin-top:14px;');
    [
      ['Altas (7 días)', a.altas_7d, '#ecfdf5', '#047857'],
      ['Nunca ingresaron', a.nunca_ingresaron, a.nunca_ingresaron > 0 ? '#fffbeb' : '#f1f5f9', a.nunca_ingresaron > 0 ? '#b45309' : '#475569'],
    ].forEach(([et, val, bg, col]) => {
      const c = html('div', `flex:1;min-width:120px;background:${bg};color:${col};border-radius:10px;padding:8px 12px;`);
      c.append(html('div', 'font-size:20px;font-weight:800;', fmt(val)), html('div', 'font-size:12px;', et));
      chips.appendChild(c);
    });
    cuerpo.appendChild(chips);
    bloques.push(caja);
  }

  // 3) Ingresos 14 días
  {
    const { caja, cuerpo } = tarjetaPanel('Ingresos al sistema', 'Últimos 14 días', true);
    const dias = Array.isArray(ser.accesos) ? ser.accesos : [];
    if (dias.length) {
      const leyenda = html('div', 'display:flex;gap:16px;flex-wrap:wrap;margin-bottom:6px;');
      leyenda.append(leyendaItem(COLORES.verde, 'Ingresos correctos'), leyendaItem(COLORES.rojo, 'Intentos fallidos / bloqueos'));
      const scroll = html('div', 'overflow-x:auto;');
      scroll.appendChild(graficoColumnas(dias, [
        { clave: 'ingresos', color: COLORES.verde, nombre: 'Ingresos' },
        { clave: 'fallidos', color: COLORES.rojo, nombre: 'Fallidos' },
      ], { ancho: 1000, alto: 230, minAncho: 620, aria: 'Ingresos correctos e intentos fallidos por día, últimos 14 días', vacio: 'Todavía no hay ingresos registrados en este período' }));
      cuerpo.append(leyenda, scroll);
    } else {
      cuerpo.appendChild(html('p', 'color:#94a3b8;font-size:13px;', 'Sin datos disponibles.'));
    }
    bloques.push(caja);
  }

  // 4) Tomas 7 días
  {
    const { caja, cuerpo } = tarjetaPanel('Tomas marcadas', 'Medicación registrada como tomada, últimos 7 días');
    const dias = Array.isArray(ser.tomas) ? ser.tomas : [];
    if (dias.length) {
      cuerpo.appendChild(graficoColumnas(dias, [{ clave: 'tomas', color: COLORES.violeta, nombre: 'Tomas' }], {
        ancho: 460, alto: 270, aria: 'Tomas marcadas por día, últimos 7 días',
        etiquetaDia: (f) => `${diaSemana(f)} ${fechaCorta(f).slice(0, 2)}`,
        vacio: 'Sin tomas marcadas en la última semana',
      }));
    } else {
      cuerpo.appendChild(html('p', 'color:#94a3b8;font-size:13px;', 'Sin datos disponibles.'));
    }
    bloques.push(caja);
  }

  // 5) Uso y volumen
  {
    const { caja, cuerpo } = tarjetaPanel('Uso de la plataforma', 'Datos cargados por los usuarios (solo cantidades)');
    const items = [
      { etiqueta: 'Mediciones', valor: uso.mediciones, color: COLORES.teal },
      { etiqueta: 'Recordatorios', valor: uso.recordatorios, color: COLORES.violeta },
      { etiqueta: 'Estados diarios', valor: uso.estados_diarios, color: COLORES.verde },
      { etiqueta: 'Grupos', valor: uso.grupos, color: COLORES.ambar },
      { etiqueta: 'Accesos compartidos', valor: uso.accesos_compartidos, color: '#06b6d4' },
      { etiqueta: 'Eventos S.O.S.', valor: uso.eventos_sos, color: COLORES.rojo },
    ].sort((x, y) => (Number(y.valor) || 0) - (Number(x.valor) || 0));
    cuerpo.appendChild(barrasHorizontales(items));
    bloques.push(caja);
  }

  // 6) Seguridad
  {
    const { caja, cuerpo } = tarjetaPanel('Seguridad', 'Últimas 24 horas');
    const filas = html('div', 'display:grid;grid-template-columns:repeat(3,1fr);gap:10px;');
    const fallosAltos = Number(seg.fallidos) >= 10;
    [
      ['Ingresos correctos', seg.ingresos, '#ecfdf5', '#047857', '✔'],
      ['Intentos fallidos', seg.fallidos, fallosAltos ? '#fef2f2' : Number(seg.fallidos) > 0 ? '#fffbeb' : '#f1f5f9', fallosAltos ? '#b91c1c' : Number(seg.fallidos) > 0 ? '#b45309' : '#475569', '⚠'],
      ['Bloqueos', seg.bloqueos, Number(seg.bloqueos) > 0 ? '#fef2f2' : '#f1f5f9', Number(seg.bloqueos) > 0 ? '#b91c1c' : '#475569', '🔒'],
    ].forEach(([et, val, bg, col, ico]) => {
      const t = html('div', `background:${bg};color:${col};border-radius:12px;padding:12px 8px;text-align:center;`);
      t.append(html('div', 'font-size:18px;', ico), html('div', 'font-size:26px;font-weight:800;line-height:1.2;', fmt(val)), html('div', 'font-size:12px;', et));
      filas.appendChild(t);
    });
    cuerpo.append(filas, html('div', 'margin-top:12px;', ''));
    cuerpo.lastChild.appendChild(botonEnlace('Ver historial de accesos →', () => irAPestana(tabAccesos)));
    bloques.push(caja);
  }

  // 7) Estado del sistema
  {
    const { caja, cuerpo } = tarjetaPanel('Estado del sistema');
    const total = Number(sis.disco_total_mb) || 0;
    const libre = Number(sis.disco_libre_mb) || 0;
    const discoPct = total ? Math.round((100 * (total - libre)) / total) : null;
    const problemas = [];
    if (!sis.base_ok) problemas.push('la base de datos no responde bien');
    if (discoPct !== null && discoPct >= 90) problemas.push('queda poco espacio en disco');
    const ok = problemas.length === 0;

    const banner = html('div', `display:flex;align-items:center;gap:10px;border-radius:12px;padding:10px 14px;font-weight:700;font-size:14px;background:${ok ? '#ecfdf5' : '#fef2f2'};color:${ok ? '#047857' : '#b91c1c'};`);
    banner.append(
      html('span', `width:12px;height:12px;border-radius:50%;background:${ok ? COLORES.verde : COLORES.rojo};box-shadow:0 0 0 4px ${ok ? '#bbf7d0' : '#fecaca'};flex-shrink:0;`),
      html('span', '', ok ? 'Todo funcionando correctamente' : 'Atención: ' + problemas.join(' y ')),
    );
    cuerpo.appendChild(banner);

    if (discoPct !== null) {
      const disco = html('div', 'margin-top:14px;');
      const color = discoPct >= 90 ? COLORES.rojo : discoPct >= 75 ? COLORES.ambar : COLORES.verde;
      disco.appendChild(barrasHorizontales([{ etiqueta: 'Espacio en disco usado', valor: discoPct, detalle: `${discoPct}% · ${fmtMb(libre)} libres de ${fmtMb(total)}`, color }], 100));
      cuerpo.appendChild(disco);
    }

    const mini = html('div', 'display:grid;grid-template-columns:repeat(auto-fit,minmax(100px,1fr));gap:8px;margin-top:14px;');
    [
      ['Respuesta', sis.latencia_ms === undefined ? '—' : fmt(sis.latencia_ms, ' ms')],
      ['Base de datos', fmtMb(sis.tamanio_bd_mb)],
      ['Tablas', fmt(sis.tablas)],
    ].forEach(([et, val]) => {
      const m = html('div', 'background:#f8fafc;border-radius:10px;padding:8px 10px;');
      m.append(html('div', 'font-size:11px;font-weight:700;color:#64748b;text-transform:uppercase;', et), html('div', 'font-size:16px;font-weight:800;color:#1e293b;', val));
      mini.appendChild(m);
    });
    cuerpo.appendChild(mini);

    const pie = [sis.php ? `PHP ${sis.php}` : '', sis.version_bd ? `BD ${sis.version_bd}` : '', sis.zona_horaria || '', sis.hora_servidor ? formatearFecha(sis.hora_servidor) : ''].filter(Boolean).join(' · ');
    if (pie) cuerpo.appendChild(html('p', 'margin:12px 0 0;font-size:11px;color:#94a3b8;word-break:break-word;', pie));
    bloques.push(caja);
  }

  return bloques;
}

async function cargarEstadisticas() {
  try {
    const d = await llamar(`${API_URL}/api/admin/dashboard_stats.php`);
    if (!d.ok) { mostrarPanel(d.mensaje || 'No se pudieron cargar las estadísticas.', true); return; }
    mostrarPanel('');

    const s = d.stats || {};
    document.getElementById('stat_total').textContent   = fmt(s.total_usuarios);
    document.getElementById('stat_activos').textContent = fmt(s.usuarios_activos);
    document.getElementById('stat_mes').textContent     = fmt(s.registros_mes);
    document.getElementById('stat_meds').textContent    = fmt(s.total_medicamentos);

    if (!panelSecciones) return;
    panelSecciones.style.cssText = 'display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,340px),1fr));gap:16px;align-items:stretch;';
    panelSecciones.replaceChildren(...renderPanelVisual(d));
  } catch (e) {
    if (e.message !== '401' && e.message !== '403') mostrarPanel('No se pudieron cargar las estadísticas.', true);
  }
}

const btnActualizarPanel = document.getElementById('btnActualizarPanel');
if (btnActualizarPanel) btnActualizarPanel.addEventListener('click', () => cargarEstadisticas());

// TABLA DE USUARIOS
function filaUsuario(u) {
  const esMiId = u.id === estado.yo;
  const activo = Number(u.activo) === 1;
  const tr = document.createElement('tr');

  tr.appendChild(celda(nombreCompleto(u) + (esMiId ? ' (vos)' : '')));
  tr.appendChild(celda(u.email));
  tr.appendChild(celda(u.dni));
  tr.appendChild(celda(u.rol));
  tr.appendChild(celda(u.nivel));
  tr.appendChild(celda(u.ultima_conexion ? formatearFecha(u.ultima_conexion) : ''));

  const tdEstado = document.createElement('td');
  tdEstado.style.padding = '8px 6px';
  tdEstado.style.borderBottom = '1px solid #e2e8f0';
  const badge = document.createElement('span');
  badge.style.padding = '4px 10px';
  badge.style.borderRadius = '12px';
  badge.style.fontWeight = '700';
  badge.style.fontSize = '12px';
  badge.style.backgroundColor = activo ? '#e0f5e9' : '#fde8e8';
  badge.style.color = activo ? '#1b6b3a' : '#9b1c1c';
  badge.textContent = activo ? 'Activo' : 'Desactivado';
  tdEstado.appendChild(badge);
  tr.appendChild(tdEstado);

  const tdAcc = document.createElement('td');
  tdAcc.style.padding = '8px 6px';
  tdAcc.style.borderBottom = '1px solid #e2e8f0';
  tdAcc.style.textAlign = 'center';

  const contBotones = document.createElement('div');
  contBotones.style.display = 'inline-flex';
  contBotones.style.gap = '4px';
  contBotones.style.alignItems = 'center';
  contBotones.style.justifyContent = 'center';
  contBotones.style.flexWrap = 'wrap';   // si no entran en una fila, bajan a la siguiente (sin scroll horizontal)
  contBotones.style.maxWidth = '190px';

  const btnEditar = document.createElement('button');
  btnEditar.type = 'button';
  btnEditar.className = 'inv-btn inv-btn-ghost';
  btnEditar.style.padding = '4px 8px';
  btnEditar.style.fontSize = '13px';
  btnEditar.textContent = '✏️';
  btnEditar.title = 'Editar datos del usuario';
  btnEditar.addEventListener('click', () => abrirModalEditar(u));
  contBotones.appendChild(btnEditar);

  const btnReset = document.createElement('button');
  btnReset.type = 'button';
  btnReset.className = 'inv-btn inv-btn-ghost';
  btnReset.style.padding = '4px 8px';
  btnReset.style.fontSize = '13px';
  btnReset.textContent = '🔑';
  btnReset.title = 'Cambiar contraseña';
  btnReset.addEventListener('click', () => abrirModalResetPass(u));
  contBotones.appendChild(btnReset);

  const btnSesiones = document.createElement('button');
  btnSesiones.type = 'button';
  btnSesiones.className = 'inv-btn inv-btn-ghost';
  btnSesiones.style.padding = '4px 8px';
  btnSesiones.style.fontSize = '13px';
  btnSesiones.textContent = '🚪';
  btnSesiones.disabled = esMiId;
  btnSesiones.title = esMiId ? 'Para cerrar tu sesión usá «Cerrar sesión» del menú' : 'Cerrar todas las sesiones abiertas de este usuario';
  btnSesiones.addEventListener('click', () => cerrarSesionesDe(u));
  contBotones.appendChild(btnSesiones);

  const btnEstado = document.createElement('button');
  btnEstado.type = 'button';
  btnEstado.className = 'inv-btn ' + (activo ? 'inv-btn-ghost' : 'inv-btn-primary');
  btnEstado.style.padding = '4px 10px';
  btnEstado.style.fontSize = '12px';
  btnEstado.textContent = activo ? 'Desactivar' : 'Activar';
  btnEstado.disabled = esMiId && activo;
  btnEstado.title = btnEstado.disabled ? 'No puedes desactivar tu propia cuenta' : '';
  btnEstado.addEventListener('click', () => cambiarEstado(u, activo ? 0 : 1));
  contBotones.appendChild(btnEstado);

  const btnNivel = document.createElement('button');
  btnNivel.type = 'button';
  btnNivel.className = 'inv-btn inv-btn-ghost';
  btnNivel.style.padding = '4px 10px';
  btnNivel.style.fontSize = '12px';
  const esAdmin = u.nivel === 'administrador';
  btnNivel.textContent = esAdmin ? 'Quitar admin' : 'Hacer admin';
  btnNivel.disabled = esMiId;
  btnNivel.title = esMiId ? 'No puedes cambiar tu propio nivel' : '';
  btnNivel.addEventListener('click', () => cambiarNivel(u, esAdmin ? 'general' : 'administrador'));
  contBotones.appendChild(btnNivel);

  const btnEliminar = document.createElement('button');
  btnEliminar.type = 'button';
  btnEliminar.className = 'inv-btn inv-btn-ghost';
  btnEliminar.style.padding = '4px 8px';
  btnEliminar.style.fontSize = '13px';
  btnEliminar.style.color = '#ef4444';
  btnEliminar.textContent = '🗑️';
  btnEliminar.disabled = esMiId;
  btnEliminar.title = esMiId ? 'No puedes eliminar tu propia cuenta' : 'Eliminar usuario definitivamente';
  btnEliminar.addEventListener('click', () => eliminarUsuario(u));
  contBotones.appendChild(btnEliminar);

  tdAcc.appendChild(contBotones);
  tr.appendChild(tdAcc);

  return tr;
}

function renderPaginacion() {
  const paginas = Math.max(1, Math.ceil(estado.total / estado.porPagina));
  resumen.textContent = estado.total === 0
    ? 'Sin resultados'
    : `${estado.total} usuario(s) · página ${estado.pagina} de ${paginas}`;
    
  btnPrev.disabled = estado.pagina <= 1;
  btnNext.disabled = estado.pagina >= paginas;
}

async function cargarUsuarios() {
  const params = new URLSearchParams({
    pagina: estado.pagina,
    por_pagina: estado.porPagina,
    q: fBusq.value.trim(),
    nivel: fNivel.value,
    estado: fEstado.value,
  });

  try {
    const d = await llamar(`${API_URL}/api/admin/usuarios_listar.php?${params}`);
    if (!d.ok) { 
      mostrar(d.mensaje || 'Error al cargar usuarios.', true); 
      return; 
    }

    if (!Array.isArray(d.usuarios)) {
      mostrar('La respuesta de api/admin/usuarios_listar.php no es la esperada (no trae la lista de usuarios). Revisá que ese archivo sea el correcto y no el de otra función.', true);
      return;
    }

    estado.total = d.total;
    estado.yo = d.yo;

    const ultima = Math.max(1, Math.ceil(d.total / estado.porPagina));
    if (estado.pagina > ultima) { 
      estado.pagina = ultima; 
      return cargarUsuarios(); 
    }

    tbody.replaceChildren(...d.usuarios.map(filaUsuario));
    
    if (d.usuarios.length === 0) {
      const tr = document.createElement('tr');
      const td = celda('No se encontraron usuarios con esos filtros.');
      td.colSpan = 8;
      tr.appendChild(td);
      tbody.appendChild(tr);
    }
    
    renderPaginacion();
    cargarEstadisticas();
  } catch (e) {
    if (e.message != '401' && e.message != '403') { 
      console.error('cargarUsuarios:', e);
      mostrar(e.respuestaInvalida ? e.message : `No pudimos mostrar los usuarios (${e.message}).`, true); 
    }
  }
}

// BITÁCORA GLOBAL
function filaBitacora(b) {
  const tr = document.createElement('tr');
  const usuarioTexto = b.email ? `${b.nombre} ${b.apellido || ''} (${b.email})` : 'Sistema / Anon';

  tr.appendChild(celda(formatearFecha(b.fecha_hora)));
  tr.appendChild(celda(usuarioTexto));
  tr.appendChild(celda(b.tipo || 'General'));
  tr.appendChild(celda(b.texto));

  return tr;
}

function renderPaginacionBitacora() {
  const paginas = Math.max(1, Math.ceil(estadoBitacora.total / estadoBitacora.porPagina));
  resumenBitacora.textContent = estadoBitacora.total === 0
    ? 'Sin registros'
    : `${estadoBitacora.total} registro(s) · página ${estadoBitacora.pagina} de ${paginas}`;
    
  btnPrevBitacora.disabled = estadoBitacora.pagina <= 1;
  btnNextBitacora.disabled = estadoBitacora.pagina >= paginas;
}

async function cargarBitacora() {
  const params = new URLSearchParams({
    pagina: estadoBitacora.pagina,
    por_pagina: estadoBitacora.porPagina
  });

  try {
    const d = await llamar(`${API_URL}/api/admin/bitacora_listar.php?${params}`);
    if (!d.ok) return;

    estadoBitacora.total = d.total;
    tbodyBitacora.replaceChildren(...d.bitacora.map(filaBitacora));

    if (d.bitacora.length === 0) {
      const tr = document.createElement('tr');
      const td = celda('No hay registros guardados en la bitácora aún.');
      td.colSpan = 4;
      tr.appendChild(td);
      tbodyBitacora.appendChild(tr);
    }

    renderPaginacionBitacora();
  } catch (e) {
    console.error('Error al cargar la bitácora');
  }
}

btnPrevBitacora.addEventListener('click', () => { estadoBitacora.pagina--; cargarBitacora(); });
btnNextBitacora.addEventListener('click', () => { estadoBitacora.pagina++; cargarBitacora(); });

// ACCESOS Y SEGURIDAD
const tbodyAccesos   = document.querySelector('#tablaAccesos tbody');
const resumenAccesos = document.getElementById('resumenAccesos');
const btnPrevAccesos = document.getElementById('btnPrevAccesos');
const btnNextAccesos = document.getElementById('btnNextAccesos');
const fAccesoQ       = document.getElementById('fAccesoQ');
const fAccesoGrupo   = document.getElementById('fAccesoGrupo');

const EVENTOS_ACCESO = {
  login_ok:          { texto: 'Ingresó',                fondo: '#e0f5e9', color: '#1b6b3a' },
  logout:            { texto: 'Cerró sesión',           fondo: '#e2e8f0', color: '#334155' },
  login_fallido:     { texto: 'Intento fallido',        fondo: '#fef3c7', color: '#92400e' },
  login_desactivada: { texto: 'Cuenta desactivada',     fondo: '#fef3c7', color: '#92400e' },
  login_bloqueado:   { texto: 'Bloqueado por intentos', fondo: '#fde8e8', color: '#9b1c1c' },
};

function filaAcceso(a) {
  const tr = document.createElement('tr');
  tr.appendChild(celda(formatearFecha(a.fecha_hora)));
  tr.appendChild(celda(a.email));
  tr.appendChild(celda(a.nombre ? `${a.nombre} ${a.apellido || ''}`.trim() : '—'));

  const td = document.createElement('td');
  td.style.padding = '10px';
  td.style.borderBottom = '1px solid #e2e8f0';
  const e = EVENTOS_ACCESO[a.evento] || { texto: a.evento, fondo: '#e2e8f0', color: '#334155' };
  const badge = document.createElement('span');
  badge.style.cssText = `padding:4px 10px;border-radius:12px;font-weight:700;font-size:12px;background:${e.fondo};color:${e.color};`;
  badge.textContent = e.texto;
  td.appendChild(badge);
  tr.appendChild(td);

  tr.appendChild(celda(a.ip));
  return tr;
}

function renderPaginacionAccesos() {
  const paginas = Math.max(1, Math.ceil(estadoAccesos.total / estadoAccesos.porPagina));
  resumenAccesos.textContent = estadoAccesos.total === 0
    ? 'Sin registros'
    : `${estadoAccesos.total} registro(s) · página ${estadoAccesos.pagina} de ${paginas}`;
  btnPrevAccesos.disabled = estadoAccesos.pagina <= 1;
  btnNextAccesos.disabled = estadoAccesos.pagina >= paginas;
}

function mensajeEnTabla(tbody, texto, columnas) {
  const tr = document.createElement('tr');
  const td = celda(texto);
  td.colSpan = columnas;
  tr.appendChild(td);
  tbody.replaceChildren(tr);
}

async function cargarAccesos() {
  const params = new URLSearchParams({
    pagina: estadoAccesos.pagina,
    por_pagina: estadoAccesos.porPagina,
    grupo: fAccesoGrupo.value,
    q: fAccesoQ.value.trim(),
  });
  try {
    const d = await llamar(`${API_URL}/api/admin/accesos_listar.php?${params}`);
    if (!d.ok) { mensajeEnTabla(tbodyAccesos, d.mensaje || 'No se pudo cargar el historial.', 5); return; }

    estadoAccesos.total = d.total;
    const ultima = Math.max(1, Math.ceil(d.total / estadoAccesos.porPagina));
    if (estadoAccesos.pagina > ultima) { estadoAccesos.pagina = ultima; return cargarAccesos(); }

    if (d.accesos.length === 0) {
      mensajeEnTabla(tbodyAccesos, 'Todavía no hay accesos registrados con esos filtros.', 5);
    } else {
      tbodyAccesos.replaceChildren(...d.accesos.map(filaAcceso));
    }
    renderPaginacionAccesos();
  } catch (e) {
    console.error('Error al cargar los accesos');
  }
}

btnPrevAccesos.addEventListener('click', () => { estadoAccesos.pagina--; cargarAccesos(); });
btnNextAccesos.addEventListener('click', () => { estadoAccesos.pagina++; cargarAccesos(); });
fAccesoGrupo.addEventListener('change', () => { estadoAccesos.pagina = 1; cargarAccesos(); });
let temporizadorAccesos;
fAccesoQ.addEventListener('input', () => {
  clearTimeout(temporizadorAccesos);
  temporizadorAccesos = setTimeout(() => { estadoAccesos.pagina = 1; cargarAccesos(); }, 300);
});

// CONSULTAS WEB
function abrirModalVerConsulta(c) {
  document.getElementById('ver_consulta_fecha').textContent   = formatearFecha(c.fecha_creacion);
  document.getElementById('ver_consulta_nombre').textContent  = c.nombre;
  document.getElementById('ver_consulta_email').textContent   = c.email;
  document.getElementById('ver_consulta_asunto').textContent  = c.asunto;
  document.getElementById('ver_consulta_mensaje').textContent = c.mensaje;

  if (btnResponderVerConsulta) {
    btnResponderVerConsulta.href = `mailto:${c.email}?subject=RE: ${encodeURIComponent(c.asunto)}`;
  }

  if (modalVerConsulta) {
    modalVerConsulta.classList.add('active');
  }
}

if (btnCerrarVerConsulta && modalVerConsulta) {
  btnCerrarVerConsulta.addEventListener('click', () => {
    modalVerConsulta.classList.remove('active');
  });
}

function filaConsulta(c) {
  const tr = document.createElement('tr');
  tr.style.borderBottom = '1px solid #e2e8f0';

  tr.appendChild(celda(formatearFecha(c.fecha_creacion)));
  tr.appendChild(celda(c.nombre));
  tr.appendChild(celda(c.email));
  tr.appendChild(celda(c.asunto));

  // Celda con mensaje recortado a 50 caracteres máximo
  const tdMsg = document.createElement('td');
  tdMsg.style.padding = '10px';
  tdMsg.style.maxWidth = '250px';

  const esLargo = c.mensaje.length > 50;
  const textoCorto = esLargo ? c.mensaje.substring(0, 50) + '...' : c.mensaje;

  const pTexto = document.createElement('span');
  pTexto.textContent = textoCorto + ' ';
  tdMsg.appendChild(pTexto);

  if (esLargo) {
    const btnVer = document.createElement('button');
    btnVer.type = 'button';
    btnVer.className = 'inv-btn inv-btn-ghost';
    btnVer.style.padding = '2px 6px';
    btnVer.style.fontSize = '12px';
    btnVer.style.marginTop = '4px';
    btnVer.style.display = 'block';
    btnVer.textContent = 'Ver mensaje completo';
    btnVer.addEventListener('click', () => abrirModalVerConsulta(c));
    tdMsg.appendChild(btnVer);
  }

  tr.appendChild(tdMsg);

  // Estado (nueva / respondida)
  const respondida = c.estado === 'respondida';
  const tdEst = document.createElement('td');
  tdEst.style.padding = '10px';
  const badgeEst = document.createElement('span');
  badgeEst.style.cssText = `padding:4px 10px;border-radius:12px;font-weight:700;font-size:12px;background:${respondida ? '#e0f5e9' : '#fef3c7'};color:${respondida ? '#1b6b3a' : '#92400e'};`;
  badgeEst.textContent = respondida ? 'Respondida' : 'Nueva';
  tdEst.appendChild(badgeEst);
  tr.appendChild(tdEst);

  // Acciones: responder por mail, marcar como respondida / nueva, eliminar
  const tdAcc = document.createElement('td');
  tdAcc.style.padding = '10px';
  tdAcc.style.textAlign = 'center';
  tdAcc.style.whiteSpace = 'nowrap';

  const btnMail = document.createElement('a');
  btnMail.href = `mailto:${c.email}?subject=RE: ${encodeURIComponent(c.asunto)}`;
  btnMail.className = 'inv-btn inv-btn-ghost';
  btnMail.style.padding = '4px 8px';
  btnMail.style.fontSize = '13px';
  btnMail.textContent = '✉️ Responder';
  btnMail.title = 'Enviar correo a ' + c.email;

  tdAcc.appendChild(btnMail);

  const btnEstadoC = document.createElement('button');
  btnEstadoC.type = 'button';
  btnEstadoC.className = 'inv-btn inv-btn-ghost';
  btnEstadoC.style.cssText = 'padding:4px 8px;font-size:13px;margin-left:6px;';
  btnEstadoC.textContent = respondida ? '↩ Nueva' : '✔ Respondida';
  btnEstadoC.title = respondida ? 'Volver a marcarla como nueva' : 'Marcarla como respondida';
  btnEstadoC.addEventListener('click', () => gestionarConsulta(c, respondida ? 'nueva' : 'respondida'));
  tdAcc.appendChild(btnEstadoC);

  const btnBorrarC = document.createElement('button');
  btnBorrarC.type = 'button';
  btnBorrarC.className = 'inv-btn inv-btn-ghost';
  btnBorrarC.style.cssText = 'padding:4px 8px;font-size:13px;margin-left:6px;color:#ef4444;';
  btnBorrarC.textContent = '🗑️';
  btnBorrarC.title = 'Eliminar la consulta (por ejemplo, si es spam)';
  btnBorrarC.addEventListener('click', () => gestionarConsulta(c, 'eliminar'));
  tdAcc.appendChild(btnBorrarC);

  tr.appendChild(tdAcc);

  return tr;
}

async function gestionarConsulta(c, accion) {
  if (accion === 'eliminar') {
    const ok = await confirmar({
      titulo: 'Eliminar consulta',
      mensaje: `¿Eliminar la consulta de ${c.nombre} (${c.email})?\nEsta acción no se puede deshacer.`,
      textoConfirmar: 'Eliminar',
      peligro: true
    });
    if (!ok) return;
  }
  try {
    const d = await llamar(`${API_URL}/api/admin/consulta_gestionar.php`, {
      method: 'POST',
      body: new URLSearchParams({ id: c.id, accion })
    });
    if (!d.ok) { await confirmar({ titulo: 'No se pudo', mensaje: d.mensaje || 'No se pudo completar la acción.', textoConfirmar: 'Entendido', textoCancelar: 'Cerrar' }); return; }
    cargarConsultas();
    cargarEstadisticas();
  } catch (e) {
    if (e.message !== '401' && e.message !== '403') console.error('Error al gestionar la consulta');
  }
}

function renderPaginacionConsultas() {
  const paginas = Math.max(1, Math.ceil(estadoConsultas.total / estadoConsultas.porPagina));
  if (resumenConsultas) {
    resumenConsultas.textContent = estadoConsultas.total === 0
      ? 'Sin consultas'
      : `${estadoConsultas.total} consulta(s) · página ${estadoConsultas.pagina} de ${paginas}`;
  }
    
  if (btnPrevConsultas) btnPrevConsultas.disabled = estadoConsultas.pagina <= 1;
  if (btnNextConsultas) btnNextConsultas.disabled = estadoConsultas.pagina >= paginas;
}

async function cargarConsultas() {
  const params = new URLSearchParams({
    pagina: estadoConsultas.pagina,
    por_pagina: estadoConsultas.porPagina
  });

  try {
    const d = await llamar(`${API_URL}/api/admin/consultas_listar.php?${params}`);
    if (!d.ok) return;

    estadoConsultas.total = d.total;
    const contNuevas = document.getElementById('contadorNuevas');
    if (contNuevas) contNuevas.textContent = d.nuevas > 0 ? `Tenés ${d.nuevas} sin responder.` : '';
    if (tbodyConsultas) {
      tbodyConsultas.replaceChildren(...d.consultas.map(filaConsulta));

      if (d.consultas.length === 0) {
        const tr = document.createElement('tr');
        const td = celda('No hay consultas recibidas desde la web.');
        td.colSpan = 7;
        tr.appendChild(td);
        tbodyConsultas.appendChild(tr);
      }
    }

    renderPaginacionConsultas();
  } catch (e) {
    console.error('Error al cargar consultas');
  }
}

if (btnPrevConsultas) btnPrevConsultas.addEventListener('click', () => { estadoConsultas.pagina--; cargarConsultas(); });
if (btnNextConsultas) btnNextConsultas.addEventListener('click', () => { estadoConsultas.pagina++; cargarConsultas(); });

// ACCIONES USUARIO
async function enviarAccion(endpoint, datos, exito) {
  try {
    const d = await llamar(`${API_URL}/api/admin/${endpoint}`, { 
      method: 'POST', 
      body: new URLSearchParams(datos) 
    });
    
    if (d.ok) { 
      mostrar(exito); 
      cargarUsuarios(); 
    } else {
      mostrar(d.mensaje || 'Error.', true);
    }
  } catch (e) {
    if (e.message != '401' && e.message != '403') { 
      mostrar('No pudimos conectar con el servidor.', true); 
    }
  }
}

async function cambiarEstado(u, activo) {
  const accion = activo ? 'activar' : 'desactivar';
  const ok = await confirmar({
    titulo: activo ? 'Activar usuario' : 'Desactivar usuario',
    mensaje: `¿Seguro que querés ${accion} a ${nombreCompleto(u)}?`,
    textoConfirmar: activo ? 'Activar' : 'Desactivar',
    peligro: !activo
  });
  if (!ok) return;
  enviarAccion('usuario_estado.php', { id_usuario: u.id, activo }, activo ? 'Usuario activado.' : 'Usuario desactivado.');
}

async function cerrarSesionesDe(u) {
  const ok = await confirmar({
    titulo: 'Cerrar sesiones',
    mensaje: `¿Cerrar todas las sesiones abiertas de ${nombreCompleto(u)} (${u.email})?\nTendrá que volver a ingresar con su contraseña.`,
    textoConfirmar: 'Cerrar sesiones',
    peligro: true
  });
  if (!ok) return;
  enviarAccion('usuario_cerrar_sesiones.php', { id_usuario: u.id }, `Se cerraron las sesiones abiertas de ${u.email}.`);
}

async function cambiarNivel(u, nivel) {
  const darAdmin = nivel === 'administrador';
  const ok = await confirmar({
    titulo: darAdmin ? 'Dar permisos de administrador' : 'Quitar permisos de administrador',
    mensaje: darAdmin
      ? `¿Dar permisos de administrador a ${nombreCompleto(u)}?`
      : `¿Quitar permisos de administrador a ${nombreCompleto(u)}?`,
    textoConfirmar: darAdmin ? 'Dar permisos' : 'Quitar permisos',
    peligro: !darAdmin
  });
  if (!ok) return;
  enviarAccion('usuario_nivel.php', { id_usuario: u.id, nivel }, 'Nivel actualizado.');
}

async function eliminarUsuario(u) {
  const ok = await confirmar({
    titulo: 'Eliminar usuario',
    mensaje: `¿Querés ELIMINAR DEFINITIVAMENTE a ${nombreCompleto(u)} (${u.email})?\nEsta acción borra su cuenta y registros y no se puede deshacer.`,
    textoConfirmar: 'Eliminar definitivamente',
    peligro: true
  });
  if (!ok) return;
  enviarAccion('usuario_eliminar.php', { id_usuario: u.id }, 'Usuario eliminado definitivamente.');
}

// MODALES LÓGICA
if (btnAbrirCrear && modalCrear) {
  btnAbrirCrear.addEventListener('click', () => {
    formCrearUsuario.reset();
    msgModalCrear.textContent = '';
    modalCrear.classList.add('active');
  });
}

if (btnCerrarCrear && modalCrear) {
  btnCerrarCrear.addEventListener('click', () => {
    modalCrear.classList.remove('active');
  });
}

if (formCrearUsuario) {
  formCrearUsuario.addEventListener('submit', async (e) => {
    e.preventDefault();
    msgModalCrear.textContent = '';

    try {
      const d = await llamar(`${API_URL}/api/admin/usuario_crear.php`, {
        method: 'POST',
        body: new FormData(formCrearUsuario)
      });

      if (d.ok) {
        modalCrear.classList.remove('active');
        mostrar(d.mensaje || 'Usuario creado correctamente.');
        cargarUsuarios();
      } else {
        msgModalCrear.textContent = d.mensaje || 'Error al crear usuario.';
      }
    } catch (err) {
      if (err.message !== '401' && err.message !== '403') {
        msgModalCrear.textContent = 'Error de conexión con el servidor.';
      }
    }
  });
}

function abrirModalEditar(u) {
  document.getElementById('edit_id_usuario').value = u.id;
  document.getElementById('edit_nombre').value     = u.nombre || '';
  document.getElementById('edit_apellido').value   = u.apellido || '';
  document.getElementById('edit_dni').value        = u.dni || '';
  document.getElementById('edit_email').value      = u.email || '';
  document.getElementById('edit_obra_social').value = u.obra_social || '';
  document.getElementById('edit_rol').value        = u.rol || 'afectado';
  
  msgModalEditar.textContent = '';
  modalEditar.classList.add('active');
}

if (btnCerrarEditar && modalEditar) {
  btnCerrarEditar.addEventListener('click', () => {
    modalEditar.classList.remove('active');
  });
}

if (formEditarUsuario) {
  formEditarUsuario.addEventListener('submit', async (e) => {
    e.preventDefault();
    msgModalEditar.textContent = '';

    try {
      const d = await llamar(`${API_URL}/api/admin/usuario_editar.php`, {
        method: 'POST',
        body: new FormData(formEditarUsuario)
      });

      if (d.ok) {
        modalEditar.classList.remove('active');
        mostrar(d.mensaje || 'Usuario actualizado correctamente.');
        cargarUsuarios();
      } else {
        msgModalEditar.textContent = d.mensaje || 'Error al actualizar usuario.';
      }
    } catch (err) {
      if (err.message !== '401' && err.message !== '403') {
        msgModalEditar.textContent = 'Error de conexión con el servidor.';
      }
    }
  });
}

function abrirModalResetPass(u) {
  document.getElementById('reset_id_usuario').value = u.id;
  document.getElementById('reset_usuario_email').textContent = u.email;
  formResetPass.reset();
  msgModalResetPass.textContent = '';
  modalResetPass.classList.add('active');
}

if (btnCerrarResetPass && modalResetPass) {
  btnCerrarResetPass.addEventListener('click', () => {
    modalResetPass.classList.remove('active');
  });
}

if (formResetPass) {
  formResetPass.addEventListener('submit', async (e) => {
    e.preventDefault();
    msgModalResetPass.textContent = '';

    try {
      const d = await llamar(`${API_URL}/api/admin/usuario_reset_password.php`, {
        method: 'POST',
        body: new FormData(formResetPass)
      });

      if (d.ok) {
        modalResetPass.classList.remove('active');
        mostrar(d.mensaje || 'Contraseña actualizada correctamente.');
      } else {
        msgModalResetPass.textContent = d.mensaje || 'Error al restablecer contraseña.';
      }
    } catch (err) {
      if (err.message !== '401' && err.message !== '403') {
        msgModalResetPass.textContent = 'Error de conexión con el servidor.';
      }
    }
  });
}

// Exportar el listado (con los filtros aplicados) a CSV
const btnExportar = document.getElementById('btnExportar');
if (btnExportar) {
  btnExportar.addEventListener('click', () => {
    const params = new URLSearchParams({ q: fBusq.value.trim(), nivel: fNivel.value, estado: fEstado.value });
    window.location.href = `${API_URL}/api/admin/usuarios_exportar.php?${params}`;
    mostrar('Descargando el listado de usuarios…');
  });
}

// Contraseña temporal: 12 caracteres sin los que se confunden (0/O, 1/l/I), con letras y números
const btnGenerarPass = document.getElementById('btnGenerarPass');
if (btnGenerarPass) {
  btnGenerarPass.addEventListener('click', () => {
    const letras = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz';
    const numeros = '23456789';
    const todo = letras + numeros;
    const azar = (max) => { const b = new Uint32Array(1); crypto.getRandomValues(b); return b[0] % max; };
    const c = [letras[azar(letras.length)], numeros[azar(numeros.length)]];
    while (c.length < 12) c.push(todo[azar(todo.length)]);
    for (let i = c.length - 1; i > 0; i--) { const j = azar(i + 1); [c[i], c[j]] = [c[j], c[i]]; }
    document.getElementById('reset_password_nueva').value = c.join('');
    msgModalResetPass.textContent = 'Copiá esta contraseña antes de guardar: después no se vuelve a mostrar.';
  });
}

let temporizador;
if (fBusq) {
  fBusq.addEventListener('input', () => {
    clearTimeout(temporizador);
    temporizador = setTimeout(() => { 
      estado.pagina = 1; 
      cargarUsuarios(); 
    }, 300);
  });
}

[fNivel, fEstado].forEach(el => {
  if (el) {
    el.addEventListener('change', () => { 
      estado.pagina = 1; 
      cargarUsuarios(); 
    });
  }
});

if (btnPrev) btnPrev.addEventListener('click', () => { estado.pagina--; cargarUsuarios(); });
if (btnNext) btnNext.addEventListener('click', () => { estado.pagina++; cargarUsuarios(); });

// Inicializar Footer Desplegable
const footerElement = document.getElementById("collapsibleFooter");
const footerSummaryBar = document.getElementById("footerSummaryBar");
if (footerElement && footerSummaryBar) {
  footerSummaryBar.addEventListener("click", () => {
    footerElement.classList.toggle("expanded");
  });
}

cargarEstadisticas();
cargarUsuarios();