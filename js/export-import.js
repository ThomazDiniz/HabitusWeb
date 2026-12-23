// Export/Import Module
// Handles JSON export and import functionality (file and clipboard)

const ExportImportManager = {
    // Export tasks to JSON
    exportTasks() {
        const activeTasks = DataManager.appData.tasks.filter(t => !t.is_deleted);
        const exportData = {
            summary: {
                total_tasks: activeTasks.length,
                todos: activeTasks.filter(t => t.task_type === 'todo').length,
                dailies: activeTasks.filter(t => t.task_type === 'daily').length,
                export_date: new Date().toISOString()
            },
            tasks: activeTasks
        };
        
        const json = JSON.stringify(exportData, null, 2);
        
        navigator.clipboard.writeText(json).then(() => {
            Utils.showToast(t('exportSuccess'), 'success');
        }).catch(() => {
            // Fallback: create download
            const blob = new Blob([json], { type: 'application/json' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = `habitus-export-${new Date().toISOString().split('T')[0]}.json`;
            a.click();
            URL.revokeObjectURL(url);
            Utils.showToast(t('exportSuccess'), 'success');
        });
    },

    // Parse and merge tasks from a JSON string (used by both file and clipboard import)
    importFromJsonString(rawText, emptyMessageKey = 'importError') {
        const text = typeof rawText === 'string' ? rawText.trim() : '';
        if (!text) {
            Utils.showToast(t(emptyMessageKey), 'error');
            return false;
        }

        try {
            const imported = JSON.parse(text);
            const importedTasks = Array.isArray(imported)
                ? imported
                : (imported && Array.isArray(imported.tasks) ? imported.tasks : null);

            if (!importedTasks || !importedTasks.every(item => item && typeof item === 'object' && !Array.isArray(item))) {
                Utils.showToast(t('importError'), 'error');
                return false;
            }

            // Merge with existing tasks, avoiding duplicates
            importedTasks.forEach(rawTask => {
                const taskId = rawTask.id != null ? rawTask.id : DataManager.generateId();
                const exists = DataManager.appData.tasks.find(existing => DataManager.sameId(existing.id, taskId));
                if (!exists) {
                    const m = rawTask.meta && typeof rawTask.meta === 'object' ? rawTask.meta : {};
                    DataManager.appData.tasks.push({
                        ...rawTask,
                        id: taskId,
                        due_time: rawTask.due_time != null ? rawTask.due_time : null,
                        meta: {
                            tags: Array.isArray(m.tags) ? m.tags : [],
                            days_of_week: Array.isArray(m.days_of_week) ? m.days_of_week : [],
                            ...(typeof m.duration_minutes !== 'undefined'
                                ? { duration_minutes: m.duration_minutes }
                                : {})
                        },
                        subtasks: Array.isArray(rawTask.subtasks) ? rawTask.subtasks : []
                    });
                }
            });

            DataManager.saveData();

            // Trigger re-render
            if (typeof RenderManager !== 'undefined') {
                RenderManager.renderAll();
            }

            Utils.showToast(t('importSuccess'), 'success');
            return true;
        } catch (err) {
            Utils.showToast(t('importError'), 'error');
            return false;
        }
    },
    
    // Import tasks from JSON file
    importTasks() {
        document.getElementById('import-file').click();
    },
    
    // Handle file import
    handleFileImport(e) {
        const file = e.target.files[0];
        if (!file) return;
        
        const reader = new FileReader();
        reader.onload = (event) => {
            this.importFromJsonString(event.target.result);
        };
        reader.readAsText(file);
        e.target.value = ''; // Reset input
    },

    // Open clipboard import modal
    openClipboardImportModal() {
        if (typeof closeHeaderMenu === 'function') {
            closeHeaderMenu();
        }
        const modal = document.getElementById('import-clipboard-modal');
        const textarea = document.getElementById('import-clipboard-textarea');
        if (!modal || !textarea) return;

        textarea.value = '';
        modal.style.display = 'flex';
        requestAnimationFrame(() => textarea.focus());
    },

    // Close clipboard import modal
    closeClipboardImportModal() {
        const modal = document.getElementById('import-clipboard-modal');
        if (modal) {
            modal.style.display = 'none';
        }
    },

    // Read text from system clipboard into the textarea
    pasteFromClipboard() {
        const textarea = document.getElementById('import-clipboard-textarea');
        if (!textarea) return;

        if (!navigator.clipboard || typeof navigator.clipboard.readText !== 'function') {
            Utils.showToast(t('importClipboardReadError'), 'error');
            textarea.focus();
            return;
        }

        navigator.clipboard.readText().then((text) => {
            if (!text || !text.trim()) {
                Utils.showToast(t('importClipboardEmpty'), 'error');
                textarea.focus();
                return;
            }
            textarea.value = text;
            textarea.focus();
        }).catch(() => {
            Utils.showToast(t('importClipboardReadError'), 'error');
            textarea.focus();
        });
    },

    // Confirm import from clipboard textarea
    confirmClipboardImport() {
        const textarea = document.getElementById('import-clipboard-textarea');
        if (!textarea) return;

        if (this.importFromJsonString(textarea.value, 'importClipboardEmpty')) {
            this.closeClipboardImportModal();
        }
    },

    // Sync button tooltips and aria-labels with active language
    syncLabels() {
        const exportBtn = document.getElementById('export-btn');
        const importBtn = document.getElementById('import-btn');
        const importClipboardBtn = document.getElementById('import-clipboard-btn');

        if (exportBtn) {
            exportBtn.title = t('export');
            exportBtn.setAttribute('aria-label', t('export'));
        }
        if (importBtn) {
            importBtn.title = t('importFile');
            importBtn.setAttribute('aria-label', t('importFile'));
        }
        if (importClipboardBtn) {
            importClipboardBtn.title = t('importClipboard');
            importClipboardBtn.setAttribute('aria-label', t('importClipboard'));
        }
    },
    
    // Setup event listeners
    setupEventListeners() {
        const exportBtn = document.getElementById('export-btn');
        const importBtn = document.getElementById('import-btn');
        const importClipboardBtn = document.getElementById('import-clipboard-btn');
        const importFile = document.getElementById('import-file');
        const modal = document.getElementById('import-clipboard-modal');
        const closeBtn = document.getElementById('close-import-clipboard-modal');
        const cancelBtn = document.getElementById('cancel-import-clipboard-btn');
        const confirmBtn = document.getElementById('confirm-import-clipboard-btn');
        const pasteBtn = document.getElementById('paste-clipboard-btn');
        const textarea = document.getElementById('import-clipboard-textarea');

        this.syncLabels();
        
        if (exportBtn) {
            exportBtn.addEventListener('click', () => this.exportTasks());
        }
        
        if (importBtn) {
            importBtn.addEventListener('click', () => this.importTasks());
        }

        if (importClipboardBtn) {
            importClipboardBtn.addEventListener('click', () => this.openClipboardImportModal());
        }
        
        if (importFile) {
            importFile.addEventListener('change', (e) => this.handleFileImport(e));
        }

        if (closeBtn) {
            closeBtn.addEventListener('click', () => this.closeClipboardImportModal());
        }

        if (cancelBtn) {
            cancelBtn.addEventListener('click', () => this.closeClipboardImportModal());
        }

        if (confirmBtn) {
            confirmBtn.addEventListener('click', () => this.confirmClipboardImport());
        }

        if (pasteBtn) {
            pasteBtn.addEventListener('click', () => this.pasteFromClipboard());
        }

        if (modal) {
            modal.addEventListener('click', (e) => {
                if (e.target.id === 'import-clipboard-modal') {
                    this.closeClipboardImportModal();
                }
            });
        }

        if (textarea) {
            textarea.addEventListener('keydown', (e) => {
                if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
                    e.preventDefault();
                    this.confirmClipboardImport();
                }
            });
        }

        document.addEventListener('keydown', (e) => {
            if (e.key === 'Escape' && modal && modal.style.display === 'flex') {
                e.preventDefault();
                this.closeClipboardImportModal();
            }
        });
    }
};
