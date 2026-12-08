/**
 * HISTÓRICO DE STOCK (api/stock_historial.php) — ventana reutilizable para "Medicamentos" e "Inventario de medicamentos".
 *
 * hmAbrirHistorialStock({
 *   origen: "medicamento" | "inventario",
 *   idOrigen: id del medicamento (opcional: sin id se ve el historial de todos los de esa pantalla),
 *   nombre: nombre del medicamento (solo se muestra en el título cuando hay idOrigen),
 *   medicamentos: [{ id, nombre }] (opcional: agrega el filtro "Medicamento" al historial general),
 *   nota: texto fijo debajo de los filtros (opcional),
 *   idUsuario: id de la persona cuyo stock se mira (solo cuando un acompañante mira el de un afectado)
 * })
 */
(function () {
  "use strict";

  const POR_PAGINA = 50;

  /** "+20" / "−2" / "0": el signo va escrito, no depende del color. */
  function textoCambio(delta) {
    const n = Number(delta);
    if (!isFinite(n) || n === 0) return "0";
    return (n > 0 ? "+" : "−") + hmNumero(Math.abs(n));
  }

  function textoCantidad(m) {
    if (m.cantidad_anterior === null || m.cantidad_anterior === undefined) return "Nuevo: " + hmNumero(m.cantidad_nueva);
    return "de " + hmNumero(m.cantidad_anterior) + " a " + hmNumero(m.cantidad_nueva);
  }

  function celda(etiqueta, contenido, clase) {
    return hmEl("td", { "data-label": etiqueta, className: clase || "" }, contenido);
  }

  /** "Este mes": ingresos, tomas, otras bajas y saldo del período mensual (acción "resumen"). */
  async function cargarResumen(caja, origen, idUsuario) {
    const params = { accion: "resumen" };
    if (idUsuario) params.id_usuario = idUsuario;
    const r = await hmApi("stock_historial.php", params);
    if (!caja.isConnected) return;
    if (!r.ok || !r.datos) { caja.hidden = true; return; }
    const filas = (r.datos.resumen || []).filter((x) => !origen || x.origen === origen);
    const suma = (campo) => filas.reduce((a, x) => a + Number(x[campo] || 0), 0);
    const per = r.datos.periodo || {};
    caja.replaceChildren(
      hmEl("strong", { text: "Este mes" + (per.inicio ? " (" + hmFecha(per.inicio, false) + " – " + hmFecha(per.fin, false) + ")" : "") }),
      hmEl("p", { className: "hm-texto", text: filas.length === 0
        ? "Todavía no hay movimientos en este período."
        : `Ingresaron ${hmNumero(suma("ingresos"))} · Se tomaron ${hmNumero(suma("tomas"))} · Otras bajas ${hmNumero(suma("otras_bajas"))} · Quedan ${hmNumero(suma("saldo_final"))}` }));
    caja.hidden = false;
  }

  window.hmAbrirHistorialStock = function (opciones) {
    const { origen = "", idOrigen = null, nombre = "", medicamentos = null, nota = "", idUsuario = null } = opciones || {};
    const general = !idOrigen;
    let pagina = 1, total = 0, pedido = 0;

    // --- filtros ---
    const cDesde = hmCampo({ id: "hm-hist-desde", label: "Desde", tipo: "date" });
    const cHasta = hmCampo({ id: "hm-hist-hasta", label: "Hasta", tipo: "date" });
    let cMed = null;
    if (general && Array.isArray(medicamentos) && medicamentos.length) {
      cMed = hmCampo({ id: "hm-hist-med", label: "Medicamento", tipo: "select",
        opciones: [{ valor: "", texto: "Todos" }].concat(medicamentos.map((m) => ({ valor: String(m.id), texto: m.nombre }))) });
    }
    const btnFiltrar = hmEl("button", { type: "submit", className: "modal-btn modal-btn-save hm-btn", text: "Filtrar" });
    const btnLimpiar = hmEl("button", { type: "button", className: "modal-btn modal-btn-cancel hm-btn", text: "Quitar filtros" });
    const filtros = hmEl("form", { className: "hm-filtros" }, cDesde.fila, cHasta.fila, cMed ? cMed.fila : null,
      hmEl("div", { className: "hm-filtros-botones" }, btnFiltrar, btnLimpiar));

    // --- zonas de contenido ---
    const resumen = hmEl("div", { className: "hm-resumen-mes", hidden: "hidden" });
    const estado = hmEstado();
    const zonaTabla = hmEl("div", { className: "hm-historial-lista", "aria-live": "polite" });
    const btnAnt = hmEl("button", { type: "button", className: "modal-btn modal-btn-cancel hm-btn", text: "‹ Anterior" });
    const btnSig = hmEl("button", { type: "button", className: "modal-btn modal-btn-cancel hm-btn", text: "Siguiente ›" });
    const info = hmEl("span", { className: "hm-pagina-info", role: "status" });
    const paginacion = hmEl("div", { className: "hm-paginacion", hidden: "hidden" }, btnAnt, info, btnSig);

    const cuerpo = hmEl("div", { className: "hm-config-cuerpo" },
      general ? resumen : null,
      nota ? hmEl("p", { className: "hm-nota", text: nota }) : null,
      filtros, estado, zonaTabla, paginacion);

    const btnCerrar = hmEl("button", { type: "button", className: "modal-btn modal-btn-cancel hm-btn", text: "Cerrar" });
    const dlg = hmDialogo({
      titulo: general ? "Historial de stock" : "Historial: " + nombre,
      cuerpo, acciones: [btnCerrar], ancho: true, focoInicial: btnCerrar
    });
    btnCerrar.onclick = () => dlg.cerrar();

    function armarTabla(movs) {
      const columnas = ["Fecha y hora"].concat(general ? ["Medicamento"] : [], ["Tipo", "Cantidad", "Cambio", "Motivo"]);
      const filas = movs.map((m) => {
        const signoTexto = textoCambio(m.delta);
        const claseCambio = "hm-cambio " + (Number(m.delta) > 0 ? "hm-cambio-sube" : Number(m.delta) < 0 ? "hm-cambio-baja" : "");
        const motivo = [m.motivo || "", m.id_recordatorio ? "por toma marcada" : ""].filter(Boolean).join(" · ");
        return hmEl("tr", {},
          celda("Fecha y hora", hmFecha(m.fecha_hora)),
          general ? celda("Medicamento", m.nombre_item || "") : null,
          celda("Tipo", m.etiqueta || m.tipo),
          celda("Cantidad", textoCantidad(m)),
          celda("Cambio", hmEl("strong", { className: claseCambio, text: signoTexto }), "hm-celda-cambio"),
          celda("Motivo", motivo || "—"));
      });
      return hmEl("div", { className: "hm-tabla-scroll" },
        hmEl("table", { className: "hm-tabla hm-tabla-apilable" },
          hmEl("caption", { className: "hm-solo-lectores", text: "Movimientos de stock, del más nuevo al más viejo" }),
          hmEl("thead", {}, hmEl("tr", {}, columnas.map((c) => hmEl("th", { scope: "col", text: c })))),
          hmEl("tbody", {}, filas)));
    }

    async function cargar() {
      const miPedido = ++pedido;
      const params = { accion: "listar", limite: POR_PAGINA, pagina };
      if (origen) params.origen = origen;
      if (idOrigen) params.id_origen = idOrigen;
      else if (cMed && cMed.input.value) params.id_origen = cMed.input.value;
      if (cDesde.input.value) params.desde = cDesde.input.value;
      if (cHasta.input.value) params.hasta = cHasta.input.value;
      if (idUsuario) params.id_usuario = idUsuario;

      estado.mostrar("");
      zonaTabla.replaceChildren(hmEl("p", { className: "hm-ayuda", text: "Cargando…" }));
      paginacion.hidden = true;
      btnFiltrar.disabled = true;
      const r = await hmApi("stock_historial.php", params);
      if (miPedido !== pedido || !dlg.overlay.isConnected) return;
      btnFiltrar.disabled = false;

      if (!r.ok) {
        zonaTabla.replaceChildren();
        estado.mostrar(r.estado === 403 && idUsuario
          ? "Esta persona no compartió su stock con vos"
          : hmTextoError(r, "No pudimos cargar el historial de stock."), true);
        return;
      }
      const movs = r.datos.movimientos || [];
      total = Number(r.datos.total || 0);
      if (movs.length === 0) {
        zonaTabla.replaceChildren(hmEl("p", { className: "hm-texto", text: (cDesde.input.value || cHasta.input.value || (cMed && cMed.input.value))
          ? "No hay movimientos con esos filtros."
          : "Todavía no hay movimientos de stock." }));
        return;
      }
      zonaTabla.replaceChildren(armarTabla(movs));
      const paginas = Math.max(1, Math.ceil(total / POR_PAGINA));
      info.textContent = `Página ${pagina} de ${paginas} · ${total} ${total === 1 ? "movimiento" : "movimientos"}`;
      btnAnt.disabled = pagina <= 1;
      btnSig.disabled = pagina >= paginas;
      paginacion.hidden = false;
    }

    filtros.addEventListener("submit", (e) => {
      e.preventDefault();
      if (cDesde.input.value && cHasta.input.value && cDesde.input.value > cHasta.input.value) {
        estado.mostrar("La fecha “Desde” no puede ser posterior a “Hasta”.", true);
        cDesde.input.focus();
        return;
      }
      pagina = 1;
      cargar();
    });
    btnLimpiar.onclick = () => {
      cDesde.input.value = ""; cHasta.input.value = "";
      if (cMed) cMed.input.value = "";
      pagina = 1;
      cargar();
    };
    btnAnt.onclick = () => { if (pagina > 1) { pagina--; cargar(); } };
    btnSig.onclick = () => { pagina++; cargar(); };

    if (general) cargarResumen(resumen, origen, idUsuario);
    cargar();
  };
})();
