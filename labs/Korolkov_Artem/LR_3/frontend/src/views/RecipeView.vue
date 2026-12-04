<script setup>
import { computed, ref, watch } from 'vue'
import { useRoute } from 'vue-router'
import { findRecipeById, getComments } from '@/services/recipesApi'
import { showPageNotice } from '@/services/session'
import { useFavorites } from '@/composables/useFavorites'
import {
  formatTime,
  getCategoryLabel,
  getDifficultyLabel,
  isSafeImageUrl,
  weatherTagsLabel,
  youtubeSearchUrl
} from '@/utils/formatters'
import IngredientList from '@/components/IngredientList.vue'
import CommentSection from '@/components/CommentSection.vue'
import LoadingState from '@/components/LoadingState.vue'
import ErrorMessage from '@/components/ErrorMessage.vue'

const route = useRoute()
const favorites = useFavorites()
const recipe = ref(null)
const comments = ref([])
const servings = ref(1)
const loading = ref(true)
const error = ref('')
const missingId = ref('')
const imageFailed = ref(false)

const liked = computed(function () {
  return recipe.value ? favorites.isLiked(recipe.value.id) : false
})
const saved = computed(function () {
  return recipe.value ? favorites.isFavorite(recipe.value.id) : false
})
const subscribed = computed(function () {
  return recipe.value ? favorites.isSubscribed(recipe.value.author) : false
})
const popularityText = computed(function () {
  if (!recipe.value) {
    return ''
  }
  return 'Популярность: ' + (recipe.value.popularity + (liked.value ? 1 : 0))
})

function setServings(value) {
  const next = Math.round(Number(value))
  if (!Number.isFinite(next) || next < 1 || next > 24) {
    return
  }
  servings.value = next
}

async function loadRecipe(id) {
  loading.value = true
  error.value = ''
  recipe.value = null
  comments.value = []
  imageFailed.value = false
  missingId.value = id || 'не указан'
  try {
    const found = await findRecipeById(id)
    if (!found) {
      loading.value = false
      return
    }
    recipe.value = found
    servings.value = found.servings || 1
    document.title = found.title + ' — Домашние рецепты'
    try {
      await favorites.loadPrivateLists()
      const serverComments = await getComments(found.id)
      const demo = Array.isArray(found.demoComments) ? found.demoComments : []
      comments.value = demo.concat(serverComments).filter(function (item) {
        return item && typeof item.text === 'string' && item.text.trim() !== ''
      })
    } catch (loadError) {
      showPageNotice(loadError.message || 'Часть данных аккаунта не загрузилась.', 'warning')
    }
  } catch (loadError) {
    error.value = loadError.message || 'Не удалось загрузить рецепт.'
  } finally {
    loading.value = false
  }
}

watch(function () {
  return route.params.id
}, function (id) {
  loadRecipe(typeof id === 'string' ? id : '')
}, { immediate: true })

async function runAction(action) {
  try {
    const result = await action()
    if (result && result.ok === false) {
      return
    }
  } catch (actionError) {
    showPageNotice(actionError.message || 'Не удалось сохранить действие.', 'danger')
  }
}

function likeRecipe() {
  return runAction(function () {
    return favorites.toggleLike(recipe.value.id)
  })
}

function saveRecipe() {
  return runAction(function () {
    return favorites.toggleFavorite(recipe.value.id)
  })
}

function subscribeAuthor() {
  return runAction(function () {
    return favorites.toggleSubscription(recipe.value.author)
  })
}
</script>

