let editingAppId = null
let adminAuthenticated = false

function initAdmin() {
  const saved = localStorage.getItem('theme') || 'dark'
  document.documentElement.setAttribute('data-theme', saved)
  const btn = document.getElementById('themeToggle')
  if (btn) {
    btn.textContent = saved === 'dark' ? '🌙' : '☀️'
    btn.addEventListener('click', function() {
      const cur = document.documentElement.getAttribute('data-theme')
      const next = cur === 'dark' ? 'light' : 'dark'
      document.documentElement.setAttribute('data-theme', next)
      localStorage.setItem('theme', next)
      btn.textContent = next === 'dark' ? '🌙' : '☀️'
    })
  }

  const pwd = sessionStorage.getItem('admin_auth')
  if (pwd === 'true') {
    adminAuthenticated = true
    loadAdminData()
  } else {
    showAdminLogin()
  }
}

function showAdminLogin() {
  document.querySelector('.admin-main').innerHTML = `
    <div style="max-width:400px;margin:60px auto">
      <div style="background:var(--bg3);border:1px solid var(--border);border-radius:var(--radius);padding:32px">
        <h1 style="font-size:22px;margin-bottom:20px;text-align:center">Admin Girişi</h1>
        <div style="display:flex;flex-direction:column;gap:12px">
          <input type="password" id="adminLoginPwd" placeholder="Yönetim şifresi" style="padding:12px;border:1px solid var(--border);border-radius:8px;background:var(--bg4);color:var(--text);font-size:14px;outline:none">
          <button onclick="checkAdminPassword()" style="padding:12px;border:none;border-radius:8px;background:var(--accent);color:white;font-size:15px;cursor:pointer">Giriş Yap</button>
          <p style="font-size:13px;color:var(--text2);text-align:center">Varsayılan şifre: <b>admin123</b></p>
        </div>
      </div>
    </div>
  `
}

function checkAdminPassword() {
  const pwd = document.getElementById('adminLoginPwd').value.trim()
  const settings = JSON.parse(localStorage.getItem('settings') || '{}')
  const adminPwd = settings.adminPassword || 'admin123'

  if (pwd === adminPwd) {
    sessionStorage.setItem('admin_auth', 'true')
    adminAuthenticated = true
    document.querySelector('.admin-main').innerHTML = originalAdminHTML
    loadAdminData()
  } else {
    showToast('Yanlış şifre', 'error')
  }
}

const originalAdminHTML = `
<div id="page-dashboard" class="admin-page">
  <h1>Dashboard</h1>
  <div class="stats-grid" id="statsGrid">
    <div class="stat-card"><h3>Toplam Uygulama</h3><div class="stat-value" id="statApps">0</div></div>
    <div class="stat-card"><h3>Toplam Yorum</h3><div class="stat-value" id="statComments">0</div></div>
    <div class="stat-card"><h3>Toplam Görüntülenme</h3><div class="stat-value" id="statViews">0</div></div>
  </div>
</div>

<div id="page-apps" class="admin-page" style="display:none">
  <h1>Uygulamalar</h1>
  <button onclick="showAddAppForm()" style="margin-bottom:16px;padding:10px 20px;background:var(--accent);color:white;border:none;border-radius:8px;cursor:pointer">+ Yeni Uygulama</button>
  <table class="admin-table">
    <thead><tr><th>Başlık</th><th>Kategori</th><th>İşlem</th></tr></thead>
    <tbody id="appsTableBody"></tbody>
  </table>

  <div id="appForm" style="display:none;margin-top:20px">
    <h3 id="appFormTitle">Yeni Uygulama</h3>
    <div class="admin-box">
      <input type="text" id="appTitle" placeholder="Uygulama Adı">
      <input type="text" id="appImage" placeholder="Resim URL (opsiyonel)">
      <input type="text" id="appUrl" placeholder="Uygulama Linki">
      <select id="appCategory">
        <option value="">Kategori Seç</option>
        <option value="chat">Sohbet</option>
        <option value="image">Görsel</option>
        <option value="text">Metin</option>
        <option value="code">Kod</option>
        <option value="music">Müzik</option>
        <option value="video">Video</option>
        <option value="other">Diğer</option>
      </select>
      <textarea id="appDescription" placeholder="Açıklama"></textarea>
      <button onclick="saveApp()">Kaydet</button>
      <button class="danger" onclick="cancelAppForm()">İptal</button>
    </div>
  </div>
</div>

<div id="page-comments" class="admin-page" style="display:none">
  <h1>Yorumlar</h1>
  <table class="admin-table">
    <thead><tr><th>Kullanıcı</th><th>Uygulama</th><th>Yorum</th><th>Tarih</th><th>İşlem</th></tr></thead>
    <tbody id="commentsTableBody"></tbody>
  </table>
</div>

<div id="page-settings" class="admin-page" style="display:none">
  <h1>Ayarlar</h1>
  <div class="admin-box">
    <h3>Yönetim Şifresi</h3>
    <input type="password" id="adminPassword" placeholder="Yeni yönetim şifresi">
    <button onclick="updateAdminPassword()">Şifreyi Güncelle</button>

    <h3 style="margin-top:20px">Site Başlığı</h3>
    <input type="text" id="siteTitle" placeholder="Site başlığı">
    <button onclick="updateSiteTitle()">Güncelle</button>

    <h3 style="margin-top:20px">OpenRouter API Anahtarı</h3>
    <input type="password" id="adminApiKey" placeholder="OpenRouter API Key">
    <button onclick="saveApiKey()">API Anahtarını Kaydet</button>
    <p style="font-size:13px;color:var(--text2)">Anahtarınızı <a href="https://openrouter.ai/keys" target="_blank" style="color:var(--accent)">openrouter.ai/keys</a> adresinden alın.</p>
  </div>
</div>
`

