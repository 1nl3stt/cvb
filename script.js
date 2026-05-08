let apps = []
let currentCategory = 'all'
let favorites = JSON.parse(localStorage.getItem('favorites') || '[]')
let chatHistory = []
let chatModelHistory = []

const OPENROUTER_API = 'https://openrouter.ai/api/v1/chat/completions'

function showTab(tab) {
  document.querySelectorAll('.container').forEach(c => c.style.display = 'none')
  const el = document.getElementById('tab-' + tab)
  if (el) el.style.display = 'block'

  document.querySelectorAll('header nav a').forEach(a => a.classList.remove('active'))
  const link = document.getElementById('tab' + tab.charAt(0).toUpperCase() + tab.slice(1) + 'Link')
  if (link) link.classList.add('active')

  localStorage.setItem('activeTab', tab)
  if (tab === 'chat') loadChatModels()
  if (tab === 'image') loadImageModels()
}

async function loadApps() {
  try {
    const res = await fetch('apps.json')
    if (!res.ok) throw new Error('HTTP ' + res.status)
    const text = await res.text()
    apps = JSON.parse(text)
    if (!Array.isArray(apps)) throw new Error('not array')
  } catch {
    try { apps = JSON.parse(localStorage.getItem('apps') || '[]') }
    catch { apps = [] }
  }
  render()
}

function render() {
  const container = document.getElementById('apps')
  const empty = document.getElementById('emptyState')
  if (!container) return
  const searchTerm = (document.getElementById('searchInput')?.value || '').toLowerCase()
  const sortBy = document.getElementById('sortSelect')?.value || 'newest'

  let filtered = apps.filter(a => {
    const matchCat = currentCategory === 'all' || a.category === currentCategory
    const matchSearch = a.title.toLowerCase().includes(searchTerm) ||
      a.description.toLowerCase().includes(searchTerm)
    return matchCat && matchSearch
  })

  filtered.sort((a, b) => {
    switch (sortBy) {
      case 'newest': return new Date(b.createdAt || 0) - new Date(a.createdAt || 0)
      case 'oldest': return new Date(a.createdAt || 0) - new Date(b.createdAt || 0)
      case 'az': return a.title.localeCompare(b.title)
      case 'za': return b.title.localeCompare(a.title)
      default: return 0
    }
  })

  if (filtered.length === 0) {
    container.innerHTML = ''
    if (empty) empty.style.display = 'block'
    return
  }
  if (empty) empty.style.display = 'none'

  container.innerHTML = filtered.map(a => {
    const isFav = favorites.includes(a.id)
    const cats = a.category ? `<span class="category-tag">${a.category}</span>` : ''
    return `
      <div class="card">
        <button class="fav-btn ${isFav ? 'favorited' : ''}" onclick="toggleFavorite('${a.id}')">
          ${isFav ? '♥' : '♡'}
        </button>
        <img src="${a.image}" alt="${a.title}" loading="lazy" onerror="this.src='https://picsum.photos/500/300'">
        <div class="card-content">
          ${cats}
          <h2>${a.title}</h2>
          <p>${a.description}</p>
          <div class="card-actions">
            <a href="${a.url}" target="_blank">Aç</a>
          </div>
        </div>
      </div>
    `
  }).join('')
}

function renderCategories() {
  const cats = ['all', ...new Set(apps.map(a => a.category))]
  const container = document.getElementById('categories')
  if (!container) return
  const labels = { all: 'Tümü', chat: 'Sohbet', image: 'Görsel', text: 'Metin', code: 'Kod', music: 'Müzik', video: 'Video', other: 'Diğer' }

  container.innerHTML = cats.map(c =>
    `<button class="category-btn ${c === currentCategory ? 'active' : ''}" onclick="filterCategory('${c}')">
      ${labels[c] || c}
    </button>`
  ).join('')
}

function filterCategory(cat) {
  currentCategory = cat
  renderCategories()
  render()
}

function toggleFavorite(id) {
  const idx = favorites.indexOf(id)
  if (idx > -1) favorites.splice(idx, 1)
  else favorites.push(id)
  localStorage.setItem('favorites', JSON.stringify(favorites))
  render()
}

// OpenRouter API Key Management
function getOpenRouterKey() {
  let key = localStorage.getItem('openrouter_key')
  if (!key) {
    key = prompt('OpenRouter API anahtarınızı girin:(https://openrouter.ai/keys)')
    if (key) localStorage.setItem('openrouter_key', key)
  }
  return key
}

