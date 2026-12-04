import { computed, ref } from 'vue'
import { createRecipe, deletePublication, getPublications, getRecipes } from '@/services/recipesApi'

const recipes = ref([])
const publications = ref([])
const loading = ref(false)
const error = ref('')
let request = null

export function useRecipes() {
  const allRecipes = computed(function () {
    return recipes.value.concat(publications.value)
  })

  async function loadRecipes(force) {
    if (!force && request) {
      return request
    }
    loading.value = true
    error.value = ''
    request = Promise.all([getRecipes(), getPublications()])
      .then(function (parts) {
        recipes.value = parts[0]
        publications.value = parts[1]
        return allRecipes.value
      })
      .catch(function (loadError) {
        request = null
        error.value = loadError.message || 'Не удалось загрузить рецепты.'
        throw loadError
      })
      .finally(function () {
        loading.value = false
      })
    return request
  }

  function findInCache(id) {
    return allRecipes.value.find(function (recipe) {
      return String(recipe.id) === String(id)
    }) || null
  }

  async function publishRecipe(recipe) {
    const created = await createRecipe(recipe)
    request = null
    await loadRecipes(true)
    return created
  }

  async function removePublication(id, favoriteRecords, likeRecords) {
    await deletePublication(id, favoriteRecords, likeRecords)
    request = null
    await loadRecipes(true)
  }

  function ownPublications(userId) {
    return publications.value.filter(function (item) {
      return String(item.userId) === String(userId)
    })
  }

  return {
    recipes,
    publications,
    allRecipes,
    loading,
    error,
    loadRecipes,
    findInCache,
    publishRecipe,
    removePublication,
    ownPublications
  }
}