function showAdminPage(page) {
  document.querySelectorAll('.admin-page').forEach(p => p.style.display = 'none')
  const el = document.getElementById('page-' + page)
  if (el) el.style.display = 'block'

  document.querySelectorAll('.admin-sidebar a').forEach(a => a.classList.remove('active'))
  const links = document.querySelectorAll('.admin-sidebar a')
  for (const a of links) {
    if (a.textContent.toLowerCase().includes(page === 'dashboard' ? 'dashboard' : page)) {
      a.classList.add('active')
      break
    }
  }
  links[0].classList.add('active')

  if (page === 'apps') renderAppsTable()
  if (page === 'comments') renderCommentsTable()
  if (page === 'dashboard') loadDashboardStats()
  if (page === 'settings') loadSettings()
}

function loadAdminData() {
  loadDashboardStats()
  renderAppsTable()
  renderCommentsTable()
  loadSettings()
}

function loadDashboardStats() {
  const apps = JSON.parse(localStorage.getItem('apps') || '[]')
  const comments = JSON.parse(localStorage.getItem('comments') || '{}')
  let totalComments = 0
  Object.values(comments).forEach(c => totalComments += c.length)
  const views = JSON.parse(localStorage.getItem('views') || '0')

  document.getElementById('statApps').textContent = apps.length
  document.getElementById('statComments').textContent = totalComments
  document.getElementById('statViews').textContent = views
}

function renderAppsTable() {
  const apps = JSON.parse(localStorage.getItem('apps') || '[]')
  const tbody = document.getElementById('appsTableBody')
  tbody.innerHTML = apps.map(a => `
    <tr>
      <td>${a.title}</td>
      <td>${a.category || '-'}</td>
      <td class="actions">
        <button class="edit-btn" onclick="editApp('${a.id}')">Düzenle</button>
        <button class="delete-btn" onclick="deleteApp('${a.id}')">Sil</button>
      </td>
    </tr>
  `).join('') || '<tr><td colspan="3" style="text-align:center;color:var(--text2)">Henüz uygulama yok</td></tr>'
}

function showAddAppForm() {
  editingAppId = null
  document.getElementById('appFormTitle').textContent = 'Yeni Uygulama'
  document.getElementById('appTitle').value = ''
  document.getElementById('appImage').value = ''
  document.getElementById('appUrl').value = ''
  document.getElementById('appCategory').value = ''
  document.getElementById('appDescription').value = ''
  document.getElementById('appForm').style.display = 'block'
}

function editApp(id) {
  const apps = JSON.parse(localStorage.getItem('apps') || '[]')
  const app = apps.find(a => a.id === id)
  if (!app) return
  editingAppId = id
  document.getElementById('appFormTitle').textContent = 'Uygulamayı Düzenle'
  document.getElementById('appTitle').value = app.title
  document.getElementById('appImage').value = app.image || ''
  document.getElementById('appUrl').value = app.url
  document.getElementById('appCategory').value = app.category || ''
  document.getElementById('appDescription').value = app.description
  document.getElementById('appForm').style.display = 'block'
}

