import type { HttpContext } from '@adonisjs/core/http'

export default class AuthController {
  async showRegister({ inertia }: HttpContext) {
    return inertia.render('auth/register')
  }

  async register({ response }: HttpContext) {
    return response.json({ message: 'Register endpoint works!' })
  }
}
