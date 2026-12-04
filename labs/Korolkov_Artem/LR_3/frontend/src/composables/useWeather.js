import { ref } from 'vue'
import { getWeather, searchCities } from '@/services/weatherApi'

const weather = ref(null)
const placeLabel = ref('')
const loading = ref(false)
const error = ref('')
const info = ref('Город ещё не выбран. Нажмите «Определить моё местоположение» или найдите город вручную.')
const cities = ref([])
const coordinates = ref(null)

function cityLabel(city) {
  const parts = [city.name]
  if (city.admin1 && city.admin1 !== city.name) {
    parts.push(city.admin1)
  }
  if (city.country) {
    parts.push(city.country)
  }
  return parts.join(', ')
}

export function useWeather() {
  async function loadForecast(latitude, longitude, label) {
    if (loading.value) {
      return null
    }
    loading.value = true
    error.value = ''
    info.value = 'Загружаем погоду…'
    try {
      const forecast = await getWeather(latitude, longitude)
      weather.value = forecast
      placeLabel.value = label
      coordinates.value = { latitude: latitude, longitude: longitude }
      info.value = ''
      return forecast
    } catch (loadError) {
      error.value = loadError.message || 'Не удалось получить погоду.'
      info.value = ''
      return null
    } finally {
      loading.value = false
    }
  }

  function requestGeolocation() {
    if (!navigator.geolocation) {
      error.value = 'Геолокация недоступна в этом браузере. Найдите город вручную.'
      return
    }
    error.value = ''
    info.value = 'Запрашиваем разрешение на местоположение…'
    navigator.geolocation.getCurrentPosition(function (position) {
      loadForecast(
        position.coords.latitude,
        position.coords.longitude,
        'Погода для вашего местоположения'
      )
    }, function (positionError) {
      info.value = ''
      if (positionError && positionError.code === 1) {
        error.value = 'Браузер не получил доступ к местоположению. Разрешите геолокацию или найдите город вручную.'
        return
      }
      error.value = 'Не удалось определить местоположение. Найдите город вручную.'
    }, {
      enableHighAccuracy: false,
      timeout: 10000,
      maximumAge: 60000
    })
  }

  async function searchCity(name) {
    cities.value = []
    const query = String(name || '').trim()
    if (query.length < 2) {
      error.value = 'Введите название города, хотя бы 2 буквы.'
      return []
    }
    loading.value = true
    error.value = ''
    info.value = 'Ищем город…'
    let found = []
    try {
      found = await searchCities(query)
    } catch (searchError) {
      error.value = searchError.message || 'Не удалось выполнить поиск города.'
      info.value = ''
      return []
    } finally {
      loading.value = false
    }
    if (found.length === 0) {
      error.value = 'Город не найден. Проверьте написание или выберите другой город.'
      info.value = ''
      return []
    }
    if (found.length === 1) {
      info.value = ''
      await loadForecast(found[0].latitude, found[0].longitude, 'Погода: ' + cityLabel(found[0]))
      return found
    }
    cities.value = found
    info.value = 'Найдено несколько городов. Выберите подходящий.'
    return found
  }

  async function chooseCity(city) {
    cities.value = []
    info.value = ''
    return loadForecast(city.latitude, city.longitude, 'Погода: ' + cityLabel(city))
  }

  function refreshWeather() {
    if (!coordinates.value) {
      error.value = 'Сначала выберите город или определите местоположение.'
      return null
    }
    return loadForecast(coordinates.value.latitude, coordinates.value.longitude, placeLabel.value)
  }

  return {
    weather,
    placeLabel,
    loading,
    error,
    info,
    cities,
    coordinates,
    cityLabel,
    requestGeolocation,
    searchCity,
    chooseCity,
    refreshWeather
  }
}
