<script setup>
import { computed, onMounted, ref } from 'vue'
import { useAuth } from '@/composables/useAuth'
import { useRecipes } from '@/composables/useRecipes'
import { useFavorites } from '@/composables/useFavorites'
import { showPageNotice } from '@/services/session'
import WeatherWidget from '@/components/WeatherWidget.vue'
import RecipeGrid from '@/components/RecipeGrid.vue'
import LoadingState from '@/components/LoadingState.vue'
import ErrorMessage from '@/components/ErrorMessage.vue'

const auth = useAuth()
const recipesApi = useRecipes()
const favorites = useFavorites()
const ready = ref(false)

const popular = computed(function () {
  return recipesApi.allRecipes.value.slice().sort(function (a, b) {
    return b.popularity - a.popularity
  }).slice(0, 6)
})

onMounted(async function () {
  try {
    await recipesApi.loadRecipes()
    try {
      await favorites.loadPrivateLists()
    } catch (error) {
      showPageNotice(error.message || 'Не удалось загрузить избранное.', 'warning')
    }
  } catch (error) {
    // Сообщение уже лежит в recipesApi.error.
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
  <section class="notebook-hero mb-4">
    <p class="stamp mb-1">Моя кулинарная коллекция</p>
    <h1>Домашние рецепты</h1>
    <p>Добро пожаловать в личную кулинарную тетрадь. Здесь собраны любимые домашние блюда: их можно искать, сохранять и дополнять своими рецептами.</p>
    <RouterLink class="btn btn-primary" to="/search">Перейти к поиску</RouterLink>
    <p class="stamp mt-3 mb-0">✓ Проверено на домашней кухне</p>
  </section>

  <WeatherWidget />

  <section class="mb-4">
    <h2>Популярные рецепты</h2>
    <p class="hint">Карточка открывает подробный рецепт. Кнопка «В избранное» сохраняет выбор в аккаунте на JSON Server.</p>
    <LoadingState v-if="!ready && recipesApi.loading.value" text="Загружаем рецепты…" />
    <ErrorMessage :text="recipesApi.error.value" />
    <RecipeGrid
      v-if="ready && !recipesApi.error.value"
      :recipes="popular"
      :is-favorite="favorites.isFavorite"
      @toggle-favorite="onFavorite"
    />
  </section>

  <section class="mb-4">
    <h2>Чем удобна тетрадь</h2>
    <div class="row g-3">
      <div class="col-md-4">
        <article class="site-card p-3 h-100">
          <h3 class="h5">Поиск и фильтры</h3>
          <p class="mb-0">Ищите по названию, описанию и ингредиенту, затем сужайте список типом блюда и сложностью.</p>
        </article>
      </div>
      <div class="col-md-4">
        <article class="site-card p-3 h-100">
          <h3 class="h5">Избранное</h3>
          <p class="mb-0">Понравившиеся рецепты сохраняются в аккаунте на локальном сервере.</p>
        </article>
      </div>
      <div class="col-md-4">
        <article class="site-card p-3 h-100">
          <h3 class="h5">Свои записи</h3>
          <p class="mb-0">Публикация из кабинета сохраняется на сервере, появляется в поиске и открывается как обычный рецепт.</p>
        </article>
      </div>
    </div>
  </section>

  <section class="site-card p-4">
    <h2>Присоединяйтесь</h2>
    <p v-if="auth.user.value">{{ auth.user.value.name }}, ваши рецепты и избранное собраны в личном кабинете.</p>
    <p v-else>Зарегистрируйтесь, чтобы открыть личный кабинет и публиковать свои рецепты. Аккаунт создаётся на локальном JSON Server.</p>
    <div class="d-flex flex-wrap gap-2">
      <RouterLink v-if="auth.user.value" class="btn btn-primary" to="/profile">Открыть кабинет</RouterLink>
      <template v-else>
        <RouterLink class="btn btn-primary" to="/register">Регистрация</RouterLink>
        <RouterLink class="btn btn-outline-success" to="/login">Вход</RouterLink>
      </template>
    </div>
  </section>
</template>
