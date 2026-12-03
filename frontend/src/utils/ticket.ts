import type { VentaDTO } from '../types';

/** Ancho del papel de la impresora térmica. 80mm es el más común; cambiar a '58mm' si aplica. */
const ANCHO_PAPEL = '80mm';
const NOMBRE_NEGOCIO = 'LIBRERÍA MARÍA Y JOSÉ';

interface DatosPago {
    /** Efectivo entregado por el cliente (para imprimir el vuelto). */
    efectivoRecibido?: number | null;
}

const escapar = (texto: unknown): string =>
    String(texto ?? '')
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;');

const q = (valor: unknown): string => `Q${Number(valor ?? 0).toFixed(2)}`;

const formatearFecha = (fecha?: string): string => {
    const d = fecha ? new Date(fecha) : new Date();
    return d.toLocaleString('es-GT', { day: '2-digit', month: '2-digit', year: 'numeric', hour: '2-digit', minute: '2-digit' });
};

export const construirTicketHtml = (venta: VentaDTO, pago: DatosPago = {}): string => {
    const lineas = venta.detalles.map((d) => {
        const descuento = Number(d.descuento ?? 0);
        return `
            <tr><td colspan="2" class="nombre">${escapar(d.productoNombre)}</td></tr>
            <tr>
                <td>${d.cantidad} x ${q(d.precioUnitario)}${descuento > 0 ? ` <span class="desc">(-${q(descuento)})</span>` : ''}</td>
                <td class="der">${q(d.subtotal)}</td>
            </tr>`;
    }).join('');

    const total = Number(venta.montoTotal ?? 0);
    let pagoHtml = `<tr><td>Pago</td><td class="der">${escapar(venta.metodoPago)}</td></tr>`;
    if (venta.metodoPago === 'Mixto') {
        const efectivo = Number(venta.montoEfectivo ?? 0);
        pagoHtml += `<tr><td>Efectivo</td><td class="der">${q(efectivo)}</td></tr>
                     <tr><td>Tarjeta</td><td class="der">${q(total - efectivo)}</td></tr>`;
    }
    if (venta.metodoPago === 'Efectivo' && pago.efectivoRecibido != null && pago.efectivoRecibido >= total) {
        pagoHtml += `<tr><td>Recibido</td><td class="der">${q(pago.efectivoRecibido)}</td></tr>
                     <tr><td>Vuelto</td><td class="der">${q(pago.efectivoRecibido - total)}</td></tr>`;
    }

    return `<!doctype html>
<html lang="es"><head><meta charset="utf-8"><title>Comprobante ${escapar(venta.ventaId)}</title>
<style>
  @page { size: ${ANCHO_PAPEL} auto; margin: 0; }
  * { box-sizing: border-box; }
  body { width: ${ANCHO_PAPEL}; margin: 0; padding: 4mm 3mm; font-family: 'Courier New', monospace; font-size: 12px; color: #000; }
  h1 { font-size: 14px; text-align: center; margin: 0 0 2px; }
  .centro { text-align: center; }
  .der { text-align: right; white-space: nowrap; }
  table { width: 100%; border-collapse: collapse; }
  td { padding: 1px 0; vertical-align: top; }
  .nombre { padding-top: 4px; }
  .desc { font-size: 10px; }
  hr { border: 0; border-top: 1px dashed #000; margin: 6px 0; }
  .total td { font-size: 15px; font-weight: bold; padding-top: 4px; }
  .pie { text-align: center; font-size: 10px; margin-top: 8px; }
</style></head>
<body>
  <h1>${NOMBRE_NEGOCIO}</h1>
  <div class="centro">COMPROBANTE DE VENTA #${escapar(venta.ventaId)}</div>
  <div class="centro">${escapar(formatearFecha(venta.fechaVenta))}</div>
  <hr>
  <div>Cliente: ${escapar(venta.clienteNombre || 'Consumidor Final')}</div>
  <div>Atendió: ${escapar(venta.usuarioNombre)}</div>
  ${venta.estado === 'Anulada' ? '<div class="centro"><b>*** VENTA ANULADA ***</b></div>' : ''}
  <hr>
  <table>${lineas}</table>
  <hr>
  <table>
    <tr class="total"><td>TOTAL</td><td class="der">${q(total)}</td></tr>
    ${pagoHtml}
  </table>
  <hr>
  <div class="pie">¡Gracias por su compra!<br>Documento interno: no válido como factura.</div>
</body></html>`;
};

/**
 * Imprime el comprobante en formato de ticket usando un iframe oculto,
 * para no abrir ventanas emergentes. Usa la impresora predeterminada de Windows
 * (configurar ahí la impresora térmica).
 */
export const imprimirTicket = (venta: VentaDTO, pago: DatosPago = {}): void => {
    const iframe = document.createElement('iframe');
    iframe.style.position = 'fixed';
    iframe.style.right = '0';
    iframe.style.bottom = '0';
    iframe.style.width = '0';
    iframe.style.height = '0';
    iframe.style.border = '0';
    iframe.setAttribute('aria-hidden', 'true');
    document.body.appendChild(iframe);

    const doc = iframe.contentDocument;
    const win = iframe.contentWindow;
    if (!doc || !win) {
        iframe.remove();
        throw new Error('No se pudo preparar la impresión');
    }
    doc.open();
    doc.write(construirTicketHtml(venta, pago));
    doc.close();

    const limpiar = () => window.setTimeout(() => iframe.remove(), 1000);
    win.addEventListener('afterprint', limpiar, { once: true });
    // Pequeña espera para que el navegador termine de maquetar antes de imprimir
    window.setTimeout(() => {
        win.focus();
        win.print();
        // Respaldo por si el navegador no dispara 'afterprint'
        window.setTimeout(() => iframe.remove(), 60000);
    }, 150);
};
