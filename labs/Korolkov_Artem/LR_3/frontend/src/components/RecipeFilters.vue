<script setup>
defineProps({
  query: { type: String, default: '' },
  ingredient: { type: String, default: '' },
  category: { type: String, default: 'all' },
  difficulty: { type: String, default: 'all' },
  sortKey: { type: String, default: 'popularity' }
})

const emit = defineEmits(['update:query', 'update:ingredient', 'update:category', 'update:difficulty', 'update:sortKey', 'reset'])
</script>

<template>
  <form class="site-card p-3 mb-3" @submit.prevent>
    <div class="row g-3">
      <div class="col-12 col-md-6">
        <label class="form-label" for="searchQuery">Название или описание</label>
        <input
          id="searchQuery"
          class="form-control"
          type="search"
          placeholder="Например, борщ или яблоко"
          autocomplete="off"
          :value="query"
          @input="emit('update:query', $event.target.value)"
        >
      </div>
      <div class="col-12 col-md-6">
        <label class="form-label" for="ingredientQuery">Ингредиент</label>
        <input
          id="ingredientQuery"
          class="form-control"
          type="search"
          placeholder="Например, творог"
          autocomplete="off"
          :value="ingredient"
          @input="emit('update:ingredient', $event.target.value)"
        >
      </div>
      <div class="col-12 col-md-4">
        <label class="form-label" for="categoryFilter">Тип блюда</label>
        <select id="categoryFilter" class="form-select" :value="category" @change="emit('update:category', $event.target.value)">
          <option value="all">Все типы</option>
          <option value="breakfast">Завтрак</option>
          <option value="salad">Салат</option>
          <option value="soup">Суп</option>
          <option value="main">Основное блюдо</option>
          <option value="dessert">Десерт</option>
        </select>
      </div>
      <div class="col-12 col-md-4">
        <label class="form-label" for="difficultyFilter">Сложность</label>
        <select id="difficultyFilter" class="form-select" :value="difficulty" @change="emit('update:difficulty', $event.target.value)">
          <option value="all">Любая</option>
          <option value="easy">Лёгкая</option>
          <option value="medium">Средняя</option>
          <option value="hard">Сложная</option>
        </select>
      </div>
      <div class="col-12 col-md-4">
        <label class="form-label" for="sortSelect">Сортировка</label>
        <select id="sortSelect" class="form-select" :value="sortKey" @change="emit('update:sortKey', $event.target.value)">
          <option value="popularity">По популярности</option>
          <option value="time-asc">Сначала быстрее</option>
          <option value="time-desc">Сначала дольше</option>
        </select>
      </div>
      <div class="col-12">
        <button class="btn btn-outline-secondary" type="button" @click="emit('reset')">Сбросить фильтры</button>
      </div>
    </div>
  </form>
</template>
