// ============================================
// TOAST NOTIFICATION SYSTEM
// ============================================
function showToast(message, type = 'success', duration = 3000) {
    const toast = document.createElement('div');
    toast.className = `toast ${type}`;
    toast.textContent = message;
    
    document.body.appendChild(toast);
    
    setTimeout(() => {
        toast.style.animation = 'slideIn 0.3s ease reverse';
        setTimeout(() => toast.remove(), 300);
    }, duration);
}

// ============================================
// MODAL MANAGEMENT
// ============================================
class Modal {
    constructor(modalId) {
        this.modal = document.getElementById(modalId);
        this.overlay = this.modal.closest('.modal-overlay');
    }

    show() {
        this.overlay.classList.add('active');
    }

    hide() {
        this.overlay.classList.remove('active');
    }

    toggle() {
        this.overlay.classList.toggle('active');
    }
}

// ============================================
// TABLE SORTING
// ============================================
class TableSorter {
    constructor(tableId) {
        this.table = document.getElementById(tableId);
        this.sortColumn = null;
        this.sortOrder = 'asc';
        this.initSorting();
    }

    initSorting() {
        const headers = this.table.querySelectorAll('th.sortable');
        headers.forEach((header, index) => {
            header.addEventListener('click', () => this.sort(index, header));
        });
    }

    sort(columnIndex, headerElement) {
        const tbody = this.table.querySelector('tbody');
        const rows = Array.from(tbody.querySelectorAll('tr'));

        // Toggle sort order
        if (this.sortColumn === columnIndex) {
            this.sortOrder = this.sortOrder === 'asc' ? 'desc' : 'asc';
        } else {
            this.sortOrder = 'asc';
            
            // Remove sorted class from previous header
            const headers = this.table.querySelectorAll('th');
            headers.forEach(h => h.classList.remove('sorted-asc', 'sorted-desc'));
            
            this.sortColumn = columnIndex;
        }

        // Update header styling
        headerElement.classList.remove('sorted-asc', 'sorted-desc');
        headerElement.classList.add(this.sortOrder === 'asc' ? 'sorted-asc' : 'sorted-desc');

        // Sort rows
        rows.sort((a, b) => {
            const aValue = a.children[columnIndex].textContent.trim();
            const bValue = b.children[columnIndex].textContent.trim();

            // Try to parse as number
            const aNum = parseFloat(aValue.replace('€', '').trim());
            const bNum = parseFloat(bValue.replace('€', '').trim());

            let comparison = 0;
            if (!isNaN(aNum) && !isNaN(bNum)) {
                comparison = aNum - bNum;
            } else {
                comparison = aValue.localeCompare(bValue, 'pt-BR');
            }

            return this.sortOrder === 'asc' ? comparison : -comparison;
        });

        // Reorder rows in table
        rows.forEach(row => tbody.appendChild(row));
    }
}

// ============================================
// PLANILHA MANAGER
// ============================================
class PlanilhaManager {
    constructor() {
        this.currentPlanilhaId = null;
        this.activeKey = null;
        this.gastos = [];
        this.tableBody = document.querySelector('table tbody');
        this.totalElement = document.querySelector('.total-valor');
        this.summarySection = document.querySelector('.summary-section');
        this.form = document.getElementById('formGasto');
        this.novaBtn = document.getElementById('novaPlanilhaBtn');
        this.formFields = [
            document.getElementById('gasto'),
            document.getElementById('valor'),
            document.getElementById('categoria'),
            document.getElementById('subcategoria'),
            document.getElementById('quemgastou'),
            document.getElementById('data'),
            document.getElementById('recorrente'),
            document.querySelector('#formGasto button[type="submit"]')
        ].filter(Boolean);

        this.setFormDisabled(true);
        this.atualizarBotaoNova();
        this.bindCategoriaEvents();

        if (this.form) {
            this.form.addEventListener('submit', (e) => this.handleAddGasto(e));
        }
    }

