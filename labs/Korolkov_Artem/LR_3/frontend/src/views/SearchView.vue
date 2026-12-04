<script setup>
import { computed, onMounted, ref } from 'vue'
import { pluralRecipes } from '@/utils/formatters'
import { showPageNotice } from '@/services/session'
import { useRecipes } from '@/composables/useRecipes'
import { useFavorites } from '@/composables/useFavorites'
import RecipeFilters from '@/components/RecipeFilters.vue'
import RecipeGrid from '@/components/RecipeGrid.vue'
import LoadingState from '@/components/LoadingState.vue'
import ErrorMessage from '@/components/ErrorMessage.vue'

const recipesApi = useRecipes()
const favorites = useFavorites()
const query = ref('')
const ingredient = ref('')
const category = ref('all')
const difficulty = ref('all')
const sortKey = ref('popularity')
const ready = ref(false)

function recipeMatchesQuery(recipe, value) {
  if (!value) {
    return true
  }
  return (recipe.title + ' ' + recipe.description).toLowerCase().includes(value)
}

function recipeMatchesIngredient(recipe, value) {
  if (!value) {
    return true
  }
  return recipe.ingredients.some(function (item) {
    const name = item && item.name ? String(item.name).toLowerCase() : ''
    return name.includes(value)
  })
}

const filtered = computed(function () {
  const queryValue = query.value.trim().toLowerCase()
  const ingredientValue = ingredient.value.trim().toLowerCase()
  const list = recipesApi.allRecipes.value.filter(function (recipe) {
    return recipeMatchesQuery(recipe, queryValue)
      && recipeMatchesIngredient(recipe, ingredientValue)
      && (category.value === 'all' || recipe.category === category.value)
      && (difficulty.value === 'all' || recipe.difficulty === difficulty.value)
  })
  const copy = list.slice()
  if (sortKey.value === 'time-asc') {
    copy.sort(function (a, b) { return a.time - b.time })
  } else if (sortKey.value === 'time-desc') {
    copy.sort(function (a, b) { return b.time - a.time })
  } else {
    copy.sort(function (a, b) { return b.popularity - a.popularity })
  }
  return copy
})

const countText = computed(function () {
  if (!ready.value || recipesApi.error.value) {
    return ''
  }
  return 'Найдено: ' + filtered.value.length + ' ' + pluralRecipes(filtered.value.length)
})

function resetFilters() {
  query.value = ''
  ingredient.value = ''
  category.value = 'all'
  difficulty.value = 'all'
  sortKey.value = 'popularity'
}

onMounted(async function () {
  try {
    await recipesApi.loadRecipes()
    try {
      await favorites.loadPrivateLists()
    } catch (error) {
      showPageNotice(error.message || 'Не удалось загрузить избранное.', 'warning')
    }
  } catch (error) {
    // Ошибка показана компонентом ErrorMessage.
  } finally {
    ready.value = true
  }
})

async function onFavorite(recipe) {
  try {
    await favorites.toggleFavorite(recipe.id)
  } catch (error) {
    showPageNotice(error.message || 'Не удалось обновить избранное.', 'danger')
  }
}
</script>

<template>
  <h1>Поиск рецептов</h1>
  <p class="hint">Найдите блюдо по названию, описанию или ингредиенту. Фильтры работают вместе и не перезагружают страницу. Список приходит с JSON Server.</p>
  <LoadingState v-if="!ready" text="Загружаем рецепты…" />
  <ErrorMessage :text="recipesApi.error.value" />
  <RecipeFilters
    :query="query"
    :ingredient="ingredient"
    :category="category"
    :difficulty="difficulty"
    :sort-key="sortKey"
    @update:query="query = $event"
    @update:ingredient="ingredient = $event"
    @update:category="category = $event"
    @update:difficulty="difficulty = $event"
    @update:sort-key="sortKey = $event"
    @reset="resetFilters"
  />
  <p v-if="ready && !recipesApi.error.value && filtered.length === 0" class="alert alert-warning" role="status">
    Ничего не найдено. Измените запрос или сбросьте фильтры.
  </p>
  <RecipeGrid
    v-if="ready && !recipesApi.error.value"
    :recipes="filtered"
    :count-text="countText"
    :is-favorite="favorites.isFavorite"
    @toggle-favorite="onFavorite"
  />
</template>
