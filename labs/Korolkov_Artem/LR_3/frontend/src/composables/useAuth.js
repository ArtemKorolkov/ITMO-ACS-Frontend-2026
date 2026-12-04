import { computed } from 'vue'
import {
  accessToken,
  clearSession,
  consumeNotice,
  currentUser,
  getCurrentUser,
  saveNotice,
  showPageNotice
} from '@/services/session'
import { getPublications, loginUser, registerUser, renamePublicationAuthor, updateUserName } from '@/services/recipesApi'

export function useAuth() {
  const isAuthenticated = computed(function () {
    return Boolean(accessToken.value && currentUser.value)
  })

  const user = computed(function () {
    return currentUser.value
  })

  async function register(payload) {
    const saved = await registerUser(payload)
    saveNotice('Регистрация выполнена. Сервер вернул токен, пароль в браузере не сохранён.')
    return saved
  }

  async function login(email, password) {
    const saved = await loginUser(email, password)
    saveNotice('Вы вошли. Токен сохранён в этом браузере, пароль не сохраняется.')
    return saved
  }

  function logout() {
    clearSession()
  }

  async function updateName(name) {
    const saved = await updateUserName(name)
    const publications = await getPublications()
    const own = publications.filter(function (item) {
      return String(item.userId) === String(saved.id)
    })
    for (let i = 0; i < own.length; i += 1) {
      await renamePublicationAuthor(own[i].id, saved.name)
    }
    return saved
  }

  return {
    user,
    isAuthenticated,
    getCurrentUser,
    register,
    login,
    logout,
    updateName,
    consumeNotice,
    showPageNotice
  }
}