    bindCategoriaEvents() {
        const categoriaInput = document.getElementById('categoria');
        const categoriaSelect = document.getElementById('categoriaSelect');
        const subcategoriaInput = document.getElementById('subcategoria');
        const subcategoriaSelect = document.getElementById('subcategoriaSelect');

        if (categoriaInput) {
            categoriaInput.addEventListener('input', () => {
                const categoria = categoriaInput.value.trim();

                if (!categoria) {
                    this.configurarSubcategoria([], true);
                    if (subcategoriaInput) subcategoriaInput.value = '';
                    if (subcategoriaSelect) subcategoriaSelect.value = '';
                    return;
                }

                if (categoriaSelect) {
                    const optionJaExiste = Array.from(categoriaSelect.options).some(opt => opt.value === categoria);
                    if (optionJaExiste) {
                        categoriaSelect.value = categoria;
                    } else if (categoriaSelect.value !== '') {
                        categoriaSelect.value = '';
                    }
                }

                if (subcategoriaInput) {
                    subcategoriaInput.disabled = false;
                }
                if (subcategoriaSelect) {
                    subcategoriaSelect.disabled = false;
                }

                this.carregarSubcategorias(categoria);
            });
        }

        if (categoriaSelect) {
            categoriaSelect.addEventListener('change', () => {
                const categoria = categoriaSelect.value;
                if (categoriaInput) {
                    categoriaInput.value = categoria;
                }
                if (!categoria) {
                    this.configurarSubcategoria([], true);
                    if (subcategoriaInput) subcategoriaInput.value = '';
                    if (subcategoriaSelect) subcategoriaSelect.value = '';
                    return;
                }
                if (subcategoriaInput) subcategoriaInput.disabled = false;
                if (subcategoriaSelect) subcategoriaSelect.disabled = false;
                this.carregarSubcategorias(categoria);
            });
        }

        if (subcategoriaInput) {
            subcategoriaInput.addEventListener('focus', () => {
                const categoria = categoriaInput?.value?.trim();
                if (categoria) {
                    this.carregarSubcategorias(categoria);
                }
            });
        }

        if (subcategoriaSelect) {
            subcategoriaSelect.addEventListener('change', () => {
                if (subcategoriaInput && subcategoriaSelect.value) {
                    subcategoriaInput.value = subcategoriaSelect.value;
                }
            });
        }
    }

    configurarSubcategoria(subcategorias, disabled = false) {
        const subcategoriaInput = document.getElementById('subcategoria');
        const subcategoriaSelect = document.getElementById('subcategoriaSelect');
        if (!subcategoriaInput || !subcategoriaSelect) return;

        subcategoriaSelect.innerHTML = '<option value="">Selecione</option>';
        subcategorias.forEach((sub) => {
            const option = document.createElement('option');
            option.value = sub;
            option.textContent = sub;
            subcategoriaSelect.appendChild(option);
        });

        const categoriaTemValor = document.getElementById('categoria')?.value?.trim();
        const isDisabled = disabled || !categoriaTemValor;
        subcategoriaInput.disabled = isDisabled;
        subcategoriaSelect.disabled = isDisabled;

        if (isDisabled) {
            subcategoriaInput.value = '';
            subcategoriaSelect.value = '';
        }
    }

    async carregarSubcategorias(categoria) {
        try {
            const params = new URLSearchParams({ categoria });
            if (this.currentPlanilhaId) {
                params.set('planilha_id', String(this.currentPlanilhaId));
            }

            const response = await fetch(`/api/subcategorias/?${params.toString()}`);
            const data = await response.json();
            if (!data.success) {
                this.configurarSubcategoria([], false);
                return;
            }
            this.configurarSubcategoria(data.subcategorias, false);
        } catch (error) {
            console.error('Erro ao carregar subcategorias:', error);
            this.configurarSubcategoria([], false);
        }
    }

    setFormDisabled(disabled) {
        this.formFields.forEach((field) => {
            field.disabled = disabled;
        });

        const categoriaSelect = document.getElementById('categoriaSelect');
        const subcategoriaSelect = document.getElementById('subcategoriaSelect');
        if (categoriaSelect) categoriaSelect.disabled = disabled;
        if (subcategoriaSelect) subcategoriaSelect.disabled = disabled;

        if (disabled) {
            this.configurarSubcategoria([], true);
        }
    }

    atualizarBotaoNova() {
        const mes = document.getElementById('mesSelect')?.value;
        const ano = document.getElementById('anoSelect')?.value;
        const estaAtiva = !!this.currentPlanilhaId && mes && ano && this.activeKey === `${mes}-${ano}`;

        if (this.novaBtn) {
            this.novaBtn.disabled = estaAtiva;
            this.novaBtn.title = estaAtiva ? 'Já existe uma planilha criada para este período' : 'Criar nova planilha';
        }
    }

