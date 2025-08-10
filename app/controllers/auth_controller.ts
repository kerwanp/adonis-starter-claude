import type { HttpContext } from '@adonisjs/core/http'
import { registerUserValidator } from '#validators/register_user_validator'
import RegisterUserAction from '#actions/auth/register_user_action'

export default class AuthController {
  async register({ request, inertia, response, session }: HttpContext) {
    // Handle GET request - render the form
    if (request.method() === 'GET') {
      return inertia.render('auth/register')
    }

    // Handle POST request - process the form
    try {
      const payload = await request.validateUsing(registerUserValidator)

      const registerUserAction = new RegisterUserAction()
      await registerUserAction.handle(payload)

      session.flash('success', 'Account created successfully! Please login.')
      return response.redirect().toRoute('register')
    } catch (error) {
      session.flash('error', 'Failed to create account. Please try again.')
      return response.redirect().back()
    }
  }
}
