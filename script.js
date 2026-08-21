<!-- ===== JAVASCRIPT COMPLETO ===== -->
    <script>
    // ---- GLOBALS ----
    const GLOBAL = {
        products: [],
        suppliers: [],
        purchases: [],
        sales: [],
        audit: [],
        promotions: [],
        currentPage: 'dashboard',
        user: { email: 'usuario@ejemplo.com', name: 'Usuario' },
        cart: [],
    };

    // ---- DOM refs ----
    const $ = (id) => document.getElementById(id);
    const $$ = (sel) => document.querySelectorAll(sel);

    // ---- TOAST ----
    function showToast(message, type = 'success') {
        const container = $('toastContainer');
        const icons = { success: 'fa-check-circle', error: 'fa-exclamation-circle', warning: 'fa-exclamation-triangle' };
        const toast = document.createElement('div');
        toast.className = `toast ${type}`;
        toast.innerHTML = `
            <span class="toast-icon"><i class="fas ${icons[type] || icons.success}"></i></span>
            <span>${message}</span>
            <span class="toast-close"><i class="fas fa-times"></i></span>
        `;
        toast.querySelector('.toast-close').addEventListener('click', () => {
            toast.classList.add('hide');
            setTimeout(() => toast.remove(), 300);
        });
        container.appendChild(toast);
        setTimeout(() => {
            if (toast.parentNode) {
                toast.classList.add('hide');
                setTimeout(() => toast.remove(), 300);
            }
        }, 5000);
    }

    // ---- MODAL ----
    let modalResolve = null;

    function openModal(title, bodyHTML, footerHTML = null) {
        return new Promise((resolve) => {
            $('modalTitle').textContent = title;
            $('modalBody').innerHTML = bodyHTML;
            if (footerHTML) {
                $('modalFooter').innerHTML = footerHTML;
            } else {
                $('modalFooter').innerHTML = `
                    <button class="btn btn-ghost" id="modalCancel">Cancelar</button>
                    <button class="btn btn-primary" id="modalSave">Guardar</button>
                `;
            }
            $('modalOverlay').classList.add('open');
            modalResolve = resolve;
            const closeModal = (result) => {
                $('modalOverlay').classList.remove('open');
                if (modalResolve) { modalResolve(result); modalResolve = null; }
            };
            $('modalClose').onclick = () => closeModal(null);
            $('modalCancel')?.addEventListener('click', () => closeModal(null));
            const saveBtn = $('modalSave');
            if (saveBtn) {
                saveBtn.onclick = () => {
                    const form = $('modalBody').querySelector('form');
                    if (form) {
                        const data = new FormData(form);
                        const obj = {};
                        for (let [key, val] of data.entries()) obj[key] = val;
                        closeModal(obj);
                    } else {
                        closeModal({});
                    }
                };
            }
            $('modalOverlay').onclick = (e) => {
                if (e.target === $('modalOverlay')) closeModal(null);
            };
        });
    }

    // ---- API ----
    function callServer(func, params = {}) {
        return new Promise((resolve, reject) => {
            if (typeof google === 'undefined' || !google.script) {
                console.warn('google.script.run no disponible, usando mock');
                resolve(mockServerCall(func, params));
                return;
            }
            google.script.run
                .withSuccessHandler(resolve)
                .withFailureHandler(reject)
                [func](params);
        });
    }

    function mockServerCall(func, params) {
        switch (func) {
            case 'getAllData':
                return {
                    products: [
                        { id: 'p1', code: 'PROD-001', name: 'Laptop HP', category: 'Electrónica', price: 850, stock: 12, minStock: 3 },
                        { id: 'p2', code: 'PROD-002', name: 'Mouse Inalámbrico', category: 'Accesorios', price: 25, stock: 45, minStock: 10 },
                    ],
                    suppliers: [
                        { id: 's1', name: 'TechSupply S.A.', contact: 'Carlos Pérez', phone: '555-1234', email: 'carlos@techsupply.com' },
                    ],
                    purchases: [],
                    sales: [],
                    audit: [],
                    promotions: []
                };
            case 'getUserInfo':
                return { email: 'usuario@dominio.com', name: 'Usuario' };
            default:
                return {};
        }
    }

    // ---- LOAD DATA ----
    async function loadAllData() {
        try {
            const data = await callServer('getAllData');
            GLOBAL.products = data.products || [];
            GLOBAL.suppliers = data.suppliers || [];
            GLOBAL.purchases = data.purchases || [];
            GLOBAL.sales = data.sales || [];
            GLOBAL.audit = data.audit || [];
            GLOBAL.promotions = data.promotions || [];
            renderAll();
            return true;
        } catch (e) {
            console.error('Error loading data:', e);
            showToast('Error al cargar datos: ' + e.message, 'error');
            return false;
        }
    }

    // ---- RENDER ALL ----
    function renderAll() {
        renderDashboard();
        renderProducts();
        renderSuppliers();
        renderPurchases();
        renderSalesHistory();
        renderStatistics();
        renderAudit();
        renderPromotions();
        updateBadges();
        renderPOSProducts();
        renderCart();
        updateCartUI();
    }

    function updateBadges() {
        $('purchaseBadge').textContent = GLOBAL.purchases.length;
        $('saleBadge').textContent = GLOBAL.sales.length;
    }

    // ---- DASHBOARD (resumido para ahorrar espacio) ----
    function renderDashboard() {
        const totalProducts = GLOBAL.products.length;
        const totalRevenue = GLOBAL.sales.reduce((sum, s) => sum + (s.totalPrice || 0), 0);
        const totalExpenses = GLOBAL.purchases.reduce((sum, p) => sum + (p.totalPrice || 0), 0);
        const profit = totalRevenue - totalExpenses;

        $('statProducts').textContent = totalProducts;
        $('statRevenue').textContent = '$' + totalRevenue.toFixed(2);
        $('statExpenses').textContent = '$' + totalExpenses.toFixed(2);
        $('statProfit').textContent = '$' + profit.toFixed(2);

        const profitChange = totalRevenue > 0 ? ((profit / totalRevenue) * 100) : 0;
        const changeEl = $('statProfitChange');
        if (profit >= 0) {
            changeEl.className = 'stat-change positive';
            changeEl.innerHTML = `<i class="fas fa-arrow-up"></i> ${profitChange.toFixed(1)}%`;
        } else {
            changeEl.className = 'stat-change negative';
            changeEl.innerHTML = `<i class="fas fa-arrow-down"></i> ${Math.abs(profitChange).toFixed(1)}%`;
        }

        // Los gráficos se cargan con Google Charts (similar a tu código actual)
    }

    // ---- RENDER: PRODUCTS ----
    function renderProducts() {
        const tbody = $('productsTableBody');
        const search = ($('productSearch')?.value || '').toLowerCase();
        const filtered = GLOBAL.products.filter(p =>
            (p.name || '').toLowerCase().includes(search) ||
            (p.code || '').toLowerCase().includes(search) ||
            (p.category || '').toLowerCase().includes(search)
        );
        if (filtered.length === 0) {
            tbody.innerHTML = `<tr><td colspan="7" class="text-center text-muted" style="padding:2rem;">${search ? 'No se encontraron productos' : 'No hay productos'}</td></tr>`;
            return;
        }
        tbody.innerHTML = filtered.map(p => `
            <tr>
                <td><span class="pill blue">${p.code || 'N/A'}</span></td>
                <td><strong>${p.name || 'Sin nombre'}</strong></td>
                <td>${p.category || '—'}</td>
                <td>$${(p.price || 0).toFixed(2)}</td>
                <td>${p.stock || 0}</td>
                <td>${(p.stock || 0) <= (p.minStock || 0) ? '<span class="status-badge danger">Bajo stock</span>' : '<span class="status-badge success">Disponible</span>'}</td>
                <td style="text-align:center;">
                    <div class="table-actions" style="justify-content:center;">
                        <button class="btn-icon edit" data-id="${p.id}" title="Editar"><i class="fas fa-edit"></i></button>
                        <button class="btn-icon delete" data-id="${p.id}" title="Eliminar"><i class="fas fa-trash-alt"></i></button>
                    </div>
                </td>
            </tr>
        `).join('');
        tbody.querySelectorAll('.edit').forEach(btn => btn.onclick = () => editProduct(btn.dataset.id));
        tbody.querySelectorAll('.delete').forEach(btn => btn.onclick = () => deleteProduct(btn.dataset.id));
    }

    // ---- RENDER: SUPPLIERS ----
    function renderSuppliers() {
        const tbody = $('suppliersTableBody');
        if (GLOBAL.suppliers.length === 0) {
            tbody.innerHTML = `<tr><td colspan="6" class="text-center text-muted" style="padding:2rem;">No hay proveedores</td></tr>`;
            return;
        }
        tbody.innerHTML = GLOBAL.suppliers.map(s => `
            <tr>
                <td><span class="pill info">${s.id || 'N/A'}</span></td>
                <td><strong>${s.name || 'Sin nombre'}</strong></td>
                <td>${s.contact || '—'}</td>
                <td>${s.phone || '—'}</td>
                <td>${s.email || '—'}</td>
                <td style="text-align:center;">
                    <div class="table-actions" style="justify-content:center;">
                        <button class="btn-icon edit" data-id="${s.id}" title="Editar"><i class="fas fa-edit"></i></button>
                        <button class="btn-icon delete" data-id="${s.id}" title="Eliminar"><i class="fas fa-trash-alt"></i></button>
                    </div>
                </td>
            </tr>
        `).join('');
        tbody.querySelectorAll('.edit').forEach(btn => btn.onclick = () => editSupplier(btn.dataset.id));
        tbody.querySelectorAll('.delete').forEach(btn => btn.onclick = () => deleteSupplier(btn.dataset.id));
    }

    // ---- RENDER: PURCHASES ----
    function renderPurchases() {
        const tbody = $('purchasesTableBody');
        if (GLOBAL.purchases.length === 0) {
            tbody.innerHTML = `<tr><td colspan="9" class="text-center text-muted" style="padding:2rem;">No hay compras</td></tr>`;
            return;
        }
        tbody.innerHTML = GLOBAL.purchases.map(p => `
            <tr>
                <td><span class="pill info">${p.id || 'N/A'}</span></td>
                <td>${p.productName || p.productCode || '—'}</td>
                <td>${p.quantity || 0}</td>
                <td>$${(p.unitPrice || 0).toFixed(2)}</td>
                <td><strong>$${(p.totalPrice || 0).toFixed(2)}</strong></td>
                <td>${p.supplier || '—'}</td>
                <td>${p.purchaseDate || '—'}</td>
                <td>${p.deliveryDate || '—'}</td>
                <td style="text-align:center;">
                    <div class="table-actions" style="justify-content:center;">
                        <button class="btn-icon delete" data-id="${p.id}" title="Eliminar"><i class="fas fa-trash-alt"></i></button>
                    </div>
                </td>
            </tr>
        `).join('');
        tbody.querySelectorAll('.delete').forEach(btn => btn.onclick = () => deletePurchase(btn.dataset.id));
    }

    // ---- RENDER: SALES HISTORY ----
    function renderSalesHistory() {
        const tbody = $('salesTableBody');
        if (GLOBAL.sales.length === 0) {
            tbody.innerHTML = `<tr><td colspan="9" class="text-center text-muted" style="padding:2rem;">No hay ventas registradas</td></tr>`;
            return;
        }
        tbody.innerHTML = GLOBAL.sales.slice().reverse().map(s => {
            const method = s.paymentMethod || 'N/A';
            const isCash = method === 'Efectivo';
            return `
                <tr>
                    <td><span class="pill info">${s.id || 'N/A'}</span></td>
                    <td>${s.productName || s.productCode || '—'}</td>
                    <td>${s.quantity || 0}</td>
                    <td>$${(s.unitPrice || 0).toFixed(2)}</td>
                    <td><strong>$${(s.totalPrice || 0).toFixed(2)}</strong></td>
                    <td><span class="pill ${isCash ? 'yellow' : 'blue'}">${method}</span></td>
                    <td>${s.saleDate || '—'}</td>
                    <td>${s.customer || '—'}</td>
                    <td style="text-align:center;">
                        <div class="table-actions" style="justify-content:center;">
                            <button class="btn-icon delete" data-id="${s.id}" title="Eliminar"><i class="fas fa-trash-alt"></i></button>
                        </div>
                    </td>
                </tr>
            `;
        }).join('');
        tbody.querySelectorAll('.delete').forEach(btn => btn.onclick = () => deleteSale(btn.dataset.id));
    }

    // ---- RENDER: PROMOTIONS ----
    function renderPromotions() {
        const tbody = $('promotionsTableBody');
        if (GLOBAL.promotions.length === 0) {
            tbody.innerHTML = `<tr><td colspan="5" class="text-center text-muted" style="padding:2rem;">No hay promociones</td></tr>`;
            return;
        }
        tbody.innerHTML = GLOBAL.promotions.map(p => `
            <tr>
                <td><strong>${p.name || 'Sin nombre'}</strong></td>
                <td>${(p.productCodes || []).join(', ') || '—'}</td>
                <td>$${(p.comboPrice || 0).toFixed(2)}</td>
                <td><span class="status-badge ${p.active ? 'success' : 'danger'}">${p.active ? 'Activa' : 'Inactiva'}</span></td>
                <td style="text-align:center;">
                    <div class="table-actions" style="justify-content:center;">
                        <button class="btn-icon edit" data-id="${p.id}" title="Editar"><i class="fas fa-edit"></i></button>
                        <button class="btn-icon delete" data-id="${p.id}" title="Eliminar"><i class="fas fa-trash-alt"></i></button>
                    </div>
                </td>
            </tr>
        `).join('');
        tbody.querySelectorAll('.edit').forEach(btn => btn.onclick = () => editPromotion(btn.dataset.id));
        tbody.querySelectorAll('.delete').forEach(btn => btn.onclick = () => deletePromotion(btn.dataset.id));
    }

    // ---- RENDER: STATISTICS (resumido) ----
    function renderStatistics() {
        // Similar al código anterior
    }

    // ---- RENDER: AUDIT ----
    function renderAudit() {
        const tbody = $('auditTableBody');
        if (GLOBAL.audit.length === 0) {
            tbody.innerHTML = `<tr><td colspan="6" class="text-center text-muted" style="padding:2rem;">No hay registros</td></tr>`;
            return;
        }
        tbody.innerHTML = GLOBAL.audit.slice().reverse().slice(0, 50).map(a => `
            <tr>
                <td>${a.id || '—'}</td>
                <td><span class="pill ${a.action === 'CREATE' ? 'green' : a.action === 'UPDATE' ? 'blue' : 'red'}">${a.action || '—'}</span></td>
                <td>${a.entity || '—'}</td>
                <td>${a.detail || '—'}</td>
                <td>${a.user || '—'}</td>
                <td style="font-size:0.8rem; color:var(--gray-500);">${a.timestamp || '—'}</td>
            </tr>
        `).join('');
    }

    // ============================================================
    // ===== POS (PUNTO DE VENTA) =====
    // ============================================================

    function renderPOSProducts() {
        const grid = $('posProductGrid');
        const search = ($('posSearch')?.value || '').toLowerCase();
        const filtered = GLOBAL.products.filter(p =>
            (p.name || '').toLowerCase().includes(search) ||
            (p.code || '').toLowerCase().includes(search)
        );
        if (filtered.length === 0) {
            grid.innerHTML = `<div class="empty-state" style="grid-column:1/-1; padding:1rem;"><i class="fas fa-search"></i><p>No se encontraron productos</p></div>`;
            return;
        }
        grid.innerHTML = filtered.map(p => {
            const stock = p.stock || 0;
            const low = stock <= (p.minStock || 0);
            return `
                <div class="product-card" data-code="${p.code}" data-name="${p.name}" data-price="${p.price}" data-stock="${stock}">
                    <div class="prod-name">${p.name}</div>
                    <div class="prod-price">$${(p.price || 0).toFixed(2)}</div>
                    <div class="prod-stock ${low ? 'low' : ''}">${stock} uds</div>
                    <div class="prod-code">${p.code || ''}</div>
                    <button class="add-btn" data-code="${p.code}"><i class="fas fa-plus"></i> Agregar</button>
                </div>
            `;
        }).join('');

        grid.querySelectorAll('.add-btn').forEach(btn => {
            btn.addEventListener('click', (e) => {
                e.stopPropagation();
                const card = btn.closest('.product-card');
                const code = card.dataset.code;
                const name = card.dataset.name;
                const price = parseFloat(card.dataset.price) || 0;
                const stock = parseInt(card.dataset.stock) || 0;
                addToCart(code, name, price, stock);
            });
        });
        grid.querySelectorAll('.product-card').forEach(card => {
            card.addEventListener('click', () => {
                const code = card.dataset.code;
                const name = card.dataset.name;
                const price = parseFloat(card.dataset.price) || 0;
                const stock = parseInt(card.dataset.stock) || 0;
                addToCart(code, name, price, stock);
            });
        });
    }

    // ---- CART ----
    function addToCart(code, name, price, stock) {
        const existing = GLOBAL.cart.find(item => item.productCode === code);
        const currentQty = existing ? existing.quantity : 0;
        if (currentQty >= stock) {
            showToast('Stock insuficiente', 'error');
            return;
        }
        if (existing) {
            existing.quantity += 1;
        } else {
            GLOBAL.cart.push({ productCode: code, name: name, unitPrice: price, quantity: 1 });
        }
        renderCart();
        updateCartUI();
    }

    function removeFromCart(code) {
        const idx = GLOBAL.cart.findIndex(item => item.productCode === code);
        if (idx !== -1) {
            if (GLOBAL.cart[idx].quantity > 1) {
                GLOBAL.cart[idx].quantity -= 1;
            } else {
                GLOBAL.cart.splice(idx, 1);
            }
        }
        renderCart();
        updateCartUI();
    }

    function clearCart() {
        GLOBAL.cart = [];
        renderCart();
        updateCartUI();
    }

    function renderCart() {
        const container = $('cartItems');
        if (GLOBAL.cart.length === 0) {
            container.innerHTML = `<div class="empty-state" style="padding:1rem;"><i class="fas fa-cart-plus"></i><p style="font-size:0.8rem;">Agrega productos</p></div>`;
            return;
        }
        container.innerHTML = GLOBAL.cart.map(item => `
            <div class="cart-item">
                <span class="item-name">${item.name}</span>
                <div class="item-qty">
                    <button class="qty-minus" data-code="${item.productCode}"><i class="fas fa-minus"></i></button>
                    <span>${item.quantity}</span>
                    <button class="qty-plus" data-code="${item.productCode}"><i class="fas fa-plus"></i></button>
                </div>
                <span class="item-price">$${(item.unitPrice * item.quantity).toFixed(2)}</span>
            </div>
        `).join('');

        container.querySelectorAll('.qty-minus').forEach(btn => {
            btn.onclick = () => removeFromCart(btn.dataset.code);
        });
        container.querySelectorAll('.qty-plus').forEach(btn => {
            const code = btn.dataset.code;
            const product = GLOBAL.products.find(p => p.code === code);
            if (product) {
                btn.onclick = () => {
                    const item = GLOBAL.cart.find(i => i.productCode === code);
                    if (item && item.quantity < (product.stock || 0)) {
                        item.quantity += 1;
                        renderCart();
                        updateCartUI();
                    } else {
                        showToast('Stock insuficiente', 'error');
                    }
                };
            }
        });
    }

    function updateCartUI() {
        let total = 0;
        const cartCodes = GLOBAL.cart.map(item => item.productCode);
        let appliedPromo = null;
        
        for (const promo of GLOBAL.promotions) {
            if (!promo.active) continue;
            const promoCodes = promo.productCodes || [];
            const allPresent = promoCodes.every(code => cartCodes.includes(code));
            if (allPresent) {
                let individualSum = 0;
                promoCodes.forEach(code => {
                    const item = GLOBAL.cart.find(i => i.productCode === code);
                    if (item) individualSum += item.unitPrice * item.quantity;
                });
                if (promo.comboPrice < individualSum) {
                    appliedPromo = promo;
                    let minQty = Infinity;
                    promoCodes.forEach(code => {
                        const item = GLOBAL.cart.find(i => i.productCode === code);
                        if (item) minQty = Math.min(minQty, item.quantity);
                    });
                    if (minQty > 0 && minQty !== Infinity) {
                        let individualSetSum = 0;
                        promoCodes.forEach(code => {
                            const item = GLOBAL.cart.find(i => i.productCode === code);
                            if (item) individualSetSum += item.unitPrice * minQty;
                        });
                        total = GLOBAL.cart.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
                        total = total - individualSetSum + (promo.comboPrice * minQty);
                        $('promotionInfo').innerHTML = `<i class="fas fa-tags"></i> Promoción aplicada: ${promo.name} (${minQty} conjunto${minQty>1?'s':''}) - Ahorro $${(individualSetSum - promo.comboPrice*minQty).toFixed(2)}`;
                    }
                    break;
                }
            }
        }
        if (!appliedPromo) {
            total = GLOBAL.cart.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
            $('promotionInfo').innerHTML = '';
        }

        $('cartTotal').textContent = '$' + total.toFixed(2);

        const method = $('paymentMethod').value;
        const cashRow = $('cashRow');
        const changeDisplay = $('changeDisplay');
        if (method === 'Efectivo') {
            cashRow.style.display = 'flex';
            const received = parseFloat($('cashReceived').value) || 0;
            if (received > 0) {
                const change = received - total;
                changeDisplay.style.display = 'flex';
                const changeAmount = $('changeAmount');
                changeAmount.textContent = '$' + change.toFixed(2);
                changeAmount.className = 'amount' + (change < 0 ? ' negative' : '');
                const completeBtn = $('completeSaleBtn');
                if (change < 0) {
                    completeBtn.disabled = true;
                    changeDisplay.querySelector('span:first-child').textContent = 'Faltante';
                } else {
                    completeBtn.disabled = false;
                    changeDisplay.querySelector('span:first-child').textContent = 'Vuelto';
                }
            } else {
                changeDisplay.style.display = 'none';
                $('completeSaleBtn').disabled = true;
            }
        } else {
            cashRow.style.display = 'none';
            changeDisplay.style.display = 'none';
            $('completeSaleBtn').disabled = (GLOBAL.cart.length === 0);
        }
        if (GLOBAL.cart.length === 0) $('completeSaleBtn').disabled = true;
    }

    // ---- Complete Sale ----
    function completeSale() {
        if (GLOBAL.cart.length === 0) {
            showToast('El carrito está vacío', 'error');
            return;
        }
        const method = $('paymentMethod').value;
        let cashReceived = 0;
        let change = 0;
        if (method === 'Efectivo') {
            cashReceived = parseFloat($('cashReceived').value) || 0;
            const total = parseFloat($('cartTotal').textContent.replace('$', '')) || 0;
            change = cashReceived - total;
            if (change < 0) {
                showToast('El monto recibido es insuficiente', 'error');
                return;
            }
        }

        const saleDate = new Date().toISOString().slice(0, 10);
        const customer = prompt('Cliente (opcional):') || 'Cliente genérico';

        const salesToAdd = [];
        let originalTotal = GLOBAL.cart.reduce((sum, item) => sum + item.unitPrice * item.quantity, 0);
        let finalTotal = parseFloat($('cartTotal').textContent.replace('$', ''));
        let discountFactor = (originalTotal > 0 && finalTotal < originalTotal) ? finalTotal / originalTotal : 1;

        GLOBAL.cart.forEach(item => {
            const product = GLOBAL.products.find(p => p.code === item.productCode);
            if (!product) {
                showToast(`Producto ${item.productCode} no encontrado`, 'error');
                return;
            }
            if ((product.stock || 0) < item.quantity) {
                showToast(`Stock insuficiente para ${product.name}`, 'error');
                return;
            }
            const sale = {
                id: 'sa' + Date.now() + Math.random().toString(36).substr(2, 4),
                productCode: item.productCode,
                productName: item.name,
                quantity: item.quantity,
                unitPrice: item.unitPrice,
                totalPrice: item.unitPrice * item.quantity * discountFactor,
                paymentMethod: method,
                customer: customer,
                saleDate: saleDate,
            };
            salesToAdd.push(sale);
        });

        for (const sale of salesToAdd) {
            const product = GLOBAL.products.find(p => p.code === sale.productCode);
            if (product) {
                product.stock = Math.max(0, (product.stock || 0) - sale.quantity);
            }
            GLOBAL.sales.push(sale);
            GLOBAL.audit.push({
                id: 'a' + Date.now() + Math.random().toString(36).substr(2, 4),
                action: 'CREATE',
                entity: 'Venta',
                detail: `${sale.productName} x${sale.quantity} - $${sale.totalPrice.toFixed(2)} (${sale.paymentMethod})`,
                user: GLOBAL.user.email,
                timestamp: new Date().toLocaleString()
            });
            // ✅ GUARDAR VENTA EN EXCEL
            google.script.run.saveSale(sale);
        }

        clearCart();
        renderAll();
        showToast(`Venta completada. Total: $${finalTotal.toFixed(2)}`, 'success');
        document.querySelector('.sub-tab[data-sub="history"]').click();
    }

    // ============================================================
    // ===== CRUD OPERATIONS CON EXCEL =====
    // ============================================================

    // ---- PRODUCTS ----
    async function addProduct() {
        const result = await openModal('Nuevo Producto', `
            <form id="productForm">
                <div class="form-row">
                    <div class="form-group"><label>Código</label><input type="text" class="form-control" name="code" required /></div>
                    <div class="form-group"><label>Nombre</label><input type="text" class="form-control" name="name" required /></div>
                </div>
                <div class="form-row">
                    <div class="form-group"><label>Categoría</label><input type="text" class="form-control" name="category" /></div>
                    <div class="form-group"><label>Precio ($)</label><input type="number" class="form-control" name="price" step="0.01" required /></div>
                </div>
                <div class="form-row">
                    <div class="form-group"><label>Stock</label><input type="number" class="form-control" name="stock" required /></div>
                    <div class="form-group"><label>Stock Mínimo</label><input type="number" class="form-control" name="minStock" /></div>
                </div>
            </form>
        `);
        if (result && result.name && result.code) {
            const newProduct = {
                id: 'p' + Date.now(),
                code: result.code,
                name: result.name,
                category: result.category || '',
                price: parseFloat(result.price) || 0,
                stock: parseInt(result.stock) || 0,
                minStock: parseInt(result.minStock) || 0,
            };
            GLOBAL.products.push(newProduct);
            GLOBAL.audit.push({
                id: 'a' + Date.now(),
                action: 'CREATE',
                entity: 'Producto',
                detail: `${newProduct.name} (${newProduct.code})`,
                user: GLOBAL.user.email,
                timestamp: new Date().toLocaleString()
            });
            
            // ✅ GUARDAR EN EXCEL
            google.script.run
                .withSuccessHandler(() => console.log('✅ Producto guardado en Excel'))
                .withFailureHandler((error) => showToast('Error al guardar: ' + error.message, 'error'))
                .saveProduct(newProduct);
            
            renderAll();
            showToast(`Producto "${newProduct.name}" creado ✅`);
        }
    }

    async function editProduct(id) {
        const product = GLOBAL.products.find(p => p.id === id);
        if (!product) { showToast('Producto no encontrado', 'error'); return; }
        const result = await openModal('Editar Producto', `
            <form id="productForm">
                <div class="form-row">
                    <div class="form-group"><label>Código</label><input type="text" class="form-control" name="code" value="${product.code || ''}" required /></div>
                    <div class="form-group"><label>Nombre</label><input type="text" class="form-control" name="name" value="${product.name || ''}" required /></div>
                </div>
                <div class="form-row">
                    <div class="form-group"><label>Categoría</label><input type="text" class="form-control" name="category" value="${product.category || ''}" /></div>
                    <div class="form-group"><label>Precio ($)</label><input type="number" class="form-control" name="price" step="0.01" value="${product.price || 0}" required /></div>
                </div>
                <div class="form-row">
                    <div class="form-group"><label>Stock</label><input type="number" class="form-control" name="stock" value="${product.stock || 0}" required /></div>
                    <div class="form-group"><label>Stock Mínimo</label><input type="number" class="form-control" name="minStock" value="${product.minStock || 0}" /></div>
                </div>
            </form>
        `);
        if (result) {
            const idx = GLOBAL.products.findIndex(p => p.id === id);
            if (idx !== -1) {
                const updatedProduct = {
                    ...GLOBAL.products[idx],
                    code: result.code,
                    name: result.name,
                    category: result.category || '',
                    price: parseFloat(result.price) || 0,
                    stock: parseInt(result.stock) || 0,
                    minStock: parseInt(result.minStock) || 0,
                };
                GLOBAL.products[idx] = updatedProduct;
                GLOBAL.audit.push({
                    id: 'a' + Date.now(),
                    action: 'UPDATE',
                    entity: 'Producto',
                    detail: `${result.name} (${result.code})`,
                    user: GLOBAL.user.email,
                    timestamp: new Date().toLocaleString()
                });
                
                // ✅ ACTUALIZAR EN EXCEL
                google.script.run
                    .withSuccessHandler(() => console.log('✅ Producto actualizado en Excel'))
                    .withFailureHandler((error) => showToast('Error al actualizar: ' + error.message, 'error'))
                    .updateProduct(updatedProduct);
                
                renderAll();
                showToast(`Producto "${result.name}" actualizado ✅`);
            }
        }
    }

    async function deleteProduct(id) {
        const product = GLOBAL.products.find(p => p.id === id);
        if (!product) return;
        if (!confirm(`¿Eliminar "${product.name}"?`)) return;
        
        // ✅ ELIMINAR EN EXCEL
        google.script.run
            .withSuccessHandler(() => {
                GLOBAL.products = GLOBAL.products.filter(p => p.id !== id);
                GLOBAL.audit.push({
                    id: 'a' + Date.now(),
                    action: 'DELETE',
                    entity: 'Producto',
                    detail: `${product.name} (${product.code})`,
                    user: GLOBAL.user.email,
                    timestamp: new Date().toLocaleString()
                });
                renderAll();
                showToast(`Producto "${product.name}" eliminado ✅`);
            })
            .withFailureHandler((error) => {
                showToast('Error al eliminar: ' + error.message, 'error');
            })
            .deleteProduct(id);
    }

    // ---- SUPPLIERS ----
    async function addSupplier() {
        const result = await openModal('Nuevo Proveedor', `
            <form id="supplierForm">
                <div class="form-group"><label>Nombre</label><input type="text" class="form-control" name="name" required /></div>
                <div class="form-row">
                    <div class="form-group"><label>Contacto</label><input type="text" class="form-control" name="contact" /></div>
                    <div class="form-group"><label>Teléfono</label><input type="text" class="form-control" name="phone" /></div>
                </div>
                <div class="form-group"><label>Email</label><input type="email" class="form-control" name="email" /></div>
            </form>
        `);
        if (result && result.name) {
            const newSupplier = {
                id: 's' + Date.now(),
                name: result.name,
                contact: result.contact || '',
                phone: result.phone || '',
                email: result.email || ''
            };
            GLOBAL.suppliers.push(newSupplier);
            GLOBAL.audit.push({
                id: 'a' + Date.now(),
                action: 'CREATE',
                entity: 'Proveedor',
                detail: newSupplier.name,
                user: GLOBAL.user.email,
                timestamp: new Date().toLocaleString()
            });
            
            // ✅ GUARDAR EN EXCEL
            google.script.run.saveSupplier(newSupplier);
            
            renderAll();
            showToast(`Proveedor "${newSupplier.name}" creado ✅`);
        }
    }

    async function editSupplier(id) {
        const supplier = GLOBAL.suppliers.find(s => s.id === id);
        if (!supplier) { showToast('Proveedor no encontrado', 'error'); return; }
        const result = await openModal('Editar Proveedor', `
            <form id="supplierForm">
                <div class="form-group"><label>Nombre</label><input type="text" class="form-control" name="name" value="${supplier.name || ''}" required /></div>
                <div class="form-row">
                    <div class="form-group"><label>Contacto</label><input type="text" class="form-control" name="contact" value="${supplier.contact || ''}" /></div>
                    <div class="form-group"><label>Teléfono</label><input type="text" class="form-control" name="phone" value="${supplier.phone || ''}" /></div>
                </div>
                <div class="form-group"><label>Email</label><input type="email" class="form-control" name="email" value="${supplier.email || ''}" /></div>
            </form>
        `);
        if (result) {
            const idx = GLOBAL.suppliers.findIndex(s => s.id === id);
            if (idx !== -1) {
                const updatedSupplier = { ...GLOBAL.suppliers[idx], ...result };
                GLOBAL.suppliers[idx] = updatedSupplier;
                GLOBAL.audit.push({
                    id: 'a' + Date.now(),
                    action: 'UPDATE',
                    entity: 'Proveedor',
                    detail: result.name,
                    user: GLOBAL.user.email,
                    timestamp: new Date().toLocaleString()
                });
                
                // ✅ ACTUALIZAR EN EXCEL
                google.script.run.updateSupplier(updatedSupplier);
                
                renderAll();
                showToast(`Proveedor "${result.name}" actualizado ✅`);
            }
        }
    }

    async function deleteSupplier(id) {
        const supplier = GLOBAL.suppliers.find(s => s.id === id);
        if (!supplier) return;
        if (!confirm(`¿Eliminar "${supplier.name}"?`)) return;
        
        google.script.run
            .withSuccessHandler(() => {
                GLOBAL.suppliers = GLOBAL.suppliers.filter(s => s.id !== id);
                GLOBAL.audit.push({
                    id: 'a' + Date.now(),
                    action: 'DELETE',
                    entity: 'Proveedor',
                    detail: supplier.name,
                    user: GLOBAL.user.email,
                    timestamp: new Date().toLocaleString()
                });
                renderAll();
                showToast(`Proveedor "${supplier.name}" eliminado ✅`);
            })
            .withFailureHandler((error) => showToast('Error al eliminar: ' + error.message, 'error'))
            .deleteSupplier(id);
    }

    // ---- PURCHASES ----
    async function addPurchase() {
        const productOptions = GLOBAL.products.map(p =>
            `<option value="${p.code}">${p.name} (${p.code})</option>`).join('');
        const supplierOptions = GLOBAL.suppliers.map(s =>
            `<option value="${s.name}">${s.name}</option>`).join('');
        const result = await openModal('Registrar Compra', `
            <form id="purchaseForm">
                <div class="form-group"><label>Producto</label><select class="form-control" name="productCode" required><option value="">Seleccionar</option>${productOptions}</select></div>
                <div class="form-row">
                    <div class="form-group"><label>Cantidad</label><input type="number" class="form-control" name="quantity" required /></div>
                    <div class="form-group"><label>Precio Unit. ($)</label><input type="number" class="form-control" name="unitPrice" step="0.01" required /></div>
                </div>
                <div class="form-row">
                    <div class="form-group"><label>Fecha Compra</label><input type="date" class="form-control" name="purchaseDate" required /></div>
                    <div class="form-group"><label>Fecha Entrega</label><input type="date" class="form-control" name="deliveryDate" /></div>
                </div>
                <div class="form-group"><label>Proveedor</label><select class="form-control" name="supplier" required><option value="">Seleccionar</option>${supplierOptions}</select></div>
            </form>
        `);
        if (result && result.productCode && result.quantity) {
            const product = GLOBAL.products.find(p => p.code === result.productCode);
            const qty = parseInt(result.quantity) || 0;
            const unitPrice = parseFloat(result.unitPrice) || 0;
            const total = qty * unitPrice;
            const newPurchase = {
                id: 'pu' + Date.now(),
                productCode: result.productCode,
                productName: product ? product.name : result.productCode,
                quantity: qty,
                purchaseDate: result.purchaseDate || new Date().toISOString().slice(0, 10),
                deliveryDate: result.deliveryDate || '',
                unitPrice: unitPrice,
                totalPrice: total,
                supplier: result.supplier || '',
            };
            GLOBAL.purchases.push(newPurchase);
            if (product) {
                const idx = GLOBAL.products.indexOf(product);
                GLOBAL.products[idx].stock = (GLOBAL.products[idx].stock || 0) + qty;
            }
            GLOBAL.audit.push({
                id: 'a' + Date.now(),
                action: 'CREATE',
                entity: 'Compra',
                detail: `${product ? product.name : result.productCode} x${qty} - $${total.toFixed(2)}`,
                user: GLOBAL.user.email,
                timestamp: new Date().toLocaleString()
            });
            
            // ✅ GUARDAR EN EXCEL
            google.script.run.savePurchase(newPurchase);
            
            renderAll();
            showToast(`Compra registrada: ${qty} unidades ✅`);
        }
    }

    async function deletePurchase(id) {
        const purchase = GLOBAL.purchases.find(p => p.id === id);
        if (!purchase) return;
        if (!confirm(`¿Eliminar esta compra?`)) return;
        
        google.script.run
            .withSuccessHandler(() => {
                const product = GLOBAL.products.find(p => p.code === purchase.productCode);
                if (product) {
                    const idx = GLOBAL.products.indexOf(product);
                    GLOBAL.products[idx].stock = Math.max(0, (GLOBAL.products[idx].stock || 0) - (purchase.quantity || 0));
                }
                GLOBAL.purchases = GLOBAL.purchases.filter(p => p.id !== id);
                GLOBAL.audit.push({
                    id: 'a' + Date.now(),
                    action: 'DELETE',
                    entity: 'Compra',
                    detail: `${purchase.productName} x${purchase.quantity}`,
                    user: GLOBAL.user.email,
                    timestamp: new Date().toLocaleString()
                });
                renderAll();
                showToast('Compra eliminada ✅');
            })
            .withFailureHandler((error) => showToast('Error al eliminar: ' + error.message, 'error'))
            .deletePurchase(id);
    }

    // ---- SALES (delete) ----
    async function deleteSale(id) {
        const sale = GLOBAL.sales.find(s => s.id === id);
        if (!sale) return;
        if (!confirm(`¿Eliminar esta venta?`)) return;
        
        google.script.run
            .withSuccessHandler(() => {
                const product = GLOBAL.products.find(p => p.code === sale.productCode);
                if (product) {
                    const idx = GLOBAL.products.indexOf(product);
                    GLOBAL.products[idx].stock = (GLOBAL.products[idx].stock || 0) + (sale.quantity || 0);
                }
                GLOBAL.sales = GLOBAL.sales.filter(s => s.id !== id);
                GLOBAL.audit.push({
                    id: 'a' + Date.now(),
                    action: 'DELETE',
                    entity: 'Venta',
                    detail: `${sale.productName} x${sale.quantity}`,
                    user: GLOBAL.user.email,
                    timestamp: new Date().toLocaleString()
                });
                renderAll();
                showToast('Venta eliminada ✅');
            })
            .withFailureHandler((error) => showToast('Error al eliminar: ' + error.message, 'error'))
            .deleteSale(id);
    }

    // ---- PROMOTIONS ----
    async function addPromotion() {
        const productOptions = GLOBAL.products.map(p =>
            `<option value="${p.code}">${p.name} (${p.code})</option>`).join('');
        const result = await openModal('Nueva Promoción', `
            <form id="promotionForm">
                <div class="form-group"><label>Nombre</label><input type="text" class="form-control" name="name" required /></div>
                <div class="form-group"><label>Productos (códigos separados por coma)</label><input type="text" class="form-control" name="productCodes" placeholder="PROD-001,PROD-002" required /></div>
                <div class="form-group"><label>Precio Combo ($)</label><input type="number" class="form-control" name="comboPrice" step="0.01" required /></div>
                <div class="form-group"><label>Activa</label>
                    <select class="form-control" name="active"><option value="true">Sí</option><option value="false">No</option></select>
                </div>
            </form>
        `);
        if (result && result.name && result.productCodes) {
            const codes = result.productCodes.split(',').map(s => s.trim()).filter(Boolean);
            const newPromo = {
                id: 'prom' + Date.now(),
                name: result.name,
                productCodes: codes,
                comboPrice: parseFloat(result.comboPrice) || 0,
                active: result.active === 'true',
            };
            GLOBAL.promotions.push(newPromo);
            GLOBAL.audit.push({
                id: 'a' + Date.now(),
                action: 'CREATE',
                entity: 'Promoción',
                detail: `${newPromo.name} - ${codes.join(', ')}`,
                user: GLOBAL.user.email,
                timestamp: new Date().toLocaleString()
            });
            
            // ✅ GUARDAR EN EXCEL
            google.script.run.savePromotion(newPromo);
            
            renderAll();
            showToast(`Promoción "${newPromo.name}" creada ✅`);
        }
    }

    async function editPromotion(id) {
        const promo = GLOBAL.promotions.find(p => p.id === id);
        if (!promo) { showToast('Promoción no encontrada', 'error'); return; }
        const result = await openModal('Editar Promoción', `
            <form id="promotionForm">
                <div class="form-group"><label>Nombre</label><input type="text" class="form-control" name="name" value="${promo.name || ''}" required /></div>
                <div class="form-group"><label>Productos (códigos separados por coma)</label><input type="text" class="form-control" name="productCodes" value="${(promo.productCodes || []).join(', ')}" required /></div>
                <div class="form-group"><label>Precio Combo ($)</label><input type="number" class="form-control" name="comboPrice" step="0.01" value="${promo.comboPrice || 0}" required /></div>
                <div class="form-group"><label>Activa</label>
                    <select class="form-control" name="active"><option value="true" ${promo.active ? 'selected' : ''}>Sí</option><option value="false" ${!promo.active ? 'selected' : ''}>No</option></select>
                </div>
            </form>
        `);
        if (result) {
            const idx = GLOBAL.promotions.findIndex(p => p.id === id);
            if (idx !== -1) {
                const codes = result.productCodes.split(',').map(s => s.trim()).filter(Boolean);
                const updatedPromo = {
                    ...GLOBAL.promotions[idx],
                    name: result.name,
                    productCodes: codes,
                    comboPrice: parseFloat(result.comboPrice) || 0,
                    active: result.active === 'true',
                };
                GLOBAL.promotions[idx] = updatedPromo;
                GLOBAL.audit.push({
                    id: 'a' + Date.now(),
                    action: 'UPDATE',
                    entity: 'Promoción',
                    detail: result.name,
                    user: GLOBAL.user.email,
                    timestamp: new Date().toLocaleString()
                });
                
                // ✅ ACTUALIZAR EN EXCEL
                google.script.run.updatePromotion(updatedPromo);
                
                renderAll();
                showToast(`Promoción "${result.name}" actualizada ✅`);
            }
        }
    }

    async function deletePromotion(id) {
        const promo = GLOBAL.promotions.find(p => p.id === id);
        if (!promo) return;
        if (!confirm(`¿Eliminar la promoción "${promo.name}"?`)) return;
        
        google.script.run
            .withSuccessHandler(() => {
                GLOBAL.promotions = GLOBAL.promotions.filter(p => p.id !== id);
                GLOBAL.audit.push({
                    id: 'a' + Date.now(),
                    action: 'DELETE',
                    entity: 'Promoción',
                    detail: promo.name,
                    user: GLOBAL.user.email,
                    timestamp: new Date().toLocaleString()
                });
                renderAll();
                showToast(`Promoción "${promo.name}" eliminada ✅`);
            })
            .withFailureHandler((error) => showToast('Error al eliminar: ' + error.message, 'error'))
            .deletePromotion(id);
    }

    // ============================================================
    // ===== NAVEGACIÓN E INIT =====
    // ============================================================

    function navigateTo(page) {
        GLOBAL.currentPage = page;
        document.querySelectorAll('.sidebar-nav .nav-item').forEach(el => {
            el.classList.toggle('active', el.dataset.page === page);
        });
        document.querySelectorAll('.page').forEach(el => {
            el.classList.toggle('active', el.id === 'page-' + page);
        });
        const titles = {
            dashboard: 'Panel · Resumen',
            products: 'Productos · Gestión',
            promotions: 'Promociones · Combos',
            suppliers: 'Proveedores · Gestión',
            purchases: 'Compras · Registro',
            sales: 'Ventas · POS + Historial',
            statistics: 'Estadísticas · Análisis',
            audit: 'Auditoría · Registro',
        };
        const titleEl = document.querySelector('.page-title');
        if (titleEl) {
            const parts = (titles[page] || page).split('·');
            titleEl.innerHTML = `${parts[0].trim()} <span>· ${(parts[1] || '').trim()}</span>`;
        }
        if (page === 'dashboard') renderDashboard();
        if (page === 'statistics') renderStatistics();
        if (page === 'sales') {
            const posTab = document.querySelector('.sub-tab[data-sub="pos"]');
            if (posTab && !posTab.classList.contains('active')) {
                document.querySelectorAll('.sub-tabs .sub-tab').forEach(t => t.classList.remove('active'));
                posTab.classList.add('active');
                document.querySelectorAll('.sub-page').forEach(p => p.classList.remove('active'));
                document.getElementById('sub-pos').classList.add('active');
                renderPOSProducts();
                renderCart();
                updateCartUI();
            }
        }
        closeSidebar();
    }

    function toggleSidebar() {
        document.getElementById('sidebar').classList.toggle('open');
        document.getElementById('sidebarOverlay').classList.toggle('open');
    }

    function closeSidebar() {
        document.getElementById('sidebar').classList.remove('open');
        document.getElementById('sidebarOverlay').classList.remove('open');
    }

    // ---- INIT ----
    async function init() {
        try {
            if (typeof google !== 'undefined' && google.script && google.script.run) {
                const userInfo = await callServer('getUserInfo');
                if (userInfo) {
                    GLOBAL.user.email = userInfo.email || GLOBAL.user.email;
                    GLOBAL.user.name = userInfo.name || GLOBAL.user.email.split('@')[0];
                }
            }
        } catch (e) { /* ignore */ }
        document.getElementById('userEmail').textContent = GLOBAL.user.email;
        document.getElementById('userAvatar').textContent = GLOBAL.user.name.charAt(0).toUpperCase();

        await loadAllData();

        // ---- Event listeners ----
        document.querySelectorAll('.sidebar-nav .nav-item').forEach(el => {
            el.addEventListener('click', () => navigateTo(el.dataset.page));
        });
        document.getElementById('hamburgerBtn').addEventListener('click', toggleSidebar);
        document.getElementById('sidebarOverlay').addEventListener('click', closeSidebar);

        document.getElementById('refreshBtn').addEventListener('click', () => {
            showToast('Actualizando...', 'warning');
            loadAllData().then(() => showToast('Datos actualizados', 'success'));
        });

        document.getElementById('logoutBtn').addEventListener('click', () => {
            if (confirm('¿Cerrar sesión?')) {
                showToast('Sesión cerrada', 'warning');
            }
        });

        document.getElementById('addProductBtn').addEventListener('click', addProduct);
        document.getElementById('addSupplierBtn').addEventListener('click', addSupplier);
        document.getElementById('addPurchaseBtn').addEventListener('click', addPurchase);
        document.getElementById('addPromotionBtn').addEventListener('click', addPromotion);

        document.getElementById('refreshProductsBtn').addEventListener('click', loadAllData);
        document.getElementById('refreshSuppliersBtn').addEventListener('click', loadAllData);
        document.getElementById('refreshPurchasesBtn').addEventListener('click', loadAllData);
        document.getElementById('refreshSalesBtn').addEventListener('click', loadAllData);
        document.getElementById('refreshAuditBtn').addEventListener('click', loadAllData);
        document.getElementById('refreshPromotionsBtn').addEventListener('click', loadAllData);

        document.getElementById('productSearch').addEventListener('input', renderProducts);

        // POS eventos
        $('paymentMethod').addEventListener('change', updateCartUI);
        $('cashReceived').addEventListener('input', updateCartUI);
        $('clearCartBtn').addEventListener('click', clearCart);
        $('cancelSaleBtn').addEventListener('click', () => {
            if (GLOBAL.cart.length > 0 && !confirm('¿Cancelar la venta actual?')) return;
            clearCart();
            showToast('Venta cancelada', 'warning');
        });
        $('completeSaleBtn').addEventListener('click', completeSale);
        $('posSearch').addEventListener('input', renderPOSProducts);

        document.querySelectorAll('.sub-tabs .sub-tab').forEach(tab => {
            tab.addEventListener('click', () => {
                document.querySelectorAll('.sub-tabs .sub-tab').forEach(t => t.classList.remove('active'));
                tab.classList.add('active');
                const target = tab.dataset.sub;
                document.querySelectorAll('.sub-page').forEach(p => p.classList.remove('active'));
                const subPage = document.getElementById('sub-' + target);
                if (subPage) subPage.classList.add('active');
                if (target === 'history') renderSalesHistory();
                if (target === 'pos') { renderPOSProducts(); renderCart(); updateCartUI(); }
            });
        });

        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape') {
                if ($('modalOverlay').classList.contains('open')) {
                    $('modalOverlay').classList.remove('open');
                    if (modalResolve) { modalResolve(null); modalResolve = null; }
                }
                closeSidebar();
            }
        });

        renderAll();
        console.log('✅ InventPro POS iniciado correctamente');
    }

    document.addEventListener('DOMContentLoaded', init);
    </script>