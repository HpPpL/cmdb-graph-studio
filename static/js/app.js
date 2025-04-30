// Глобальные переменные для графов и выбранного элемента
let typesNetwork, objectsNetwork;
let selectedElement = null;

// При загрузке документа – инициализируем графы, устанавливаем обработчики контекстного меню и загружаем данные
document.addEventListener('DOMContentLoaded', async () => {
  await initializeNetworks();
  setupContextMenus();
  await loadData();
  await loadTemplates();  // Загружаем шаблоны
  document.addEventListener('click', removeAllContextMenus);

  // Обработчик для раскрытия/сокрытия шаблонов
  const templatesToggleBtn = document.getElementById('templates-toggle-btn');
  const templatesTab = document.getElementById('templates-tab');
  templatesToggleBtn.addEventListener('click', () => {
    // Переключаем отображение раскрывающегося списка
    templatesTab.style.display = templatesTab.style.display === 'none' ? 'block' : 'none';
  });
});

// Функция для загрузки шаблонов
async function loadTemplates() {
  try {
    // Получаем список шаблонов из папки "templates" и "assets"
    const response = await fetch('/api/templates');
    if (!response.ok) throw new Error('Ошибка при загрузке шаблонов');
    const templates = await response.json();

    const templateContainer = document.getElementById('template-buttons');
    templateContainer.innerHTML = '';  // Очистить контейнер перед добавлением новых кнопок

    templates.forEach(template => {
      const button = document.createElement('button');
      button.classList.add('template-button');
      button.innerHTML = `<img src="${template.image}" alt="Template" class="template-button-image">`;

      // Обработчик для загрузки выбранного шаблона
      button.addEventListener('click', () => loadTemplate(template.template));

      templateContainer.appendChild(button);
    });
  } catch (error) {
    console.error('Ошибка при загрузке шаблонов:', error);
  }
}

// Функция для загрузки выбранного шаблона
async function loadTemplate(templateFile) {
  try {
    const response = await fetch(`/templates/${templateFile}`);
    if (!response.ok) throw new Error('Ошибка при загрузке шаблона');
    const data = await response.json();
    convertJSONToVis(data);
  } catch (error) {
    console.error('Ошибка при загрузке шаблона:', error);
  }
}

// Функция генерации уникального идентификатора для объектов
function generateId(prefix) {
  if (window.crypto && crypto.randomUUID) {
    return prefix + '_' + crypto.randomUUID();
  } else {
    return prefix + '_' + Date.now();
  }
}

// Общие настройки для узлов, ребер и физики
const commonOptions = {
  nodes: {
    shape: 'box',
    borderWidth: 2,
    font: { size: 14 },
    margin: 10
  },
  edges: {
    arrows: 'to',
    smooth: true
  },
  physics: { stabilization: true }
};

// Опции для графа типов
const typesOptions = {
  ...commonOptions,
  manipulation: {
    addEdge: (data, callback) => {
      // Для графа типов запрашиваем название связи у пользователя
      let label = prompt("Введите название связи (relationship):");
      if (!label) {
        callback(null);
        return;
      }
      data.label = label;
      data.attributes = {}; // пустой объект атрибутов по умолчанию
      callback(data);
      saveData();
    }
  },
  nodes: {
    ...commonOptions.nodes,
    color: {
      border: '#2196F3',
      background: '#E3F2FD',
      highlight: { border: '#1976D2', background: '#BBDEFB' }
    }
  }
};

// Опции для графа объектов
const objectsOptions = {
  ...commonOptions,
  manipulation: {
    addEdge: (data, callback) => {
      // Для графа объектов помечаем связь как относящуюся к объектам
      data.networkType = 'object';
      // Получаем исходный и целевой объект из набора объектов
      const fromNode = objectsNetwork.body.data.nodes.get(data.from);
      const toNode = objectsNetwork.body.data.nodes.get(data.to);
      if (!fromNode || !toNode) {
        callback(null);
        return;
      }
      // Получаем все связи из графа типов
      const typeEdges = typesNetwork.body.data.edges.get();
      // Ищем связь, где from соответствует типу fromNode, а to – типу toNode
      const typeEdge = typeEdges.find(edge => edge.from === fromNode.type && edge.to === toNode.type);
      if (!typeEdge) {
        alert('Связать объекты с типами "' + fromNode.type + '" и "' + toNode.type +
              '" нельзя, так как в графе типов нет такой направленной связи!');
        callback(null);
        return;
      }
      // Копируем название и атрибуты из типовой связи
      data.label = typeEdge.label;
      data.attributes = typeEdge.attributes ? { ...typeEdge.attributes } : {};
      data.color = { color: '#4CAF50' };
      callback(data);
      saveData();
    }
  },
  nodes: {
    ...commonOptions.nodes,
    color: {
      border: '#4CAF50',
      background: '#E8F5E9',
      highlight: { border: '#388E3C', background: '#C8E6C9' }
    }
  }
};

