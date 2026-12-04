import { ref } from 'vue'

export const TOKEN_KEY = 'dr2_access_token'
export const USER_KEY = 'dr2_user'
export const NOTICE_KEY = 'dr2_notice'

export const accessToken = ref('')
export const currentUser = ref(null)
export const pageNotice = ref(null)

function readStorage(key) {
  try {
    return localStorage.getItem(key)
  } catch (error) {
    return null
  }
}

function readUser() {
  try {
    const raw = readStorage(USER_KEY)
    if (!raw) {
      return null
    }
    const user = JSON.parse(raw)
    if (!user || typeof user !== 'object' || Array.isArray(user) || user.password) {
      return null
    }
    if (user.id === undefined || user.id === null) {
      return null
    }
    if (typeof user.name !== 'string' || typeof user.email !== 'string') {
      return null
    }
    if (!user.name.trim() || !user.email.trim()) {
      return null
    }
    return {
      id: user.id,
      name: user.name.trim(),
      email: user.email.trim()
    }
  } catch (error) {
    return null
  }
}

export function loadSession() {
  const token = readStorage(TOKEN_KEY) || ''
  const user = token ? readUser() : null
  accessToken.value = user ? token : ''
  currentUser.value = user
  if (!user) {
    try {
      localStorage.removeItem(TOKEN_KEY)
      localStorage.removeItem(USER_KEY)
    } catch (error) {
      // Хранилище могло быть закрыто. Состояние в памяти уже пустое.
    }
  }
}

export function getAccessToken() {
  return accessToken.value || ''
}

export function getCurrentUser() {
  return currentUser.value
}

export function saveSession(token, user) {
  const safeUser = {
    id: user.id,
    name: String(user.name || '').trim() || 'Пользователь',
    email: String(user.email || '').trim()
  }
  localStorage.setItem(TOKEN_KEY, token)
  localStorage.setItem(USER_KEY, JSON.stringify(safeUser))
  accessToken.value = token
  currentUser.value = safeUser
  return safeUser
}

export function clearSession() {
  try {
    localStorage.removeItem(TOKEN_KEY)
    localStorage.removeItem(USER_KEY)
  } catch (error) {
    // Память очищаем ниже даже если localStorage недоступен.
  }
  accessToken.value = ''
  currentUser.value = null
}

export function showPageNotice(text, type) {
  pageNotice.value = text ? { text, type: type || 'warning' } : null
}

export function saveNotice(text) {
  try {
    sessionStorage.setItem(NOTICE_KEY, text)
  } catch (error) {
    // Уведомление необязательное.
  }
}

export function consumeNotice() {
  try {
    const text = sessionStorage.getItem(NOTICE_KEY)
    sessionStorage.removeItem(NOTICE_KEY)
    return text || ''
  } catch (error) {
    return ''
  }
}

loadSession()
