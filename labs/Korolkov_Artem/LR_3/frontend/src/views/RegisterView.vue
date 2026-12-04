<script setup>
import { useRouter } from 'vue-router'
import AuthForm from '@/components/AuthForm.vue'

const router = useRouter()

function onSuccess() {
  router.push('/profile')
}
</script>

<template>
  <div class="row justify-content-center">
    <div class="col-md-8 col-lg-6">
      <section class="site-card p-4">
        <h1 class="h3">Регистрация</h1>
        <p class="hint">Регистрация создаёт пользователя на JSON Server. Пароль на сервере хранится в виде хеша. В браузере остаётся только токен и имя с email.</p>
        <AuthForm mode="register" @success="onSuccess" />
        <p class="mt-3 mb-0">Уже есть запись? <RouterLink to="/login">Войти</RouterLink></p>
      </section>
    </div>
  </div>
</template>
