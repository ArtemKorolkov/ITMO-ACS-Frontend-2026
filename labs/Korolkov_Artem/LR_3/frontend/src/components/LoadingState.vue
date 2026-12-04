<script setup>
defineProps({
  text: {
    type: String,
    default: 'Загружаем…'
  }
})
</script>

<template>
  <p class="alert alert-info" role="status">{{ text }}</p>
</template>
