import { Exception } from '@adonisjs/core/exceptions'

export default class ExampleException extends Exception {
  static status = 403
  static code = 'E_EXAMPLE'
}
