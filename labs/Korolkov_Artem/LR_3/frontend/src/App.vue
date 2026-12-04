<script setup>
import { watch } from 'vue'
import { useRouter } from 'vue-router'
import AppHeader from '@/components/AppHeader.vue'
import AppFooter from '@/components/AppFooter.vue'
import { pageNotice, showPageNotice } from '@/services/session'
import { useAuth } from '@/composables/useAuth'

const router = useRouter()
const auth = useAuth()

watch(auth.isAuthenticated, function (loggedIn) {
  if (!loggedIn && router.currentRoute.value.meta.requiresAuth) {
    router.push('/login')
  }
})
</script>

<template>
  <AppHeader />
  <main class="container py-4">
    <p v-if="pageNotice" class="alert" :class="'alert-' + pageNotice.type" role="status">
      {{ pageNotice.text }}
      <button class="btn btn-sm btn-outline-secondary ms-2" type="button" @click="showPageNotice('')">Скрыть</button>
    </p>
    <RouterView />
  </main>
  <AppFooter />
</template>
