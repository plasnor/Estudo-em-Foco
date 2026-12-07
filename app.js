(() => {
  'use strict';

  const STORAGE_KEY = 'estudo-foco:tasks:v1';
  const MS_PER_DAY = 24 * 60 * 60 * 1000;

  const form = document.getElementById('task-form');
  const subjectInput = document.getElementById('subject-input');
  const topicInput = document.getElementById('topic-input');
  const deadlineInput = document.getElementById('deadline-input');
  const formError = document.getElementById('form-error');
  const taskList = document.getElementById('task-list');
  const emptyState = document.getElementById('empty-state');
  const emptyDescription = document.getElementById('empty-description');
  const storageWarning = document.getElementById('storage-warning');
  const statPending = document.getElementById('stat-pending');
  const statDone = document.getElementById('stat-done');
  const countAll = document.getElementById('count-all');
  const countPending = document.getElementById('count-pending');
  const countCompleted = document.getElementById('count-completed');
  const filterButtons = Array.from(document.querySelectorAll('.filter-btn'));
  const toast = document.getElementById('toast');
  const toastMessage = document.getElementById('toast-message');
  const toastUndo = document.getElementById('toast-undo');

  let tasks = [];
  let currentFilter = 'all';
  let lastDeletedTask = null;
  let toastTimerId = null;

  function isValidDateString(value) {
    if (typeof value !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(value)) {
      return false;
    }
    const [year, month, day] = value.split('-').map(Number);
    const parsed = new Date(year, month - 1, day);
    return (
      parsed.getFullYear() === year &&
      parsed.getMonth() === month - 1 &&
      parsed.getDate() === day
    );
  }

  function parseLocalDate(dateStr) {
    const [year, month, day] = dateStr.split('-').map(Number);
    return new Date(year, month - 1, day);
  }

  function formatDateBR(dateStr) {
    if (!isValidDateString(dateStr)) {
      return dateStr;
    }
    const [year, month, day] = dateStr.split('-');
    return `${day}/${month}/${year}`;
  }

  function getTodayISO() {
    const now = new Date();
    const year = now.getFullYear();
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }

  function getDaysUntil(dateStr) {
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const target = parseLocalDate(dateStr);
    return Math.round((target.getTime() - today.getTime()) / MS_PER_DAY);
  }

  function getDeadlineBadge(task) {
    if (task.completed) {
      return { label: 'Concluída', className: 'is-done' };
    }

    const diffDays = getDaysUntil(task.deadline);
    if (diffDays < 0) {
      const daysLate = Math.abs(diffDays);
      return {
        label: daysLate === 1 ? 'Atrasada 1 dia' : `Atrasada ${daysLate} dias`,
        className: 'is-overdue',
      };
    }
    if (diffDays === 0) {
      return { label: 'Vence hoje', className: 'is-soon' };
    }
    if (diffDays === 1) {
      return { label: 'Amanhã', className: 'is-soon' };
    }
    if (diffDays <= 3) {
      return { label: `Em ${diffDays} dias`, className: 'is-soon' };
    }
    return { label: `Em ${diffDays} dias`, className: '' };
  }

  function generateId() {
    if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
      return crypto.randomUUID();
    }
    return `task-${Date.now()}-${Math.random().toString(16).slice(2, 10)}`;
  }

  function sanitizeTask(raw) {
    if (!raw || typeof raw !== 'object') {
      return null;
    }
    const subject = typeof raw.subject === 'string' ? raw.subject.trim() : '';
    const topic = typeof raw.topic === 'string' ? raw.topic.trim() : '';
    const deadline = typeof raw.deadline === 'string' ? raw.deadline.trim() : '';
    if (!subject || !topic || !isValidDateString(deadline)) {
      return null;
    }
    return {
      id: typeof raw.id === 'string' && raw.id.trim() ? raw.id.trim() : generateId(),
      subject,
      topic,
      deadline,
      completed: Boolean(raw.completed),
      createdAt: Number.isFinite(raw.createdAt) ? raw.createdAt : Date.now(),
    };
  }

  function loadTasks() {
    try {
      const raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) {
        return [];
      }
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) {
        return [];
      }
      return parsed.map(sanitizeTask).filter(Boolean);
    } catch {
      storageWarning.hidden = false;
      return [];
    }
  }

  function saveTasks() {
    try {
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
      storageWarning.hidden = true;
    } catch {
      storageWarning.hidden = false;
    }
  }

  function sortTasks(list) {
    return [...list].sort((a, b) => {
      if (a.completed !== b.completed) {
        return a.completed ? 1 : -1;
      }
      if (a.deadline !== b.deadline) {
        return a.deadline.localeCompare(b.deadline);
      }
      return a.createdAt - b.createdAt;
    });
  }

  function getFilteredTasks() {
    const sorted = sortTasks(tasks);
    if (currentFilter === 'pending') {
      return sorted.filter((task) => !task.completed);
    }
    if (currentFilter === 'completed') {
      return sorted.filter((task) => task.completed);
    }
    return sorted;
  }

  function showFormError(message) {
    if (!message) {
      formError.hidden = true;
      formError.textContent = '';
      return;
    }
    formError.textContent = message;
    formError.hidden = false;
  }

  function showToast(message, allowUndo = false) {
    if (toastTimerId !== null) {
      window.clearTimeout(toastTimerId);
      toastTimerId = null;
    }
    toastMessage.textContent = message;
    toastUndo.hidden = !allowUndo;
    toast.hidden = false;

    toastTimerId = window.setTimeout(() => {
      toast.hidden = true;
      lastDeletedTask = null;
      toastTimerId = null;
    }, 5000);
  }

  function createTaskElement(task) {
    const item = document.createElement('li');
    item.className = task.completed ? 'task-item is-completed' : 'task-item';
    item.dataset.id = task.id;

    const topRow = document.createElement('div');
    topRow.className = 'task-top';

    const subjectTag = document.createElement('span');
    subjectTag.className = 'subject-tag';
    subjectTag.textContent = task.subject;

    const badgeInfo = getDeadlineBadge(task);
    const badge = document.createElement('span');
    badge.className = badgeInfo.className
      ? `deadline-badge ${badgeInfo.className}`
      : 'deadline-badge';
    badge.textContent = badgeInfo.label;

    topRow.append(subjectTag, badge);

    const topicEl = document.createElement('p');
    topicEl.className = 'task-topic';
    topicEl.textContent = task.topic;

    const metaRow = document.createElement('div');
    metaRow.className = 'task-meta';
    metaRow.textContent = `Prazo: ${formatDateBR(task.deadline)}`;

    const actions = document.createElement('div');
    actions.className = 'task-actions';

    const toggleBtn = document.createElement('button');
    toggleBtn.type = 'button';
    toggleBtn.className = task.completed ? 'btn btn-reopen' : 'btn btn-complete';
    toggleBtn.textContent = task.completed ? 'Reabrir' : 'Concluir';
    toggleBtn.setAttribute(
      'aria-label',
      task.completed ? `Reabrir tarefa ${task.topic}` : `Marcar tarefa ${task.topic} como concluída`
    );
    toggleBtn.addEventListener('click', () => toggleTask(task.id));

    const deleteBtn = document.createElement('button');
    deleteBtn.type = 'button';
    deleteBtn.className = 'btn btn-delete';
    deleteBtn.textContent = 'Excluir';
    deleteBtn.setAttribute('aria-label', `Excluir tarefa ${task.topic}`);
    deleteBtn.addEventListener('click', () => deleteTask(task.id));

    actions.append(toggleBtn, deleteBtn);
    item.append(topRow, topicEl, metaRow, actions);
    return item;
  }

  function updateStats() {
    const totalCount = tasks.length;
    const completedCount = tasks.filter((task) => task.completed).length;
    const pendingCount = totalCount - completedCount;

    statPending.textContent = String(pendingCount);
    statDone.textContent = String(completedCount);
    countAll.textContent = String(totalCount);
    countPending.textContent = String(pendingCount);
    countCompleted.textContent = String(completedCount);
  }

  function updateEmptyState(visibleCount) {
    emptyState.hidden = visibleCount > 0;
    if (visibleCount > 0) {
      return;
    }

    if (tasks.length === 0) {
      emptyDescription.textContent =
        'Cadastre sua primeira matéria e assunto para começar a se preparar para as provas.';
      return;
    }

    if (currentFilter === 'pending') {
      emptyDescription.textContent = 'Você concluiu todas as tarefas pendentes!';
      return;
    }

    if (currentFilter === 'completed') {
      emptyDescription.textContent = 'Nenhuma tarefa concluída ainda.';
      return;
    }

    emptyDescription.textContent = 'Nenhuma tarefa encontrada.';
  }

  function render() {
    updateStats();
    const visibleTasks = getFilteredTasks();
    taskList.replaceChildren(...visibleTasks.map(createTaskElement));
    updateEmptyState(visibleTasks.length);
  }

  function addTask(subject, topic, deadline) {
    tasks.push({
      id: generateId(),
      subject,
      topic,
      deadline,
      completed: false,
      createdAt: Date.now(),
    });
    saveTasks();
    render();
  }

  function toggleTask(id) {
    const target = tasks.find((task) => task.id === id);
    if (!target) {
      return;
    }
    target.completed = !target.completed;
    saveTasks();
    render();
    showToast(target.completed ? 'Tarefa marcada como concluída.' : 'Tarefa reaberta.');
  }

  function deleteTask(id) {
    const index = tasks.findIndex((task) => task.id === id);
    if (index === -1) {
      return;
    }
    const [removed] = tasks.splice(index, 1);
    lastDeletedTask = removed;
    saveTasks();
    render();
    showToast(`Tarefa "${removed.topic}" excluída.`, true);
  }

  function handleFormSubmit(event) {
    event.preventDefault();

    const subject = subjectInput.value.trim();
    const topic = topicInput.value.trim();
    const deadline = deadlineInput.value.trim();

    if (!subject) {
      showFormError('Informe a matéria da tarefa.');
      subjectInput.focus();
      return;
    }
    if (!topic) {
      showFormError('Informe o assunto que precisa estudar.');
      topicInput.focus();
      return;
    }
    if (!isValidDateString(deadline)) {
      showFormError('Escolha uma data limite válida.');
      deadlineInput.focus();
      return;
    }

    showFormError('');
    addTask(subject, topic, deadline);
    form.reset();
    deadlineInput.value = deadline;
    subjectInput.focus();
    showToast('Tarefa adicionada com sucesso.');
  }

  function handleFilterClick(button) {
    const filter = button.dataset.filter;
    if (!filter || filter === currentFilter) {
      return;
    }
    currentFilter = filter;
    filterButtons.forEach((btn) => {
      const isSelected = btn === button;
      btn.classList.toggle('is-active', isSelected);
      btn.setAttribute('aria-selected', String(isSelected));
    });
    render();
  }

  function handleUndoDelete() {
    if (!lastDeletedTask) {
      return;
    }
    tasks.push(lastDeletedTask);
    lastDeletedTask = null;
    if (toastTimerId !== null) {
      window.clearTimeout(toastTimerId);
      toastTimerId = null;
    }
    toast.hidden = true;
    saveTasks();
    render();
  }

  function init() {
    tasks = loadTasks();
    if (!deadlineInput.value) {
      deadlineInput.value = getTodayISO();
    }

    form.addEventListener('submit', handleFormSubmit);
    filterButtons.forEach((button) => {
      button.addEventListener('click', () => handleFilterClick(button));
    });
    toastUndo.addEventListener('click', handleUndoDelete);

    render();
  }

  init();
})();
