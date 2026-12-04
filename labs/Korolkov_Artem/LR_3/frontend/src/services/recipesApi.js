import { apiClient, ApiError } from './apiClient'
import { getCurrentUser, saveSession, getAccessToken } from './session'
import { WEATHER_TAGS } from '@/utils/weatherCodes'

export function normalizeRecipe(recipe) {
  const tags = Array.isArray(recipe.weatherTags)
    ? recipe.weatherTags.filter(function (tag) {
      return WEATHER_TAGS.indexOf(tag) !== -1
    })
    : []
  return {
    id: String(recipe.id),
    title: recipe.title || 'Без названия',
    description: recipe.description || '',
    category: recipe.category || 'main',
    difficulty: recipe.difficulty || 'easy',
    time: Number(recipe.time) || 0,
    servings: Number(recipe.servings) || 1,
    author: recipe.author || 'Автор',
    authorEmail: recipe.authorEmail || '',
    userId: recipe.userId === undefined || recipe.userId === null ? '' : recipe.userId,
    image: recipe.image || '',
    popularity: Number(recipe.popularity) || 0,
    ingredients: Array.isArray(recipe.ingredients) ? recipe.ingredients : [],
    steps: Array.isArray(recipe.steps) ? recipe.steps : [],
    demoComments: Array.isArray(recipe.demoComments) ? recipe.demoComments : [],
    weatherTags: tags.length ? tags : ['any'],
    source: recipe.userId ? 'publication' : 'catalog'
  }
}

function requireSessionPayload(data) {
  if (!data || !data.accessToken || !data.user) {
    throw new ApiError('Сервер не вернул токен. Повторите попытку.', 500)
  }
  saveSession(data.accessToken, data.user)
  return getCurrentUser()
}

function isEmptyPrivateList(error) {
  return error && error.status === 403
}

export async function registerUser(payload) {
  const response = await apiClient.post('/register', {
    email: String(payload.email || '').trim(),
    password: payload.password,
    name: String(payload.name || '').trim()
  }, { skipAuth: true })
  return requireSessionPayload(response.data)
}

export async function loginUser(email, password) {
  const response = await apiClient.post('/login', {
    email: String(email || '').trim(),
    password: password
  }, { skipAuth: true })
  return requireSessionPayload(response.data)
}

export async function updateUserName(name) {
  const user = getCurrentUser()
  if (!user) {
    throw new ApiError('Для этого действия нужно войти в аккаунт.', 401)
  }
  const response = await apiClient.patch('/users/' + encodeURIComponent(user.id), { name: name })
  const updated = response.data
  saveSession(getAccessToken(), {
    id: user.id,
    email: updated && updated.email ? updated.email : user.email,
    name: updated && updated.name ? updated.name : name
  })
  return getCurrentUser()
}

export async function getRecipes() {
  const response = await apiClient.get('/recipes')
  return Array.isArray(response.data) ? response.data.map(normalizeRecipe) : []
}

export async function getPublications() {
  const response = await apiClient.get('/publications')
  return Array.isArray(response.data)
    ? response.data.map(function (item) {
      const recipe = normalizeRecipe(item)
      recipe.source = 'publication'
      return recipe
    })
    : []
}

export async function getAllRecipes() {
  const parts = await Promise.all([getRecipes(), getPublications()])
  return parts[0].concat(parts[1])
}

export async function findRecipeById(id) {
  if (!id) {
    return null
  }
  const needle = String(id)
  try {
    const response = await apiClient.get('/recipes/' + encodeURIComponent(needle))
    if (response.data && response.data.id !== undefined) {
      return normalizeRecipe(response.data)
    }
  } catch (error) {
    if (error.status !== 404) {
      throw error
    }
  }
  try {
    const response = await apiClient.get('/publications/' + encodeURIComponent(needle))
    if (response.data && response.data.id !== undefined) {
      const recipe = normalizeRecipe(response.data)
      recipe.source = 'publication'
      return recipe
    }
  } catch (error) {
    if (error.status !== 404) {
      throw error
    }
  }
  return null
}

async function readOwnList(path) {
  const user = getCurrentUser()
  if (!user) {
    return []
  }
  try {
    const response = await apiClient.get(path + '?userId=' + encodeURIComponent(user.id))
    return Array.isArray(response.data)
      ? response.data.filter(function (item) {
        return item && String(item.userId) === String(user.id)
      })
      : []
  } catch (error) {
    if (isEmptyPrivateList(error)) {
      return []
    }
    throw error
  }
}

