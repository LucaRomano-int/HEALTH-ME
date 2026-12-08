/**
 * Página pública de invitación por enlace: invitacion.html?t=<token de 64 caracteres hexadecimales>
 * - enlace_ver.php (público) dice si el enlace sirve, quién invita y qué permisos da.
 * - enlace_aceptar.php (con sesión de acompañante) crea el vínculo.
 * Todo el texto que viene del servidor entra con textContent. El token nunca se escribe en la consola.
 */
(function () {
  "use strict";

  const API = "/health-me_backend-php/api/invitaciones";
  const PANEL = "/health-me_backend-php/user.php";
  const CLAVE_TOKEN = "hm_invitacion_token";

  const PERMISOS = [
    ["ver_mediciones", "Mediciones"],
    ["ver_medicamentos", "Medicamentos"],
    ["ver_recordatorios", "Recordatorios"],
    ["ver_estado_diario", "Estado diario"],
    ["ver_dashboard", "Resumen mensual"],
    ["ver_padecimientos", "Padecimientos"]
  ];

  const raiz = document.getElementById("hmInvitacion");
  const token = new URLSearchParams(location.search).get("t") || "";
  const tokenValido = /^[0-9a-fA-F]{64}$/.test(token);

  // ---------- utilidades ----------

  function el(tag, props, ...hijos) {
    const e = document.createElement(tag);
    Object.entries(props || {}).forEach(([k, v]) => {
      if (v === undefined || v === null || v === false) return;
      if (k === "text") e.textContent = v;
      else if (k === "className") e.className = v;
      else if (k.startsWith("on")) e.addEventListener(k.slice(2), v);
      else e.setAttribute(k, v === true ? "" : v);
    });
    hijos.flat().forEach((h) => { if (h !== null && h !== undefined && h !== false) e.append(h); });
    return e;
  }

  function fecha(texto) {
    const m = String(texto || "").match(/^(\d{4})-(\d{2})-(\d{2})(?:[ T](\d{2}):(\d{2}))?/);
    return m ? `${m[3]}/${m[2]}/${m[1]}` + (m[4] ? ` ${m[4]}:${m[5]}` : "") : "";
  }

  function guardarToken() {
    try { sessionStorage.setItem(CLAVE_TOKEN, token); } catch (_) { /* sin sessionStorage: se pierde la vuelta automática */ }
  }
  function olvidarToken() {
    try { sessionStorage.removeItem(CLAVE_TOKEN); } catch (_) { /* nada que borrar */ }
  }

  async function llamar(endpoint) {
    try {
      const resp = await fetch(`${API}/${endpoint}.php`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json", "Accept": "application/json", "X-Requested-With": "XMLHttpRequest" },
        body: JSON.stringify({ token })
      });
      let datos = null;
      try { datos = await resp.json(); } catch (_) { /* sin JSON */ }
      return { estado: resp.status, ok: resp.ok && !!datos && datos.ok !== false, datos: datos || {} };
    } catch (_) {
      return { estado: 0, ok: false, datos: { mensaje: "No pudimos conectar con el servidor. Revisá tu conexión y probá de nuevo." } };
    }
  }

  /** Reemplaza el contenido de la página y lleva el foco al título para que se anuncie el cambio. */
  function pintar(titulo, ...contenido) {
    const h1 = el("h1", { text: titulo, tabindex: "-1" });
    raiz.replaceChildren(h1, ...contenido.flat().filter((n) => n !== null && n !== undefined && n !== false));
    h1.focus();
  }

  function texto(t, clase) { return el("p", { className: "hm-inv-texto" + (clase ? " " + clase : ""), text: t }); }
  function enlaceBoton(t, href, secundario) {
    return el("a", { className: "btn-health-pill hm-inv-boton" + (secundario ? " hm-inv-boton-sec" : ""), href, text: t });
  }
  function boton(t, onclick, secundario) {
    return el("button", { type: "button", className: "btn-health-pill hm-inv-boton" + (secundario ? " hm-inv-boton-sec" : ""), text: t, onclick });
  }
  function aviso(mensaje) { return el("p", { className: "hm-inv-aviso", role: "alert", text: mensaje }); }

  // ---------- pantallas ----------

  function pantallaEstado(estado, mensajeServidor) {
    olvidarToken();
    const textos = {
      no_existe: ["Este enlace no es válido", "Revisá que lo hayas copiado completo. Si el problema sigue, pedile a la persona que te lo mandó que genere un enlace nuevo."],
      vencido: ["Este enlace venció", "Pedile a la persona que genere un enlace nuevo."],
      agotado: ["Este enlace ya se usó", "Ya alcanzó la cantidad de personas que podían usarlo. Pedile a la persona que genere un enlace nuevo."],
      revocado: ["Este enlace fue cancelado", "La persona dejó de compartirlo. Pedile que genere un enlace nuevo."]
    };
    const [titulo, ayuda] = textos[estado] || textos.no_existe;
    pintar(titulo, mensajeServidor ? aviso(mensajeServidor) : null, texto(ayuda), enlaceBoton("Ir al inicio", "../../index.html", true));
  }

  function pantallaPropio() {
    olvidarToken();
    pintar("Este es tu propio enlace", texto("Compartilo con quien quieras que te acompañe. Vos no necesitás aceptarlo."),
      enlaceBoton("Ir a mi panel", PANEL));
  }

  function pantallaYaVinculado() {
    olvidarToken();
    pintar("Ya estás acompañando a esta persona", texto("No hace falta que hagas nada más."), enlaceBoton("Ir a mi panel", PANEL));
  }

  function pantallaRolAfectado(mensajeServidor) {
    guardarToken();
    pintar("Tu cuenta está como «afectado»",
      mensajeServidor ? aviso(mensajeServidor) : null,
      texto("Para acompañar a otra persona tenés que cambiar tu rol a «acompañante» en «Mi perfil». Cuando lo hagas, volvé a abrir este enlace."),
      enlaceBoton("Ir a Mi perfil", PANEL + "#perfil"));
  }

  function resumenInvitacion(d) {
    const permisos = PERMISOS.filter(([clave]) => d.permisos && d.permisos[clave]).map(([, t]) => t);
    return [
      d.etiqueta ? texto("Enlace: «" + d.etiqueta + "»", "hm-inv-nota") : null,
      texto("Vas a poder ver:"),
      el("ul", { className: "hm-inv-lista" }, permisos.map((t) => el("li", { text: t }))),
      d.expira_en ? texto("Este enlace vence el " + fecha(d.expira_en) + ".", "hm-inv-nota") : null
    ];
  }

  function pantallaActivo(d) {
    const s = d.sesion || {};
    const h1Texto = (d.propietario || "Alguien") + " te invita a ser su acompañante en HealthMe";

    if (s.es_propietario) return pantallaPropio();
    if (s.ya_vinculado) return pantallaYaVinculado();

    if (!s.iniciada) {
      pintar(h1Texto, ...resumenInvitacion(d),
        texto("Para aceptarla necesitás una cuenta de acompañante."),
        el("div", { className: "hm-inv-botones" },
          boton("Ya tengo cuenta", () => { guardarToken(); location.href = "login.html"; }),
          boton("Crear cuenta", () => { guardarToken(); location.href = "login.html?modo=registro"; }, true)));
      return;
    }
    if (s.rol === "acompañante") {
      const estado = el("div", { className: "hm-inv-estado" });
      const btn = boton("Aceptar invitación", () => aceptar(d, btn, estado));
      pintar(h1Texto, ...resumenInvitacion(d), estado, el("div", { className: "hm-inv-botones" }, btn));
      return;
    }
    if (s.rol === "afectado") return pantallaRolAfectado();
    pintar(h1Texto, ...resumenInvitacion(d), aviso("Tu cuenta no tiene un rol que permita aceptar invitaciones."));
  }

  async function aceptar(d, btn, estado) {
    btn.disabled = true;
    estado.replaceChildren(el("p", { className: "hm-inv-texto", role: "status", text: "Aceptando…" }));
    const r = await llamar("enlace_aceptar");
    const mensaje = r.datos.mensaje || "";

    if (r.ok) {
      olvidarToken();
      const quien = (r.datos.propietario && r.datos.propietario.nombre) || d.propietario || "la persona que te invitó";
      pintar("Listo: ya podés acompañar a " + quien, texto(mensaje || "Ya tenés acceso a lo que decidió compartir."), enlaceBoton("Ir a mi panel", PANEL));
      return;
    }
    if (r.estado === 401) { guardarToken(); location.href = "login.html"; return; }

    switch (r.datos.codigo) {
      case "rol_incorrecto": return pantallaRolAfectado(mensaje);
      case "no_existe":
      case "vencido":
      case "agotado":
      case "revocado": return pantallaEstado(r.datos.codigo, mensaje);
      case "propio": return pantallaPropio();
      case "ya_vinculado": return pantallaYaVinculado();
      default:
        btn.disabled = false;
        estado.replaceChildren(aviso(mensaje || "No pudimos aceptar la invitación. Probá de nuevo."));
    }
  }

  // ---------- arranque ----------

  async function iniciar() {
    if (!tokenValido) { pantallaEstado("no_existe"); return; }
    const r = await llamar("enlace_ver");
    if (!r.ok) {
      pintar("No pudimos revisar el enlace", aviso(r.datos.mensaje || "Ocurrió un error. Probá de nuevo en unos minutos."),
        boton("Reintentar", () => { pintar("Invitación a HealthMe", texto("Revisando el enlace…")); iniciar(); }));
      return;
    }
    if (r.datos.estado === "activo") pantallaActivo(r.datos);
    else pantallaEstado(r.datos.estado);
  }

  iniciar();

  // Menú desplegable en pantallas chicas (igual que en las otras páginas públicas)
  const menuToggle = document.getElementById("menu-toggle");
  const navLinks = document.getElementById("nav-links");
  if (menuToggle && navLinks) {
    menuToggle.addEventListener("click", () => navLinks.classList.toggle("nav-active"));
    navLinks.querySelectorAll(".nav-link").forEach((a) => a.addEventListener("click", () => navLinks.classList.remove("nav-active")));
  }
})();
