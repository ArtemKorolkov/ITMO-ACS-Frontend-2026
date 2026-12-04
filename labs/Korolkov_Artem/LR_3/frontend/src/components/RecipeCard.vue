<script setup>
import { ref } from 'vue'
import { getCategoryLabel, getDifficultyLabel, formatTime, isSafeImageUrl, shortenText } from '@/utils/formatters'

const props = defineProps({
  recipe: {
    type: Object,
    required: true
  },
  showFavorite: {
    type: Boolean,
    default: true
  },
  favorite: {
    type: Boolean,
    default: false
  },
  reason: {
    type: String,
    default: ''
  },
  showDelete: {
    type: Boolean,
    default: false
  }
})

const emit = defineEmits(['toggle-favorite', 'delete'])
const imageFailed = ref(false)

function onFavorite() {
  emit('toggle-favorite', props.recipe)
}
</script>

<template>
  <article class="card recipe-card h-100">
    <img
      v-if="isSafeImageUrl(recipe.image) && !imageFailed"
      class="recipe-photo card-img-top"
      :src="recipe.image.trim()"
      :alt="'Фото блюда: ' + recipe.title"
      loading="lazy"
      @error="imageFailed = true"
    >
    <div v-else class="photo-fallback" role="img" :aria-label="'Изображение недоступно: ' + recipe.title">
      <span class="photo-fallback-mark">📖</span>
      <span>{{ recipe.title }}</span>
    </div>
    <div class="card-body d-flex flex-column">
      <span class="badge badge-category mb-2">{{ getCategoryLabel(recipe.category) }}</span>
      <h3 class="h5 card-title">{{ recipe.title }}</h3>
      <p class="recipe-meta">{{ formatTime(recipe.time) }} · {{ getDifficultyLabel(recipe.difficulty) }}</p>
      <p class="card-text">{{ shortenText(recipe.description, 110) }}</p>
      <p v-if="reason" class="hint mb-0">{{ reason }}</p>
      <div class="d-flex flex-wrap gap-2 mt-auto pt-2">
        <RouterLink class="btn btn-primary" :to="'/recipe/' + recipe.id">Открыть рецепт</RouterLink>
        <button
          v-if="showFavorite"
          class="btn btn-outline-success"
          type="button"
          :aria-pressed="favorite ? 'true' : 'false'"
          :aria-label="(favorite ? 'Убрать из избранного: ' : 'Сохранить в избранное: ') + recipe.title"
          @click="onFavorite"
        >
          {{ favorite ? 'В избранном' : 'В избранное' }}
        </button>
        <button
          v-if="showDelete"
          class="btn btn-outline-secondary"
          type="button"
          :aria-label="'Удалить публикацию: ' + recipe.title"
          @click="emit('delete', recipe)"
        >
          Удалить
        </button>
      </div>
    </div>
  </article>
</template>