async function callOpenRouterChat(model, messages) {
  const key = getOpenRouterKey()
  if (!key) throw new Error('API anahtarı gerekli')

  const res = await fetch(OPENROUTER_API, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${key}`,
      'HTTP-Referer': window.location.origin,
      'X-Title': 'AI App Platform'
    },
    body: JSON.stringify({ model, messages })
  })

  if (!res.ok) {
    const err = await res.text()
    throw new Error(`API hatası (${res.status}): ${err}`)
  }

  const data = await res.json()
  return data.choices?.[0]?.message?.content || 'Yanıt alınamadı'
}

async function callOpenRouterImage(model, prompt) {
  const result = await callOpenRouterChat(model, [
    { role: 'user', content: `Generate an image based on this description. Return ONLY a direct image URL (https://...jpg/png) in your response, nothing else. Description: ${prompt}` }
  ])

  const imageMatch = result.match(/https?:\/\/[^\s<>"]+\.(?:png|jpg|jpeg|gif|webp)/i)
  if (imageMatch) return { imageUrl: imageMatch[0] }

  return { description: result }
}

// AI Chat
async function loadChatModels() {
  const select = document.getElementById('chatModelSelect')
  if (!select) return
  const models = [
    { id: 'microsoft/phi-3-mini-4k-instruct:free', name: 'Phi-3 Mini (Microsoft)' },
    { id: 'meta-llama/llama-3.2-3b-instruct:free', name: 'Llama 3.2 3B (Meta)' },
    { id: 'mistralai/mistral-7b-instruct:free', name: 'Mistral 7B' },
    { id: 'google/gemma-2-2b-it:free', name: 'Gemma 2 2B (Google)' },
    { id: 'qwen/qwen2-1.5b-instruct:free', name: 'Qwen 2 1.5B' }
  ]
  select.innerHTML = models.map(m => `<option value="${m.id}">${m.name}</option>`).join('')

  chatHistory = JSON.parse(localStorage.getItem('chatHistoryAI') || '[]')
  renderChatHistory()
}

function renderChatHistory() {
  const container = document.getElementById('chatMessagesAI')
  if (!container) return
  container.innerHTML = chatHistory.map(m => `
    <div style="display:flex;flex-direction:column;align-items:${m.role === 'user' ? 'flex-end' : 'flex-start'}">
      <div style="background:${m.role === 'user' ? 'var(--accent)' : 'var(--bg4)'};color:var(--text);padding:10px 14px;border-radius:12px;max-width:80%;font-size:14px;border-bottom-${m.role === 'user' ? 'right' : 'left'}-radius:4px">
        ${m.content}
      </div>
      <span style="font-size:11px;color:var(--text2);margin-top:2px">${m.role === 'user' ? 'Siz' : 'AI'}</span>
    </div>
  `).join('')
  container.scrollTop = container.scrollHeight
}

async function sendAIChat() {
  const input = document.getElementById('chatInputAI')
  const text = input.value.trim()
  if (!text) return

  const model = document.getElementById('chatModelSelect').value
  const key = document.getElementById('orApiKeyChat').value.trim() || localStorage.getItem('openrouter_key')
  if (!key) {
    const k = getOpenRouterKey()
    if (!k) return
  }
  if (document.getElementById('orApiKeyChat').value.trim()) {
    localStorage.setItem('openrouter_key', document.getElementById('orApiKeyChat').value.trim())
  }

  chatHistory.push({ role: 'user', content: text })
  input.value = ''
  renderChatHistory()

  const messages = chatHistory.map(m => ({ role: m.role, content: m.content }))

  try {
    const result = await callOpenRouterChat(model, messages)
    chatHistory.push({ role: 'assistant', content: result })
    localStorage.setItem('chatHistoryAI', JSON.stringify(chatHistory))
    renderChatHistory()
  } catch (e) {
    chatHistory.pop()
    renderChatHistory()
    showToast('Hata: ' + e.message, 'error')
  }
}

// AI Image Generation
async function loadImageModels() {
  const select = document.getElementById('imageModelSelect')
  if (!select) return
  const models = [
    { id: 'stabilityai/stable-diffusion-xl-base-1.0:free', name: 'Stable Diffusion XL' },
    { id: 'lykon/dreamshaper-xl-1-0:free', name: 'Dreamshaper XL' }
  ]
  select.innerHTML = models.map(m => `<option value="${m.id}">${m.name}</option>`).join('')
}

async function generateImage() {
  const prompt = document.getElementById('imagePrompt').value.trim()
  if (!prompt) { showToast('Görsel açıklaması girin', 'error'); return }

  const model = document.getElementById('imageModelSelect').value
  const key = document.getElementById('orApiKeyImage').value.trim() || localStorage.getItem('openrouter_key')
  if (!key) { showToast('API anahtarı gerekli', 'error'); return }
  if (document.getElementById('orApiKeyImage').value.trim()) {
    localStorage.setItem('openrouter_key', document.getElementById('orApiKeyImage').value.trim())
  }

  const btn = document.querySelector('#tab-image button')
  btn.textContent = 'Oluşturuluyor...'
  btn.disabled = true

  try {
    const res = await callOpenRouterImage(model, prompt)
    const container = document.getElementById('imageResult')
    const img = document.getElementById('generatedImage')

    container.style.display = 'block'
    container.innerHTML = ''

    if (res.imageUrl) {
      img.src = res.imageUrl
      container.appendChild(img)
    } else if (res.description) {
      const div = document.createElement('div')
      div.style.cssText = 'background:var(--bg3);padding:20px;border-radius:var(--radius)'
      div.innerHTML = `<pre style="white-space:pre-wrap;margin:0">${res.description}</pre>`
      container.appendChild(div)
    } else {
      showToast('Görsel oluşturulamadı', 'error')
    }
  } catch (e) {
    showToast('Hata: ' + e.message, 'error')
  }

  btn.textContent = 'Görsel Oluştur'
  btn.disabled = false
}

// AI Video Description
async function generateVideoDescription() {
  const prompt = document.getElementById('videoPrompt').value.trim()
  if (!prompt) { showToast('Video fikri girin', 'error'); return }

  const key = document.getElementById('orApiKeyVideo').value.trim() || localStorage.getItem('openrouter_key')
  if (!key) { showToast('API anahtarı gerekli', 'error'); return }
  if (document.getElementById('orApiKeyVideo').value.trim()) {
    localStorage.setItem('openrouter_key', document.getElementById('orApiKeyVideo').value.trim())
  }

  const btn = document.querySelector('#tab-video button')
  btn.textContent = 'Oluşturuluyor...'
  btn.disabled = true

  try {
    const model = 'microsoft/phi-3-mini-4k-instruct:free'
    const messages = [
      { role: 'user', content: `Bir video senaryosu oluştur. Konu: ${prompt}. Sahne sahne açıkla, kamera açılarını, karakterleri ve diyalogları belirt. Türkçe yanıt ver.` }
    ]
    const result = await callOpenRouterChat(model, messages)
    const container = document.getElementById('videoResult')
    container.textContent = result
    container.style.display = 'block'
  } catch (e) {
    showToast('Hata: ' + e.message, 'error')
  }

  btn.textContent = 'Video Açıklaması Oluştur'
  btn.disabled = false
}

// Toast
function showToast(msg, type = 'info') {
  const t = document.createElement('div')
  t.className = `toast ${type}`
  t.textContent = msg
  document.body.appendChild(t)
  setTimeout(() => t.remove(), 3000)
}

// Theme
function initTheme() {
  const saved = localStorage.getItem('theme') || 'dark'
  document.documentElement.setAttribute('data-theme', saved)
  const btn = document.getElementById('themeToggle')
  if (btn) btn.textContent = saved === 'dark' ? '🌙' : '☀️'
}

function toggleTheme() {
  const current = document.documentElement.getAttribute('data-theme')
  const next = current === 'dark' ? 'light' : 'dark'
  document.documentElement.setAttribute('data-theme', next)
  localStorage.setItem('theme', next)
  const btn = document.getElementById('themeToggle')
  if (btn) btn.textContent = next === 'dark' ? '🌙' : '☀️'
}

// Init
document.addEventListener('DOMContentLoaded', () => {
  initTheme()

  const themeBtn = document.getElementById('themeToggle')
  if (themeBtn) themeBtn.addEventListener('click', toggleTheme)

  const searchInput = document.getElementById('searchInput')
  if (searchInput) searchInput.addEventListener('input', render)

  const sortSelect = document.getElementById('sortSelect')
  if (sortSelect) sortSelect.addEventListener('change', render)

  loadApps()

  const savedTab = localStorage.getItem('activeTab') || 'apps'
  showTab(savedTab)

  document.getElementById('chatInputAI')?.addEventListener('keydown', function(e) {
    if (e.key === 'Enter') sendAIChat()
  })

  document.getElementById('imagePrompt')?.addEventListener('keydown', function(e) {
    if (e.key === 'Enter') generateImage()
  })

  document.getElementById('videoPrompt')?.addEventListener('keydown', function(e) {
    if (e.key === 'Enter') generateVideoDescription()
  })
})
