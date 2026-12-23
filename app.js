// Habitus Task Manager - Main Application
// Orchestrates all modules and initializes the application

// Initialize App
document.addEventListener('DOMContentLoaded', () => {
    // O idioma pode viver em i18n/<lang>.js — arrancar so depois de carregado
    initI18n(startApp);
});

function startApp() {
    // Initialize data manager
    DataManager.init();

    
    if (typeof WeekCalendarManager !== 'undefined') {
        try {
            WeekCalendarManager.init();
        } catch (err) {
            console.error('WeekCalendarManager.init failed:', err);
        }
    }

    if (typeof MobileViewsManager !== 'undefined') {
        try {
            MobileViewsManager.init();
        } catch (err) {
            console.error('MobileViewsManager.init failed:', err);
        }
    }
    
    // Check daily resets
    TasksManager.checkDailyResets();
    
    // Setup all event listeners
    setupEventListeners();
    
    // Initial render
    RenderManager.renderAll();

    if (typeof RemindersManager !== 'undefined') {
        RemindersManager.init();
    }

    setupWorkspace();
    setupHeaderMenu();
    setupShortcuts();
    setupHints();
}

/**
 * Botoes "?" : a diferenca entre habitos e atividades (ao lado de cada titulo) e a
 * ajuda da escrita rapida (dentro do menu ⋯). Simples toggle de um bloco.
 */
function setupHints() {
    const pairs = [
        ['dailies-hint-btn', 'dailies-hint'],
        ['tasks-hint-btn', 'tasks-hint'],
        ['help-quickadd-btn', 'help-quickadd']
    ];

    const closeAll = (except) => {
        pairs.forEach(([btnId, boxId]) => {
            if (boxId === except) return;
            const box = document.getElementById(boxId);
            const btn = document.getElementById(btnId);
            if (box) box.hidden = true;
            if (btn) btn.setAttribute('aria-expanded', 'false');
        });
    };

    pairs.forEach(([btnId, boxId]) => {
        const btn = document.getElementById(btnId);
        const box = document.getElementById(boxId);
        if (!btn || !box) return;
        btn.addEventListener('click', (e) => {
            e.stopPropagation();
            const open = box.hidden;
            closeAll(open ? boxId : null);
            box.hidden = !open;
            btn.setAttribute('aria-expanded', open ? 'true' : 'false');
        });
    });

    document.addEventListener('click', (e) => {
        if (!document.contains(e.target)) return;
        if (e.target.closest('.hint-popover, .hint-btn, .help-block, .help-toggle')) return;
        closeAll(null);
    });

    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape') closeAll(null);
    });
}

/**
 * Atalhos globais:
 *   /        pesquisar
 *   N        nova atividade      H  novo hábito
 *   F        mostrar / esconder o calendário (ver js/calendar-pager.js)
 *   Ctrl+Z   desfazer a última ação (a mesma do aviso com "Desfazer")
 *   Esc      limpar a pesquisa; no calendário, voltar às listas
 * As setas ← → (passar das listas ao calendário e voltar) vivem em keyboard-nav.js.
 */
