import { HttpContext } from '@adonisjs/core/http'

export default class HomeController {
  index({ inertia, auth }: HttpContext) {
    return inertia.render('home')
  }
}
