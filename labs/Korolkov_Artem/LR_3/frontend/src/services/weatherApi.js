import { weatherClient } from './weatherClient'
import { describeWeatherCode } from '@/utils/weatherCodes'

export const GEOCODING_API_URL = 'https://geocoding-api.open-meteo.com/v1/search'
export const FORECAST_API_URL = 'https://api.open-meteo.com/v1/forecast'
export const OPEN_METEO_SITE = 'https://open-meteo.com/'

export async function searchCities(name) {
  try {
    const response = await weatherClient.get(GEOCODING_API_URL, {
      params: {
        name: name,
        count: 5,
        language: 'ru',
        format: 'json'
      }
    })
    return Array.isArray(response.data.results) ? response.data.results : []
  } catch (error) {
    if (error.response) {
      throw new Error('Open-Meteo не смог найти город (ошибка ' + error.response.status + ').')
    }
    throw new Error('Не удалось связаться с Open-Meteo. Проверьте интернет и повторите поиск города.')
  }
}

export async function getWeather(latitude, longitude) {
  let response
  try {
    response = await weatherClient.get(FORECAST_API_URL, {
      params: {
        latitude: String(latitude),
        longitude: String(longitude),
        current: 'temperature_2m,apparent_temperature,weather_code,precipitation,wind_speed_10m,is_day',
        daily: 'weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max',
        timezone: 'auto',
        forecast_days: 1
      }
    })
  } catch (error) {
    if (error.response) {
      throw new Error('Open-Meteo не вернул прогноз (ошибка ' + error.response.status + ').')
    }
    throw new Error('Не удалось связаться с Open-Meteo. Проверьте интернет и нажмите «Обновить погоду».')
  }

  const data = response.data
  if (!data.current || !data.daily) {
    throw new Error('Open-Meteo вернул неполный прогноз.')
  }
  const described = describeWeatherCode(data.current.weather_code)
  return {
    latitude: Number(latitude),
    longitude: Number(longitude),
    temperature: data.current.temperature_2m,
    apparentTemperature: data.current.apparent_temperature,
    weatherCode: data.current.weather_code,
    precipitation: data.current.precipitation,
    windSpeed: data.current.wind_speed_10m,
    isDay: data.current.is_day,
    temperatureMax: data.daily.temperature_2m_max ? data.daily.temperature_2m_max[0] : null,
    temperatureMin: data.daily.temperature_2m_min ? data.daily.temperature_2m_min[0] : null,
    precipitationProbability: data.daily.precipitation_probability_max ? data.daily.precipitation_probability_max[0] : null,
    description: described.text,
    icon: described.icon
  }
}
