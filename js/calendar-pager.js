// Calendar pager: tela em duas paginas (>= 1024px).
//
// A vista principal sao as listas — Habitos | Atividades lado a lado. O
// calendario vive numa segunda pagina, a direita, e so aparece quando se pede:
//   ›  faixa na borda direita das listas   → calendario
//   ‹  faixa a esquerda da barra do calendario → listas
//   F  alterna entre as duas
//   →  na coluna Atividades (a mais a direita) → calendario
//   ←  no calendario → listas
// Arrastar um cartao e parar em cima de uma faixa tambem desliza, para se poder
// agendar (listas → calendario) ou desagendar (calendario → listas) arrastando.
//
// Abaixo de 1024px nao ha paginas: no telemovel o F troca para o separador do
// calendario (e volta); no tablet rola ate ao calendario (e volta ao topo).

const CalendarPagerManager = {
    DESKTOP_MIN_WIDTH: 1024,
    /** Tempo parado em cima de uma faixa, a arrastar, ate deslizar. */
    DRAG_DWELL_MS: 450,

    /** 'lists' | 'calendar'. Nao e gravado: ao abrir a app comeca-se sempre nas listas. */
    page: 'lists',

    /** Elementos de cada pagina (filhos diretos do .container). */
    LISTS_PAGE_IDS: ['app-bar', 'main-lists-view', 'stats-section', 'pager-to-calendar'],
    CALENDAR_PAGE_IDS: ['pager-to-lists', 'week-calendar-section'],

    _mq: null,
    _dragging: false,
    _dwellTimer: null,
    _lastMobileListTab: 0,

    /** Duas paginas so em ecra largo; abaixo disso o layout e o de sempre. */
    isPagedLayout() {
        if (!this._mq) {
            this._mq = window.matchMedia(`(min-width: ${this.DESKTOP_MIN_WIDTH}px)`);
        }
        return this._mq.matches;
    },

    /** O calendario esta a ocupar a tela (so faz sentido no layout em paginas). */
    isCalendarShown() {
        return this.isPagedLayout() && this.page === 'calendar';
    },

    init() {
        this.isPagedLayout();
        const onChange = () => this.sync();
        try {
            this._mq.addEventListener('change', onChange);
        } catch (err) {
            this._mq.addListener(onChange);
        }

        const next = document.getElementById('pager-to-calendar');
        const prev = document.getElementById('pager-to-lists');
        if (next) {
            next.addEventListener('click', () => this.show('calendar'));
            this.bindDragDwell(next, 'calendar');
        }
        if (prev) {
            prev.addEventListener('click', () => this.show('lists'));
            this.bindDragDwell(prev, 'lists');
        }

        const menuBtn = document.getElementById('menu-show-calendar');
        if (menuBtn) {
            menuBtn.addEventListener('click', () => this.show('calendar'));
        }

        // Durante um arrasto as duas paginas ficam "vivas" (sem inert) para o
        // cartao poder ser largado na outra depois de deslizar.
        document.addEventListener(
            'dragstart',
            () => {
                this._dragging = true;
                document.body.classList.add('pager-dragging');
                this.syncInert();
            },
            true
        );
        const endDrag = () => {
            if (!this._dragging) return;
            this._dragging = false;
            document.body.classList.remove('pager-dragging');
            this.cancelDwell();
            document.querySelectorAll('.pager-rail.is-drag-hover').forEach((el) => {
                el.classList.remove('is-drag-hover');
            });
            this.syncInert();
        };
        // `drop` tambem: se o cartao de origem for re-renderizado, o seu dragend
        // ja nao chega ao document
        document.addEventListener('dragend', endDrag, true);
        document.addEventListener('drop', endDrag, true);

        this.updateLabels();
        this.sync();
    },

    toggle() {
        if (!this.isPagedLayout()) {
            this.toggleCompact();
            return;
        }
        this.show(this.page === 'calendar' ? 'lists' : 'calendar');
    },

    show(page) {
        const target = page === 'calendar' ? 'calendar' : 'lists';
        if (!this.isPagedLayout()) {
            if (target === 'calendar') this.toggleCompact(true);
            return;
        }
        if (this.page === target) return;

        // o foco nao pode ficar numa pagina que sai da tela
        const leavingIds = target === 'calendar' ? this.LISTS_PAGE_IDS : this.CALENDAR_PAGE_IDS;
        const active = document.activeElement;
        if (active && active !== document.body) {
            const inLeaving = leavingIds.some((id) => {
                const el = document.getElementById(id);
                return el && el.contains(active);
            });
            if (inLeaving && typeof active.blur === 'function') active.blur();
        }
        if (target === 'calendar' && typeof closeHeaderMenu === 'function') {
            closeHeaderMenu();
        }

        this.page = target;
        this.sync();
    },

    sync() {
        const onCalendar = this.isCalendarShown();
        document.body.classList.toggle('pager-on-calendar', onCalendar);
        this.syncInert();
    },

    /** A pagina fora da tela fica inert: nem Tab, nem cliques, nem leitores de ecra. */
    syncInert() {
        const paged = this.isPagedLayout();
        const onCalendar = this.page === 'calendar';
        const hideLists = paged && onCalendar && !this._dragging;
        const hideCalendar = paged && !onCalendar && !this._dragging;
        const apply = (ids, inert) => {
            ids.forEach((id) => {
                const el = document.getElementById(id);
                if (!el) return;
                if (inert) el.setAttribute('inert', '');
                else el.removeAttribute('inert');
            });
        };
        apply(this.LISTS_PAGE_IDS, hideLists);
        apply(this.CALENDAR_PAGE_IDS, hideCalendar);
    },

    /**
     * Sem paginas (< 1024px): telemovel troca para o separador do calendario e
     * volta ao anterior; tablet rola ate ao calendario e volta ao topo.
     */
    toggleCompact(forceCalendar = false) {
        if (typeof MobileViewsManager !== 'undefined' && MobileViewsManager.isMobileLayout()) {
            const tab = MobileViewsManager.getTab();
            if (tab === 2 && !forceCalendar) {
                MobileViewsManager.setTab(this._lastMobileListTab || 0);
            } else if (tab !== 2) {
                this._lastMobileListTab = tab;
                MobileViewsManager.setTab(2);
            }
            return;
        }
        const cal = document.getElementById('week-calendar-section');
        if (!cal) return;
        const rect = cal.getBoundingClientRect();
        const calendarInView = rect.top < window.innerHeight * 0.5 && rect.bottom > 0;
        if (calendarInView && !forceCalendar) {
            window.scrollTo({ top: 0, behavior: 'smooth' });
        } else {
            cal.scrollIntoView({ behavior: 'smooth', block: 'start' });
        }
    },

    /** Parar em cima de uma faixa a arrastar um cartao desliza para a outra pagina. */
    bindDragDwell(rail, target) {
        rail.addEventListener('dragenter', () => {
            if (!this._dragging) return; // arrastos de fora (ficheiros) nao contam
            rail.classList.add('is-drag-hover');
            this.cancelDwell();
            this._dwellTimer = setTimeout(() => {
                this._dwellTimer = null;
                rail.classList.remove('is-drag-hover');
                this.show(target);
            }, this.DRAG_DWELL_MS);
        });
        rail.addEventListener('dragover', (e) => {
            if (!this._dragging) return;
            e.preventDefault();
            if (e.dataTransfer) e.dataTransfer.dropEffect = 'move';
        });
        rail.addEventListener('dragleave', (e) => {
            if (rail.contains(e.relatedTarget)) return;
            rail.classList.remove('is-drag-hover');
            this.cancelDwell();
        });
        rail.addEventListener('drop', (e) => {
            e.preventDefault();
            rail.classList.remove('is-drag-hover');
            this.cancelDwell();
            this.show(target);
        });
    },

    cancelDwell() {
        if (this._dwellTimer) {
            clearTimeout(this._dwellTimer);
            this._dwellTimer = null;
        }
    },

    /** Textos das faixas e do botao no menu ⋯ (chamado tambem ao mudar de idioma). */
    updateLabels() {
        if (typeof t !== 'function') return;
        const next = document.getElementById('pager-to-calendar');
        const nextLabel = document.getElementById('pager-to-calendar-label');
        const prev = document.getElementById('pager-to-lists');
        const prevLabel = document.getElementById('pager-to-lists-label');
        const menuBtn = document.getElementById('menu-show-calendar');

        if (nextLabel) nextLabel.textContent = t('calendarPageLabel');
        if (next) {
            next.title = t('calendarPageOpenTitle');
            next.setAttribute('aria-label', t('calendarPageOpenTitle'));
        }
        if (prevLabel) prevLabel.textContent = `${t('dailies')} · ${t('tasks')}`;
        if (prev) {
            prev.title = t('calendarPageBackTitle');
            prev.setAttribute('aria-label', t('calendarPageBackTitle'));
        }
        if (menuBtn) {
            menuBtn.textContent = `${t('calendarPageLabel')}  (F)`;
            menuBtn.title = t('calendarPageOpenTitle');
        }
    }
};
