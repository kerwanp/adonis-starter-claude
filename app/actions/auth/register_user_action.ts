import User from '#models/user'

export type RegisterUserParams = {
  email: string
  password: string
}

export default class RegisterUserAction {
  async handle(params: RegisterUserParams) {
    const user = await User.create({
      email: params.email,
      password: params.password,
    })

    return user
  }
}
