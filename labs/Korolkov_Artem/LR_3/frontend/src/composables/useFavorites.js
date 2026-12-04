import { ref, watch } from 'vue'
import { currentUser, showPageNotice } from '@/services/session'
import {
  addFavorite,
  addLike,
  addSubscription,
  getFavorites,
  getLikes,
  getSubscriptions,
  removeFavorite,
  removeLike,
  removeSubscription
} from '@/services/recipesApi'

const favoriteRecords = ref([])
const likeRecords = ref([])
const subscriptionRecords = ref([])

watch(currentUser, function (user) {
  if (!user) {
    favoriteRecords.value = []
    likeRecords.value = []
    subscriptionRecords.value = []
  }
})

function requireUser() {
  if (!currentUser.value) {
    return { ok: false, reason: 'auth' }
  }
  return null
}

export function useFavorites() {
  function isFavorite(recipeId) {
    return favoriteRecords.value.some(function (item) {
      return String(item.recipeId) === String(recipeId)
    })
  }

  function isLiked(recipeId) {
    return likeRecords.value.some(function (item) {
      return String(item.recipeId) === String(recipeId)
    })
  }

  function isSubscribed(author) {
    return subscriptionRecords.value.some(function (item) {
      return item.author === author
    })
  }

  async function loadFavorites() {
    favoriteRecords.value = currentUser.value ? await getFavorites() : []
    return favoriteRecords.value
  }

  async function loadLikes() {
    likeRecords.value = currentUser.value ? await getLikes() : []
    return likeRecords.value
  }

  async function loadSubscriptions() {
    subscriptionRecords.value = currentUser.value ? await getSubscriptions() : []
    return subscriptionRecords.value
  }

  async function loadPrivateLists() {
    if (!currentUser.value) {
      favoriteRecords.value = []
      likeRecords.value = []
      subscriptionRecords.value = []
      return
    }
    await Promise.all([loadFavorites(), loadLikes(), loadSubscriptions()])
  }

  async function toggleFavorite(recipeId) {
    const denied = requireUser()
    if (denied) {
      showPageNotice('Войдите, чтобы сохранять избранное в своём аккаунте.', 'warning')
      return denied
    }
    const existing = favoriteRecords.value.find(function (item) {
      return String(item.recipeId) === String(recipeId)
    })
    if (existing) {
      await removeFavorite(existing.id)
      favoriteRecords.value = favoriteRecords.value.filter(function (item) {
        return String(item.id) !== String(existing.id)
      })
    } else {
      const created = await addFavorite(recipeId)
      favoriteRecords.value = favoriteRecords.value.concat(created)
    }
    return { ok: true, saved: isFavorite(recipeId) }
  }

  async function toggleLike(recipeId) {
    const denied = requireUser()
    if (denied) {
      showPageNotice('Войдите, чтобы сохранить это действие в аккаунте.', 'warning')
      return denied
    }
    const existing = likeRecords.value.find(function (item) {
      return String(item.recipeId) === String(recipeId)
    })
    if (existing) {
      await removeLike(existing.id)
      likeRecords.value = likeRecords.value.filter(function (item) {
        return String(item.id) !== String(existing.id)
      })
    } else {
      const created = await addLike(recipeId)
      likeRecords.value = likeRecords.value.concat(created)
    }
    return { ok: true, liked: isLiked(recipeId) }
  }

  async function toggleSubscription(author) {
    const denied = requireUser()
    if (denied) {
      showPageNotice('Войдите, чтобы сохранить это действие в аккаунте.', 'warning')
      return denied
    }
    const existing = subscriptionRecords.value.find(function (item) {
      return item.author === author
    })
    if (existing) {
      await removeSubscription(existing.id)
      subscriptionRecords.value = subscriptionRecords.value.filter(function (item) {
        return String(item.id) !== String(existing.id)
      })
    } else {
      const created = await addSubscription(author)
      subscriptionRecords.value = subscriptionRecords.value.concat(created)
    }
    return { ok: true, subscribed: isSubscribed(author) }
  }

  return {
    favoriteRecords,
    likeRecords,
    subscriptionRecords,
    isFavorite,
    isLiked,
    isSubscribed,
    loadFavorites,
    loadLikes,
    loadSubscriptions,
    loadPrivateLists,
    toggleFavorite,
    toggleLike,
    toggleSubscription
  }
}