    // Carregar planilha do servidor
    async carregarPlanilha(mes, ano) {
        try {
            const response = await fetch('/api/carregar-planilha/', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ mes, ano, action: 'load' })
            });

            const data = await response.json();

            if (!data.success) {
                showToast('Erro ao carregar planilha', 'danger');
                return false;
            }

            if (!data.existe) {
                this.currentPlanilhaId = null;
                this.activeKey = null;
                this.gastos = [];
                this.atualizarTabela();
                this.updateTotal();
                this.updateSummary();
                this.setFormDisabled(true);
                this.atualizarBotaoNova();
                showToast(data.message || 'Você ainda não possui uma planilha criada para este período.', 'warning');
                return false;
            }

            this.currentPlanilhaId = data.planilha_id;
            this.activeKey = `${mes}-${ano}`;

            if (data.recorrentes && data.recorrentes.length > 0) {
                this.mostrarModalRecorrentes(data.recorrentes);
            }

            this.gastos = data.gastos.map(g => ({
                id: g.id,
                nome: g.gasto,
                valor: parseFloat(g.valor),
                categoria: g.categoria__categoria || g.categoria,
                subcategoria: g.subcategoria__subcategoria || g.subcategoria || '',
                quemgastou: g.quemgastou,
                data: g.data,
                recorrente: g.recorrente
            }));

            this.setFormDisabled(false);
            this.atualizarTabela();
            this.updateTotal();
            this.updateSummary();
            this.atualizarBotaoNova();

            return true;
        } catch (error) {
            console.error('Erro:', error);
            showToast('Erro ao carregar planilha', 'danger');
            return false;
        }
    }

    // Mostrar modal de recorrentes
    mostrarModalRecorrentes(recorrentes) {
        const recurringList = document.getElementById('recurringList');
        recurringList.innerHTML = '';

        if (!recorrentes || recorrentes.length === 0) {
            const emptyItem = document.createElement('div');
            emptyItem.className = 'recurring-item empty';
            emptyItem.innerHTML = `
                <div class="recurring-item-info">
                    <div class="recurring-item-name">Nenhum gasto recorrente para adicionar.</div>
                </div>
            `;
            recurringList.appendChild(emptyItem);
            window.recurringModal.show();
            showToast('Nenhum gasto recorrente para adicionar.', 'info');
            return;
        }

        recorrentes.forEach(r => {
            const item = document.createElement('div');
            item.className = 'recurring-item';
            item.dataset.id = r.id;
            item.innerHTML = `
                <div class="recurring-item-info">
                    <div class="recurring-item-name">${r.gasto}</div>
                    <div class="recurring-item-meta">${r.categoria__categoria || 'Sem categoria'} - ${r.quemgastou}</div>
                </div>
                <div class="recurring-item-valor">${parseFloat(r.valor).toFixed(2)} €</div>
            `;
            recurringList.appendChild(item);
        });

        window.recurringModal.show();
    }

    // Adicionar gastos recorrentes
    async adicionarRecorrentes(recorrentesIds) {
        try {
            const response = await fetch('/api/adicionar-recorrentes/', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    planilha_id: this.currentPlanilhaId,
                    recorrentes_ids: recorrentesIds
                })
            });

            const data = await response.json();

            if (!data.success) {
                showToast('Erro ao adicionar gastos recorrentes', 'danger');
                return false;
            }

            // Recarregar gastos
            await this.carregarPlanilha(
                parseInt(document.getElementById('mesSelect').value),
                parseInt(document.getElementById('anoSelect').value)
            );

            showToast('Gastos recorrentes adicionados com sucesso!', 'success');
            return true;
        } catch (error) {
            console.error('Erro:', error);
            showToast('Erro ao adicionar gastos recorrentes', 'danger');
            return false;
        }
    }

    // Adicionar novo gasto
    async handleAddGasto(e) {
        e.preventDefault();

        if (!this.currentPlanilhaId) {
            showToast('Selecione uma planilha primeiro', 'warning');
            return;
        }

        const formData = new FormData(this.form);
        const categoria = formData.get('categoria');
        const subcategoria = formData.get('subcategoria');

        try {
            const response = await fetch('/api/adicionar-gasto/', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    planilha_id: this.currentPlanilhaId,
                    gasto: formData.get('gasto'),
                    valor: parseFloat(formData.get('valor')),
                    categoria: categoria,
                    subcategoria: subcategoria,
                    quemgastou: formData.get('quemgastou'),
                    data: formData.get('data'),
                    recorrente: formData.get('recorrente') === 'on'
                })
            });

            const data = await response.json();

            if (!data.success) {
                showToast('Erro ao adicionar gasto', 'danger');
                return;
            }

            const gasto = {
                id: data.gasto.id,
                nome: data.gasto.gasto,
                valor: parseFloat(data.gasto.valor),
                categoria: data.gasto.categoria,
                subcategoria: data.gasto.subcategoria || '',
                quemgastou: data.gasto.quemgastou,
                data: data.gasto.data,
                recorrente: data.gasto.recorrente
            };

            this.gastos.push(gasto);
            this.addRowToTable(gasto);
            this.updateTotal();
            this.updateSummary();
            this.form.reset();
            
            showToast('Gasto adicionado com sucesso!', 'success');
        } catch (error) {
            console.error('Erro:', error);
            showToast('Erro ao adicionar gasto', 'danger');
        }
    }

    // Adicionar linha à tabela
    addRowToTable(gasto) {
        const row = document.createElement('tr');
        const dataFormatada = new Date(gasto.data).toLocaleDateString('pt-BR');

        row.innerHTML = `
            <td>${gasto.nome}</td>
            <td class="cell-categoria">${gasto.categoria}</td>
            <td class="cell-subcategoria">${gasto.subcategoria || '—'}</td>
            <td>${gasto.quemgastou}</td>
            <td class="cell-data">${dataFormatada}</td>
            <td class="cell-valor">${gasto.valor.toFixed(2)} €</td>
            <td class="cell-actions">
                <button class="action-btn edit" onclick="planilhaManager.editGasto(${gasto.id})">
                    <i class="fas fa-edit"></i>
                </button>
                <button class="action-btn delete" onclick="planilhaManager.deleteGasto(${gasto.id})">
                    <i class="fas fa-trash"></i>
                </button>
            </td>
        `;

        this.tableBody.appendChild(row);
    }

    // Atualizar tabela
    atualizarTabela() {
        this.tableBody.innerHTML = '';

        if (this.gastos.length === 0) {
            const emptyRow = document.createElement('tr');
            emptyRow.innerHTML = `
                <td colspan="7" style="text-align: center; padding: 40px; color: #94a3b8;">
                    <div class="empty-state">
                        <div class="empty-state-icon">
                            <i class="fas fa-inbox"></i>
                        </div>
                        <div class="empty-state-title">Nenhum gasto adicionado</div>
                        <div class="empty-state-text">Comece a adicionar seus gastos</div>
                    </div>
                </td>
            `;
            this.tableBody.appendChild(emptyRow);
        } else {
            this.gastos.forEach(gasto => this.addRowToTable(gasto));
        }
    }

    // Deletar gasto
    async deleteGasto(id) {
        if (!confirm('Tem certeza que deseja deletar este gasto?')) {
            return;
        }

        try {
            const response = await fetch('/api/deletar-gasto/', {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({ gasto_id: id })
            });

            const data = await response.json();

            if (!data.success) {
                showToast('Erro ao deletar gasto', 'danger');
                return;
            }

            this.gastos = this.gastos.filter(g => g.id !== id);
            this.atualizarTabela();
            this.updateTotal();
            this.updateSummary();
            showToast('Gasto removido com sucesso!', 'success');
        } catch (error) {
            console.error('Erro:', error);
            showToast('Erro ao deletar gasto', 'danger');
        }
    }

    // Editar gasto (carregar no formulário)
    editGasto(id) {
        const gasto = this.gastos.find(g => g.id === id);
        if (gasto) {
            document.getElementById('gasto').value = gasto.nome;
            document.getElementById('valor').value = gasto.valor;
            document.getElementById('categoria').value = gasto.categoria;
            this.carregarSubcategorias(gasto.categoria);
            setTimeout(() => {
                document.getElementById('subcategoria').value = gasto.subcategoria || '';
            }, 100);
            document.getElementById('quemgastou').value = gasto.quemgastou;
            document.getElementById('data').value = gasto.data;
            document.getElementById('recorrente').checked = gasto.recorrente;

            this.deleteGasto(id);
            showToast('Edite e resubmeta o gasto', 'info');
        }
    }

    // Atualizar total
    updateTotal() {
        const total = this.gastos.reduce((sum, g) => sum + g.valor, 0);
        this.totalElement.textContent = total.toFixed(2) + ' €';
    }

    // Atualizar resumo
    updateSummary() {
        const summary = {};

        this.gastos.forEach(gasto => {
            if (!summary[gasto.quemgastou]) {
                summary[gasto.quemgastou] = 0;
            }
            summary[gasto.quemgastou] += gasto.valor;
        });

        this.summarySection.innerHTML = '<div style="font-weight: 600; color: #1e293b; margin-bottom: 10px;">Resumo por Pessoa</div>';

        Object.entries(summary).forEach(([pessoa, valor]) => {
            const item = document.createElement('div');
            item.className = 'summary-item';
            item.innerHTML = `
                <span class="summary-pessoa">${pessoa}</span>
                <span class="summary-valor">${valor.toFixed(2)} €</span>
            `;
            this.summarySection.appendChild(item);
        });
    }
}

