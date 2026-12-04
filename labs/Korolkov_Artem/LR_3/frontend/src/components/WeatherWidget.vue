<script setup>
import { computed, ref, watch } from 'vue'
import { formatDegrees } from '@/utils/weatherCodes'
import { OPEN_METEO_SITE } from '@/services/weatherApi'
import { showPageNotice } from '@/services/session'
import { useWeather } from '@/composables/useWeather'
import { useRecipes } from '@/composables/useRecipes'
import { useRecipeRecommendations } from '@/composables/useRecipeRecommendations'
import { useFavorites } from '@/composables/useFavorites'
import RecipeGrid from '@/components/RecipeGrid.vue'

const cityQuery = ref('')
const weatherApi = useWeather()
const recipesApi = useRecipes()
const recommendationsApi = useRecipeRecommendations()
const favorites = useFavorites()

const reasonById = ref({})
const recommendedRecipes = computed(function () {
  return recommendationsApi.recommendations.value.map(function (item) {
    return item.recipe
  })
})

async function refreshRecommendations() {
  if (!weatherApi.weather.value) {
    recommendationsApi.update([], null)
    reasonById.value = {}
    return
  }
  recommendationsApi.status.value = 'Подбираем рецепты…'
  try {
    await recipesApi.loadRecipes()
  } catch (error) {
    recommendationsApi.status.value = error.message || 'JSON Server недоступен, рекомендации не собраны.'
    recommendationsApi.recommendations.value = []
    return
  }
  const picked = recommendationsApi.update(recipesApi.allRecipes.value, weatherApi.weather.value)
  const map = {}
  picked.forEach(function (item) {
    map[item.recipe.id] = item.reason
  })
  reasonById.value = map
  if (picked.length === 0) {
    recommendationsApi.status.value = ''
  }
}

watch(weatherApi.weather, function () {
  refreshRecommendations()
})

function searchCity() {
  weatherApi.searchCity(cityQuery.value)
}

async function onFavorite(recipe) {
  try {
    await favorites.toggleFavorite(recipe.id)
  } catch (error) {
    showPageNotice(error.message || 'Не удалось обновить избранное.', 'danger')
  }
}
</script>

<template>
  <section class="mb-4" id="todayMenu">
    <h2>Меню на сегодня</h2>
    <p class="hint">Подберём домашние рецепты по реальной погоде. Координаты уходят только в Open-Meteo и не сохраняются в профиле.</p>
    <div class="site-card p-3 mb-3">
      <div class="row g-3 align-items-end">
        <div class="col-12 col-lg-auto">
          <button class="btn btn-outline-success" type="button" :disabled="weatherApi.loading.value" @click="weatherApi.requestGeolocation()">
            Определить моё местоположение
          </button>
        </div>
        <div class="col-12 col-md">
          <label class="form-label" for="cityInput">Город</label>
          <input
            id="cityInput"
            v-model="cityQuery"
            class="form-control"
            type="search"
            placeholder="Например, Санкт-Петербург"
            autocomplete="off"
            :disabled="weatherApi.loading.value"
            @keydown.enter.prevent="searchCity"
          >
        </div>
        <div class="col-6 col-md-auto">
          <button class="btn btn-primary" type="button" :disabled="weatherApi.loading.value" @click="searchCity">Найти город</button>
        </div>
        <div class="col-6 col-md-auto">
          <button class="btn btn-outline-secondary" type="button" :disabled="weatherApi.loading.value || !weatherApi.coordinates.value" @click="weatherApi.refreshWeather()">
            Обновить погоду
          </button>
        </div>
      </div>
      <p v-if="weatherApi.info.value" class="alert alert-secondary mt-3 mb-0" role="status">{{ weatherApi.info.value }}</p>
      <p v-if="weatherApi.error.value" class="alert alert-warning mt-3 mb-0" role="alert">{{ weatherApi.error.value }}</p>
      <div v-if="weatherApi.cities.value.length" class="list-group mt-3">
        <button
          v-for="city in weatherApi.cities.value"
          :key="city.id || city.name + city.latitude"
          class="list-group-item list-group-item-action"
          type="button"
          @click="weatherApi.chooseCity(city)"
        >
          {{ weatherApi.cityLabel(city) }}
        </button>
      </div>
      <article v-if="weatherApi.weather.value" class="mt-3">
        <div class="row g-3 align-items-center">
          <div class="col-auto">
            <p class="weather-icon mb-0" aria-hidden="true">{{ weatherApi.weather.value.icon }}</p>
          </div>
          <div class="col">
            <p class="stamp mb-1">{{ weatherApi.placeLabel.value }}</p>
            <p class="mb-1">
              <strong>{{ formatDegrees(weatherApi.weather.value.temperature) }}</strong>
              · {{ weatherApi.weather.value.description }}
            </p>
            <p class="recipe-meta mb-0">
              Ощущается как {{ formatDegrees(weatherApi.weather.value.apparentTemperature) }}
              · днём {{ formatDegrees(weatherApi.weather.value.temperatureMax) }}
              / {{ formatDegrees(weatherApi.weather.value.temperatureMin) }}
              · осадки до {{ weatherApi.weather.value.precipitationProbability === null || weatherApi.weather.value.precipitationProbability === undefined ? '—' : weatherApi.weather.value.precipitationProbability + '%' }}
              · ветер {{ Number.isFinite(Number(weatherApi.weather.value.windSpeed)) ? Math.round(Number(weatherApi.weather.value.windSpeed)) + ' км/ч' : '—' }}
              · {{ Number(weatherApi.weather.value.isDay) === 1 ? 'сейчас день' : 'сейчас ночь' }}
            </p>
          </div>
        </div>
      </article>
      <p class="hint mt-3 mb-0">
        Погодные данные: <a :href="OPEN_METEO_SITE" target="_blank" rel="noopener noreferrer">Open-Meteo</a>
      </p>
    </div>
    <p class="hint" role="status">{{ recommendationsApi.status.value }}</p>
    <p v-if="weatherApi.weather.value && recommendationsApi.recommendations.value.length === 0 && !recommendationsApi.status.value">
      Подходящих рецептов нет. <RouterLink to="/search">Открыть обычный поиск</RouterLink>
    </p>
    <RecipeGrid
      :recipes="recommendedRecipes"
      :is-favorite="favorites.isFavorite"
      :reason-by-id="reasonById"
      @toggle-favorite="onFavorite"
    />
  </section>
</template>
