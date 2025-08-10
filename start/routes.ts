/*
|--------------------------------------------------------------------------
| Routes file
|--------------------------------------------------------------------------
|
| The routes file is used for defining the HTTP routes.
|
*/

import router from '@adonisjs/core/services/router'
import { middleware } from './kernel.js'

const HomeController = () => import('#controllers/home_controller')
const AuthController = () => import('#controllers/auth_controller')

router.get('/', [HomeController, 'index']).use(middleware.auth()).as('home')

router
  .group(() => {
    router.get('/register', [AuthController, 'register']).as('register')
    router.post('/register', [AuthController, 'register'])
    router.get('/login', [AuthController, 'login']).as('login')
    router.post('/login', [AuthController, 'login'])
  })
  .use(middleware.guest())

router.get('/logout', [AuthController, 'logout']).use(middleware.auth()).as('logout')