export function getFavorites() {
  return readOwnList('/favorites')
}

export async function addFavorite(recipeId) {
  const user = getCurrentUser()
  if (!user) {
    throw new ApiError('Для этого действия нужно войти в аккаунт.', 401)
  }
  const response = await apiClient.post('/favorites', {
    userId: user.id,
    recipeId: String(recipeId)
  })
  return response.data
}

export function removeFavorite(recordId) {
  return apiClient.delete('/favorites/' + encodeURIComponent(recordId))
}

export function getLikes() {
  return readOwnList('/likes')
}

export async function addLike(recipeId) {
  const user = getCurrentUser()
  if (!user) {
    throw new ApiError('Для этого действия нужно войти в аккаунт.', 401)
  }
  const response = await apiClient.post('/likes', {
    userId: user.id,
    recipeId: String(recipeId)
  })
  return response.data
}

export function removeLike(recordId) {
  return apiClient.delete('/likes/' + encodeURIComponent(recordId))
}

export function getSubscriptions() {
  return readOwnList('/subscriptions')
}

export async function addSubscription(author) {
  const user = getCurrentUser()
  if (!user) {
    throw new ApiError('Для этого действия нужно войти в аккаунт.', 401)
  }
  const response = await apiClient.post('/subscriptions', {
    userId: user.id,
    author: author
  })
  return response.data
}

export function removeSubscription(recordId) {
  return apiClient.delete('/subscriptions/' + encodeURIComponent(recordId))
}

export async function getComments(recipeId) {
  const response = await apiClient.get('/comments?recipeId=' + encodeURIComponent(recipeId))
  return Array.isArray(response.data) ? response.data : []
}

export async function addComment(recipeId, text) {
  const user = getCurrentUser()
  if (!user) {
    throw new ApiError('Войдите, чтобы оставить комментарий.', 401)
  }
  const response = await apiClient.post('/comments', {
    userId: user.id,
    recipeId: String(recipeId),
    author: user.name,
    text: String(text || '').trim(),
    date: new Date().toLocaleDateString('ru-RU')
  })
  return response.data
}

export function deleteComment(commentId) {
  return apiClient.delete('/comments/' + encodeURIComponent(commentId))
}

function allowedWeatherTags(tags) {
  const selected = Array.isArray(tags)
    ? tags.filter(function (tag) {
      return WEATHER_TAGS.indexOf(tag) !== -1
    })
    : []
  return selected.length ? selected : ['any']
}

export async function createRecipe(recipe) {
  const user = getCurrentUser()
  if (!user) {
    throw new ApiError('Войдите, чтобы опубликовать рецепт.', 401)
  }
  const response = await apiClient.post('/publications', {
    userId: user.id,
    title: recipe.title,
    description: recipe.description,
    category: recipe.category,
    difficulty: recipe.difficulty,
    time: recipe.time,
    servings: recipe.servings,
    author: user.name,
    authorEmail: user.email.toLowerCase(),
    image: recipe.image || '',
    popularity: 1,
    ingredients: recipe.ingredients,
    steps: recipe.steps,
    demoComments: [],
    weatherTags: allowedWeatherTags(recipe.weatherTags),
    source: 'publication'
  })
  const normalized = normalizeRecipe(response.data)
  normalized.source = 'publication'
  return normalized
}

export async function deletePublication(id, favoriteRecords, likeRecords) {
  await apiClient.delete('/publications/' + encodeURIComponent(id))
  const ownFavorites = (favoriteRecords || []).filter(function (item) {
    return String(item.recipeId) === String(id)
  })
  const ownLikes = (likeRecords || []).filter(function (item) {
    return String(item.recipeId) === String(id)
  })
  for (let i = 0; i < ownFavorites.length; i += 1) {
    await removeFavorite(ownFavorites[i].id)
  }
  for (let j = 0; j < ownLikes.length; j += 1) {
    await removeLike(ownLikes[j].id)
  }
}

export async function renamePublicationAuthor(id, name) {
  await apiClient.patch('/publications/' + encodeURIComponent(id), { author: name })
}
