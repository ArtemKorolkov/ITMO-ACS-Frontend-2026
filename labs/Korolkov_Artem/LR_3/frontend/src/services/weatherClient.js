import axios from 'axios'

// Отдельный клиент: сюда нельзя прикреплять JWT локального сервера.
export const weatherClient = axios.create({
  headers: {
    Accept: 'application/json'
  },
  timeout: 15000
})

weatherClient.interceptors.request.use(function (config) {
  if (config.headers) {
    delete config.headers.Authorization
  }
  return config
})
