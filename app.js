/* ═══════════════════════════════════════════════
   RestaurantOS — Sistema de Gestión
   app.js  — Lógica completa de la aplicación
════════════════════════════════════════════════ */

'use strict';

/* ──────────────────────────────────────────────
   1. STORE — LocalStorage wrapper
────────────────────────────────────────────── */
const Store = {
  get: (key) => {
    try { return JSON.parse(localStorage.getItem(key)) || []; }
    catch { return []; }
  },
  getObj: (key, def = {}) => {
    try { return JSON.parse(localStorage.getItem(key)) || def; }
    catch { return def; }
  },
  set: (key, val) => localStorage.setItem(key, JSON.stringify(val)),
  // Claves
  PRODUCTOS:     'ros_productos',
  CLIENTES:      'ros_clientes',
  VENTAS:        'ros_ventas',
  DET_VENTAS:    'ros_detalle_ventas',
  PAGOS:         'ros_pagos',
  CAJA:          'ros_caja',
};

/* ──────────────────────────────────────────────
   2. UTILIDADES
────────────────────────────────────────────── */
const Utils = {
  uid: () => Date.now().toString(36) + Math.random().toString(36).slice(2, 6),
  fmt: (n) => `S/ ${(+n || 0).toFixed(2)}`,
  fmtDate: (iso) => {
    if (!iso) return '—';
    const d = new Date(iso);
    return d.toLocaleDateString('es-PE', { day: '2-digit', month: '2-digit', year: 'numeric' });
  },
  fmtDateTime: (iso) => {
    if (!iso) return '—';
    const d = new Date(iso);
    return d.toLocaleDateString('es-PE', { day: '2-digit', month: '2-digit', year: 'numeric' })
      + ' ' + d.toLocaleTimeString('es-PE', { hour: '2-digit', minute: '2-digit' });
  },
  today: () => new Date().toISOString().slice(0, 10),
  categoriaEmoji: (cat) => ({ 'Entradas': '🥗', 'Platos de Fondo': '🍽', 'Bebidas': '🥤', 'Postres': '🍮' }[cat] || '🍴'),
  tipoLabel: (t) => ({ 'mesa': 'Mesa', 'delivery': 'Delivery', 'llevar': 'Para Llevar' }[t] || t),
  metodoPagoLabel: (m) => ({ 'efectivo': 'Efectivo', 'yape': 'Yape', 'plin': 'Plin', 'tarjeta': 'Tarjeta' }[m] || m),
  ventaNum: (id) => 'V-' + id.toUpperCase().slice(0, 8),
};

/* ──────────────────────────────────────────────
   3. TOAST
────────────────────────────────────────────── */
const toast = (() => {
  const el = document.getElementById('toast');
  let timer;
  return {
    show(msg, type = 'default') {
      el.textContent = msg;
      el.className = `toast show${type !== 'default' ? ' toast-' + type : ''}`;
      clearTimeout(timer);
      timer = setTimeout(() => el.classList.remove('show'), 3000);
    },
    success: (msg) => toast.show(msg, 'success'),
    error:   (msg) => toast.show(msg, 'error'),
  };
})();

/* ──────────────────────────────────────────────
   4. MODAL MANAGER
────────────────────────────────────────────── */
const Modal = {
  open: (id) => document.getElementById(id)?.classList.add('open'),
  close: (id) => document.getElementById(id)?.classList.remove('open'),
  init() {
    document.querySelectorAll('[data-close]').forEach(btn =>
      btn.addEventListener('click', () => this.close(btn.dataset.close))
    );
    document.querySelectorAll('.modal-overlay').forEach(overlay =>
      overlay.addEventListener('click', (e) => {
        if (e.target === overlay) overlay.classList.remove('open');
      })
    );
  }
};

