/**
 * Todo App
 * A clean, localStorage-backed todo application.
 */
(function () {
  'use strict';

  // ── DOM references ──
  const form = document.getElementById('addForm');
  const input = document.getElementById('todoInput');
  const list = document.getElementById('todoList');
  const emptyState = document.getElementById('emptyState');
  const footer = document.getElementById('footer');
  const itemCount = document.getElementById('itemCount');
  const clearBtn = document.getElementById('clearCompleted');
  const dateDisplay = document.getElementById('dateDisplay');
  const filterBtns = document.querySelectorAll('.filter-btn');

  // ── State ──
  const STORAGE_KEY = 'todo-app-items';
  let todos = JSON.parse(localStorage.getItem(STORAGE_KEY)) || [];
  let currentFilter = 'all';

  // ── Init ──
  function init() {
    renderDate();
    render();
    bindEvents();
  }

  // ── Display today's date ──
  function renderDate() {
    const now = new Date();
    const options = { weekday: 'long', month: 'long', day: 'numeric' };
    dateDisplay.textContent = now.toLocaleDateString('en-US', options);
  }

  // ── Persistence ──
  function save() {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(todos));
  }

  // ── Render ──
  function render() {
    const filtered = getFilteredTodos();
    list.innerHTML = '';

    filtered.forEach(function (todo) {
      list.appendChild(createTodoElement(todo));
    });

    // Empty state
    const hasVisible = filtered.length > 0;
    emptyState.classList.toggle('visible', !hasVisible);

    // Footer
    const activeCount = todos.filter(function (t) { return !t.completed; }).length;
    const completedCount = todos.filter(function (t) { return t.completed; }).length;
    footer.classList.toggle('visible', todos.length > 0);
    itemCount.textContent = activeCount + ' item' + (activeCount !== 1 ? 's' : '') + ' left';
    clearBtn.style.display = completedCount > 0 ? 'inline-block' : 'none';
  }

  function getFilteredTodos() {
    if (currentFilter === 'active') {
      return todos.filter(function (t) { return !t.completed; });
    }
    if (currentFilter === 'completed') {
      return todos.filter(function (t) { return t.completed; });
    }
    return todos;
  }

  // ── Create a todo DOM element ──
  function createTodoElement(todo) {
    var li = document.createElement('li');
    li.className = 'todo-item' + (todo.completed ? ' completed' : '');
    li.dataset.id = todo.id;

    // Checkbox
    var checkbox = document.createElement('label');
    checkbox.className = 'todo-checkbox';
    var cb = document.createElement('input');
    cb.type = 'checkbox';
    cb.checked = todo.completed;
    cb.addEventListener('change', function () { toggleTodo(todo.id); });
    var checkmark = document.createElement('span');
    checkmark.className = 'checkmark';
    checkmark.innerHTML = '<svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="white" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"><polyline points="20 6 9 17 4 12"></polyline></svg>';
    checkbox.appendChild(cb);
    checkbox.appendChild(checkmark);

    // Text
    var text = document.createElement('span');
    text.className = 'todo-text';
    text.textContent = todo.text;
    text.addEventListener('dblclick', function () { startEdit(li, todo); });

    // Priority badge
    if (todo.priority && todo.priority !== 'none') {
      var badge = document.createElement('span');
      badge.className = 'priority-badge ' + todo.priority;
      badge.textContent = todo.priority;
      li.appendChild(checkbox);
      li.appendChild(text);
      li.appendChild(badge);
    } else {
      li.appendChild(checkbox);
      li.appendChild(text);
    }

    // Actions
    var actions = document.createElement('div');
    actions.className = 'todo-actions';

    // Edit button
    var editBtn = document.createElement('button');
    editBtn.className = 'action-btn';
    editBtn.title = 'Edit';
    editBtn.innerHTML = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"></path><path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"></path></svg>';
    editBtn.addEventListener('click', function () { startEdit(li, todo); });

    // Delete button
    var delBtn = document.createElement('button');
    delBtn.className = 'action-btn delete';
    delBtn.title = 'Delete';
    delBtn.innerHTML = '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><polyline points="3 6 5 6 21 6"></polyline><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2"></path></svg>';
    delBtn.addEventListener('click', function () { removeTodo(li, todo.id); });

    actions.appendChild(editBtn);
    actions.appendChild(delBtn);
    li.appendChild(actions);

    return li;
  }

  // ── Add todo ──
  function addTodo(text) {
    var todo = {
      id: Date.now().toString(36) + Math.random().toString(36).slice(2, 7),
      text: text.trim(),
      completed: false,
      priority: 'none',
      createdAt: new Date().toISOString()
    };
    todos.unshift(todo);
    save();
    render();
    input.value = '';
    input.focus();
  }

  // ── Toggle completed ──
  function toggleTodo(id) {
    todos = todos.map(function (t) {
      if (t.id === id) {
        return Object.assign({}, t, { completed: !t.completed });
      }
      return t;
    });
    save();
    render();
  }

  // ── Remove todo with animation ──
  function removeTodo(el, id) {
    el.classList.add('removing');
    setTimeout(function () {
      todos = todos.filter(function (t) { return t.id !== id; });
      save();
      render();
    }, 250);
  }

  // ── Inline editing ──
  function startEdit(li, todo) {
    var textEl = li.querySelector('.todo-text');
    if (!textEl) return;

    var editInput = document.createElement('input');
    editInput.type = 'text';
    editInput.className = 'todo-edit-input';
    editInput.value = todo.text;
    editInput.maxLength = 200;

    textEl.replaceWith(editInput);
    editInput.focus();
    editInput.setSelectionRange(editInput.value.length, editInput.value.length);

    function finishEdit() {
      var newText = editInput.value.trim();
      if (newText && newText !== todo.text) {
        todos = todos.map(function (t) {
          if (t.id === todo.id) {
            return Object.assign({}, t, { text: newText });
          }
          return t;
        });
        save();
      }
      render();
    }

    editInput.addEventListener('blur', finishEdit);
    editInput.addEventListener('keydown', function (e) {
      if (e.key === 'Enter') {
        editInput.blur();
      }
      if (e.key === 'Escape') {
        editInput.value = todo.text;
        editInput.blur();
      }
    });
  }

  // ── Clear completed ──
  function clearCompleted() {
    todos = todos.filter(function (t) { return !t.completed; });
    save();
    render();
  }

  // ── Event binding ──
  function bindEvents() {
    form.addEventListener('submit', function (e) {
      e.preventDefault();
      var text = input.value.trim();
      if (text) addTodo(text);
    });

    clearBtn.addEventListener('click', clearCompleted);

    filterBtns.forEach(function (btn) {
      btn.addEventListener('click', function () {
        filterBtns.forEach(function (b) { b.classList.remove('active'); });
        btn.classList.add('active');
        currentFilter = btn.dataset.filter;
        render();
      });
    });

    // Keyboard shortcut: focus input with /
    document.addEventListener('keydown', function (e) {
      if (e.key === '/' && document.activeElement !== input) {
        e.preventDefault();
        input.focus();
      }
    });
  }

  // ── Start ──
  document.addEventListener('DOMContentLoaded', init);
})();
