import axios from 'axios'
import { clearSession, getAccessToken } from './session'

export const API_BASE_URL = 'http://localhost:3000'

export class ApiError extends Error {
  constructor(message, status) {
    super(message)
    this.name = 'ApiError'
    this.status = status || 0
  }
}

function translateServerMessage(message, status) {
  const text = String(message || '')
  if (text.indexOf('Email already exists') !== -1) {
    return 'Этот email уже зарегистрирован. Войдите или укажите другой адрес.'
  }
  if (text.indexOf('Incorrect password') !== -1) {
    return 'Неверный пароль.'
  }
  if (text.indexOf('Cannot find user') !== -1) {
    return 'Пользователь с таким email не найден. Сначала зарегистрируйтесь.'
  }
  if (text.indexOf('Email and password are required') !== -1) {
    return 'Укажите email и пароль.'
  }
  if (text.indexOf('Email format is invalid') !== -1) {
    return 'Сервер не принял формат email.'
  }
  if (text.indexOf('Password is too short') !== -1) {
    return 'Пароль слишком короткий.'
  }
  if (text.indexOf('jwt expired') !== -1) {
    return 'Сессия истекла. Войдите снова.'
  }
  if (text.indexOf('invalid token') !== -1 || text.indexOf('jwt malformed') !== -1 || text.indexOf('invalid signature') !== -1) {
    return 'Сессия недействительна. Войдите снова.'
  }
  if (text.indexOf('Missing authorization header') !== -1 || text.indexOf('Missing token') !== -1) {
    return 'Для этого действия нужно войти в аккаунт.'
  }
  if (text.indexOf('Private resource') !== -1 || text.indexOf('Read only') !== -1) {
    return 'Недостаточно прав для этой операции.'
  }
  if (text) {
    return text
  }
  return 'Сервер вернул ошибку ' + status + '.'
}

function readErrorMessage(data) {
  if (!data) {
    return ''
  }
  if (typeof data === 'string') {
    return data
  }
  if (typeof data.message === 'string') {
    return data.message
  }
  return ''
}

function isAuthEndpoint(url) {
  const path = String(url || '').split('?')[0]
  return path === '/login' || path === '/register'
}

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    Accept: 'application/json'
  }
})

apiClient.interceptors.request.use(function (config) {
  const token = getAccessToken()
  if (token && !isAuthEndpoint(config.url) && config.skipAuth !== true) {
    config.headers.Authorization = 'Bearer ' + token
  }
  return config
})

apiClient.interceptors.response.use(
  function (response) {
    return response
  },
  function (error) {
    if (!error.response) {
      return Promise.reject(new ApiError('JSON Server недоступен. В папке LR_3 выполните npm run start:api.', 0))
    }
    const status = error.response.status
    const message = translateServerMessage(readErrorMessage(error.response.data), status)
    if (status === 401) {
      clearSession()
    }
    return Promise.reject(new ApiError(message, status))
  }
)
