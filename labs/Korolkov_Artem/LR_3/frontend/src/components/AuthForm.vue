<script setup>
import { ref } from 'vue'
import { isValidEmail } from '@/utils/formatters'
import { useAuth } from '@/composables/useAuth'

const props = defineProps({
  mode: {
    type: String,
    default: 'login'
  }
})

const emit = defineEmits(['success'])
const auth = useAuth()

const name = ref('')
const email = ref('')
const password = ref('')
const confirm = ref('')
const showPassword = ref(false)
const showConfirm = ref(false)
const errors = ref({})
const alertText = ref('')
const sending = ref(false)

function clearError(field) {
  errors.value = Object.assign({}, errors.value, { [field]: '' })
}

async function submit() {
  alertText.value = ''
  const nextErrors = {}
  const emailValue = email.value.trim()
  const nameValue = name.value.trim()

  if (props.mode === 'register' && (nameValue.length < 2 || nameValue.length > 40)) {
    nextErrors.name = 'Введите имя от 2 до 40 символов.'
  }
  if (!emailValue) {
    nextErrors.email = 'Введите email.'
  } else if (!isValidEmail(emailValue)) {
    nextErrors.email = 'Введите корректный email, например name@example.com.'
  }
  if (!password.value) {
    nextErrors.password = 'Введите пароль.'
  } else if (password.value.length < 6) {
    nextErrors.password = 'Пароль должен содержать не меньше 6 символов.'
  }
  if (props.mode === 'register') {
    if (!confirm.value) {
      nextErrors.confirm = 'Повторите пароль.'
    } else if (password.value !== confirm.value) {
      nextErrors.confirm = 'Пароли не совпадают.'
    }
  }
  errors.value = nextErrors
  if (Object.keys(nextErrors).length > 0) {
    alertText.value = props.mode === 'register'
      ? 'Исправьте отмеченные поля. Регистрация не выполнена.'
      : 'Проверьте поля формы. Вход не выполнен.'
    return
  }

  sending.value = true
  try {
    if (props.mode === 'register') {
      await auth.register({ name: nameValue, email: emailValue, password: password.value })
    } else {
      await auth.login(emailValue, password.value)
    }
    emit('success')
  } catch (error) {
    alertText.value = error.message || (props.mode === 'register' ? 'Не удалось зарегистрироваться.' : 'Не удалось войти.')
  } finally {
    sending.value = false
  }
}
</script>

<template>
  <p v-if="alertText" class="alert alert-danger" role="alert">{{ alertText }}</p>
  <form novalidate @submit.prevent="submit">
    <div v-if="mode === 'register'" class="mb-3">
      <label class="form-label" for="registerName">Имя</label>
      <input
        id="registerName"
        v-model="name"
        class="form-control"
        :class="{ 'is-invalid': errors.name }"
        type="text"
        maxlength="40"
        autocomplete="name"
        @input="clearError('name')"
      >
      <div class="invalid-feedback">{{ errors.name }}</div>
    </div>
    <div class="mb-3">
      <label class="form-label" for="authEmail">Email</label>
      <input
        id="authEmail"
        v-model="email"
        class="form-control"
        :class="{ 'is-invalid': errors.email }"
        type="email"
        autocomplete="email"
        @input="clearError('email')"
      >
      <div class="invalid-feedback">{{ errors.email }}</div>
    </div>
    <div class="mb-3">
      <label class="form-label" for="authPassword">Пароль</label>
      <div class="input-group has-validation">
        <input
          id="authPassword"
          v-model="password"
          class="form-control"
          :class="{ 'is-invalid': errors.password }"
          :type="showPassword ? 'text' : 'password'"
          :autocomplete="mode === 'register' ? 'new-password' : 'current-password'"
          @input="clearError('password')"
        >
        <button class="btn btn-outline-secondary" type="button" @click="showPassword = !showPassword">
          {{ showPassword ? 'Скрыть' : 'Показать' }}
        </button>
        <div class="invalid-feedback">{{ errors.password }}</div>
      </div>
    </div>
    <div v-if="mode === 'register'" class="mb-3">
      <label class="form-label" for="authConfirm">Подтверждение пароля</label>
      <div class="input-group has-validation">
        <input
          id="authConfirm"
          v-model="confirm"
          class="form-control"
          :class="{ 'is-invalid': errors.confirm }"
          :type="showConfirm ? 'text' : 'password'"
          autocomplete="new-password"
          @input="clearError('confirm')"
        >
        <button class="btn btn-outline-secondary" type="button" @click="showConfirm = !showConfirm">
          {{ showConfirm ? 'Скрыть' : 'Показать' }}
        </button>
        <div class="invalid-feedback">{{ errors.confirm }}</div>
      </div>
    </div>
    <button class="btn btn-primary" type="submit" :disabled="sending">
      {{ mode === 'register' ? 'Зарегистрироваться' : 'Войти' }}
    </button>
  </form>
</template>
