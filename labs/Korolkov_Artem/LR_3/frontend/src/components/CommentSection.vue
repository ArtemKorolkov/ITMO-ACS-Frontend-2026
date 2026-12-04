<script setup>
import { ref } from 'vue'
import { addComment, deleteComment } from '@/services/recipesApi'
import { showPageNotice } from '@/services/session'
import { useAuth } from '@/composables/useAuth'

const props = defineProps({
  recipeId: {
    type: String,
    required: true
  },
  comments: {
    type: Array,
    default: function () {
      return []
    }
  }
})

const emit = defineEmits(['update:comments'])
const auth = useAuth()
const text = ref('')
const invalid = ref(false)
const message = ref('')
const messageType = ref('success')
const sending = ref(false)

async function submitComment() {
  message.value = ''
  const value = text.value.trim()
  if (!auth.isAuthenticated.value) {
    messageType.value = 'warning'
    message.value = 'Войдите, чтобы оставить комментарий. Гостевые комментарии больше не пишутся в браузер.'
    return
  }
  if (!value) {
    invalid.value = true
    messageType.value = 'danger'
    message.value = 'Пустой комментарий не сохранён.'
    return
  }
  sending.value = true
  try {
    const created = await addComment(props.recipeId, value)
    emit('update:comments', props.comments.concat(created))
    text.value = ''
    invalid.value = false
    messageType.value = 'success'
    message.value = 'Комментарий добавлен.'
  } catch (error) {
    messageType.value = 'danger'
    message.value = error.message || 'Не удалось сохранить комментарий.'
    if (error.status === 401) {
      showPageNotice(message.value, 'warning')
    }
  } finally {
    sending.value = false
  }
}

async function removeComment(comment) {
  try {
    await deleteComment(comment.id)
    emit('update:comments', props.comments.filter(function (item) {
      return String(item.id) !== String(comment.id)
    }))
    messageType.value = 'success'
    message.value = 'Комментарий удалён.'
  } catch (error) {
    messageType.value = 'danger'
    message.value = error.message || 'Не удалось удалить комментарий.'
  }
}

function canDelete(comment) {
  return auth.user.value && comment.userId !== undefined && String(comment.userId) === String(auth.user.value.id)
}
</script>

<template>
  <section class="mt-4">
    <h2>Комментарии</h2>
    <p class="hint">Комментарий сохраняется на сервере и доступен для чтения всем. Удалить его может только автор.</p>
    <p v-if="message" class="alert" :class="'alert-' + messageType" role="status">{{ message }}</p>
    <form class="mb-3" novalidate @submit.prevent="submitComment">
      <label class="form-label" for="commentText">Ваш комментарий</label>
      <textarea
        id="commentText"
        v-model="text"
        class="form-control"
        :class="{ 'is-invalid': invalid }"
        rows="3"
        maxlength="500"
        @input="invalid = false"
      ></textarea>
      <div class="invalid-feedback">Введите текст комментария.</div>
      <button class="btn btn-primary mt-2" type="submit" :disabled="sending">Добавить комментарий</button>
    </form>
    <p v-if="comments.length === 0">Комментариев пока нет. Напишите первый.</p>
    <ul v-else class="list-unstyled">
      <li v-for="(comment, index) in comments" :key="comment.id || index" class="comment-item">
        <strong>{{ comment.author && comment.author.trim() ? comment.author : 'Гость' }}</strong>
        <span v-if="comment.date" class="comment-date"> · {{ comment.date }}</span>
        <p class="mb-0 mt-1">{{ comment.text }}</p>
        <button
          v-if="canDelete(comment)"
          class="btn btn-outline-secondary btn-sm mt-2"
          type="button"
          @click="removeComment(comment)"
        >
          Удалить
        </button>
      </li>
    </ul>
  </section>
</template>