// ============================================
// SIDEBAR TOGGLE (MOBILE)
// ============================================
function initSidebarToggle() {
    const toggleBtn = document.getElementById('toggleSidebarBtn');
    const sidebar = document.getElementById('sidebar');

    if (toggleBtn) {
        toggleBtn.addEventListener('click', () => {
            sidebar.classList.toggle('open');
        });

        document.addEventListener('click', (e) => {
            if (!e.target.closest('.sidebar') && !e.target.closest('.toggle-sidebar-btn')) {
                sidebar.classList.remove('open');
            }
        });
    }
}

// ============================================
// YEAR SELECT INITIALIZATION
// ============================================
function initYearSelect() {
    const anoSelect = document.getElementById('anoSelect');
    const currentYear = new Date().getFullYear();

    for (let i = currentYear - 5; i <= currentYear + 2; i++) {
        const option = document.createElement('option');
        option.value = i;
        option.textContent = i;
        anoSelect.appendChild(option);
    }

    anoSelect.value = currentYear;
}

// ============================================
// GLOBAL FUNCTIONS
// ============================================
let planilhaManager;
let tableSorter;

async function carregarPlanilha() {
    const mes = document.getElementById('mesSelect').value;
    const ano = document.getElementById('anoSelect').value;

    if (!mes || !ano) {
        showToast('Selecione mês e ano', 'warning');
        return;
    }

    showToast('Carregando planilha...', 'success');
    await planilhaManager.carregarPlanilha(parseInt(mes), parseInt(ano));
}