/* ──────────────────────────────────────────────
   5. NAVIGATION
────────────────────────────────────────────── */
const Nav = {
  current: 'dashboard',
  labels: {
    dashboard: 'Dashboard', pos: 'Punto de Venta', ventas: 'Ventas',
    clientes: 'Clientes', productos: 'Productos', cuentas: 'Cuentas por Cobrar',
    caja: 'Caja', reportes: 'Reportes'
  },
  go(mod) {
    document.querySelectorAll('.module').forEach(m => m.classList.remove('active'));
    document.querySelectorAll('.nav-item').forEach(n => n.classList.remove('active'));
    document.getElementById('mod-' + mod)?.classList.add('active');
    document.querySelector(`[data-module="${mod}"]`)?.classList.add('active');
    document.getElementById('topbarTitle').textContent = this.labels[mod] || mod;
    this.current = mod;
    // refresh on navigate
    const refreshMap = {
      dashboard: () => Dashboard.render(),
      ventas:    () => Ventas.render(),
      clientes:  () => Clientes.render(),
      productos: () => Productos.render(),
      cuentas:   () => Cuentas.render(),
      caja:      () => Caja.render(),
      pos:       () => POS.init(),
      reportes:  () => Reportes.init(),
    };
    refreshMap[mod]?.();
    // close sidebar on mobile
    if (window.innerWidth <= 900)
      document.getElementById('sidebar').classList.remove('open');
  },
  init() {
    document.querySelectorAll('.nav-item').forEach(item =>
      item.addEventListener('click', (e) => { e.preventDefault(); this.go(item.dataset.module); })
    );
    document.getElementById('sidebarToggle').addEventListener('click', () =>
      document.getElementById('sidebar').classList.toggle('open')
    );
    // live date
    document.getElementById('topbarDate').textContent =
      new Date().toLocaleDateString('es-PE', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' });
  }
};

/* ──────────────────────────────────────────────
   6. SEMILLA DE DATOS DEMO
────────────────────────────────────────────── */
function seedData() {
  if (Store.get(Store.PRODUCTOS).length) return; // ya tiene datos

  const productos = [
    { id: Utils.uid(), codigo: 'P001', nombre: 'Ceviche Clásico',       categoria: 'Entradas',       precio: 28.00, estado: 'activo' },
    { id: Utils.uid(), codigo: 'P002', nombre: 'Tequeños',               categoria: 'Entradas',       precio: 15.00, estado: 'activo' },
    { id: Utils.uid(), codigo: 'P003', nombre: 'Lomo Saltado',           categoria: 'Platos de Fondo', precio: 35.00, estado: 'activo' },
    { id: Utils.uid(), codigo: 'P004', nombre: 'Aji de Gallina',         categoria: 'Platos de Fondo', precio: 30.00, estado: 'activo' },
    { id: Utils.uid(), codigo: 'P005', nombre: 'Arroz con Leche',        categoria: 'Postres',        precio: 10.00, estado: 'activo' },
    { id: Utils.uid(), codigo: 'P006', nombre: 'Chicha Morada',          categoria: 'Bebidas',        precio:  8.00, estado: 'activo' },
    { id: Utils.uid(), codigo: 'P007', nombre: 'Inca Kola',              categoria: 'Bebidas',        precio:  6.00, estado: 'activo' },
    { id: Utils.uid(), codigo: 'P008', nombre: 'Pollo a la Brasa 1/4',  categoria: 'Platos de Fondo', precio: 25.00, estado: 'activo' },
    { id: Utils.uid(), codigo: 'P009', nombre: 'Anticuchos',             categoria: 'Entradas',       precio: 20.00, estado: 'activo' },
    { id: Utils.uid(), codigo: 'P010', nombre: 'Tres Leches',            categoria: 'Postres',        precio: 12.00, estado: 'activo' },
  ];

  const clientes = [
    { id: Utils.uid(), codigo: 'C001', nombre: 'Carlos Mendoza',   telefono: '987654321', direccion: 'Av. Larco 123', observaciones: 'Cliente frecuente' },
    { id: Utils.uid(), codigo: 'C002', nombre: 'María Torres',      telefono: '912345678', direccion: 'Jr. Miro 45',  observaciones: '' },
    { id: Utils.uid(), codigo: 'C003', nombre: 'Empresa ABC S.A.C.',telefono: '014567890', direccion: 'Av. Javier Prado 500', observaciones: 'Pago mensual' },
  ];

  Store.set(Store.PRODUCTOS, productos);
  Store.set(Store.CLIENTES, clientes);
  Store.set(Store.VENTAS, []);
  Store.set(Store.DET_VENTAS, []);
  Store.set(Store.PAGOS, []);
  Store.set(Store.CAJA, []);
}

/* ──────────────────────────────────────────────
   7. MÓDULO: PRODUCTOS
────────────────────────────────────────────── */
const Productos = {
  filtros: { nombre: '', categoria: '', estado: '' },

  render(lista) {
    const productos = lista || this.filtrar();
    const tbody = document.getElementById('productosTbody');
    if (!productos.length) {
      tbody.innerHTML = '<tr class="empty-row"><td colspan="6">Sin productos. Agrega uno nuevo.</td></tr>';
      return;
    }
    tbody.innerHTML = productos.map(p => `
      <tr>
        <td><code style="font-family:var(--font-mono);color:var(--text-muted)">${p.codigo}</code></td>
        <td>${p.nombre}</td>
        <td><span class="badge badge-blue">${p.categoria}</span></td>
        <td style="font-family:var(--font-mono)">${Utils.fmt(p.precio)}</td>
        <td><span class="badge ${p.estado === 'activo' ? 'badge-green' : 'badge-red'}">${p.estado}</span></td>
        <td>
          <button class="btn btn-sm btn-ghost" onclick="Productos.editar('${p.id}')">Editar</button>
          <button class="btn btn-sm btn-ghost" onclick="Productos.eliminar('${p.id}')" style="color:var(--red)">Eliminar</button>
        </td>
      </tr>
    `).join('');
  },

  filtrar() {
    let lista = Store.get(Store.PRODUCTOS);
    if (this.filtros.nombre)    lista = lista.filter(p => p.nombre.toLowerCase().includes(this.filtros.nombre.toLowerCase()));
    if (this.filtros.categoria) lista = lista.filter(p => p.categoria === this.filtros.categoria);
    if (this.filtros.estado)    lista = lista.filter(p => p.estado === this.filtros.estado);
    return lista;
  },

  nuevo() {
    document.getElementById('prodId').value = '';
    document.getElementById('prodCodigo').value = '';
    document.getElementById('prodNombre').value = '';
    document.getElementById('prodCategoria').value = 'Entradas';
    document.getElementById('prodPrecio').value = '';
    document.getElementById('prodEstado').value = 'activo';
    document.getElementById('modalProductoTitle').textContent = 'Nuevo Producto';
    Modal.open('modalProducto');
  },

  editar(id) {
    const p = Store.get(Store.PRODUCTOS).find(x => x.id === id);
    if (!p) return;
    document.getElementById('prodId').value = p.id;
    document.getElementById('prodCodigo').value = p.codigo;
    document.getElementById('prodNombre').value = p.nombre;
    document.getElementById('prodCategoria').value = p.categoria;
    document.getElementById('prodPrecio').value = p.precio;
    document.getElementById('prodEstado').value = p.estado;
    document.getElementById('modalProductoTitle').textContent = 'Editar Producto';
    Modal.open('modalProducto');
  },

  guardar() {
    const id    = document.getElementById('prodId').value;
    const codigo = document.getElementById('prodCodigo').value.trim();
    const nombre = document.getElementById('prodNombre').value.trim();
    const categoria = document.getElementById('prodCategoria').value;
    const precio = parseFloat(document.getElementById('prodPrecio').value);
    const estado = document.getElementById('prodEstado').value;

    if (!codigo || !nombre || isNaN(precio) || precio < 0) {
      toast.error('Completa todos los campos obligatorios');
      return;
    }

    let lista = Store.get(Store.PRODUCTOS);
    if (id) {
      lista = lista.map(p => p.id === id ? { ...p, codigo, nombre, categoria, precio, estado } : p);
      toast.success('Producto actualizado');
    } else {
      lista.push({ id: Utils.uid(), codigo, nombre, categoria, precio, estado });
      toast.success('Producto creado');
    }
    Store.set(Store.PRODUCTOS, lista);
    Modal.close('modalProducto');
    this.render();
  },

  eliminar(id) {
    if (!confirm('¿Eliminar este producto?')) return;
    const lista = Store.get(Store.PRODUCTOS).filter(p => p.id !== id);
    Store.set(Store.PRODUCTOS, lista);
    this.render();
    toast.success('Producto eliminado');
  },

  initFilters() {
    document.getElementById('filtProductoAplicar').addEventListener('click', () => {
      this.filtros.nombre    = document.getElementById('filtProductoNombre').value;
      this.filtros.categoria = document.getElementById('filtProductoCategoria').value;
      this.filtros.estado    = document.getElementById('filtProductoEstado').value;
      this.render();
    });
    document.getElementById('filtProductoLimpiar').addEventListener('click', () => {
      document.getElementById('filtProductoNombre').value = '';
      document.getElementById('filtProductoCategoria').value = '';
      document.getElementById('filtProductoEstado').value = '';
      this.filtros = { nombre: '', categoria: '', estado: '' };
      this.render();
    });
    document.getElementById('btnNuevoProducto').addEventListener('click', () => this.nuevo());
    document.getElementById('btnGuardarProducto').addEventListener('click', () => this.guardar());
  }
};

/* ──────────────────────────────────────────────
   8. MÓDULO: CLIENTES
────────────────────────────────────────────── */
const Clientes = {
  deudaCliente(id) {
    const ventas = Store.get(Store.VENTAS).filter(v => v.clienteId === id && v.estado === 'pendiente');
    const pagos  = Store.get(Store.PAGOS).filter(p => p.clienteId === id);
    const totalVentas = ventas.reduce((s, v) => s + v.total, 0);
    const totalPagos  = pagos.reduce((s, p) => s + p.monto, 0);
    return Math.max(0, totalVentas - totalPagos);
  },

  render(lista) {
    const clientes = lista || Store.get(Store.CLIENTES);
    const nombre = document.getElementById('filtClienteNombre').value.toLowerCase();
    const filtrado = nombre ? clientes.filter(c => c.nombre.toLowerCase().includes(nombre)) : clientes;
    const tbody = document.getElementById('clientesTbody');
    if (!filtrado.length) {
      tbody.innerHTML = '<tr class="empty-row"><td colspan="6">Sin clientes registrados.</td></tr>';
      return;
    }
    tbody.innerHTML = filtrado.map(c => {
      const deuda = this.deudaCliente(c.id);
      return `
        <tr>
          <td><code style="font-family:var(--font-mono);color:var(--text-muted)">${c.codigo}</code></td>
          <td>${c.nombre}</td>
          <td>${c.telefono || '—'}</td>
          <td>${c.direccion || '—'}</td>
          <td style="font-family:var(--font-mono);color:${deuda > 0 ? 'var(--amber)' : 'var(--green)'}">${Utils.fmt(deuda)}</td>
          <td>
            <button class="btn btn-sm btn-ghost" onclick="Clientes.verHistorial('${c.id}')">Historial</button>
            <button class="btn btn-sm btn-ghost" onclick="Clientes.editar('${c.id}')">Editar</button>
            <button class="btn btn-sm btn-ghost" onclick="Clientes.eliminar('${c.id}')" style="color:var(--red)">Eliminar</button>
          </td>
        </tr>`;
    }).join('');
  },

  nuevo() {
    document.getElementById('cliId').value = '';
    document.getElementById('cliCodigo').value = '';
    document.getElementById('cliNombre').value = '';
    document.getElementById('cliTelefono').value = '';
    document.getElementById('cliDireccion').value = '';
    document.getElementById('cliObservaciones').value = '';
    document.getElementById('modalClienteTitle').textContent = 'Nuevo Cliente';
    Modal.open('modalCliente');
  },

  editar(id) {
    const c = Store.get(Store.CLIENTES).find(x => x.id === id);
    if (!c) return;
    document.getElementById('cliId').value = c.id;
    document.getElementById('cliCodigo').value = c.codigo;
    document.getElementById('cliNombre').value = c.nombre;
    document.getElementById('cliTelefono').value = c.telefono || '';
    document.getElementById('cliDireccion').value = c.direccion || '';
    document.getElementById('cliObservaciones').value = c.observaciones || '';
    document.getElementById('modalClienteTitle').textContent = 'Editar Cliente';
    Modal.open('modalCliente');
  },

  guardar() {
    const id     = document.getElementById('cliId').value;
    const codigo = document.getElementById('cliCodigo').value.trim();
    const nombre = document.getElementById('cliNombre').value.trim();
    const telefono     = document.getElementById('cliTelefono').value.trim();
    const direccion    = document.getElementById('cliDireccion').value.trim();
    const observaciones= document.getElementById('cliObservaciones').value.trim();

    if (!codigo || !nombre) { toast.error('Código y nombre son obligatorios'); return; }

    let lista = Store.get(Store.CLIENTES);
    if (id) {
      lista = lista.map(c => c.id === id ? { ...c, codigo, nombre, telefono, direccion, observaciones } : c);
      toast.success('Cliente actualizado');
    } else {
      lista.push({ id: Utils.uid(), codigo, nombre, telefono, direccion, observaciones });
      toast.success('Cliente registrado');
    }
    Store.set(Store.CLIENTES, lista);
    Modal.close('modalCliente');
    this.render();
  },

  eliminar(id) {
    if (!confirm('¿Eliminar este cliente?')) return;
    Store.set(Store.CLIENTES, Store.get(Store.CLIENTES).filter(c => c.id !== id));
    this.render();
    toast.success('Cliente eliminado');
  },

  verHistorial(id) {
    const c = Store.get(Store.CLIENTES).find(x => x.id === id);
    if (!c) return;
    const ventas = Store.get(Store.VENTAS).filter(v => v.clienteId === id);
    const pagos  = Store.get(Store.PAGOS).filter(p => p.clienteId === id);
    const deuda  = this.deudaCliente(id);

    document.getElementById('modalHistorialTitle').textContent = `Historial — ${c.nombre}`;

    let html = `
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:16px">
        <span style="font-size:13px;color:var(--text-muted)">Deuda actual</span>
        <span style="font-size:22px;font-weight:700;font-family:var(--font-mono);color:var(--amber)">${Utils.fmt(deuda)}</span>
      </div>
      <h4 style="font-size:12px;text-transform:uppercase;letter-spacing:.07em;color:var(--text-muted);margin-bottom:10px">Ventas</h4>
      <div class="table-wrapper" style="margin-bottom:16px">
        <table class="data-table">
          <thead><tr><th>Fecha</th><th>N°</th><th>Monto</th><th>Estado</th></tr></thead>
          <tbody>`;
    if (!ventas.length) {
      html += '<tr class="empty-row"><td colspan="4">Sin ventas</td></tr>';
    } else {
      ventas.forEach(v => {
        html += `<tr>
          <td>${Utils.fmtDate(v.fecha)}</td>
          <td><code style="font-family:var(--font-mono);font-size:11px">${Utils.ventaNum(v.id)}</code></td>
          <td style="font-family:var(--font-mono)">${Utils.fmt(v.total)}</td>
          <td><span class="badge ${v.estado === 'pagado' ? 'badge-green' : 'badge-amber'}">${v.estado}</span></td>
        </tr>`;
      });
    }
    html += `</tbody></table></div>
      <h4 style="font-size:12px;text-transform:uppercase;letter-spacing:.07em;color:var(--text-muted);margin-bottom:10px">Pagos Realizados</h4>
      <div class="table-wrapper">
        <table class="data-table">
          <thead><tr><th>Fecha</th><th>Monto</th><th>Método</th></tr></thead>
          <tbody>`;
    if (!pagos.length) {
      html += '<tr class="empty-row"><td colspan="3">Sin pagos registrados</td></tr>';
    } else {
      pagos.forEach(p => {
        html += `<tr>
          <td>${Utils.fmtDateTime(p.fecha)}</td>
          <td style="font-family:var(--font-mono);color:var(--green)">${Utils.fmt(p.monto)}</td>
          <td>${Utils.metodoPagoLabel(p.metodo)}</td>
        </tr>`;
      });
    }
    html += '</tbody></table></div>';

    document.getElementById('modalHistorialBody').innerHTML = html;
    Modal.open('modalHistorialCliente');
  },

  initFilters() {
    document.getElementById('filtClienteAplicar').addEventListener('click', () => this.render());
    document.getElementById('filtClienteNombre').addEventListener('keydown', (e) => { if (e.key === 'Enter') this.render(); });
    document.getElementById('btnNuevoCliente').addEventListener('click', () => this.nuevo());
    document.getElementById('btnGuardarCliente').addEventListener('click', () => this.guardar());
  }
};

/* ──────────────────────────────────────────────
   9. MÓDULO: POS
────────────────────────────────────────────── */
const POS = {
  carrito: [],
  categoriaActiva: '',

  init() {
    this.carrito = [];
    this.renderCarrito();
    this.loadProductos();
    this.loadClientes();
    this.bindEvents();
  },

  loadClientes() {
    const sel = document.getElementById('posCliente');
    const clientes = Store.get(Store.CLIENTES);
    sel.innerHTML = '<option value="contado">— Contado —</option>' +
      clientes.map(c => `<option value="${c.id}">${c.nombre}</option>`).join('');
  },

  loadProductos(cat = '', buscar = '') {
    const productos = Store.get(Store.PRODUCTOS).filter(p => {
      if (p.estado !== 'activo') return false;
      if (cat && p.categoria !== cat) return false;
      if (buscar && !p.nombre.toLowerCase().includes(buscar.toLowerCase())) return false;
      return true;
    });

    const grid = document.getElementById('posProductsGrid');
    grid.innerHTML = productos.map(p => `
      <div class="pos-product-card" onclick="POS.agregar('${p.id}')">
        <span class="pos-product-emoji">${Utils.categoriaEmoji(p.categoria)}</span>
        <div class="pos-product-name">${p.nombre}</div>
        <div class="pos-product-price">${Utils.fmt(p.precio)}</div>
        <div class="pos-product-cat">${p.categoria}</div>
      </div>
    `).join('') || '<div style="color:var(--text-muted);font-size:13px;padding:20px;text-align:center">Sin productos</div>';

    // Categorías
    const cats = ['Entradas', 'Platos de Fondo', 'Bebidas', 'Postres'];
    const catsEl = document.getElementById('posCategories');
    catsEl.innerHTML = `<button class="cat-btn ${this.categoriaActiva === '' ? 'active' : ''}" data-cat="">Todos</button>` +
      cats.map(c => `<button class="cat-btn ${this.categoriaActiva === c ? 'active' : ''}" data-cat="${c}">${c}</button>`).join('');

    catsEl.querySelectorAll('.cat-btn').forEach(btn => {
      btn.addEventListener('click', () => {
        this.categoriaActiva = btn.dataset.cat;
        this.loadProductos(this.categoriaActiva, document.getElementById('posBuscar').value);
      });
    });
  },

  agregar(id) {
    const prod = Store.get(Store.PRODUCTOS).find(p => p.id === id);
    if (!prod) return;
    const item = this.carrito.find(i => i.id === id);
    if (item) item.cantidad++;
    else this.carrito.push({ id, nombre: prod.nombre, precio: prod.precio, cantidad: 1 });
    this.renderCarrito();
  },

  cambiarCantidad(id, delta) {
    const item = this.carrito.find(i => i.id === id);
    if (!item) return;
    item.cantidad += delta;
    if (item.cantidad <= 0) this.carrito = this.carrito.filter(i => i.id !== id);
    this.renderCarrito();
  },

  remover(id) {
    this.carrito = this.carrito.filter(i => i.id !== id);
    this.renderCarrito();
  },

  renderCarrito() {
    const el = document.getElementById('orderItems');
    if (!this.carrito.length) {
      el.innerHTML = '<div class="order-empty"><span>Sin productos</span><small>Agrega productos del catálogo</small></div>';
      document.getElementById('posSubtotal').textContent = 'S/ 0.00';
      document.getElementById('posTotal').textContent = 'S/ 0.00';
      return;
    }
    el.innerHTML = this.carrito.map(i => `
      <div class="order-item">
        <div class="order-item-name">${i.nombre}</div>
        <div class="order-item-price">${Utils.fmt(i.precio)}</div>
        <div class="order-item-controls">
          <button class="qty-btn" onclick="POS.cambiarCantidad('${i.id}', -1)">−</button>
          <span class="qty-display">${i.cantidad}</span>
          <button class="qty-btn" onclick="POS.cambiarCantidad('${i.id}', 1)">+</button>
          <span class="order-item-sub">${Utils.fmt(i.precio * i.cantidad)}</span>
          <button class="remove-item" onclick="POS.remover('${i.id}')">✕</button>
        </div>
      </div>
    `).join('');

    const total = this.carrito.reduce((s, i) => s + i.precio * i.cantidad, 0);
    document.getElementById('posSubtotal').textContent = Utils.fmt(total);
    document.getElementById('posTotal').textContent = Utils.fmt(total);
  },

  abrirCheckout() {
    if (!this.carrito.length) { toast.error('Agrega al menos un producto'); return; }
    const total = this.carrito.reduce((s, i) => s + i.precio * i.cantidad, 0);
    document.getElementById('checkoutTotal').textContent = Utils.fmt(total);

    const clienteId = document.getElementById('posCliente').value;
    const radioCuenta = document.getElementById('radioCuentaOption');
    if (clienteId === 'contado') {
      radioCuenta.style.opacity = '.4';
      radioCuenta.querySelector('input').disabled = true;
      document.querySelector('[name="tipoPago"][value="inmediato"]').checked = true;
    } else {
      radioCuenta.style.opacity = '1';
      radioCuenta.querySelector('input').disabled = false;
    }

    document.getElementById('metodoPagoSection').style.display = 'block';
    Modal.open('modalCheckout');
  },

  confirmarVenta() {
    const tipoPago  = document.querySelector('[name="tipoPago"]:checked').value;
    const metodoPago = document.querySelector('[name="metodoPago"]:checked')?.value || 'efectivo';
    const clienteId  = document.getElementById('posCliente').value;
    const tipo       = document.getElementById('posTipoAtencion').value;
    const total      = this.carrito.reduce((s, i) => s + i.precio * i.cantidad, 0);

    const ventaId = Utils.uid();
    const fecha   = new Date().toISOString();
    const estado  = tipoPago === 'inmediato' ? 'pagado' : 'pendiente';

    const venta = {
      id: ventaId, fecha, clienteId,
      tipo, total, estado,
      metodoPago: estado === 'pagado' ? metodoPago : null,
    };

    const detalles = this.carrito.map(i => ({
      id: Utils.uid(), ventaId, productoId: i.id,
      nombre: i.nombre, cantidad: i.cantidad,
      precioUnit: i.precio, subtotal: i.precio * i.cantidad,
    }));

    const ventas = Store.get(Store.VENTAS);
    ventas.push(venta);
    Store.set(Store.VENTAS, ventas);

    const det = Store.get(Store.DET_VENTAS);
    Store.set(Store.DET_VENTAS, [...det, ...detalles]);

    Modal.close('modalCheckout');
    this.carrito = [];
    this.renderCarrito();
    toast.success(`Venta registrada — ${Utils.ventaNum(ventaId)}`);
  },

  limpiar() {
    if (this.carrito.length && !confirm('¿Limpiar el pedido?')) return;
    this.carrito = [];
    this.renderCarrito();
  },

  bindEvents() {
    document.getElementById('posBuscar').addEventListener('input', (e) =>
      this.loadProductos(this.categoriaActiva, e.target.value)
    );
    document.getElementById('posCheckoutBtn').addEventListener('click', () => this.abrirCheckout());
    document.getElementById('posClearBtn').addEventListener('click', () => this.limpiar());
    document.getElementById('btnConfirmarVenta').addEventListener('click', () => this.confirmarVenta());

    document.querySelectorAll('[name="tipoPago"]').forEach(r =>
      r.addEventListener('change', () => {
        const seccion = document.getElementById('metodoPagoSection');
        seccion.style.display = r.value === 'inmediato' ? 'block' : 'none';
      })
    );

    // payment method visual toggle
    document.querySelectorAll('.payment-method').forEach(pm => {
      pm.addEventListener('click', () => {
        document.querySelectorAll('.payment-method').forEach(x => x.classList.remove('active'));
        pm.classList.add('active');
      });
    });
  }
};

/* ──────────────────────────────────────────────
   10. MÓDULO: VENTAS
────────────────────────────────────────────── */
const Ventas = {
  render(lista) {
    const ventas = lista || Store.get(Store.VENTAS).sort((a, b) => b.fecha.localeCompare(a.fecha));
    const clientes = Store.get(Store.CLIENTES);
    const tbody = document.getElementById('ventasTbody');

    // populate filter
    const sel = document.getElementById('filtVentaCliente');
    sel.innerHTML = '<option value="">Todos los clientes</option>' +
      clientes.map(c => `<option value="${c.id}">${c.nombre}</option>`).join('');

    if (!ventas.length) {
      tbody.innerHTML = '<tr class="empty-row"><td colspan="7">Sin ventas registradas.</td></tr>';
      return;
    }

    tbody.innerHTML = ventas.map(v => {
      const cli = v.clienteId === 'contado' ? 'Contado' : (clientes.find(c => c.id === v.clienteId)?.nombre || '—');
      return `
        <tr>
          <td>${Utils.fmtDateTime(v.fecha)}</td>
          <td><code style="font-family:var(--font-mono);font-size:12px">${Utils.ventaNum(v.id)}</code></td>
          <td>${cli}</td>
          <td><span class="badge badge-teal">${Utils.tipoLabel(v.tipo)}</span></td>
          <td style="font-family:var(--font-mono)">${Utils.fmt(v.total)}</td>
          <td><span class="badge ${v.estado === 'pagado' ? 'badge-green' : 'badge-amber'}">${v.estado}</span></td>
          <td><button class="btn btn-sm btn-ghost" onclick="Ventas.verDetalle('${v.id}')">Ver</button></td>
        </tr>`;
    }).join('');
  },

  filtrar() {
    let lista = Store.get(Store.VENTAS).sort((a, b) => b.fecha.localeCompare(a.fecha));
    const fecha   = document.getElementById('filtVentaFecha').value;
    const cliente = document.getElementById('filtVentaCliente').value;
    const tipo    = document.getElementById('filtVentaTipo').value;
    const estado  = document.getElementById('filtVentaEstado').value;
    if (fecha)    lista = lista.filter(v => v.fecha.startsWith(fecha));
    if (cliente)  lista = lista.filter(v => v.clienteId === cliente);
    if (tipo)     lista = lista.filter(v => v.tipo === tipo);
    if (estado)   lista = lista.filter(v => v.estado === estado);
    this.render(lista);
  },

  verDetalle(id) {
    const v = Store.get(Store.VENTAS).find(x => x.id === id);
    if (!v) return;
    const detalles = Store.get(Store.DET_VENTAS).filter(d => d.ventaId === id);
    const clientes = Store.get(Store.CLIENTES);
    const cli = v.clienteId === 'contado' ? 'Contado' : (clientes.find(c => c.id === v.clienteId)?.nombre || '—');

    document.getElementById('detalleVentaTitle').textContent = `Venta ${Utils.ventaNum(v.id)}`;
    document.getElementById('detalleVentaBody').innerHTML = `
      <div class="detalle-info">
        <div class="detalle-field"><span>Fecha</span><strong>${Utils.fmtDateTime(v.fecha)}</strong></div>
        <div class="detalle-field"><span>Cliente</span><strong>${cli}</strong></div>
        <div class="detalle-field"><span>Tipo</span><strong>${Utils.tipoLabel(v.tipo)}</strong></div>
        <div class="detalle-field"><span>Estado</span><strong>${v.estado}</strong></div>
        ${v.metodoPago ? `<div class="detalle-field"><span>Método</span><strong>${Utils.metodoPagoLabel(v.metodoPago)}</strong></div>` : ''}
      </div>
      <div class="table-wrapper">
        <table class="data-table">
          <thead><tr><th>Producto</th><th>Cantidad</th><th>P.Unit</th><th>Subtotal</th></tr></thead>
          <tbody>
            ${detalles.map(d => `
              <tr>
                <td>${d.nombre}</td>
                <td>${d.cantidad}</td>
                <td style="font-family:var(--font-mono)">${Utils.fmt(d.precioUnit)}</td>
                <td style="font-family:var(--font-mono)">${Utils.fmt(d.subtotal)}</td>
              </tr>`).join('')}
          </tbody>
          <tfoot>
            <tr><td colspan="3" style="text-align:right;font-weight:700;padding:12px 16px">Total</td>
            <td style="font-family:var(--font-mono);font-weight:700;padding:12px 16px;color:var(--accent)">${Utils.fmt(v.total)}</td></tr>
          </tfoot>
        </table>
      </div>`;
    Modal.open('modalDetalleVenta');
  },

  initFilters() {
    document.getElementById('filtVentaAplicar').addEventListener('click', () => this.filtrar());
    document.getElementById('filtVentaLimpiar').addEventListener('click', () => {
      ['filtVentaFecha','filtVentaCliente','filtVentaTipo','filtVentaEstado'].forEach(id => {
        const el = document.getElementById(id);
        if (el.tagName === 'SELECT') el.value = '';
        else el.value = '';
      });
      this.render();
    });
  }
};

/* ──────────────────────────────────────────────
   11. MÓDULO: CUENTAS POR COBRAR
────────────────────────────────────────────── */
const Cuentas = {
  clienteActivo: null,

  render() {
    const clientes = Store.get(Store.CLIENTES);
    const tbody    = document.getElementById('cuentasTbody');

    const conDeuda = clientes.map(c => {
      const deuda = Clientes.deudaCliente(c.id);
      const ventas = Store.get(Store.VENTAS).filter(v => v.clienteId === c.id && v.estado === 'pendiente');
      const ultimo = ventas.length ? ventas.sort((a,b) => b.fecha.localeCompare(a.fecha))[0].fecha : null;
      return { ...c, deuda, ultimoConsumo: ultimo };
    }).filter(c => c.deuda > 0).sort((a,b) => b.deuda - a.deuda);

    if (!conDeuda.length) {
      tbody.innerHTML = '<tr class="empty-row"><td colspan="4">No hay cuentas pendientes.</td></tr>';
      return;
    }

    tbody.innerHTML = conDeuda.map(c => `
      <tr>
        <td>${c.nombre}</td>
        <td style="font-family:var(--font-mono);color:var(--amber)">${Utils.fmt(c.deuda)}</td>
        <td>${Utils.fmtDate(c.ultimoConsumo)}</td>
        <td>
          <button class="btn btn-sm btn-ghost" onclick="Cuentas.verCuenta('${c.id}')">Ver Cuenta</button>
          <button class="btn btn-sm btn-primary" onclick="Cuentas.abrirPago('${c.id}')">Registrar Pago</button>
        </td>
      </tr>`).join('');
  },

  verCuenta(id) {
    this.clienteActivo = id;
    const c = Store.get(Store.CLIENTES).find(x => x.id === id);
    if (!c) return;
    const deuda  = Clientes.deudaCliente(id);
    const ventas = Store.get(Store.VENTAS).filter(v => v.clienteId === id).sort((a,b) => b.fecha.localeCompare(a.fecha));
    const pagos  = Store.get(Store.PAGOS).filter(p => p.clienteId === id).sort((a,b) => b.fecha.localeCompare(a.fecha));

    document.getElementById('modalCuentaTitle').textContent = `Cuenta — ${c.nombre}`;
    let html = `
      <div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:16px">
        <span style="font-size:13px;color:var(--text-muted)">Deuda pendiente</span>
        <span style="font-size:26px;font-weight:700;font-family:var(--font-mono);color:var(--amber)">${Utils.fmt(deuda)}</span>
      </div>
      <h4 style="font-size:12px;text-transform:uppercase;letter-spacing:.07em;color:var(--text-muted);margin-bottom:10px">Historial completo</h4>
      <div class="table-wrapper" style="margin-bottom:16px">
        <table class="data-table">
          <thead><tr><th>Fecha</th><th>Venta</th><th>Monto</th><th>Estado</th></tr></thead>
          <tbody>`;
    ventas.forEach(v => {
      html += `<tr>
        <td>${Utils.fmtDate(v.fecha)}</td>
        <td><code style="font-family:var(--font-mono)">${Utils.ventaNum(v.id)}</code></td>
        <td style="font-family:var(--font-mono)">${Utils.fmt(v.total)}</td>
        <td><span class="badge ${v.estado === 'pagado' ? 'badge-green' : 'badge-amber'}">${v.estado}</span></td>
      </tr>`;
    });
    html += `</tbody></table></div>
      <h4 style="font-size:12px;text-transform:uppercase;letter-spacing:.07em;color:var(--text-muted);margin-bottom:10px">Pagos</h4>
      <div class="table-wrapper"><table class="data-table"><thead><tr><th>Fecha</th><th>Monto</th><th>Método</th></tr></thead><tbody>`;
    if (!pagos.length) html += '<tr class="empty-row"><td colspan="3">Sin pagos</td></tr>';
    pagos.forEach(p => {
      html += `<tr>
        <td>${Utils.fmtDateTime(p.fecha)}</td>
        <td style="font-family:var(--font-mono);color:var(--green)">${Utils.fmt(p.monto)}</td>
        <td>${Utils.metodoPagoLabel(p.metodo)}</td>
      </tr>`;
    });
    html += '</tbody></table></div>';

    document.getElementById('modalCuentaBody').innerHTML = html;
    Modal.open('modalCuenta');
  },

  abrirPago(id) {
    this.clienteActivo = id;
    const c = Store.get(Store.CLIENTES).find(x => x.id === id);
    const deuda = Clientes.deudaCliente(id);
    document.getElementById('pagoClienteId').value = id;
    document.getElementById('pagoDeudaActual').textContent = Utils.fmt(deuda);
    document.getElementById('pagoMonto').value = '';
    document.getElementById('pagoMetodo').value = 'efectivo';
    document.getElementById('pagoObservacion').value = '';
    Modal.open('modalPago');
  },

  confirmarPago() {
    const id     = document.getElementById('pagoClienteId').value;
    const monto  = parseFloat(document.getElementById('pagoMonto').value);
    const metodo = document.getElementById('pagoMetodo').value;
    const obs    = document.getElementById('pagoObservacion').value.trim();
    const deuda  = Clientes.deudaCliente(id);

    if (isNaN(monto) || monto <= 0) { toast.error('Ingresa un monto válido'); return; }
    if (monto > deuda + 0.01) { toast.error('El monto supera la deuda actual'); return; }

    const pago = { id: Utils.uid(), clienteId: id, monto, metodo, observacion: obs, fecha: new Date().toISOString() };
    const pagos = Store.get(Store.PAGOS);
    pagos.push(pago);
    Store.set(Store.PAGOS, pagos);

    // Marcar ventas como pagadas si la deuda queda en 0
    const deudaRestante = deuda - monto;
    if (deudaRestante <= 0.01) {
      const ventas = Store.get(Store.VENTAS).map(v =>
        v.clienteId === id && v.estado === 'pendiente' ? { ...v, estado: 'pagado', metodoPago: metodo } : v
      );
      Store.set(Store.VENTAS, ventas);
    }

    Modal.close('modalPago');
    Modal.close('modalCuenta');
    this.render();
    toast.success(`Pago de ${Utils.fmt(monto)} registrado`);
  },

  init() {
    document.getElementById('btnRegistrarPago').addEventListener('click', () => {
      if (this.clienteActivo) this.abrirPago(this.clienteActivo);
    });
    document.getElementById('btnConfirmarPago').addEventListener('click', () => this.confirmarPago());
  }
};

/* ──────────────────────────────────────────────
   12. MÓDULO: CAJA
────────────────────────────────────────────── */
const Caja = {
  render() {
    // Setear defaults
    document.getElementById('cajaFecha').value = Utils.today();
    document.getElementById('cajaHora').value  = new Date().toTimeString().slice(0,5);

    const cajas = Store.get(Store.CAJA);
    const cajaAbierta = cajas.find(c => c.estado === 'abierta');

    document.getElementById('cajaAbrirBtn').disabled = !!cajaAbierta;
    document.getElementById('cajaCerrarBtn').disabled = !cajaAbierta;
    document.getElementById('cajaStatusMsg').textContent = cajaAbierta
      ? `Caja abierta desde ${Utils.fmtDateTime(cajaAbierta.fechaApertura)} — Fondo: ${Utils.fmt(cajaAbierta.fondo)}`
      : 'No hay caja abierta';

    if (cajaAbierta) this.calcularCierre(cajaAbierta);
    this.renderHistorial();
  },

  calcularCierre(caja) {
    const ventas = Store.get(Store.VENTAS).filter(v =>
      v.estado === 'pagado' && v.fecha >= caja.fechaApertura
    );
    const pagos  = Store.get(Store.PAGOS).filter(p => p.fecha >= caja.fechaApertura);

    const efectivo = ventas.filter(v => v.metodoPago === 'efectivo').reduce((s,v) => s+v.total, 0)
                   + pagos.filter(p => p.metodo === 'efectivo').reduce((s,p) => s+p.monto, 0);
    const yape     = ventas.filter(v => v.metodoPago === 'yape').reduce((s,v) => s+v.total, 0)
                   + pagos.filter(p => p.metodo === 'yape').reduce((s,p) => s+p.monto, 0);
    const plin     = ventas.filter(v => v.metodoPago === 'plin').reduce((s,v) => s+v.total, 0)
                   + pagos.filter(p => p.metodo === 'plin').reduce((s,p) => s+p.monto, 0);
    const tarjeta  = ventas.filter(v => v.metodoPago === 'tarjeta').reduce((s,v) => s+v.total, 0)
                   + pagos.filter(p => p.metodo === 'tarjeta').reduce((s,p) => s+p.monto, 0);

    const total    = efectivo + yape + plin + tarjeta;
    const esperada = caja.fondo + efectivo;

    document.getElementById('rFondo').textContent    = Utils.fmt(caja.fondo);
    document.getElementById('rEfectivo').textContent = Utils.fmt(efectivo);
    document.getElementById('rYape').textContent     = Utils.fmt(yape);
    document.getElementById('rPlin').textContent     = Utils.fmt(plin);
    document.getElementById('rTarjeta').textContent  = Utils.fmt(tarjeta);
    document.getElementById('rTotal').textContent    = Utils.fmt(total);
    document.getElementById('rEsperada').textContent = Utils.fmt(esperada);

    return { efectivo, yape, plin, tarjeta, total, esperada };
  },

  abrir() {
    const fecha = document.getElementById('cajaFecha').value;
    const hora  = document.getElementById('cajaHora').value;
    const fondo = parseFloat(document.getElementById('cajaFondo').value);
    if (!fecha || !hora || isNaN(fondo) || fondo < 0) { toast.error('Completa todos los campos'); return; }

    const caja = { id: Utils.uid(), fechaApertura: `${fecha}T${hora}:00`, fondo, estado: 'abierta' };
    const cajas = Store.get(Store.CAJA);
    cajas.push(caja);
    Store.set(Store.CAJA, cajas);
    toast.success('Caja abierta');
    this.render();
  },

  cerrar() {
    if (!confirm('¿Cerrar caja?')) return;
    const cajas = Store.get(Store.CAJA);
    const idx   = cajas.findIndex(c => c.estado === 'abierta');
    if (idx < 0) return;
    const caja   = cajas[idx];
    const resumen = this.calcularCierre(caja);
    cajas[idx]   = { ...caja, estado: 'cerrada', fechaCierre: new Date().toISOString(), ...resumen };
    Store.set(Store.CAJA, cajas);
    toast.success('Caja cerrada correctamente');
    this.render();
  },

  renderHistorial() {
    const cajas  = Store.get(Store.CAJA).sort((a,b) => b.fechaApertura.localeCompare(a.fechaApertura));
    const tbody  = document.getElementById('cajaHistorialTbody');
    if (!cajas.length) { tbody.innerHTML = '<tr class="empty-row"><td colspan="5">Sin historial</td></tr>'; return; }
    tbody.innerHTML = cajas.map(c => `
      <tr>
        <td>${Utils.fmtDate(c.fechaApertura)}</td>
        <td>${c.fechaApertura.slice(11,16)}</td>
        <td style="font-family:var(--font-mono)">${Utils.fmt(c.fondo)}</td>
        <td style="font-family:var(--font-mono)">${c.total !== undefined ? Utils.fmt(c.total) : '—'}</td>
        <td><span class="badge ${c.estado === 'abierta' ? 'badge-green' : 'badge-blue'}">${c.estado}</span></td>
      </tr>`).join('');
  },

  init() {
    document.getElementById('cajaAbrirBtn').addEventListener('click', () => this.abrir());
    document.getElementById('cajaCerrarBtn').addEventListener('click', () => this.cerrar());
  }
};

/* ──────────────────────────────────────────────
   13. MÓDULO: DASHBOARD
────────────────────────────────────────────── */
const Dashboard = {
  charts: {},

  render() {
    const ventas   = Store.get(Store.VENTAS);
    const clientes = Store.get(Store.CLIENTES);
    const pagos    = Store.get(Store.PAGOS);
    const today    = Utils.today();
    const mesActual = today.slice(0, 7);

    const ventasHoy  = ventas.filter(v => v.fecha.startsWith(today));
    const ventasMes  = ventas.filter(v => v.fecha.startsWith(mesActual));
    const pendientes = ventas.filter(v => v.estado === 'pendiente');
    const pagadas    = ventas.filter(v => v.estado === 'pagado');

    const totalHoy   = ventasHoy.reduce((s,v) => s+v.total, 0);
    const totalMes   = ventasMes.reduce((s,v) => s+v.total, 0);
    const totalCobrado = pagadas.reduce((s,v) => s+v.total, 0) + pagos.reduce((s,p) => s+p.monto, 0);
    const totalPend  = pendientes.reduce((s,v) => s+v.total, 0) - pagos.reduce((s,p) => s+p.monto, 0);
    const cliDeuda   = clientes.filter(c => Clientes.deudaCliente(c.id) > 0).length;
    const ticket     = ventas.length ? ventas.reduce((s,v) => s+v.total, 0) / ventas.length : 0;

    document.getElementById('kpi-ventasHoy').textContent  = Utils.fmt(totalHoy);
    document.getElementById('kpi-ventasMes').textContent  = Utils.fmt(totalMes);
    document.getElementById('kpi-cobrado').textContent    = Utils.fmt(totalCobrado);
    document.getElementById('kpi-pendiente').textContent  = Utils.fmt(Math.max(0, totalPend));
    document.getElementById('kpi-clientesDeuda').textContent = cliDeuda;
    document.getElementById('kpi-ticket').textContent     = Utils.fmt(ticket);

    this.renderCharts(ventas);
  },

  renderCharts(ventas) {
    this.chartVentasDia(ventas);
    this.chartCategorias(ventas);
    this.chartMetodos(ventas);
    this.topProductos(ventas);
  },

  // Obtener últimos 7 días
  ultimos7Dias() {
    return Array.from({ length: 7 }, (_, i) => {
      const d = new Date(); d.setDate(d.getDate() - (6 - i));
      return d.toISOString().slice(0, 10);
    });
  },

  chartVentasDia(ventas) {
    const dias = this.ultimos7Dias();
    const data = dias.map(d => ventas.filter(v => v.fecha.startsWith(d)).reduce((s,v) => s+v.total, 0));
    const labels = dias.map(d => {
      const dt = new Date(d + 'T12:00');
      return dt.toLocaleDateString('es-PE', { weekday: 'short', day: 'numeric' });
    });
    this._drawBarChart('chartVentasDia', labels, data, '#4f8ef7');
  },

  chartCategorias(ventas) {
    const det = Store.get(Store.DET_VENTAS);
    const prods = Store.get(Store.PRODUCTOS);
    const cats = { 'Entradas': 0, 'Platos de Fondo': 0, 'Bebidas': 0, 'Postres': 0 };
    det.forEach(d => {
      const p = prods.find(x => x.id === d.productoId);
      if (p && cats[p.categoria] !== undefined) cats[p.categoria] += d.subtotal;
    });
    this._drawBarChart('chartCategorias', Object.keys(cats), Object.values(cats), '#34d399');
  },

  chartMetodos(ventas) {
    const pagados  = ventas.filter(v => v.estado === 'pagado');
    const pagos    = Store.get(Store.PAGOS);
    const metodos  = { efectivo: 0, yape: 0, plin: 0, tarjeta: 0 };
    pagados.forEach(v => { if (metodos[v.metodoPago] !== undefined) metodos[v.metodoPago] += v.total; });
    pagos.forEach(p => { if (metodos[p.metodo] !== undefined) metodos[p.metodo] += p.monto; });
    const labels  = ['Efectivo', 'Yape', 'Plin', 'Tarjeta'];
    const colors  = ['#4f8ef7', '#34d399', '#2dd4bf', '#a78bfa'];
    this._drawPieChart('chartMetodos', labels, Object.values(metodos), colors);
  },

  topProductos(ventas) {
    const det  = Store.get(Store.DET_VENTAS);
    const prods = Store.get(Store.PRODUCTOS);
    const count = {};
    det.forEach(d => { count[d.productoId] = (count[d.productoId] || 0) + d.cantidad; });
    const sorted = Object.entries(count).sort((a,b) => b[1]-a[1]).slice(0, 5);
    const max = sorted[0]?.[1] || 1;
    const el = document.getElementById('topProductos');
    if (!sorted.length) { el.innerHTML = '<div style="color:var(--text-muted);font-size:13px;text-align:center;padding:20px">Sin datos</div>'; return; }
    el.innerHTML = sorted.map(([id, qty], i) => {
      const prod = prods.find(p => p.id === id);
      return `
        <div class="top-item">
          <div class="top-rank">${i+1}</div>
          <div class="top-name">${prod?.nombre || 'Producto'}</div>
          <div class="top-bar-wrap"><div class="top-bar-fill" style="width:${(qty/max*100).toFixed(0)}%"></div></div>
          <div class="top-count">${qty} uds</div>
        </div>`;
    }).join('');
  },

  // ── Mini chart engine (canvas nativo, sin librerías) ──
  _drawBarChart(canvasId, labels, data, color) {
    const canvas = document.getElementById(canvasId);
    if (!canvas) return;
    const ctx  = canvas.getContext('2d');
    const dpr  = window.devicePixelRatio || 1;
    const W    = canvas.parentElement.clientWidth || 400;
    const H    = 200;
    canvas.width  = W * dpr; canvas.height = H * dpr;
    canvas.style.width = W + 'px'; canvas.style.height = H + 'px';
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, W, H);

    const pad = { top: 20, right: 16, bottom: 36, left: 52 };
    const chartW = W - pad.left - pad.right;
    const chartH = H - pad.top  - pad.bottom;
    const max    = Math.max(...data, 1);
    const barW   = Math.floor(chartW / labels.length * 0.6);
    const gap    = chartW / labels.length;

    // Grid lines
    ctx.strokeStyle = 'rgba(255,255,255,.06)';
    ctx.lineWidth   = 1;
    for (let i = 0; i <= 4; i++) {
      const y = pad.top + chartH * (1 - i/4);
      ctx.beginPath(); ctx.moveTo(pad.left, y); ctx.lineTo(W - pad.right, y); ctx.stroke();
      ctx.fillStyle = 'rgba(138,147,168,.6)';
      ctx.font = '10px Inter';
      ctx.textAlign = 'right';
      ctx.fillText(`${((max * i/4)).toFixed(0)}`, pad.left - 6, y + 3);
    }

    // Bars
    data.forEach((val, i) => {
      const x = pad.left + gap * i + gap/2 - barW/2;
      const barH = chartH * (val / max);
      const y = pad.top + chartH - barH;
      // gradient
      const grad = ctx.createLinearGradient(0, y, 0, y + barH);
      grad.addColorStop(0, color);
      grad.addColorStop(1, color + '40');
      ctx.fillStyle = grad;
      ctx.beginPath();
      ctx.roundRect(x, y, barW, barH, [3, 3, 0, 0]);
      ctx.fill();
      // label
      ctx.fillStyle = 'rgba(138,147,168,.8)';
      ctx.font = '9px Inter';
      ctx.textAlign = 'center';
      ctx.fillText(labels[i], pad.left + gap * i + gap/2, H - 8);
    });
  },

  _drawPieChart(canvasId, labels, data, colors) {
    const canvas = document.getElementById(canvasId);
    if (!canvas) return;
    const ctx  = canvas.getContext('2d');
    const dpr  = window.devicePixelRatio || 1;
    const W    = canvas.parentElement.clientWidth || 300;
    const H    = 200;
    canvas.width  = W * dpr; canvas.height = H * dpr;
    canvas.style.width = W + 'px'; canvas.style.height = H + 'px';
    ctx.scale(dpr, dpr);
    ctx.clearRect(0, 0, W, H);

    const total = data.reduce((s,v) => s+v, 0);
    if (total === 0) {
      ctx.fillStyle = 'rgba(138,147,168,.4)';
      ctx.font = '13px Inter';
      ctx.textAlign = 'center';
      ctx.fillText('Sin datos', W/2, H/2);
      return;
    }

    const cx = W * 0.35;
    const cy = H / 2;
    const r  = Math.min(cx, cy) - 16;
    let start = -Math.PI / 2;

    data.forEach((val, i) => {
      const slice = (val / total) * Math.PI * 2;
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.arc(cx, cy, r, start, start + slice);
      ctx.closePath();
      ctx.fillStyle = colors[i];
      ctx.fill();
      start += slice;
    });

    // Donut hole
    ctx.beginPath();
    ctx.arc(cx, cy, r * 0.55, 0, Math.PI * 2);
    ctx.fillStyle = '#1e2333';
    ctx.fill();

    // Legend
    const lx = W * 0.62;
    labels.forEach((label, i) => {
      const ly = 30 + i * 36;
      ctx.fillStyle = colors[i];
      ctx.beginPath(); ctx.roundRect(lx, ly, 10, 10, 2); ctx.fill();
      ctx.fillStyle = '#e8ecf3';
      ctx.font = '11px Inter'; ctx.textAlign = 'left';
      ctx.fillText(label, lx + 14, ly + 9);
      ctx.fillStyle = 'rgba(138,147,168,.8)';
      ctx.font = '10px Inter';
      ctx.fillText(total > 0 ? `${((data[i]/total)*100).toFixed(1)}%` : '0%', lx + 14, ly + 22);
    });
  }
};

