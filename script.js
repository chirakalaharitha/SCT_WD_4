const taskInput = document.getElementById('taskInput');
const addBtn = document.getElementById('addBtn');
const prioritySelect = document.getElementById('prioritySelect');
const dateInput = document.getElementById('dateInput');
const categorySelect = document.getElementById('categorySelect');
const reminderSelect = document.getElementById('reminderSelect');
const notesInput = document.getElementById('notesInput');
const taskList = document.getElementById('taskList');
const emptyState = document.getElementById('emptyState');
const filterButtons = document.querySelectorAll('.filter-btn');
const themeButtons = document.querySelectorAll('.theme-btn');
const searchInput = document.getElementById('searchInput');
const exportBtn = document.getElementById('exportBtn');
const importBtn = document.getElementById('importBtn');
const importInput = document.getElementById('importInput');
const clearCompletedBtn = document.getElementById('clearCompletedBtn');
const sortByDateBtn = document.getElementById('sortByDateBtn');
const sortByPriorityBtn = document.getElementById('sortByPriorityBtn');

const notesModal = document.getElementById('notesModal');
const modalNotesTextarea = document.getElementById('modalNotesTextarea');
const closeNotesModal = document.getElementById('closeNotesModal');
const cancelNotesBtn = document.getElementById('cancelNotesBtn');
const saveNotesBtn = document.getElementById('saveNotesBtn');

const totalTasksElement = document.getElementById('totalTasks');
const completedTasksElement = document.getElementById('completedTasks');
const pendingTasksElement = document.getElementById('pendingTasks');
const urgentTasksElement = document.getElementById('urgentTasks');
const overdueTasksElement = document.getElementById('overdueTasks');

const tomorrow = new Date();
tomorrow.setDate(tomorrow.getDate() + 1);
tomorrow.setHours(12, 0, 0, 0);
dateInput.value = tomorrow.toISOString().slice(0, 16);

let tasks = JSON.parse(localStorage.getItem('todoTasks')) || [];
let currentFilter = 'all';
let draggedItem = null;
let currentTheme = localStorage.getItem('todoTheme') || 'default';
let currentSort = 'default';
let searchQuery = '';
let currentTaskForNotes = null;

function initApp() {
    applyTheme(currentTheme);
    updateStats();
    renderTasks();
    setupEventListeners();
    checkOverdueTasks();
    setupReminderAlerts();
}

function setupEventListeners() {
    addBtn.addEventListener('click', addTask);
    taskInput.addEventListener('keypress', e => {
        if (e.key === 'Enter') addTask();
    });

    filterButtons.forEach(button => {
        button.addEventListener('click', () => {
            filterButtons.forEach(btn => btn.classList.remove('active'));
            button.classList.add('active');
            currentFilter = button.getAttribute('data-filter');
            renderTasks();
        });
    });

    themeButtons.forEach(button => {
        button.addEventListener('click', () => {
            changeTheme(button.getAttribute('data-theme'));
        });
    });

    searchInput.addEventListener('input', e => {
        searchQuery = e.target.value.toLowerCase();
        renderTasks();
    });

    exportBtn.addEventListener('click', exportTasks);
    importBtn.addEventListener('click', () => importInput.click());
    importInput.addEventListener('change', importTasks);
    clearCompletedBtn.addEventListener('click', clearCompletedTasks);

    sortByDateBtn.addEventListener('click', () => {
        currentSort = currentSort === 'date-asc' ? 'date-desc' : 'date-asc';
        sortTasks();
        renderTasks();
    });

    sortByPriorityBtn.addEventListener('click', () => {
        currentSort = currentSort === 'priority-asc' ? 'priority-desc' : 'priority-asc';
        sortTasks();
        renderTasks();
    });

    closeNotesModal.addEventListener('click', closeNotesModalFunc);
    cancelNotesBtn.addEventListener('click', closeNotesModalFunc);
    saveNotesBtn.addEventListener('click', saveTaskNotes);

    setInterval(checkOverdueTasks, 60000);
}

function changeTheme(theme) {
    document.body.classList.remove('theme-default', 'theme-dark', 'theme-blue', 'theme-green', 'theme-pink');
    document.body.classList.add(`theme-${theme}`);
    themeButtons.forEach(btn => {
        btn.classList.toggle('active', btn.getAttribute('data-theme') === theme);
    });
    currentTheme = theme;
    localStorage.setItem('todoTheme', theme);
}

function applyTheme(theme) {
    document.body.classList.remove('theme-default', 'theme-dark', 'theme-blue', 'theme-green', 'theme-pink');
    document.body.classList.add(`theme-${theme}`);
}