async function criarNovaPlanilha() {
    const mes = document.getElementById('mesSelect').value;
    const ano = document.getElementById('anoSelect').value;

    if (!mes || !ano) {
        showToast('Selecione mês e ano', 'warning');
        return;
    }

    if (planilhaManager.currentPlanilhaId && planilhaManager.activeKey === `${mes}-${ano}`) {
        showToast('Já existe uma planilha criada para este período.', 'info');
        return;
    }

    try {
        const response = await fetch('/api/carregar-planilha/', {
            method: 'POST',
            headers: {'Content-Type': 'application/json'},
            body: JSON.stringify({ mes: parseInt(mes), ano: parseInt(ano), action: 'create' })
        });

        const data = await response.json();

        if (!data.success) {
            showToast('Erro ao criar planilha', 'danger');
            return;
        }

        planilhaManager.currentPlanilhaId = data.planilha_id;
        planilhaManager.activeKey = `${mes}-${ano}`;
        planilhaManager.gastos = [];
        planilhaManager.setFormDisabled(false);
        planilhaManager.atualizarTabela();
        planilhaManager.updateTotal();
        planilhaManager.updateSummary();
        planilhaManager.atualizarBotaoNova();

        planilhaManager.mostrarModalRecorrentes(data.recorrentes || []);
        showToast('Planilha criada com sucesso!', 'success');
    } catch (error) {
        console.error('Erro ao criar nova planilha:', error);
        showToast('Erro ao criar planilha', 'danger');
    }
}

async function addRecurringGastos() {
    const recurringList = document.getElementById('recurringList');
    const recorrentesIds = Array.from(recurringList.querySelectorAll('.recurring-item')).map(item => Number(item.dataset.id)).filter(id => !Number.isNaN(id));

    if (recorrentesIds.length === 0) {
        showToast('Nenhum gasto recorrente para adicionar.', 'info');
        window.recurringModal.hide();
        return;
    }

    await planilhaManager.adicionarRecorrentes(recorrentesIds);
    window.recurringModal.hide();
}

// ============================================
// CATEGORIAS MANAGEMENT
// ============================================
async function carregarCategorias() {
    try {
        const response = await fetch('/api/categorias/');
        const data = await response.json();

        if (!data.success) {
            console.error('Erro ao carregar categorias');
            return;
        }

        const categoriaSelect = document.getElementById('categoriaSelect');
        if (categoriaSelect) {
            categoriaSelect.innerHTML = '<option value="">Selecione</option>';
            data.categorias.forEach(categoria => {
                const option = document.createElement('option');
                option.value = categoria;
                option.textContent = categoria;
                categoriaSelect.appendChild(option);
            });
        }

        const subcategoriaInput = document.getElementById('subcategoria');
        const subcategoriaSelect = document.getElementById('subcategoriaSelect');
        if (subcategoriaInput && subcategoriaSelect) {
            subcategoriaSelect.innerHTML = '<option value="">Selecione</option>';
            subcategoriaInput.disabled = true;
            subcategoriaSelect.disabled = true;
            subcategoriaInput.value = '';
            subcategoriaSelect.value = '';
        }
    } catch (error) {
        console.error('Erro ao carregar categorias:', error);
    }
}