// Создаем графы: типы и объекты
function initializeNetworks() {
  // Создаем граф типов
  typesNetwork = new vis.Network(
    document.getElementById('types-network'),
    { nodes: new vis.DataSet(), edges: new vis.DataSet() },
    typesOptions
  );

  // Создаем граф объектов
  objectsNetwork = new vis.Network(
    document.getElementById('objects-network'),
    { nodes: new vis.DataSet(), edges: new vis.DataSet() },
    objectsOptions
  );

  // Обработчики кликов для графа типов – сначала проверяем узлы, затем ребра
  typesNetwork.on('click', (params) => {
    if (params.nodes.length) {
      selectedElement = typesNetwork.body.data.nodes.get(params.nodes[0]);
      selectedElement.network = 'type';
      updateEditPanel();
    } else if (params.edges.length) {
      selectedElement = typesNetwork.body.data.edges.get(params.edges[0]);
      selectedElement.network = 'type_edge';
      updateEditPanel();
    }
  });
  // Обработчики кликов для графа объектов
  objectsNetwork.on('click', (params) => {
    if (params.nodes.length) {
      selectedElement = objectsNetwork.body.data.nodes.get(params.nodes[0]);
      selectedElement.network = 'object';
      updateEditPanel();
    } else if (params.edges.length) {
      selectedElement = objectsNetwork.body.data.edges.get(params.edges[0]);
      selectedElement.network = 'object_edge';
      updateEditPanel();
    }
  });
}

// Функция загрузки данных с сервера
async function loadData() {
  try {
    const response = await fetch('/api/load');
    if (!response.ok) throw new Error('Ошибка при загрузке данных');
    const data = await response.json();
    convertJSONToVis(data);
  } catch (error) {
    console.error('Ошибка при загрузке данных:', error);
  }
}

// Установка обработчиков контекстного меню
function setupContextMenus() {
  typesNetwork.on('oncontext', (params) => {
    const nodeId = params.nodes.length ? params.nodes[0] : null;
    showContextMenu(params.event, nodeId, 'type');
  });
  objectsNetwork.on('oncontext', (params) => {
    const nodeId = params.nodes.length ? params.nodes[0] : null;
    showContextMenu(params.event, nodeId, 'object');
  });
}

// Удаление всех открытых контекстных меню
function removeAllContextMenus() {
  document.querySelectorAll('.context-menu').forEach(menu => menu.remove());
}

// Отображение контекстного меню
function showContextMenu(event, nodeId, graphType) {
  event.preventDefault();
  removeAllContextMenus();

  const menu = document.createElement('div');
  menu.className = 'context-menu';

  if (nodeId) {
    menu.innerHTML = `
      <div onclick="deleteNode('${nodeId}', '${graphType}')">Удалить</div>
      <div onclick="showRenamePrompt('${nodeId}', '${graphType}')">Переименовать</div>
    `;
  } else {
    if (graphType === 'type') {
      menu.innerHTML = `
        <div onclick="addNewType()">Добавить новый тип</div>
        <div onclick="exportFullGraph()">Экспортировать граф</div>
        <div onclick="importFullGraph()">Импортировать граф</div>
      `;
    } else if (graphType === 'object') {
      menu.innerHTML = `
        <div onclick="addNewObjectWithType()">Добавить новый объект</div>
        <div onclick="exportFullGraph()">Экспортировать граф</div>
        <div onclick="importFullGraph()">Импортировать граф</div>
      `;
    }
  }
  menu.style.left = event.clientX + 'px';
  menu.style.top = event.clientY + 'px';
  document.body.appendChild(menu);
}

