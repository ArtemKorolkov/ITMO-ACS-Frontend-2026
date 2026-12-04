import { ref } from 'vue'
import { detectWeatherTags, WEATHER_REASON_LABELS } from '@/utils/weatherCodes'

function recommendationReason(item) {
  if (item.matchCount === 0 && item.hasAny) {
    return 'Подходит для любой погоды'
  }
  const words = item.matches.map(function (tag) {
    return WEATHER_REASON_LABELS[tag] || tag
  })
  if (words.length === 0) {
    return 'Есть в домашней коллекции'
  }
  return 'Подходит для ' + words.join(' и ') + ' погоды'
}

export function recommendRecipes(recipes, weatherData) {
  const active = detectWeatherTags(weatherData)
  const ranked = (recipes || []).map(function (recipe) {
    const tags = Array.isArray(recipe.weatherTags) ? recipe.weatherTags : []
    const matches = active.filter(function (tag) {
      return tags.indexOf(tag) !== -1
    })
    return {
      recipe: recipe,
      matchCount: matches.length,
      matches: matches,
      hasAny: tags.indexOf('any') !== -1
    }
  })

  const specific = ranked.filter(function (item) {
    return item.matchCount > 0
  })
  specific.sort(function (a, b) {
    if (b.matchCount !== a.matchCount) {
      return b.matchCount - a.matchCount
    }
    return (Number(b.recipe.popularity) || 0) - (Number(a.recipe.popularity) || 0)
  })

  const picked = specific.slice(0, 3)
  if (picked.length < 3) {
    const used = {}
    picked.forEach(function (item) {
      used[item.recipe.id] = true
    })
    const fillers = ranked.filter(function (item) {
      return item.hasAny && !used[item.recipe.id]
    })
    fillers.sort(function (a, b) {
      return (Number(b.recipe.popularity) || 0) - (Number(a.recipe.popularity) || 0)
    })
    fillers.forEach(function (item) {
      if (picked.length < 3) {
        picked.push(item)
      }
    })
  }

  return picked.map(function (item) {
    return {
      recipe: item.recipe,
      matchCount: item.matchCount,
      reason: recommendationReason(item)
    }
  })
}

export function useRecipeRecommendations() {
  const recommendations = ref([])
  const status = ref('Рекомендации появятся после получения погоды.')

  function update(recipes, weatherData) {
    if (!weatherData) {
      recommendations.value = []
      status.value = 'Рекомендации появятся после получения погоды.'
      return []
    }
    const picked = recommendRecipes(recipes, weatherData)
    recommendations.value = picked
    status.value = picked.length === 0
      ? ''
      : 'Рекомендации по текущей погоде:'
    return picked
  }

  return {
    recommendations,
    status,
    update,
    recommendRecipes
  }
}