function setupShortcuts() {
    const isTypingIn = (el) =>
        !!el &&
        (el.tagName === 'INPUT' ||
            el.tagName === 'TEXTAREA' ||
            el.tagName === 'SELECT' ||
            el.isContentEditable);

    const modalOpen = () =>
        [...document.querySelectorAll('.modal-overlay')].some((m) => m.style.display === 'flex');

    const pager = typeof CalendarPagerManager !== 'undefined' ? CalendarPagerManager : null;
    // pesquisa e campos de adicionar vivem na pagina das listas
    const toLists = () => {
        if (pager && pager.isCalendarShown()) pager.show('lists');
    };
    const inlineEditing = () =>
        typeof InlineEditManager !== 'undefined' &&
        (InlineEditManager.editingTaskId != null || InlineEditManager.editingDaysOfWeekTaskId != null);

    document.addEventListener('keydown', (e) => {
        const el = e.target;

        // Esc no campo de pesquisa limpa e devolve o foco à lista
        if (e.key === 'Escape' && el && el.id === 'global-search-input') {
            if (el.value) {
                e.preventDefault();
                el.value = '';
                FiltersManager.setGlobalSearchQuery('');
                RenderManager.renderAll();
            }
            el.blur();
            return;
        }

        // Ctrl/Cmd+Z desfaz a última ação (concluir, apagar…)
        if ((e.ctrlKey || e.metaKey) && !e.shiftKey && (e.key === 'z' || e.key === 'Z')) {
            if (isTypingIn(el)) return;
            if (Utils.lastUndo && typeof Utils.lastUndo.run === 'function') {
                e.preventDefault();
                Utils.lastUndo.run();
            }
            return;
        }

        if (isTypingIn(el) || modalOpen()) return;
        if (e.ctrlKey || e.metaKey || e.altKey) return;

        if ((e.key === 'f' || e.key === 'F') && pager && !inlineEditing()) {
            e.preventDefault();
            pager.toggle();
            return;
        }

        if (e.key === 'Escape' && pager && pager.isCalendarShown()) {
            const menuPanel = document.getElementById('header-menu-panel');
            if (!menuPanel || menuPanel.hidden) {
                e.preventDefault();
                pager.show('lists');
            }
            return;
        }

        if (e.key === '/') {
            const search = document.getElementById('global-search-input');
            if (search) {
                e.preventDefault();
                toLists();
                search.focus();
                search.select();
            }
            return;
        }

        if (e.key === 'n' || e.key === 'N') {
            const input = document.getElementById('add-task-input');
            if (input) {
                e.preventDefault();
                toLists();
                input.focus();
            }
            return;
        }

        if (e.key === 'h' || e.key === 'H') {
            const input = document.getElementById('add-daily-input');
            if (input) {
                e.preventDefault();
                toLists();
                input.focus();
            }
        }
    });
}

/**
 * Workspace (>= 1024px): tela em duas paginas — listas (Habitos | Atividades lado
 * a lado) e, a direita, o calendario, que so desliza para a vista quando se pede
 * (ver js/calendar-pager.js). Substitui o divisor arrastavel e o "Trocar lados".
 */
function setupWorkspace() {
    document.body.classList.add('workspace');

    // preferencias do layout antigo (divisor e lados) ja nao se aplicam
    try {
        localStorage.removeItem('habitus-workspace-split');
        localStorage.removeItem('habitus-workspace-side');
    } catch (e) {
        /* ignore */
    }

    if (typeof CalendarPagerManager !== 'undefined') {
        CalendarPagerManager.init();
    }

    // o calendario abre ja centrado na hora atual
    requestAnimationFrame(() => requestAnimationFrame(scrollCalendarToNow));
}

/** Fecha o painel do menu ⋯ */
function closeHeaderMenu() {
    const panel = document.getElementById('header-menu-panel');
    const btn = document.getElementById('header-menu-btn');
    if (panel) panel.hidden = true;
    if (btn) btn.setAttribute('aria-expanded', 'false');
}

/** Menu "⋯" do header: idioma, densidade, lembretes, exportar/importar */
function setupHeaderMenu() {
    const btn = document.getElementById('header-menu-btn');
    const panel = document.getElementById('header-menu-panel');
    if (!btn || !panel) return;

    const close = () => {
        panel.hidden = true;
        btn.setAttribute('aria-expanded', 'false');
    };
    const open = () => {
        panel.hidden = false;
        btn.setAttribute('aria-expanded', 'true');
    };

    btn.addEventListener('click', (e) => {
        e.stopPropagation();
        panel.hidden ? open() : close();
    });

    document.addEventListener('click', (e) => {
        if (panel.hidden) return;
        // Um clique dentro do menu pode disparar um re-render (tags, filtros) que
        // substitui o proprio elemento clicado: nesse caso ele ja nao esta no
        // documento e o closest() falharia, fechando o painel sem querer.
        if (!document.contains(e.target)) return;
        if (e.target.closest('#header-menu')) return;
        close();
    });

    document.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && !panel.hidden) close();
    });

    const completedBtn = document.getElementById('menu-toggle-completed');
    if (completedBtn) {
        completedBtn.addEventListener('click', () => toggleCompletedSections());
    }

    const scheduledBtn = document.getElementById('menu-toggle-scheduled');
    if (scheduledBtn) {
        scheduledBtn.addEventListener('click', () => toggleScheduledSection());
    }

    const deleteBtn = document.getElementById('menu-delete-completed');
    if (deleteBtn) {
        deleteBtn.addEventListener('click', () => {
            deleteCompletedWithUndo('todo');
            deleteCompletedWithUndo('daily');
        });
    }

}

