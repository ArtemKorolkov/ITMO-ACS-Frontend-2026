<script setup>
import { ingredientLabel } from '@/utils/formatters'

defineProps({
  ingredients: {
    type: Array,
    default: function () {
      return []
    }
  },
  baseServings: {
    type: Number,
    default: 1
  },
  servings: {
    type: Number,
    default: 1
  }
})
</script>

<template>
  <ul class="list-group">
    <li v-if="ingredients.length === 0" class="list-group-item">Ингредиенты не указаны.</li>
    <li v-for="(item, index) in ingredients" :key="index" class="list-group-item">
      {{ ingredientLabel(item, baseServings, servings) }}
    </li>
  </ul>
</template>
