<script setup>
defineProps({
  text: {
    type: String,
    default: ''
  }
})
</script>

<template>
  <p v-if="text" class="alert alert-danger" role="alert">{{ text }}</p>
</template>