// Обновление панели редактирования (код редактирования атрибутов и прочего оставляем без изменений)
function updateEditPanel() {
  if (!selectedElement) return;

  const titleEl = document.getElementById('prop-title');
  const nameLabel = document.getElementById('prop-name-label');
  const nameInput = document.getElementById('prop-name');
  const typeGroup = document.getElementById('type-group');
  const typeInput = document.getElementById('prop-type');
  const attributesList = document.getElementById('attributes-list');

  if (selectedElement.from !== undefined && selectedElement.to !== undefined) {
    titleEl.innerText = "Свойства связи";
    nameLabel.innerText = "Название связи:";
    nameInput.value = selectedElement.label || "";
    nameInput.oninput = (e) => {
      selectedElement.label = e.target.value;
      updateNetwork();
    };
    typeGroup.style.display = 'none';
  } else {
    titleEl.innerText = "Свойства объекта/типа";
    nameLabel.innerText = "Имя:";
    nameInput.value = selectedElement.name || "";
    nameInput.oninput = (e) => {
      selectedElement.name = e.target.value;
      selectedElement.label = e.target.value;
      updateNetwork();
    };
    if (selectedElement.network === 'object') {
      typeGroup.style.display = 'block';
      typeInput.value = selectedElement.type;
    } else {
      typeGroup.style.display = 'none';
    }
  }

  attributesList.innerHTML = "";
  if (!selectedElement.attributes) selectedElement.attributes = {};
  Object.entries(selectedElement.attributes).forEach(([key, value]) => {
    const attrDiv = document.createElement('div');
    attrDiv.className = 'attribute-item';
    attrDiv.innerHTML = `
      <input type="text" value="${key}" class="attr-key">
      <input type="text" value="${value}" class="attr-value">
      <button class="remove-attr-btn">&times;</button>
    `;
    const keyInput = attrDiv.querySelector('.attr-key');
    const valueInput = attrDiv.querySelector('.attr-value');
    const removeBtn = attrDiv.querySelector('.remove-attr-btn');

    keyInput.dataset.originalKey = key;
    keyInput.onblur = (e) => {
      const origKey = e.target.dataset.originalKey;
      updateAttribute(origKey, 'key', e.target.value);
      e.target.dataset.originalKey = e.target.value;
    };
    valueInput.onblur = (e) => updateAttribute(key, 'value', e.target.value);
    removeBtn.onclick = () => removeAttribute(key);

    attributesList.appendChild(attrDiv);
  });
}

function updateAttribute(oldKey, type, newValue) {
  if (!selectedElement.attributes) selectedElement.attributes = {};
  if (type === 'key') {
    if (newValue && newValue !== oldKey) {
      const value = selectedElement.attributes[oldKey];
      delete selectedElement.attributes[oldKey];
      selectedElement.attributes[newValue] = value;
    }
  } else {
    selectedElement.attributes[oldKey] = newValue;
  }
  updateNetwork();
}

function removeAttribute(key) {
  delete selectedElement.attributes[key];
  updateNetwork();
  updateEditPanel();
}

function updateNetwork() {
  if (!selectedElement || !selectedElement.network) {
    console.log("selectedElement или его network не определены", selectedElement);
    return;
  }
  if (selectedElement.from !== undefined && selectedElement.to !== undefined) {
    const network = (selectedElement.network === 'type_edge') ? typesNetwork : objectsNetwork;
    network.body.data.edges.update(selectedElement);
  } else {
    const network = (selectedElement.network === 'type') ? typesNetwork : objectsNetwork;
    selectedElement.label = selectedElement.name;
    network.body.data.nodes.update(selectedElement);
  }
  saveData();
}

function addNewType() {
  const typeName = prompt("Введите имя нового типа (оно будет уникальным):");
  if (!typeName) return;
  const existing = typesNetwork.body.data.nodes.get().find(n => n.name === typeName);
  if (existing) {
    alert("Тип с таким именем уже существует!");
    return;
  }
  const newNode = {
    id: typeName,
    name: typeName,
    label: typeName,
    attributes: {},
    instances: [],
    x: Math.random() * 30,
    y: Math.random() * 30,
    network: 'type'
  };
  typesNetwork.body.data.nodes.add(newNode);
  saveData();
}

