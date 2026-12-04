<script setup>
import { computed, onMounted, ref } from 'vue'
import { useRouter } from 'vue-router'
import { useAuth } from '@/composables/useAuth'
import { useRecipes } from '@/composables/useRecipes'
import { useFavorites } from '@/composables/useFavorites'
import { showPageNotice } from '@/services/session'
import { CATEGORY_LABELS, DIFFICULTY_LABELS, isSafeImageUrl, pluralRecipes } from '@/utils/formatters'
import RecipeGrid from '@/components/RecipeGrid.vue'
import ErrorMessage from '@/components/ErrorMessage.vue'

const router = useRouter()
const auth = useAuth()
const recipesApi = useRecipes()
const favorites = useFavorites()
const notice = ref('')
const noticeType = ref('success')
const publicationMessage = ref('')
const publicationType = ref('success')
const publicationErrors = ref([])
const publishedId = ref('')
const saving = ref(false)
const nameOpen = ref(false)
const newName = ref('')
const nameInvalid = ref(false)
const pageError = ref('')

const form = ref({
  title: '',
  description: '',
  category: 'breakfast',
  difficulty: 'easy',
  time: 30,
  servings: 2,
  ingredients: '',
  steps: '',
  image: '',
  tags: []
})

const favoriteRecipes = computed(function () {
  const byId = {}
  recipesApi.allRecipes.value.forEach(function (recipe) {
    byId[String(recipe.id)] = recipe
  })
  return favorites.favoriteRecords.value.map(function (item) {
    return byId[String(item.recipeId)] || null
  }).filter(function (recipe) {
    return recipe !== null
  })
})

const ownPublications = computed(function () {
  if (!auth.user.value) {
    return []
  }
  return recipesApi.ownPublications(auth.user.value.id)
})

const favoritesCount = computed(function () {
  return 'В избранном: ' + favoriteRecipes.value.length + ' ' + pluralRecipes(favoriteRecipes.value.length)
})

function parseIngredients(text) {
  const lines = String(text || '').split('\n').map(function (line) {
    return line.trim()
  }).filter(function (line) {
    return line !== ''
  })
  const items = []
  for (let i = 0; i < lines.length; i += 1) {
    const parts = lines[i].split(';').map(function (part) {
      return part.trim()
    })
    if (parts.length < 3 || !parts[0] || !parts[2]) {
      return { error: 'Строка ' + (i + 1) + ': укажите название, количество и единицу через точку с запятой.' }
    }
    const amount = Number(parts[1].replace(',', '.'))
    if (!Number.isFinite(amount) || amount < 0) {
      return { error: 'Строка ' + (i + 1) + ': количество должно быть числом, например 200 или 0.' }
    }
    items.push({
      name: parts[0],
      amount: amount === 0 ? null : amount,
      unit: parts[2]
    })
  }
  if (items.length === 0) {
    return { error: 'Добавьте хотя бы один ингредиент.' }
  }
  return { items: items }
}

function parseSteps(text) {
  return String(text || '').split('\n').map(function (line) {
    return line.trim()
  }).filter(function (line) {
    return line !== ''
  })
}

async function loadCabinet() {
  pageError.value = ''
  try {
    await recipesApi.loadRecipes(true)
    await favorites.loadPrivateLists()
  } catch (error) {
    if (!auth.user.value) {
      router.push('/login')
      return
    }
    pageError.value = error.message || 'Не удалось загрузить кабинет.'
  }
}

onMounted(function () {
  const savedNotice = auth.consumeNotice()
  if (savedNotice) {
    notice.value = savedNotice
    noticeType.value = 'success'
  }
  if (!auth.user.value) {
    return
  }
  loadCabinet()
})

function logout() {
  auth.logout()
  router.push('/')
}

function openNameForm() {
  newName.value = auth.user.value ? auth.user.value.name : ''
  nameInvalid.value = false
  nameOpen.value = true
}

async function saveName() {
  const name = newName.value.trim()
  if (name.length < 2 || name.length > 40) {
    nameInvalid.value = true
    return
  }
  saving.value = true
  try {
    await auth.updateName(name)
    nameOpen.value = false
    noticeType.value = 'success'
    notice.value = 'Имя изменено.'
    await recipesApi.loadRecipes(true)
  } catch (error) {
    noticeType.value = 'danger'
    notice.value = error.message || 'Не удалось сохранить имя.'
  } finally {
    saving.value = false
  }
}

async function onFavorite(recipe) {
  try {
    await favorites.toggleFavorite(recipe.id)
  } catch (error) {
    noticeType.value = 'danger'
    notice.value = error.message || 'Не удалось обновить избранное.'
  }
}

async function onDelete(recipe) {
  if (!window.confirm('Удалить эту публикацию с сервера?')) {
    return
  }
  try {
    await recipesApi.removePublication(recipe.id, favorites.favoriteRecords.value, favorites.likeRecords.value)
    await favorites.loadPrivateLists()
    publicationType.value = 'success'
    publicationMessage.value = 'Публикация удалена.'
    publishedId.value = ''
  } catch (error) {
    publicationType.value = 'danger'
    publicationMessage.value = error.message || 'Не удалось удалить публикацию.'
  }
}