<template>
  <LoadingState v-if="loading" text="Загружаем рецепт…" />
  <ErrorMessage v-else-if="error" :text="error" />
  <div v-else-if="!recipe" class="alert alert-warning" role="status">
    <p class="mb-1">Рецепт не найден. Возможно, ссылка устарела или рецепт был удалён.</p>
    <p class="mb-2">Запрошенный id: {{ missingId }}</p>
    <RouterLink to="/search">Вернуться к поиску</RouterLink>
  </div>
  <article v-else>
    <p class="mb-3"><RouterLink to="/search">← К поиску</RouterLink></p>
    <div class="row g-4">
      <div class="col-lg-5">
        <img
          v-if="isSafeImageUrl(recipe.image) && !imageFailed"
          class="recipe-photo recipe-photo-large"
          :src="recipe.image.trim()"
          :alt="'Фото блюда: ' + recipe.title"
          @error="imageFailed = true"
        >
        <div v-else class="photo-fallback photo-fallback-large" role="img" :aria-label="'Изображение недоступно: ' + recipe.title">
          <span class="photo-fallback-mark">📖</span>
          <span>{{ recipe.title }}</span>
        </div>
        <p class="hint mt-2 mb-0">Фото подобрано для иллюстрации. Если оно не загрузится, останется подпись с названием блюда.</p>
      </div>
      <div class="col-lg-7">
        <p class="stamp mb-1">✓ Проверено на домашней кухне</p>
        <h1>{{ recipe.title }}</h1>
        <p>Автор: {{ recipe.author }}</p>
        <div class="mb-2">
          <span class="badge badge-category me-1">{{ getCategoryLabel(recipe.category) }}</span>
          <span class="badge badge-difficulty">{{ getDifficultyLabel(recipe.difficulty) }}</span>
        </div>
        <p class="recipe-meta">{{ formatTime(recipe.time) }} · {{ recipe.servings }} порц. в базовом рецепте</p>
        <p>{{ recipe.description }}</p>
        <p>Погодные теги: {{ weatherTagsLabel(recipe.weatherTags) }}</p>
        <p>{{ popularityText }}</p>
        <div class="d-flex flex-wrap gap-2">
          <button class="btn btn-primary" type="button" :aria-pressed="liked ? 'true' : 'false'" @click="likeRecipe">
            {{ liked ? 'Понравилось' : 'Нравится' }}
          </button>
          <button class="btn btn-outline-success" type="button" :aria-pressed="saved ? 'true' : 'false'" @click="saveRecipe">
            {{ saved ? 'В избранном' : 'В избранное' }}
          </button>
          <button class="btn btn-outline-secondary" type="button" :aria-pressed="subscribed ? 'true' : 'false'" @click="subscribeAuthor">
            {{ subscribed ? 'Отписаться' : 'Подписаться на автора' }}
          </button>
        </div>
        <p class="hint mt-2 mb-0">
          {{ subscribed
            ? 'Вы подписаны на автора «' + recipe.author + '». Подписка хранится в вашем аккаунте и не присылает уведомления.'
            : 'Подписка запоминает имя автора в вашем аккаунте и не присылает уведомления.' }}
        </p>
      </div>
    </div>

    <section class="mt-4">
      <h2>Ингредиенты</h2>
      <div class="d-flex flex-wrap align-items-center gap-2 mb-3">
        <span>Порции:</span>
        <button class="btn btn-outline-secondary" type="button" aria-label="Уменьшить число порций" @click="setServings(servings - 1)">−</button>
        <input class="form-control servings-input" type="number" min="1" max="24" :value="servings" @change="setServings($event.target.value)">
        <button class="btn btn-outline-secondary" type="button" aria-label="Увеличить число порций" @click="setServings(servings + 1)">+</button>
      </div>
      <IngredientList :ingredients="recipe.ingredients" :base-servings="recipe.servings" :servings="servings" />
    </section>

    <section class="mt-4">
      <h2>Шаги приготовления</h2>
      <ol class="list-group list-group-numbered">
        <li v-if="recipe.steps.length === 0" class="list-group-item">Шаги приготовления не указаны.</li>
        <li v-for="(step, index) in recipe.steps" :key="index" class="list-group-item">{{ step }}</li>
      </ol>
    </section>

    <section class="mt-4">
      <h2>Видеоурок</h2>
      <p>Отдельного видеофайла в проекте нет. Ссылка открывает поиск YouTube по названию этого рецепта в новой вкладке.</p>
      <a class="btn btn-outline-success" :href="youtubeSearchUrl(recipe.title)" target="_blank" rel="noopener noreferrer">Найти видеоурок на YouTube</a>
    </section>

    <CommentSection :recipe-id="String(recipe.id)" :comments="comments" @update:comments="comments = $event" />
  </article>
</template>