// ============================================
// INITIALIZATION
// ============================================
let chartsRelatrios = {};

function getInitialTab() {
    const initialTabElement = document.getElementById('initial-tab');
    if (!initialTabElement) {
        return 'inicio';
    }

    try {
        return JSON.parse(initialTabElement.textContent) || 'inicio';
    } catch (error) {
        return 'inicio';
    }
}

function switchTab(tabName) {
    // Hide all tabs
    document.querySelectorAll('.tab-content').forEach(tab => {
        tab.classList.remove('active');
    });

    // Remove active from all buttons
    document.querySelectorAll('.tab-btn').forEach(btn => {
        btn.classList.remove('active');
    });

    // Show selected tab
    const selectedTab = document.getElementById(`${tabName}Tab`);
    if (selectedTab) {
        selectedTab.classList.add('active');
    }

    // Mark button as active
    const selectedBtn = document.querySelector(`[data-tab="${tabName}"]`);
    if (selectedBtn) {
        selectedBtn.classList.add('active');
    }

    // Load reports if switching to relatorios tab
    if (tabName === 'relatorios') {
        initRelatoriosYearSelect();
    }
}

function initRelatoriosYearSelect() {
    const relatorioAnoSelect = document.getElementById('relatorioAnoSelect');
    if (!relatorioAnoSelect || relatorioAnoSelect.options.length > 1) {
        return; // Already initialized
    }

    const currentYear = new Date().getFullYear();
    for (let i = currentYear - 5; i <= currentYear + 2; i++) {
        const option = document.createElement('option');
        option.value = i;
        option.textContent = i;
        relatorioAnoSelect.appendChild(option);
    }
    relatorioAnoSelect.value = currentYear;
}

async function carregarRelatorios() {
    const mes = document.getElementById('relatorioMesSelect').value;
    const ano = document.getElementById('relatorioAnoSelect').value;

    if (!mes || !ano) {
        showToast('Selecione mês e ano', 'warning');
        return;
    }

    try {
        const response = await fetch(`/api/relatorios/?mes=${mes}&ano=${ano}`);
        const data = await response.json();

        if (!data.success || !data.existe) {
            showToast('Nenhum dado disponível para este período', 'warning');
            return;
        }

        renderCharts(data);
    } catch (error) {
        console.error('Erro ao carregar relatórios:', error);
        showToast('Erro ao carregar relatórios', 'danger');
    }
}

function renderCharts(data) {
    renderChartCategoria(data.categorias);
    renderChartSubcategoria(data.subcategorias);
    renderChartPessoa(data.pessoas);
    renderChartRecorrentes(data.recorrentes);
    renderChartEvolucao(data.gastos_por_mes);
    renderChartComparacao(data.comparacao_categorias || { labels: [], atual: {}, anterior: {} });

    const totalEl = document.getElementById('relatorioTotalResumo');
    if (totalEl) {
        const totalValue = Number(data.total || 0);
        totalEl.innerHTML = `<span>Total do mês:</span><strong>€ ${totalValue.toFixed(2).replace('.', ',')}</strong>`;
    }
}

function destroyChart(chartId) {
    if (chartsRelatrios[chartId] && typeof chartsRelatrios[chartId].destroy === 'function') {
        chartsRelatrios[chartId].destroy();
    }
}