async function publish() {
  publicationMessage.value = ''
  publicationErrors.value = []
  publishedId.value = ''
  if (!auth.user.value) {
    publicationType.value = 'danger'
    publicationMessage.value = 'Сначала войдите, чтобы публиковать рецепты.'
    return
  }
  const title = form.value.title.trim()
  const description = form.value.description.trim()
  const time = Number(form.value.time)
  const servings = Number(form.value.servings)
  const image = form.value.image.trim()
  const parsedIngredients = parseIngredients(form.value.ingredients)
  const steps = parseSteps(form.value.steps)
  const errors = []
  if (title.length < 3) {
    errors.push('Название должно содержать хотя бы 3 символа.')
  }
  if (description.length < 10) {
    errors.push('Опишите блюдо хотя бы в нескольких словах (от 10 символов).')
  }
  if (!CATEGORY_LABELS[form.value.category]) {
    errors.push('Выберите тип блюда.')
  }
  if (!DIFFICULTY_LABELS[form.value.difficulty]) {
    errors.push('Выберите сложность.')
  }
  if (!Number.isInteger(time) || time < 1 || time > 600) {
    errors.push('Укажите время приготовления от 1 до 600 минут.')
  }
  if (!Number.isInteger(servings) || servings < 1 || servings > 24) {
    errors.push('Укажите количество порций от 1 до 24.')
  }
  if (parsedIngredients.error) {
    errors.push(parsedIngredients.error)
  }
  if (steps.length === 0) {
    errors.push('Добавьте хотя бы один шаг приготовления.')
  }
  if (image && !isSafeImageUrl(image)) {
    errors.push('Ссылка на фото должна начинаться с http:// или https://. Поле можно оставить пустым.')
  }
  if (errors.length > 0) {
    publicationErrors.value = errors
    return
  }
  saving.value = true
  try {
    const created = await recipesApi.publishRecipe({
      title: title,
      description: description,
      category: form.value.category,
      difficulty: form.value.difficulty,
      time: time,
      servings: servings,
      image: image,
      ingredients: parsedIngredients.items,
      steps: steps,
      weatherTags: form.value.tags.slice()
    })
    form.value = {
      title: '',
      description: '',
      category: 'breakfast',
      difficulty: 'easy',
      time: 30,
      servings: 2,
      ingredients: '',
      steps: '',
      image: '',
      tags: []
    }
    publishedId.value = created.id
    publicationType.value = 'success'
    publicationMessage.value = 'Рецепт сохранён на сервере и доступен в поиске.'
  } catch (error) {
    publicationType.value = 'danger'
    publicationMessage.value = error.message || 'Не удалось сохранить публикацию.'
  } finally {
    saving.value = false
  }
}
</script>

