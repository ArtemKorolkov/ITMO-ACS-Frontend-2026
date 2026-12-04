<script setup>
import { ref } from 'vue'
import { useRoute, useRouter } from 'vue-router'
import { useAuth } from '@/composables/useAuth'

const route = useRoute()
const router = useRouter()
const auth = useAuth()
const menuOpen = ref(false)

function closeMenu() {
  menuOpen.value = false
}

function logout() {
  auth.logout()
  closeMenu()
  router.push('/')
}

function isActive(name) {
  return route.name === name
}
</script>

<template>
  <header>
    <nav class="navbar navbar-expand-lg sticky-top site-navbar">
      <div class="container">
        <RouterLink class="navbar-brand" to="/" @click="closeMenu">
          Домашние рецепты
          <span class="brand-note">Моя кулинарная коллекция</span>
        </RouterLink>
        <button
          class="navbar-toggler"
          type="button"
          aria-controls="mainNav"
          :aria-expanded="menuOpen ? 'true' : 'false'"
          aria-label="Открыть меню"
          @click="menuOpen = !menuOpen"
        >
          <span class="navbar-toggler-icon"></span>
        </button>
        <div id="mainNav" class="collapse navbar-collapse" :class="{ show: menuOpen }">
          <ul class="navbar-nav ms-auto">
            <li class="nav-item">
              <RouterLink class="nav-link" :class="{ active: isActive('home') }" to="/" @click="closeMenu">Главная</RouterLink>
            </li>
            <li class="nav-item">
              <RouterLink class="nav-link" :class="{ active: isActive('search') }" to="/search" @click="closeMenu">Поиск</RouterLink>
            </li>
            <li class="nav-item">
              <RouterLink class="nav-link" :class="{ active: isActive('profile') }" to="/profile" @click="closeMenu">Личный кабинет</RouterLink>
            </li>
            <li v-if="auth.user.value" class="nav-item">
              <span class="navbar-text">{{ auth.user.value.name }}</span>
            </li>
            <li class="nav-item">
              <button v-if="auth.isAuthenticated.value" class="nav-link" type="button" @click="logout">Выйти</button>
              <RouterLink v-else class="nav-link" :class="{ active: isActive('login') }" to="/login" @click="closeMenu">Вход</RouterLink>
            </li>
          </ul>
        </div>
      </div>
    </nav>
  </header>
</template>
