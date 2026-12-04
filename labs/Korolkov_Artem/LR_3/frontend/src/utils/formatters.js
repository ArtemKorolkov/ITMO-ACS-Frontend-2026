export const CATEGORY_LABELS = {
  breakfast: 'Завтрак',
  salad: 'Салат',
  soup: 'Суп',
  main: 'Основное блюдо',
  dessert: 'Десерт'
}

export const DIFFICULTY_LABELS = {
  easy: 'Лёгкая',
  medium: 'Средняя',
  hard: 'Сложная'
}

export const WEATHER_TAG_LABELS = {
  cold: 'Холодная погода',
  rainy: 'Дождливая погода',
  hot: 'Жаркая погода',
  sunny: 'Ясная и солнечная погода',
  snowy: 'Снежная погода',
  any: 'Любая погода'
}

export function getCategoryLabel(key) {
  return CATEGORY_LABELS[key] || key || 'Без категории'
}

export function getDifficultyLabel(key) {
  return DIFFICULTY_LABELS[key] || key || 'Не указана'
}

export function formatTime(minutes) {
  return (Number(minutes) || 0) + ' мин.'
}

export function formatAmount(value) {
  const rounded = Math.round(Number(value) * 10) / 10
  if (Number.isInteger(rounded)) {
    return String(rounded)
  }
  return String(rounded).replace('.', ',')
}

export function scaleAmount(amount, baseServings, nextServings) {
  const base = Number(baseServings) || 1
  const next = Number(nextServings) || 1
  return (Number(amount) * next) / base
}

export function ingredientLabel(item, baseServings, nextServings) {
  const name = item && item.name ? item.name : 'Ингредиент'
  const unit = item && item.unit ? item.unit : ''
  if (!item || item.amount === null || item.amount === undefined || item.amount === '') {
    return name + ' — ' + (unit || 'по вкусу')
  }
  return formatAmount(scaleAmount(item.amount, baseServings, nextServings)) + ' ' + unit + ' ' + name
}

export function pluralRecipes(count) {
  const abs = Math.abs(count) % 100
  const last = abs % 10
  if (abs > 10 && abs < 20) {
    return 'рецептов'
  }
  if (last === 1) {
    return 'рецепт'
  }
  if (last >= 2 && last <= 4) {
    return 'рецепта'
  }
  return 'рецептов'
}

export function shortenText(text, limit) {
  const value = String(text || '')
  if (value.length <= limit) {
    return value
  }
  return value.slice(0, limit).trim() + '…'
}

export function isSafeImageUrl(url) {
  return typeof url === 'string' && /^https?:\/\//i.test(url.trim())
}

export function isValidEmail(email) {
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
}

export function weatherTagsLabel(tags) {
  return (tags || []).map(function (tag) {
    return WEATHER_TAG_LABELS[tag] ? WEATHER_TAG_LABELS[tag].toLowerCase() : tag
  }).join(', ')
}

export function youtubeSearchUrl(title) {
  return 'https://www.youtube.com/results?search_query=' + encodeURIComponent(String(title || 'домашние рецепты') + ' рецепт')
}
