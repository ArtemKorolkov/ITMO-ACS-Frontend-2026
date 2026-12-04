<script setup>
import { useRoute, useRouter } from 'vue-router'
import AuthForm from '@/components/AuthForm.vue'

const route = useRoute()
const router = useRouter()

function onSuccess() {
  const redirect = typeof route.query.redirect === 'string' && route.query.redirect.startsWith('/') && !route.query.redirect.startsWith('//')
    ? route.query.redirect
    : '/profile'
  router.push(redirect)
}
</script>

<template>
  <div class="row justify-content-center">
    <div class="col-md-8 col-lg-5">
      <section class="site-card p-4">
        <h1 class="h3">Вход</h1>
        <p class="hint">Вход идёт через JSON Server Auth. Пароль отправляется только на локальный сервер, в браузере сохраняется токен, но не пароль. Перед входом запустите <code>npm run start:api</code> в папке LR_3.</p>
        <AuthForm mode="login" @success="onSuccess" />
        <p class="mt-3 mb-0">Нет записи в тетради? <RouterLink to="/register">Регистрация</RouterLink></p>
      </section>
    </div>
  </div>
</template>
