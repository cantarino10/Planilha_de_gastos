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
            document.getElementById('quemgastou'),
            document.getElementById('data'),
            document.getElementById('recorrente'),
            document.querySelector('#formGasto button[type="submit"]')
        ].filter(Boolean);

        this.setFormDisabled(true);
        this.atualizarBotaoNova();

        if (this.form) {
            this.form.addEventListener('submit', (e) => this.handleAddGasto(e));
        }
    }

    setFormDisabled(disabled) {
        this.formFields.forEach((field) => {
            field.disabled = disabled;
        });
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

    setPlanilhaAtiva(planilhaId, mes, ano) {
        this.currentPlanilhaId = planilhaId;
        this.activeKey = `${mes}-${ano}`;
        this.setFormDisabled(false);
        this.atualizarBotaoNova();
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
                    categoria: formData.get('categoria'),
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
                <td colspan="6" style="text-align: center; padding: 40px; color: #94a3b8;">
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

        const datalist = document.getElementById('categoriasList');
        datalist.innerHTML = '';

        data.categorias.forEach(categoria => {
            const option = document.createElement('option');
            option.value = categoria;
            datalist.appendChild(option);
        });
    } catch (error) {
        console.error('Erro ao carregar categorias:', error);
    }
}

// ============================================
// INITIALIZATION
// ============================================
document.addEventListener('DOMContentLoaded', () => {
    initSidebarToggle();
    initYearSelect();
    carregarCategorias();
    planilhaManager = new PlanilhaManager();
    tableSorter = new TableSorter('gastosTable');

    // Data padrão de hoje
    const today = new Date().toISOString().split('T')[0];
    document.getElementById('data').value = today;

    // Inicializar modal de recorrentes
    window.recurringModal = new Modal('recurringModal');
    planilhaManager.setFormDisabled(true);
    planilhaManager.atualizarBotaoNova();
});