/** Centra a grelha do calendario na hora atual */
function scrollCalendarToNow() {
    const scroller = document.getElementById('week-calendar-root');
    if (!scroller || typeof WeekCalendarManager === 'undefined') return;
    const timeline = scroller.querySelector('.week-cal-timeline');
    if (!timeline) return;
    let pct = 0;
    try {
        pct = WeekCalendarManager.nowLineTopPct();
    } catch (e) {
        return;
    }
    if (typeof pct !== 'number' || isNaN(pct)) return;
    // Posicao do "agora" relativa ao conteudo do scroller
    const scrollerTop = scroller.getBoundingClientRect().top - scroller.scrollTop;
    const tlRect = timeline.getBoundingClientRect();
    const y = tlRect.top - scrollerTop + (tlRect.height * pct) / 100;
    const headers = scroller.querySelector('.week-cal-day-headers');
    const headerH = headers ? headers.getBoundingClientRect().height : 0;
    const usable = Math.max(80, scroller.clientHeight - headerH);
    scroller.scrollTop = Math.max(0, y - headerH - usable / 2);
}

function setupEventListeners() {
    // Add task/daily - create with title from input (Enter or click +)
    const addTaskInput = document.getElementById('add-task-input');
    const addTaskBtn = document.getElementById('add-task-btn');
    const addDailyInput = document.getElementById('add-daily-input');
    const addDailyBtn = document.getElementById('add-daily-btn');
    
    const handleAddTask = () => {
        const title = addTaskInput.value.trim();
        InlineEditManager.createTaskDirectly('todo', title);
        addTaskInput.value = '';
    };
    
    const handleAddDaily = () => {
        const title = addDailyInput.value.trim();
        InlineEditManager.createTaskDirectly('daily', title);
        addDailyInput.value = '';
    };
    
    addTaskBtn.addEventListener('click', handleAddTask);
    addTaskInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            handleAddTask();
        }
    });
    
    addDailyBtn.addEventListener('click', handleAddDaily);
    addDailyInput.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            handleAddDaily();
        }
    });
    
    // Setup module event listeners
    ModalManager.setupEventListeners();
    PomodoroManager.setupEventListeners();
    ExportImportManager.setupEventListeners();
    KeyboardNavManager.init();

    if (typeof RemindersManager !== 'undefined') {
        RemindersManager.setupToggleButton();
    }

    const globalSearchInput = document.getElementById('global-search-input');
    let globalSearchDebounce = null;
    if (globalSearchInput) {
        globalSearchInput.addEventListener('input', () => {
            clearTimeout(globalSearchDebounce);
            globalSearchDebounce = setTimeout(() => {
                FiltersManager.setGlobalSearchQuery(globalSearchInput.value);
                RenderManager.renderAll();
            }, 200);
        });
    }
}