function saveApp() {
  const id = editingAppId || 'app-' + Date.now()
  const title = document.getElementById('appTitle').value.trim()
  const image = document.getElementById('appImage').value.trim()
  const url = document.getElementById('appUrl').value.trim()
  const category = document.getElementById('appCategory').value
  const description = document.getElementById('appDescription').value.trim()

  if (!title || !url) { showToast('Başlık ve link zorunludur', 'error'); return }

  let apps = JSON.parse(localStorage.getItem('apps') || '[]')

  if (editingAppId) {
    const idx = apps.findIndex(a => a.id === editingAppId)
    if (idx > -1) apps[idx] = { ...apps[idx], id, title, image, url, category, description }
    showToast('Uygulama güncellendi', 'success')
  } else {
    apps.push({ id, title, image, url, category, description, createdAt: new Date().toISOString() })
    showToast('Uygulama eklendi', 'success')
  }

  localStorage.setItem('apps', JSON.stringify(apps))
  document.getElementById('appForm').style.display = 'none'
  editingAppId = null
  renderAppsTable()
}

function cancelAppForm() {
  document.getElementById('appForm').style.display = 'none'
  editingAppId = null
}

function deleteApp(id) {
  if (!confirm('Bu uygulamayı silmek istediğinize emin misiniz?')) return
  let apps = JSON.parse(localStorage.getItem('apps') || '[]')
  apps = apps.filter(a => a.id !== id)
  localStorage.setItem('apps', JSON.stringify(apps))
  renderAppsTable()
  showToast('Uygulama silindi', 'success')
}

function renderCommentsTable() {
  const comments = JSON.parse(localStorage.getItem('comments') || '{}')
  const tbody = document.getElementById('commentsTableBody')
  let html = ''
  Object.entries(comments).forEach(([appId, cmts]) => {
    cmts.forEach((c, i) => {
      html += `<tr><td>${c.author}</td><td>${appId}</td><td>${c.text}</td><td>${c.date ? new Date(c.date).toLocaleDateString('tr-TR') : '-'}</td><td class="actions"><button class="delete-btn" onclick="deleteComment('${appId}', ${i})">Sil</button></td></tr>`
    })
  })
  tbody.innerHTML = html || '<tr><td colspan="5" style="text-align:center;color:var(--text2)">Henüz yorum yok</td></tr>'
}

function deleteComment(appId, idx) {
  if (!confirm('Bu yorumu silmek istediğinize emin misiniz?')) return
  const comments = JSON.parse(localStorage.getItem('comments') || '{}')
  if (comments[appId]) {
    comments[appId].splice(idx, 1)
    if (comments[appId].length === 0) delete comments[appId]
    localStorage.setItem('comments', JSON.stringify(comments))
    renderCommentsTable()
    showToast('Yorum silindi', 'success')
  }
}

function loadSettings() {
  const settings = JSON.parse(localStorage.getItem('settings') || '{}')
  document.getElementById('siteTitle').value = settings.siteTitle || ''
  document.getElementById('adminApiKey').value = settings.openrouterKey || ''
}

function updateAdminPassword() {
  const pwd = document.getElementById('adminPassword').value.trim()
  if (!pwd || pwd.length < 4) { showToast('Şifre en az 4 karakter', 'error'); return }
  const settings = JSON.parse(localStorage.getItem('settings') || '{}')
  settings.adminPassword = pwd
  localStorage.setItem('settings', JSON.stringify(settings))
  document.getElementById('adminPassword').value = ''
  showToast('Şifre güncellendi', 'success')
}

function updateSiteTitle() {
  const title = document.getElementById('siteTitle').value.trim()
  if (!title) { showToast('Başlık girin', 'error'); return }
  const settings = JSON.parse(localStorage.getItem('settings') || '{}')
  settings.siteTitle = title
  localStorage.setItem('settings', JSON.stringify(settings))
  document.querySelector('.logo').innerHTML = title
  showToast('Başlık güncellendi', 'success')
}

function saveApiKey() {
  const key = document.getElementById('adminApiKey').value.trim()
  if (!key) { showToast('API anahtarı girin', 'error'); return }
  const settings = JSON.parse(localStorage.getItem('settings') || '{}')
  settings.openrouterKey = key
  localStorage.setItem('settings', JSON.stringify(settings))
  localStorage.setItem('openrouter_key', key)
  showToast('API anahtarı kaydedildi', 'success')
}

function showToast(msg, type) {
  const t = document.createElement('div')
  t.className = `toast ${type}`
  t.textContent = msg
  document.body.appendChild(t)
  setTimeout(() => t.remove(), 3000)
}

document.addEventListener('DOMContentLoaded', initAdmin)