function renderChartCategoria(dados) {
    destroyChart('chartCategoria');

    const ctx = document.getElementById('chartCategoria').getContext('2d');
    const labels = Object.keys(dados);
    const values = Object.values(dados);
    const total = values.reduce((a, b) => a + b, 0);
    
    const colors = generateColors(labels.length);

    chartsRelatrios['chartCategoria'] = new Chart(ctx, {
        type: 'pie',
        data: {
            labels: labels,
            datasets: [{
                data: values,
                backgroundColor: colors,
                borderColor: '#fff',
                borderWidth: 2
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: true,
            plugins: {
                legend: {
                    position: 'bottom',
                    labels: {
                        padding: 15,
                        font: { size: 12 }
                    }
                },
                datalabels: {
                    formatter: (value) => {
                        const percentage = ((value / total) * 100).toFixed(1);
                        return percentage + '%';
                    },
                    color: '#fff',
                    font: { weight: 'bold', size: 12 }
                },
                tooltip: {
                    callbacks: {
                        label: function(context) {
                            const label = context.label || '';
                            const value = context.parsed || 0;
                            const percentage = ((value / total) * 100).toFixed(1);
                            return label + ': ' + value.toFixed(2) + ' € (' + percentage + '%)';
                        }
                    }
                }
            }
        },
        plugins: [ChartDataLabels]
    });
}

function renderChartSubcategoria(dados) {
    destroyChart('chartSubcategoria');

    const ctx = document.getElementById('chartSubcategoria').getContext('2d');
    const labels = Object.keys(dados);
    const values = Object.values(dados);
    const total = values.reduce((a, b) => a + b, 0);
    
    const colors = generateColors(labels.length);

    chartsRelatrios['chartSubcategoria'] = new Chart(ctx, {
        type: 'pie',
        data: {
            labels: labels,
            datasets: [{
                data: values,
                backgroundColor: colors,
                borderColor: '#fff',
                borderWidth: 2
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: true,
            plugins: {
                legend: {
                    position: 'bottom',
                    labels: {
                        padding: 15,
                        font: { size: 12 }
                    }
                },
                datalabels: {
                    formatter: (value) => {
                        const percentage = ((value / total) * 100).toFixed(1);
                        return percentage + '%';
                    },
                    color: '#fff',
                    font: { weight: 'bold', size: 12 }
                },
                tooltip: {
                    callbacks: {
                        label: function(context) {
                            const label = context.label || '';
                            const value = context.parsed || 0;
                            const percentage = ((value / total) * 100).toFixed(1);
                            return label + ': ' + value.toFixed(2) + ' € (' + percentage + '%)';
                        }
                    }
                }
            }
        },
        plugins: [ChartDataLabels]
    });
}

function renderChartPessoa(dados) {
    destroyChart('chartPessoa');

    const ctx = document.getElementById('chartPessoa').getContext('2d');
    const labels = Object.keys(dados);
    const values = Object.values(dados);
    const total = values.reduce((a, b) => a + b, 0);
    
    const colors = generateColors(labels.length);

    chartsRelatrios['chartPessoa'] = new Chart(ctx, {
        type: 'pie',
        data: {
            labels: labels,
            datasets: [{
                data: values,
                backgroundColor: colors,
                borderColor: '#fff',
                borderWidth: 2
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: true,
            plugins: {
                legend: {
                    position: 'bottom',
                    labels: {
                        padding: 15,
                        font: { size: 12 }
                    }
                },
                datalabels: {
                    formatter: (value) => {
                        const percentage = ((value / total) * 100).toFixed(1);
                        return percentage + '%';
                    },
                    color: '#fff',
                    font: { weight: 'bold', size: 12 }
                },
                tooltip: {
                    callbacks: {
                        label: function(context) {
                            const label = context.label || '';
                            const value = context.parsed || 0;
                            const percentage = ((value / total) * 100).toFixed(1);
                            return label + ': ' + value.toFixed(2) + ' € (' + percentage + '%)';
                        }
                    }
                }
            }
        },
        plugins: [ChartDataLabels]
    });
}

function renderChartRecorrentes(dados) {
    destroyChart('chartRecorrentes');

    const ctx = document.getElementById('chartRecorrentes').getContext('2d');
    const labels = ['Gastos Planejados', 'Gastos Não Planejados'];
    const values = [dados.planejados, dados.nao_planejados];
    const colors = ['#10b981', '#ef4444'];
    const total = values.reduce((a, b) => a + b, 0);

    chartsRelatrios['chartRecorrentes'] = new Chart(ctx, {
        type: 'pie',
        data: {
            labels: labels,
            datasets: [{
                data: values,
                backgroundColor: colors,
                borderColor: '#fff',
                borderWidth: 2
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: true,
            plugins: {
                legend: {
                    position: 'bottom',
                    labels: {
                        padding: 15,
                        font: { size: 12 }
                    }
                },
                datalabels: {
                    formatter: (value) => {
                        const percentage = ((value / total) * 100).toFixed(1);
                        return percentage + '%';
                    },
                    color: '#fff',
                    font: { weight: 'bold', size: 12 }
                },
                tooltip: {
                    callbacks: {
                        label: function(context) {
                            const label = context.label || '';
                            const value = context.parsed || 0;
                            const percentage = ((value / total) * 100).toFixed(1);
                            return label + ': ' + value.toFixed(2) + ' € (' + percentage + '%)';
                        }
                    }
                }
            }
        },
        plugins: [ChartDataLabels]
    });
}

function renderChartEvolucao(dados) {
    destroyChart('chartEvolucao');

    const ctx = document.getElementById('chartEvolucao').getContext('2d');
    const entries = Object.entries(dados || {});
    const labels = entries.map(([date]) => {
        const [ano, mes] = date.split('-');
        const months = ['Jan', 'Fev', 'Mar', 'Abr', 'Mai', 'Jun', 'Jul', 'Ago', 'Set', 'Out', 'Nov', 'Dez'];
        return months[parseInt(mes) - 1] + '/' + ano;
    });
    const values = entries.map(([, value]) => Number(value || 0));

    chartsRelatrios['chartEvolucao'] = new Chart(ctx, {
        type: 'line',
        data: {
            labels: labels,
            datasets: [{
                label: 'Gastos Mensais',
                data: values,
                borderColor: '#2563eb',
                backgroundColor: 'rgba(37, 99, 235, 0.1)',
                borderWidth: 2,
                fill: true,
                pointRadius: 5,
                pointBackgroundColor: '#2563eb',
                pointBorderColor: '#fff',
                pointBorderWidth: 2,
                tension: 0.4
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: true,
            plugins: {
                legend: {
                    display: true,
                    labels: {
                        padding: 15,
                        font: { size: 12 }
                    }
                },
                tooltip: {
                    callbacks: {
                        label: function(context) {
                            return 'Total: ' + context.parsed.y.toFixed(2) + ' €';
                        }
                    }
                }
            },
            scales: {
                y: {
                    beginAtZero: true,
                    ticks: {
                        callback: function(value) {
                            return value.toFixed(0) + ' €';
                        }
                    }
                }
            }
        }
    });
}

function renderChartComparacao(dados) {
    destroyChart('chartComparacao');

    const ctx = document.getElementById('chartComparacao').getContext('2d');
    const labels = dados.labels || [];
    const atual = dados.atual || {};
    const anterior = dados.anterior || {};

    const valoresAtual = labels.map((label) => Number(atual[label] || 0));
    const valoresAnterior = labels.map((label) => Number(anterior[label] || 0));

    chartsRelatrios['chartComparacao'] = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: labels,
            datasets: [
                {
                    label: 'Mês atual',
                    data: valoresAtual,
                    backgroundColor: 'rgba(16, 185, 129, 0.85)',
                    borderColor: '#10b981',
                    borderWidth: 1,
                    borderRadius: 6
                },
                {
                    label: 'Mês anterior',
                    data: valoresAnterior,
                    backgroundColor: 'rgba(239, 68, 68, 0.85)',
                    borderColor: '#ef4444',
                    borderWidth: 1,
                    borderRadius: 6
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: true,
            plugins: {
                legend: {
                    position: 'bottom',
                    labels: {
                        padding: 15,
                        font: { size: 12 }
                    }
                },
                tooltip: {
                    callbacks: {
                        label: function(context) {
                            return context.dataset.label + ': ' + context.parsed.y.toFixed(2) + ' €';
                        }
                    }
                }
            },
            scales: {
                x: {
                    stacked: false,
                    title: {
                        display: true,
                        text: 'Categorias'
                    }
                },
                y: {
                    beginAtZero: true,
                    ticks: {
                        callback: function(value) {
                            return value.toFixed(0) + ' €';
                        }
                    },
                    title: {
                        display: true,
                        text: 'Valor (€)'
                    }
                }
            }
        }
    });
}

function generateColors(count) {
    const colors = [
        '#2563eb', '#1d4ed8', '#06b6d4', '#10b981', '#f59e0b',
        '#ef4444', '#8b5cf6', '#ec4899', '#6366f1', '#14b8a6'
    ];
    const result = [];
    for (let i = 0; i < count; i++) {
        result.push(colors[i % colors.length]);
    }
    return result;
}

document.addEventListener('DOMContentLoaded', () => {
    initSidebarToggle();
    initYearSelect();
    carregarCategorias();
    planilhaManager = new PlanilhaManager();
    tableSorter = new TableSorter('gastosTable');

    const today = new Date().toISOString().split('T')[0];
    document.getElementById('data').value = today;
    window.recurringModal = new Modal('recurringModal');

    planilhaManager.setFormDisabled(true);
    planilhaManager.atualizarBotaoNova();
    switchTab(getInitialTab());
});
