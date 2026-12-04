export const WEATHER_TAGS = ['cold', 'rainy', 'hot', 'sunny', 'snowy', 'any']

export const WEATHER_REASON_LABELS = {
  cold: 'холодной',
  rainy: 'дождливой',
  hot: 'жаркой',
  sunny: 'ясной',
  snowy: 'снежной'
}

export function describeWeatherCode(code) {
  const value = Number(code)
  if (value === 0) {
    return { text: 'Ясное небо', icon: '☀️' }
  }
  if (value === 1) {
    return { text: 'Преимущественно ясно', icon: '🌤️' }
  }
  if (value === 2) {
    return { text: 'Переменная облачность', icon: '⛅' }
  }
  if (value === 3) {
    return { text: 'Пасмурно', icon: '☁️' }
  }
  if (value === 45 || value === 48) {
    return { text: 'Туман', icon: '🌫️' }
  }
  if (value >= 51 && value <= 57) {
    return { text: 'Морось', icon: '🌦️' }
  }
  if (value >= 61 && value <= 67) {
    return { text: 'Дождь', icon: '🌧️' }
  }
  if (value >= 71 && value <= 77) {
    return { text: 'Снег', icon: '❄️' }
  }
  if (value >= 80 && value <= 82) {
    return { text: 'Ливень', icon: '🌧️' }
  }
  if (value === 85 || value === 86) {
    return { text: 'Снежные заряды', icon: '🌨️' }
  }
  if (value >= 95 && value <= 99) {
    return { text: 'Гроза', icon: '⛈️' }
  }
  return { text: 'Погодные условия, код ' + value, icon: '🌡️' }
}

export function detectWeatherTags(weatherData) {
  const tags = []
  const temperature = Number(weatherData.temperature)
  const code = Number(weatherData.weatherCode)
  const probability = Number(weatherData.precipitationProbability)
  const precipitation = Number(weatherData.precipitation)
  const snowy = (code >= 71 && code <= 77) || code === 85 || code === 86
  const rainyCode = (code >= 51 && code <= 67) || (code >= 80 && code <= 82)

  if (Number.isFinite(temperature) && temperature <= 8) {
    tags.push('cold')
  }
  if (Number.isFinite(temperature) && temperature >= 25) {
    tags.push('hot')
  }
  if (snowy) {
    tags.push('snowy')
  }
  if (rainyCode || (!snowy && ((Number.isFinite(precipitation) && precipitation > 0) || (Number.isFinite(probability) && probability >= 60)))) {
    tags.push('rainy')
  }
  if (code === 0 || code === 1) {
    tags.push('sunny')
  }
  return tags
}

export function formatDegrees(value) {
  const number = Number(value)
  if (!Number.isFinite(number)) {
    return '—'
  }
  const rounded = Math.round(number)
  return (rounded > 0 ? '+' : '') + rounded + ' °C'
}