function addNewObjectWithType() {
  const availableTypes = typesNetwork.body.data.nodes.get().map(n => n.name);
  if (availableTypes.length === 0) {
    alert("Сначала создайте хотя бы один тип!");
    return;
  }
  const typeChoice = prompt("Введите тип для нового объекта.\nДоступны: " + availableTypes.join(', '));
  if (!typeChoice || !availableTypes.includes(typeChoice)) {
    alert("Выбран неверный тип!");
    return;
  }
  const newId = generateId('object');
  const typeNode = typesNetwork.body.data.nodes.get(typeChoice);
  let defaultAttributes = {};
  if (typeNode && typeNode.attributes) {
    Object.keys(typeNode.attributes).forEach(key => {
      defaultAttributes[key] = "";
    });
  }
  const newNode = {
    id: newId,
    type: typeChoice,
    name: 'Новый объект',
    label: 'Новый объект',
    attributes: defaultAttributes,
    x: Math.random() * 30,
    y: Math.random() * 30,
    network: 'object'
  };
  objectsNetwork.body.data.nodes.add(newNode);
  const typeNodeForInstances = typesNetwork.body.data.nodes.get(typeChoice);
  if (typeNodeForInstances) {
    if (!typeNodeForInstances.instances) {
      typeNodeForInstances.instances = [];
    }
    typeNodeForInstances.instances.push(newId);
    typesNetwork.body.data.nodes.update(typeNodeForInstances);
  }
  saveData();
}

window.deleteNode = (nodeId, graphType) => {
  if (graphType === 'object') {
    const objNode = objectsNetwork.body.data.nodes.get(nodeId);
    if (objNode) {
      const typeNode = typesNetwork.body.data.nodes.get(objNode.type);
      if (typeNode && typeNode.instances) {
        typeNode.instances = typeNode.instances.filter(id => id !== nodeId);
        typesNetwork.body.data.nodes.update(typeNode);
      }
    }
    objectsNetwork.body.data.nodes.remove(nodeId);
  } else {
    typesNetwork.body.data.nodes.remove(nodeId);
  }
  if (selectedElement && selectedElement.id === nodeId) {
    selectedElement = null;
    document.getElementById('prop-name').value = '';
    document.getElementById('attributes-list').innerHTML = '';
    document.getElementById('type-group').style.display = 'none';
  }
  saveData();
};

window.showRenamePrompt = (nodeId, graphType) => {
  const newName = prompt('Введите новое имя:');
  if (newName) {
    const network = graphType === 'type' ? typesNetwork : objectsNetwork;
    if (nodeId && network.body.data.nodes.get(nodeId)) {
      const node = network.body.data.nodes.get(nodeId);
      node.name = newName;
      node.label = newName;
      network.body.data.nodes.update(node);
      if (selectedElement && selectedElement.id === nodeId) {
        selectedElement = node;
        updateEditPanel();
      }
    } else {
      const edge = network.body.data.edges.get(nodeId);
      edge.label = newName;
      network.body.data.edges.update(edge);
      if (selectedElement && selectedElement.id === nodeId) {
        selectedElement = edge;
        updateEditPanel();
      }
    }
    saveData();
  }
};

function exportFullGraph() {
  const data = convertVisToJSON();
  const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = "graph-export.json";
  a.click();
}

function importFullGraph() {
  let input = document.getElementById('importFile');
  if (!input) {
    input = document.createElement('input');
    input.type = 'file';
    input.id = 'importFile';
    input.style.display = 'none';
    document.body.appendChild(input);
  }
  input.onchange = (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = (ev) => {
      try {
        const json = JSON.parse(ev.target.result);
        convertJSONToVis(json);
        alert('Данные успешно импортированы!');
      } catch (error) {
        alert('Неверный формат JSON!');
      }
    };
    reader.readAsText(file);
  };
  input.click();
}

