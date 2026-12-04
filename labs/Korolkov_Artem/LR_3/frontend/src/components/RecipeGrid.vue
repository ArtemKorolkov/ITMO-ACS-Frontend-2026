<script setup>
import RecipeCard from '@/components/RecipeCard.vue'

defineProps({
  recipes: {
    type: Array,
    default: function () {
      return []
    }
  },
  showFavorite: {
    type: Boolean,
    default: true
  },
  showDelete: {
    type: Boolean,
    default: false
  },
  emptyText: {
    type: String,
    default: ''
  },
  countText: {
    type: String,
    default: ''
  },
  isFavorite: {
    type: Function,
    default: function () {
      return false
    }
  },
  reasonById: {
    type: Object,
    default: function () {
      return {}
    }
  }
})

defineEmits(['toggle-favorite', 'delete'])
</script>

<template>
  <p v-if="countText" class="results-count">{{ countText }}</p>
  <p v-if="recipes.length === 0 && emptyText" class="mb-0">{{ emptyText }}</p>
  <div v-else class="row g-3">
    <div v-for="recipe in recipes" :key="recipe.id" class="col-12 col-sm-6 col-lg-4">
      <RecipeCard
        :recipe="recipe"
        :show-favorite="showFavorite"
        :show-delete="showDelete"
        :favorite="isFavorite(recipe.id)"
        :reason="reasonById[recipe.id] || ''"
        @toggle-favorite="$emit('toggle-favorite', $event)"
        @delete="$emit('delete', $event)"
      />
    </div>
  </div>
</template>