/** Apaga as concluidas de um tipo e oferece Desfazer (restaura os objetos originais) */
function deleteCompletedWithUndo(taskType) {
    const removed = DataManager.appData.tasks.filter(
        (x) => x.task_type === taskType && x.status === 'done' && !x.is_deleted
    );
    if (removed.length === 0) return;

    TasksManager.deleteCompletedTasks(taskType);
    RenderManager.renderAll();

    Utils.showActionToast({
        message: `${t('completedDeleted')} (${removed.length})`,
        actionLabel: t('undo'),
        timeoutMs: 6000,
        tone: 'error',
        onAction: () => {
            removed.forEach((x) => DataManager.appData.tasks.push(x));
            DataManager.saveData();
            RenderManager.renderAll();
        }
    });
}

// As concluidas (e os habitos agendados) alternam-se pelo menu ⋯, nao por
// botoes dentro das colunas — nao e todos os dias que se quer ve-las.
function toggleCompletedSections() {
    const on = !(RenderManager.sectionOpen.todoCompleted && RenderManager.sectionOpen.dailyCompleted);
    RenderManager.sectionOpen.todoCompleted = on;
    RenderManager.sectionOpen.dailyCompleted = on;
    RenderManager.renderAll();
}

function toggleScheduledSection() {
    RenderManager.sectionOpen.dailyScheduled = !RenderManager.sectionOpen.dailyScheduled;
    RenderManager.renderAll();
}

/** Rotulos e contagens dos controlos de vista no menu ⋯ */
function updateMenuViewControls() {
    const tasks = (DataManager.getAllTasks() || []).filter((x) => !x.is_deleted);
    const completed = tasks.filter((x) => x.status === 'done').length;
    const scheduled = tasks.filter(
        (x) =>
            x.task_type === 'daily' &&
            typeof TasksManager !== 'undefined' &&
            TasksManager.dailyListBucket(x) === 'scheduled'
    ).length;

    const hBtn = document.getElementById('help-quickadd-btn');
    if (hBtn) hBtn.textContent = `? ${t('helpQuickAddBtn')}`;
    const aLink = document.getElementById('about-link');
    if (aLink) aLink.textContent = `ⓘ ${t('aboutLabel')}`;

    if (typeof CalendarPagerManager !== 'undefined') CalendarPagerManager.updateLabels();

    const cBtn = document.getElementById('menu-toggle-completed');
    const sBtn = document.getElementById('menu-toggle-scheduled');
    const dBtn = document.getElementById('menu-delete-completed');

    if (cBtn) {
        const on = !!RenderManager.sectionOpen.todoCompleted;
        cBtn.textContent = `${t('completedLabel')} (${completed})`;
        cBtn.classList.toggle('is-active', on);
        cBtn.setAttribute('aria-pressed', on ? 'true' : 'false');
        cBtn.disabled = completed === 0;
    }
    if (sBtn) {
        const on = !!RenderManager.sectionOpen.dailyScheduled;
        sBtn.textContent = `${t('scheduledLabel')} (${scheduled})`;
        sBtn.classList.toggle('is-active', on);
        sBtn.setAttribute('aria-pressed', on ? 'true' : 'false');
        sBtn.disabled = scheduled === 0;
    }
    if (dBtn) {
        dBtn.textContent = t('deleteCompleted');
        dBtn.disabled = completed === 0;
    }
}

// Update UI when language changes
const originalUpdateUI = updateUI;
window.updateUI = function() {
    originalUpdateUI();
    // Update export/import button titles
    if (typeof ExportImportManager !== 'undefined' && ExportImportManager.syncLabels) {
        ExportImportManager.syncLabels();
    } else {
        const exportBtn = document.getElementById('export-btn');
        const importBtn = document.getElementById('import-btn');
        const importClipboardBtn = document.getElementById('import-clipboard-btn');
        if (exportBtn) exportBtn.title = t('export');
        if (importBtn) importBtn.title = t('importFile');
        if (importClipboardBtn) importClipboardBtn.title = t('importClipboard');
    }

    if (typeof RemindersManager !== 'undefined') {
        RemindersManager.syncToggleButton();
    }
    
    if (typeof MobileViewsManager !== 'undefined') {
        MobileViewsManager.updateTabLabels();
    }
    RenderManager.renderAll();
};
