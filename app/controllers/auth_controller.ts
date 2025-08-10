import type { HttpContext } from '@adonisjs/core/http'
import { registerUserValidator } from '#validators/register_user_validator'
import { loginUserValidator } from '#validators/login_user_validator'
import RegisterUserAction from '#actions/auth/register_user_action'
import LoginUserAction from '#actions/auth/login_user_action'

export default class AuthController {
  async register({ request, inertia, response, session, auth }: HttpContext) {
    // Handle GET request - render the form
    if (request.method() === 'GET') {
      return inertia.render('auth/register')
    }

    // Handle POST request - process the form
    try {
      const payload = await request.validateUsing(registerUserValidator)

      const registerUserAction = new RegisterUserAction()
      const user = await registerUserAction.handle(payload)

      // Authenticate the newly created user
      await auth.use('web').login(user)

      session.flash('success', 'Welcome! Your account has been created and you are now logged in.')
      return response.redirect().toRoute('home')
    } catch (error) {
      session.flash('error', 'Failed to create account. Please try again.')
      return response.redirect().back()
    }
  }

  async login({ request, inertia, response, session, auth }: HttpContext) {
    // Handle GET request - render the form
    if (request.method() === 'GET') {
      return inertia.render('auth/login')
    }

    // Handle POST request - process the form
    const payload = await request.validateUsing(loginUserValidator)

    const loginUserAction = new LoginUserAction()
    const user = await loginUserAction.handle({
      email: payload.email,
      password: payload.password,
    })

    // Authenticate the user
    await auth.use('web').login(user, payload.remember)

    session.flash('success', 'Welcome back! You have been successfully logged in.')
    return response.redirect().toRoute('home')
  }

  async logout({ response, auth }: HttpContext) {
    await auth.use('web').logout()
    return response.redirect().toRoute('login')
  }
}