function convertVisToJSON() {
  const typeNodes = typesNetwork.body.data.nodes.get();
  const typeEdges = typesNetwork.body.data.edges.get();
  const typesArray = typeNodes.map(node => {
    const relationships = typeEdges
      .filter(edge => edge.from === node.id)
      .map(edge => ({
        target: edge.to,
        label: edge.label || "",
        attributes: edge.attributes || {}
      }));
    return {
      name: node.name || "",
      attributes: node.attributes || {},
      relationships: relationships,
      instances: node.instances || []
    };
  });

  const objectNodes = objectsNetwork.body.data.nodes.get();
  const objectEdges = objectsNetwork.body.data.edges.get();
  const objectsArray = objectNodes.map(node => {
    const relationships = objectEdges
      .filter(edge => edge.from === node.id)
      .map(edge => ({
        target: edge.to,
        label: edge.label || "",
        attributes: edge.attributes || {}
      }));
    return {
      id: node.id,
      type: node.type || "",
      name: node.name || "",
      attributes: node.attributes || {},
      relationships: relationships
    };
  });

  return {
    types: typesArray,
    objects: objectsArray
  };
}

function convertJSONToVis(data) {
  typesNetwork.body.data.nodes.clear();
  typesNetwork.body.data.edges.clear();
  objectsNetwork.body.data.nodes.clear();
  objectsNetwork.body.data.edges.clear();

  data.types.forEach(type => {
    typesNetwork.body.data.nodes.add({
      id: type.name,
      name: type.name,
      label: type.name,
      attributes: type.attributes,
      instances: type.instances || [],
      network: 'type'
    });
    type.relationships.forEach(rel => {
      typesNetwork.body.data.edges.add({
        from: type.name,
        to: rel.target,
        label: rel.label,
        attributes: rel.attributes,
        networkType: 'type'
      });
    });
  });

  data.objects.forEach(obj => {
    objectsNetwork.body.data.nodes.add({
      id: obj.id,
      type: obj.type,
      name: obj.name,
      label: obj.name,
      attributes: obj.attributes,
      network: 'object'
    });
    obj.relationships.forEach(rel => {
      objectsNetwork.body.data.edges.add({
        from: obj.id,
        to: rel.target,
        label: rel.label,
        attributes: rel.attributes,
        networkType: 'object'
      });
    });
  });
  saveData();
}

async function saveData() {
  try {
    const jsonData = convertVisToJSON();
    await fetch('/api/save', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(jsonData)
    });
  } catch (error) {
    console.error('Ошибка при сохранении данных:', error);
  }
}

function addAttribute() {
  if (!selectedElement) return;
  const newKey = 'attr_' + (Object.keys(selectedElement.attributes || {}).length + 1);
  if (!selectedElement.attributes) selectedElement.attributes = {};
  selectedElement.attributes[newKey] = "";
  updateNetwork();
  updateEditPanel();
}
// ——— Открытие/закрытие чата ——————————————————————————————
const chatToggle = document.getElementById('chat-toggle-btn');
const chatModal  = document.getElementById('chat-modal');
const chatClose  = document.getElementById('chat-close-btn');
const chatWindow = document.getElementById('chat-window');
const chatInput  = document.getElementById('chat-input');
const sendBtn    = document.getElementById('chat-send-btn');

chatToggle.addEventListener('click', () => {
  chatModal.style.display = 'flex';
  chatInput.focus();
});
chatClose.addEventListener('click', () => chatModal.style.display = 'none');
chatModal.addEventListener('click', e => {
  if (e.target === chatModal) chatModal.style.display = 'none';
});

// ——— Отправка сообщений ————————————————————————————————
sendBtn.addEventListener('click', sendMessage);
chatInput.addEventListener('keypress', e => {
  if (e.key === 'Enter') sendMessage();
});

async function sendMessage() {
  const text = chatInput.value.trim();
  if (!text) return;

  // Скрываем/удаляем welcome только при первом сообщении
  const welcomeEl = document.getElementById('welcome-message');
  if (welcomeEl) welcomeEl.remove();

  appendMessage(text, 'user');
  chatInput.value = '';

  const loader = showLoadingIndicator();
  try {
    const res = await fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: text })
    });
    const { answer } = await res.json();
    loader.remove();
    appendMessage(answer, 'assistant');
  } catch (err) {
    loader.remove();
    appendMessage('Ошибка при запросе к серверу', 'assistant');
    console.error(err);
  }
}


