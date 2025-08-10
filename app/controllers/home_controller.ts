import { HttpContext } from '@adonisjs/core/http'

export default class HomeController {
  index({ inertia, auth }: HttpContext) {
    const user = auth.getUserOrFail()

    return inertia.render('home', {
      user: {
        id: user.id,
        email: user.email,
        fullName: user.fullName,
      },
    })
  }
}
