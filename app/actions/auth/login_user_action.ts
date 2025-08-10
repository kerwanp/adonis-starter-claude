import User from '#models/user'
import InvalidCredentialsException from '#exceptions/invalid_credentials_exception'

export type LoginUserParams = {
  email: string
  password: string
}

export default class LoginUserAction {
  async handle(params: LoginUserParams): Promise<User> {
    try {
      // Use the AuthFinder mixin's verifyCredentials method
      const user = await User.verifyCredentials(params.email, params.password)
      return user
    } catch (error) {
      throw new InvalidCredentialsException()
    }
  }
}
