import { test } from '@japa/runner'
import User from '#models/user'
import RegisterUserAction from '#actions/auth/register_user_action'
import { UserFactory } from '#database/factories/user'

test.group('RegisterUserAction', () => {
  test('creates user with hashed password and saves to database', async ({ assert }) => {
    const action = new RegisterUserAction()
    const userData = {
      email: 'test@example.com',
      password: 'password123',
    }

    const user = await action.handle(userData)

    // Verify user creation
    assert.exists(user.id)
    assert.equal(user.email, userData.email)

    // Verify password is hashed (business logic of the action)
    assert.notEqual(user.password, userData.password)

    // Verify user is saved to database
    const savedUser = await User.find(user.id)
    assert.isNotNull(savedUser)
    assert.equal(savedUser!.email, userData.email)
  })

  test('prevents duplicate email registration', async ({ assert }) => {
    const action = new RegisterUserAction()

    // Create first user
    await UserFactory.merge({ email: 'duplicate@example.com' }).create()

    // Attempt to create second user with same email should fail
    await assert.rejects(() =>
      action.handle({
        email: 'duplicate@example.com',
        password: 'password123',
      })
    )
  })
})
