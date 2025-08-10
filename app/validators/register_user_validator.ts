import vine from '@vinejs/vine'

export const registerUserValidator = vine.compile(
  vine.object({
    email: vine.string().email().normalizeEmail(),
    password: vine.string().minLength(6),
    passwordConfirmation: vine.string().confirmed({ confirmationField: 'password' }),
  })
)