/* ──────────────────────────────────────────────
   14. MÓDULO: REPORTES
────────────────────────────────────────────── */
const reportes = {
  result: (html) => { document.getElementById('reporteResult').innerHTML = html; },

  table(headers, rows, emptyMsg = 'Sin datos') {
    if (!rows.length) return `<div style="text-align:center;padding:40px;color:var(--text-muted)">${emptyMsg}</div>`;
    return `<div class="table-wrapper"><table class="data-table">
      <thead><tr>${headers.map(h => `<th>${h}</th>`).join('')}</tr></thead>
      <tbody>${rows.map(r => `<tr>${r.map(c => `<td>${c}</td>`).join('')}</tr>`).join('')}</tbody>
    </table></div>`;
  },

  ventasPorFecha() {
    const desde = document.getElementById('repFechaDesde').value;
    const hasta = document.getElementById('repFechaHasta').value;
    let ventas  = Store.get(Store.VENTAS).sort((a,b) => b.fecha.localeCompare(a.fecha));
    if (desde) ventas = ventas.filter(v => v.fecha >= desde);
    if (hasta) ventas = ventas.filter(v => v.fecha <= hasta + 'T23:59:59');
    const clientes = Store.get(Store.CLIENTES);
    const rows = ventas.map(v => {
      const cli = v.clienteId === 'contado' ? 'Contado' : (clientes.find(c => c.id === v.clienteId)?.nombre || '—');
      return [Utils.fmtDate(v.fecha), Utils.ventaNum(v.id), cli, Utils.tipoLabel(v.tipo),
        `<span style="font-family:var(--font-mono)">${Utils.fmt(v.total)}</span>`,
        `<span class="badge ${v.estado === 'pagado' ? 'badge-green' : 'badge-amber'}">${v.estado}</span>`];
    });
    const total = ventas.reduce((s,v) => s+v.total, 0);
    this.result(`<h3 style="margin-bottom:16px;font-size:15px">Ventas por Fecha — ${ventas.length} registros — Total: ${Utils.fmt(total)}</h3>` +
      this.table(['Fecha','N°','Cliente','Tipo','Total','Estado'], rows));
  },

  ventasPorCliente() {
    const cliId = document.getElementById('repClienteSel').value;
    const ventas = Store.get(Store.VENTAS).filter(v => !cliId || v.clienteId === cliId);
    const clientes = Store.get(Store.CLIENTES);
    const rows = ventas.map(v => {
      const cli = v.clienteId === 'contado' ? 'Contado' : (clientes.find(c => c.id === v.clienteId)?.nombre || '—');
      return [cli, Utils.fmtDate(v.fecha), Utils.ventaNum(v.id),
        `<span style="font-family:var(--font-mono)">${Utils.fmt(v.total)}</span>`,
        `<span class="badge ${v.estado === 'pagado' ? 'badge-green' : 'badge-amber'}">${v.estado}</span>`];
    });
    this.result(`<h3 style="margin-bottom:16px;font-size:15px">Ventas por Cliente — ${ventas.length} registros</h3>` +
      this.table(['Cliente','Fecha','N°','Total','Estado'], rows));
  },

  productosMasVendidos() {
    const det   = Store.get(Store.DET_VENTAS);
    const prods = Store.get(Store.PRODUCTOS);
    const count = {};
    det.forEach(d => { count[d.productoId] = (count[d.productoId] || { qty: 0, monto: 0 }); count[d.productoId].qty += d.cantidad; count[d.productoId].monto += d.subtotal; });
    const rows = Object.entries(count).sort((a,b) => b[1].qty - a[1].qty).map(([id, v], i) => {
      const p = prods.find(x => x.id === id);
      return [`${i+1}`, p?.nombre || id, p?.categoria || '—',
        `<span style="font-family:var(--font-mono)">${v.qty}</span>`,
        `<span style="font-family:var(--font-mono)">${Utils.fmt(v.monto)}</span>`];
    });
    this.result(`<h3 style="margin-bottom:16px;font-size:15px">Productos más Vendidos</h3>` +
      this.table(['#','Producto','Categoría','Cantidad','Total'], rows));
  },

  ventasPorCategoria() {
    const det   = Store.get(Store.DET_VENTAS);
    const prods = Store.get(Store.PRODUCTOS);
    const cats  = {};
    det.forEach(d => {
      const p = prods.find(x => x.id === d.productoId);
      const cat = p?.categoria || 'Otros';
      if (!cats[cat]) cats[cat] = { qty: 0, monto: 0 };
      cats[cat].qty += d.cantidad; cats[cat].monto += d.subtotal;
    });
    const rows = Object.entries(cats).sort((a,b) => b[1].monto - a[1].monto).map(([cat, v]) => [
      cat, v.qty, `<span style="font-family:var(--font-mono)">${Utils.fmt(v.monto)}</span>`
    ]);
    this.result(`<h3 style="margin-bottom:16px;font-size:15px">Ventas por Categoría</h3>` +
      this.table(['Categoría','Unidades','Total'], rows));
  },

  ventasPorMetodo() {
    const ventas = Store.get(Store.VENTAS).filter(v => v.estado === 'pagado');
    const pagos  = Store.get(Store.PAGOS);
    const metodos = { efectivo: 0, yape: 0, plin: 0, tarjeta: 0 };
    ventas.forEach(v => { if (metodos[v.metodoPago] !== undefined) metodos[v.metodoPago] += v.total; });
    pagos.forEach(p  => { if (metodos[p.metodo]     !== undefined) metodos[p.metodo]     += p.monto; });
    const rows = Object.entries(metodos).map(([m, v]) => [Utils.metodoPagoLabel(m), `<span style="font-family:var(--font-mono)">${Utils.fmt(v)}</span>`]);
    this.result(`<h3 style="margin-bottom:16px;font-size:15px">Ventas por Método de Pago</h3>` +
      this.table(['Método','Total'], rows));
  },

  cuentasPorCobrar() {
    const clientes = Store.get(Store.CLIENTES);
    const rows = clientes.map(c => {
      const deuda = Clientes.deudaCliente(c.id);
      const ventas = Store.get(Store.VENTAS).filter(v => v.clienteId === c.id && v.estado === 'pendiente');
      const ultimo = ventas.length ? ventas.sort((a,b) => b.fecha.localeCompare(a.fecha))[0].fecha : null;
      return [c.nombre, c.telefono || '—', `<span style="font-family:var(--font-mono);color:var(--amber)">${Utils.fmt(deuda)}</span>`, Utils.fmtDate(ultimo)];
    }).filter((_,i) => {
      const c = clientes[i];
      return Clientes.deudaCliente(c.id) > 0;
    });
    const totalDeuda = clientes.reduce((s,c) => s + Clientes.deudaCliente(c.id), 0);
    this.result(`<h3 style="margin-bottom:16px;font-size:15px">Cuentas por Cobrar — Total: ${Utils.fmt(totalDeuda)}</h3>` +
      this.table(['Cliente','Teléfono','Deuda','Último Consumo'], rows));
  },

  init() {
    // Populate cliente select
    const sel = document.getElementById('repClienteSel');
    const clientes = Store.get(Store.CLIENTES);
    sel.innerHTML = '<option value="">Todos</option>' + clientes.map(c => `<option value="${c.id}">${c.nombre}</option>`).join('');
  }
};

const Reportes = reportes;

/* ──────────────────────────────────────────────
   15. BOOTSTRAP
────────────────────────────────────────────── */
document.addEventListener('DOMContentLoaded', () => {
  seedData();
  Modal.init();
  Nav.init();

  // Inicializar módulos
  Productos.initFilters();
  Clientes.initFilters();
  Ventas.initFilters();
  Caja.init();
  Cuentas.init();

  // Render inicial
  Dashboard.render();
  Nav.go('dashboard');

  // Resize charts on window resize
  let resizeTimer;
  window.addEventListener('resize', () => {
    clearTimeout(resizeTimer);
    resizeTimer = setTimeout(() => { if (Nav.current === 'dashboard') Dashboard.render(); }, 300);
  });
});