<template>
  <p v-if="notice" class="alert" :class="'alert-' + noticeType" role="status">{{ notice }}</p>
  <ErrorMessage :text="pageError" />

  <section v-if="!auth.user.value" class="site-card p-4">
    <h1 class="h3">Личный кабинет</h1>
    <p>Вы ещё не вошли. Аккаунт создаётся на локальном JSON Server и подтверждается токеном.</p>
    <div class="d-flex flex-wrap gap-2">
      <RouterLink class="btn btn-primary" to="/login">Войти</RouterLink>
      <RouterLink class="btn btn-outline-success" to="/register">Регистрация</RouterLink>
    </div>
  </section>

  <section v-else>
    <div class="site-card p-4 mb-4">
      <h1 class="h3">Личный кабинет</h1>
      <p class="mb-1">Имя: <strong>{{ auth.user.value.name }}</strong></p>
      <p>Email: <strong>{{ auth.user.value.email }}</strong></p>
      <p class="hint">Имя и email показаны из сохранённой сессии. Избранное и публикации читаются с сервера. Выход удаляет токен из этого браузера.</p>
      <div class="d-flex flex-wrap gap-2">
        <button class="btn btn-outline-success" type="button" @click="openNameForm">Изменить имя</button>
        <button class="btn btn-outline-secondary" type="button" @click="logout">Выйти</button>
      </div>
      <form v-if="nameOpen" class="mt-3" @submit.prevent="saveName">
        <label class="form-label" for="newNameInput">Новое имя</label>
        <input id="newNameInput" v-model="newName" class="form-control" :class="{ 'is-invalid': nameInvalid }" type="text" maxlength="40">
        <div class="invalid-feedback">Введите имя от 2 до 40 символов.</div>
        <div class="d-flex gap-2 mt-3">
          <button class="btn btn-primary" type="submit" :disabled="saving">Сохранить</button>
          <button class="btn btn-outline-secondary" type="button" @click="nameOpen = false">Отмена</button>
        </div>
      </form>
    </div>

    <section class="mb-4">
      <h2>Сохранённые рецепты</h2>
      <RecipeGrid
        :recipes="favoriteRecipes"
        :count-text="favoritesCount"
        :empty-text="favoriteRecipes.length === 0 ? '' : ''"
        :is-favorite="favorites.isFavorite"
        @toggle-favorite="onFavorite"
      />
      <p v-if="favoriteRecipes.length === 0">Вы ещё ничего не сохранили. Перейдите к <RouterLink to="/search">поиску</RouterLink> и нажмите «В избранное».</p>
    </section>

    <section class="mb-4">
      <h2>Мои публикации</h2>
      <p v-if="ownPublications.length === 0">Публикаций пока нет. Добавьте свой рецепт формой ниже.</p>
      <RecipeGrid
        :recipes="ownPublications"
        :show-delete="true"
        :is-favorite="favorites.isFavorite"
        @toggle-favorite="onFavorite"
        @delete="onDelete"
      />

      <form class="site-card p-4 mt-3" novalidate @submit.prevent="publish">
        <h3 class="h5">Новая публикация</h3>
        <p class="hint">После сохранения рецепт появится в поиске и откроется на странице рецепта. Запись хранится в JSON Server.</p>
        <p v-if="publicationMessage" class="alert" :class="'alert-' + publicationType" role="alert">{{ publicationMessage }}</p>
        <ul v-if="publicationErrors.length" class="alert alert-danger mb-3">
          <li v-for="item in publicationErrors" :key="item">{{ item }}</li>
        </ul>
        <p v-if="publishedId" class="mb-3">
          <RouterLink :to="'/recipe/' + publishedId">Открыть опубликованный рецепт</RouterLink>
        </p>
        <div class="mb-3">
          <label class="form-label" for="pubTitle">Название</label>
          <input id="pubTitle" v-model="form.title" class="form-control" type="text" maxlength="80" required>
        </div>
        <div class="mb-3">
          <label class="form-label" for="pubDescription">Описание</label>
          <textarea id="pubDescription" v-model="form.description" class="form-control" rows="3" required></textarea>
        </div>
        <div class="row g-3">
          <div class="col-md-6">
            <label class="form-label" for="pubCategory">Тип блюда</label>
            <select id="pubCategory" v-model="form.category" class="form-select">
              <option value="breakfast">Завтрак</option>
              <option value="salad">Салат</option>
              <option value="soup">Суп</option>
              <option value="main">Основное блюдо</option>
              <option value="dessert">Десерт</option>
            </select>
          </div>
          <div class="col-md-6">
            <label class="form-label" for="pubDifficulty">Сложность</label>
            <select id="pubDifficulty" v-model="form.difficulty" class="form-select">
              <option value="easy">Лёгкая</option>
              <option value="medium">Средняя</option>
              <option value="hard">Сложная</option>
            </select>
          </div>
          <div class="col-md-6">
            <label class="form-label" for="pubTime">Время, минуты</label>
            <input id="pubTime" v-model.number="form.time" class="form-control" type="number" min="1" max="600" required>
          </div>
          <div class="col-md-6">
            <label class="form-label" for="pubServings">Порции</label>
            <input id="pubServings" v-model.number="form.servings" class="form-control" type="number" min="1" max="24" required>
          </div>
        </div>
        <div class="mb-3 mt-3">
          <label class="form-label" for="pubIngredients">Ингредиенты</label>
          <textarea id="pubIngredients" v-model="form.ingredients" class="form-control" rows="5" placeholder="мука; 200; г"></textarea>
          <p class="hint mb-0">Каждый ингредиент с новой строки: название; количество; единица. Пример: мука; 200; г. Если количество не нужно, укажите 0, например: соль; 0; по вкусу.</p>
        </div>
        <div class="mb-3">
          <label class="form-label" for="pubSteps">Шаги</label>
          <textarea id="pubSteps" v-model="form.steps" class="form-control" rows="5" placeholder="Смешайте продукты."></textarea>
          <p class="hint mb-0">Каждый шаг с новой строки.</p>
        </div>
        <fieldset class="mb-3">
          <legend class="form-label mb-2">Погодные теги, необязательно</legend>
          <div class="row g-2">
            <div v-for="tag in [{ id: 'cold', label: 'Холодная погода' }, { id: 'rainy', label: 'Дождливая погода' }, { id: 'hot', label: 'Жаркая погода' }, { id: 'sunny', label: 'Ясная и солнечная погода' }, { id: 'snowy', label: 'Снежная погода' }, { id: 'any', label: 'Любая погода' }]" :key="tag.id" class="col-sm-6">
              <div class="form-check">
                <input :id="'tag-' + tag.id" v-model="form.tags" class="form-check-input" type="checkbox" :value="tag.id">
                <label class="form-check-label" :for="'tag-' + tag.id">{{ tag.label }}</label>
              </div>
            </div>
          </div>
          <p class="hint mb-0">Если ничего не выбрать, рецепт получит метку «любая погода».</p>
        </fieldset>
        <div class="mb-3">
          <label class="form-label" for="pubImage">Ссылка на фото, необязательно</label>
          <input id="pubImage" v-model="form.image" class="form-control" type="url" placeholder="https://...">
        </div>
        <button class="btn btn-primary" type="submit" :disabled="saving">Опубликовать</button>
      </form>
    </section>
  </section>
</template>