function addTask() {
    const text = taskInput.value.trim();
    if (!text) return alert('Please enter a task!');

    const newTask = {
        id: Date.now(),
        text,
        priority: prioritySelect.value,
        dueDate: dateInput.value,
        category: categorySelect.value,
        reminder: reminderSelect.value,
        notes: notesInput.value,
        completed: false,
        createdAt: new Date().toISOString(),
        subtasks: [],
        tags: getTagsFromText(text)
    };

    tasks.unshift(newTask);
    saveTasks();
    renderTasks();
    updateStats();

    taskInput.value = '';
    notesInput.value = '';
    taskInput.focus();
}

function getTagsFromText(text) {
    return text.split(' ').filter(w => w.startsWith('#')).map(w => w.slice(1));
}

function toggleTask(id) {
    const task = tasks.find(t => t.id === id);
    if (task) {
        task.completed = !task.completed;
        saveTasks();
        renderTasks();
        updateStats();
    }
}

function editTask(id) {
    const task = tasks.find(t => t.id === id);
    if (!task) return;
    const newText = prompt('Edit task:', task.text);
    if (newText) {
        task.text = newText;
        task.tags = getTagsFromText(newText);
        saveTasks();
        renderTasks();
    }
}

function deleteTask(id) {
    if (confirm('Delete this task?')) {
        tasks = tasks.filter(t => t.id !== id);
        saveTasks();
        renderTasks();
        updateStats();
    }
}

function saveTasks() {
    localStorage.setItem('todoTasks', JSON.stringify(tasks));
}

function updateStats() {
    totalTasksElement.textContent = tasks.length;
    completedTasksElement.textContent = tasks.filter(t => t.completed).length;
    pendingTasksElement.textContent = tasks.filter(t => !t.completed).length;
    urgentTasksElement.textContent = tasks.filter(t => t.priority === 'urgent').length;
    overdueTasksElement.textContent = tasks.filter(t => isTaskOverdue(t)).length;
}

function isTaskOverdue(task) {
    return task.dueDate && !task.completed && new Date(task.dueDate) < new Date();
}

function checkOverdueTasks() {
    renderTasks();
    updateStats();
}

function getFilteredTasks() {
    let filtered = [...tasks];
    if (searchQuery) {
        filtered = filtered.filter(t =>
            t.text.toLowerCase().includes(searchQuery) ||
            t.notes.toLowerCase().includes(searchQuery)
        );
    }
    return filtered;
}

function sortTasks() {
    const order = { urgent: 0, high: 1, medium: 2, low: 3 };
    if (currentSort === 'priority-asc') tasks.sort((a, b) => order[a.priority] - order[b.priority]);
    if (currentSort === 'priority-desc') tasks.sort((a, b) => order[b.priority] - order[a.priority]);
}

function renderTasks() {
    const filteredTasks = getFilteredTasks();
    taskList.innerHTML = '';
    emptyState.style.display = filteredTasks.length ? 'none' : 'block';

    filteredTasks.forEach(task => {
        const li = document.createElement('li');
        li.className = `task-item ${task.completed ? 'completed' : ''}`;
        li.innerHTML = `
            <input type="checkbox" ${task.completed ? 'checked' : ''}>
            <span>${task.text}</span>
            <button onclick="editTask(${task.id})">Edit</button>
            <button onclick="deleteTask(${task.id})">Delete</button>
        `;
        li.querySelector('input').addEventListener('change', () => toggleTask(task.id));
        taskList.appendChild(li);
    });
}

function openNotesModal(id) {
    currentTaskForNotes = id;
    const task = tasks.find(t => t.id === id);
    modalNotesTextarea.value = task.notes || '';
    notesModal.style.display = 'flex';
}

function closeNotesModalFunc() {
    notesModal.style.display = 'none';
    currentTaskForNotes = null;
}

function saveTaskNotes() {
    const task = tasks.find(t => t.id === currentTaskForNotes);
    if (task) {
        task.notes = modalNotesTextarea.value;
        saveTasks();
        renderTasks();
        closeNotesModalFunc();
    }
}

function clearCompletedTasks() {
    tasks = tasks.filter(t => !t.completed);
    saveTasks();
    renderTasks();
    updateStats();
}

function exportTasks() {
    const data = JSON.stringify(tasks, null, 2);
    const link = document.createElement('a');
    link.href = 'data:application/json,' + encodeURIComponent(data);
    link.download = 'tasks.json';
    link.click();
}

function importTasks(e) {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = ev => {
        tasks = JSON.parse(ev.target.result);
        saveTasks();
        renderTasks();
        updateStats();
    };
    reader.readAsText(file);
}

function setupReminderAlerts() {}

document.addEventListener('DOMContentLoaded', initApp);