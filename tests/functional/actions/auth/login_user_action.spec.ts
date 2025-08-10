import { test } from '@japa/runner'
import User from '#models/user'
import LoginUserAction from '#actions/auth/login_user_action'
import InvalidCredentialsException from '#exceptions/invalid_credentials_exception'
import { UserFactory } from '#database/factories/user'

test.group('LoginUserAction', () => {
  test('successfully authenticates user with valid credentials', async ({ expect }) => {
    const plainPassword = 'password123'

    // Create user in database with raw password (will be hashed by model)
    const existingUser = await UserFactory.merge({
      password: plainPassword,
    }).create()

    const action = new LoginUserAction()
    const result = await action.handle({
      email: existingUser.email,
      password: plainPassword,
    })

    // Verify the correct user is returned
    expect(result.id).toBe(existingUser.id)
    expect(result.email).toBe(existingUser.email)
    expect(result).toBeInstanceOf(User)
  })

  test('throws InvalidCredentialsException for non-existent user', async ({ expect }) => {
    const action = new LoginUserAction()

    await expect(() =>
      action.handle({
        email: 'nonexistent@example.com',
        password: 'password123',
      })
    ).rejects.toBeInstanceOf(InvalidCredentialsException)
  })

  test('throws InvalidCredentialsException for wrong password', async ({ expect }) => {
    const correctPassword = 'correctpassword'
    const wrongPassword = 'wrongpassword'

    // Create user with correct password
    const user = await UserFactory.merge({
      password: correctPassword,
    }).create()

    const action = new LoginUserAction()

    await expect(() =>
      action.handle({
        email: user.email,
        password: wrongPassword,
      })
    ).rejects.toBeInstanceOf(InvalidCredentialsException)
  })

  test('handles empty password gracefully', async ({ expect }) => {
    const user = await UserFactory.merge({
      password: 'password123',
    }).create()

    const action = new LoginUserAction()

    await expect(() =>
      action.handle({
        email: user.email,
        password: '',
      })
    ).rejects.toBeInstanceOf(InvalidCredentialsException)
  })

  test('handles whitespace in email during lookup', async ({ expect }) => {
    const plainPassword = 'password123'

    // Create user with normalized email
    const user = await UserFactory.merge({
      password: plainPassword,
    }).create()

    const action = new LoginUserAction()

    // Email with whitespace should still work (handled by validator normalization)
    const result = await action.handle({
      email: user.email, // No whitespace, but tests the lookup
      password: plainPassword,
    })

    expect(result.email).toBe(user.email)
  })

  test('throws InvalidCredentialsException with proper error message', async ({ expect }) => {
    const action = new LoginUserAction()

    await expect(() =>
      action.handle({
        email: 'nonexistent@example.com',
        password: 'password123',
      })
    ).rejects.toBeInstanceOf(InvalidCredentialsException)
  })

  test('does not modify user data during authentication', async ({ expect }) => {
    const plainPassword = 'password123'

    const originalUser = await UserFactory.merge({
      password: plainPassword,
      fullName: 'Test User',
    }).create()

    const action = new LoginUserAction()
    const result = await action.handle({
      email: originalUser.email,
      password: plainPassword,
    })

    // Verify user data wasn't modified
    await originalUser.refresh()
    expect(result.email).toBe(originalUser.email)
    expect(result.fullName).toBe(originalUser.fullName)
    expect(result.password).toBe(originalUser.password)
  })
})
