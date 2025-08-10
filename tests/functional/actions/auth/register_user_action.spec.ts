import { test } from '@japa/runner'
import User from '#models/user'
import RegisterUserAction from '#actions/auth/register_user_action'
import { UserFactory } from '#database/factories/user'

test.group('RegisterUserAction', (group) => {
  group.each.setup(async () => {
    await User.query().delete()
  })

  test('should create a new user with valid data', async ({ assert }) => {
    const action = new RegisterUserAction()
    const userData = {
      email: 'test@example.com',
      password: 'password123',
    }

    const user = await action.handle(userData)

    assert.exists(user.id)
    assert.equal(user.email, userData.email)
    assert.exists(user.password)
    assert.notEqual(user.password, userData.password) // Password should be hashed
    assert.exists(user.createdAt)
    assert.exists(user.updatedAt)
  })

  test('should hash the password', async ({ assert }) => {
    const action = new RegisterUserAction()
    const userData = {
      email: 'test@example.com',
      password: 'password123',
    }

    const user = await action.handle(userData)

    // Password should be hashed and not match original
    assert.notEqual(user.password, userData.password)
    assert.isTrue(user.password.length > userData.password.length)
  })

  test('should save user to database', async ({ assert }) => {
    const action = new RegisterUserAction()
    const userData = {
      email: 'test@example.com',
      password: 'password123',
    }

    const user = await action.handle(userData)

    // Verify user exists in database
    const savedUser = await User.find(user.id)
    assert.exists(savedUser)
    assert.equal(savedUser!.email, userData.email)
    assert.equal(savedUser!.id, user.id)
  })

  test('should throw error for duplicate email', async ({ assert }) => {
    const action = new RegisterUserAction()

    // Create first user
    await UserFactory.merge({ email: 'duplicate@example.com' }).create()

    const userData = {
      email: 'duplicate@example.com',
      password: 'password123',
    }

    // Attempt to create second user with same email should fail
    await assert.rejects(() => action.handle(userData))
  })

  test('should handle empty email', async ({ assert }) => {
    const action = new RegisterUserAction()
    const userData = {
      email: '',
      password: 'password123',
    }

    // Empty email should still create user (validation happens at controller level)
    const user = await action.handle(userData)
    assert.exists(user.id)
    assert.equal(user.email, '')
  })

  test('should handle empty password', async ({ assert }) => {
    const action = new RegisterUserAction()
    const userData = {
      email: 'test@example.com',
      password: '',
    }

    const user = await action.handle(userData)

    // Should create user but with empty password hash
    assert.exists(user.id)
    assert.equal(user.email, userData.email)
  })

  test('should handle long email addresses', async ({ assert }) => {
    const action = new RegisterUserAction()
    const longEmail = 'a'.repeat(100) + '@example.com'
    const userData = {
      email: longEmail,
      password: 'password123',
    }

    const user = await action.handle(userData)
    assert.equal(user.email, longEmail)
  })

  test('should set timestamps correctly', async ({ assert }) => {
    const action = new RegisterUserAction()
    const before = new Date()

    const userData = {
      email: 'timestamp@example.com',
      password: 'password123',
    }

    const user = await action.handle(userData)
    const after = new Date()

    assert.isTrue(user.createdAt.toJSDate() >= before)
    assert.isTrue(user.createdAt.toJSDate() <= after)
    assert.isTrue(user.updatedAt!.toJSDate() >= before)
    assert.isTrue(user.updatedAt!.toJSDate() <= after)
  })

  test('should not set fullName field', async ({ assert }) => {
    const action = new RegisterUserAction()
    const userData = {
      email: 'test@example.com',
      password: 'password123',
    }

    const user = await action.handle(userData)
    assert.isUndefined(user.fullName)
  })

  test('should return user object with correct properties', async ({ assert }) => {
    const action = new RegisterUserAction()
    const userData = {
      email: 'test@example.com',
      password: 'password123',
    }

    const user = await action.handle(userData)

    // Check that all expected properties exist
    assert.exists(user.id)
    assert.exists(user.email)
    assert.exists(user.password)
    assert.exists(user.createdAt)
    assert.exists(user.updatedAt)

    // Check property types
    assert.isNumber(user.id)
    assert.isString(user.email)
    assert.isString(user.password)
    assert.isUndefined(user.fullName)
  })
})
