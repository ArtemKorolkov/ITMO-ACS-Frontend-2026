<template>
  <footer class="site-footer">
    <div class="container py-4">
      <div class="row">
        <div class="col-md-6">
          <p class="footer-title">Домашние рецепты</p>
          <p class="stamp mb-1">✓ Проверено на домашней кухне</p>
          <p class="hint mb-0">Учебный проект. Рецепты и аккаунты хранит локальный JSON Server, погоду отдаёт Open-Meteo.</p>
        </div>
        <div class="col-md-6">
          <ul class="list-unstyled mb-0">
            <li><RouterLink to="/">Главная</RouterLink></li>
            <li><RouterLink to="/search">Поиск</RouterLink></li>
            <li><RouterLink to="/profile">Личный кабинет</RouterLink></li>
            <li><RouterLink to="/login">Вход</RouterLink></li>
            <li><RouterLink to="/register">Регистрация</RouterLink></li>
          </ul>
        </div>
      </div>
    </div>
  </footer>
</template>