// ——— Отрисовка сообщений с аватарками и таймстампом ——————————————
function appendMessage(text, sender) {
  const msg = document.createElement('div');
  msg.classList.add('message', sender);

  const avatar = document.createElement('div');
  avatar.classList.add('avatar');
  const img = document.createElement('img');
  img.src = sender === 'user'
    ? '/static/images/user-avatar.png'
    : '/static/images/bot-avatar.png';
  avatar.appendChild(img);

  const body = document.createElement('div');
  body.classList.add('message-content');

  const bubble = document.createElement('div');
  bubble.classList.add('content');
  bubble.innerText = text;

  const ts = document.createElement('div');
  ts.classList.add('timestamp');
  ts.innerText = new Date().toLocaleTimeString();

  body.appendChild(bubble);
  body.appendChild(ts);

  msg.appendChild(avatar);
  msg.appendChild(body);
  chatWindow.appendChild(msg);
  chatWindow.scrollTop = chatWindow.scrollHeight;
}

// ——— Показать «загружающиеся точки» ——————————————————————————
function showLoadingIndicator() {
  const wrapper = document.createElement('div');
  wrapper.classList.add('message', 'assistant', 'loading');

  const avatar = document.createElement('div');
  avatar.classList.add('avatar');
  const img = document.createElement('img');
  img.src = '/static/images/bot-avatar.png';
  avatar.appendChild(img);

  const body = document.createElement('div');
  body.classList.add('message-content');

  const bubble = document.createElement('div');
  bubble.classList.add('content');
  bubble.innerHTML = '<div class="loading-dots"><span></span><span></span><span></span></div>';

  body.appendChild(bubble);
  wrapper.appendChild(avatar);
  wrapper.appendChild(body);
  chatWindow.appendChild(wrapper);
  chatWindow.scrollTop = chatWindow.scrollHeight;
  return wrapper;
}

// В самом низу вашего app.js

document.addEventListener('DOMContentLoaded', () => {
  // ——— Открытие/закрытие чата ——————————————————————————————
  const chatToggle = document.getElementById('chat-toggle-btn');
  const chatModal  = document.getElementById('chat-modal');
  const chatClose  = document.getElementById('chat-close-btn');
  const chatWindow = document.getElementById('chat-window');
  const chatInput  = document.getElementById('chat-input');
  const sendBtn    = document.getElementById('chat-send-btn');

  chatToggle.addEventListener('click', () => {
    chatModal.style.display = 'flex';
    chatInput.value = '';
    chatInput.focus();
  });
  chatClose.addEventListener('click', () => chatModal.style.display = 'none');
  chatModal.addEventListener('click', e => {
    if (e.target === chatModal) chatModal.style.display = 'none';
  });

  // ——— Отправка сообщений ————————————————————————————————
  sendBtn.addEventListener('click', sendMessage);
  chatInput.addEventListener('keypress', e => {
    if (e.key === 'Enter') sendMessage();
  });
}); // конец DOMContentLoaded

// ——— Собственно функция отправки ——————————————————————————
async function sendMessage() {
  const text = chatInput.value.trim();
  if (!text) return;

  // Скрываем welcome только при первом сообщении
  const welcomeEl = document.getElementById('welcome-message');
  if (welcomeEl) welcomeEl.remove();

  appendMessage(text, 'user');
  chatInput.value = '';

  const loader = showLoadingIndicator();
  let answer;
  try {
    const res = await fetch('/api/chat', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message: text })
    });
    const json = await res.json();
    answer = json.answer;
  } catch (err) {
    console.error(err);
    answer = 'Ошибка при запросе к серверу';
  }
  loader.remove();
  appendMessage(answer, 'assistant');

  // ——— Попытка выцепить JSON между первым '{' и последним '}' —————
  const start = answer.indexOf('{');
  const end   = answer.lastIndexOf('}');
  if (start !== -1 && end > start) {
    const jsonStr = answer.substring(start, end + 1);
    try {
      const data = JSON.parse(jsonStr);
      // Вешаем кнопку под последний ответ
      const lastBubble = document.querySelector(
        '#chat-window .message.assistant:last-child .content'
      );
      const btn = document.createElement('button');
      btn.textContent = 'Загрузить в граф';
      btn.className = 'load-graph-btn';
      btn.onclick = () => {
        convertJSONToVis(data);
        document.getElementById('chat-modal').style.display = 'none';
      };
      lastBubble.appendChild(btn);
    } catch (e) {
      // если JSON невалидный — просто молча выходим
    }
  }
}
