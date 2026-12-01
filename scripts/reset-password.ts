// scripts/reset-password.ts
//
// Resets a Payload admin password through the Local API (no login or email needed).
//
// List all admin accounts (if you've forgotten the email):
//   npx payload run scripts/reset-password.ts
//
// Reset a password:
//   RESET_EMAIL="current@email" RESET_PASSWORD="new-strong-password" npx payload run scripts/reset-password.ts
//
// Reset a password AND switch the account to a real email:
//   RESET_EMAIL="current@email" RESET_PASSWORD="new-strong-password" RESET_NEW_EMAIL="real@email.com" npx payload run scripts/reset-password.ts
//
// It uses DATABASE_URI from your .env, so point that at the database the live site uses.
// Delete this file once you're back in, and don't commit it.

import { getPayload } from 'payload'
// Direct path to the config. If your config sits at the project root instead of in src/,
// change this to: import config from '../payload.config'
import config from '../src/payload.config'

// Change this if your admin collection isn't called "users"
// (check `admin.user` in payload.config.ts).
const USERS_COLLECTION = 'users'

const email = process.env.RESET_EMAIL?.trim().toLowerCase()
const password = process.env.RESET_PASSWORD
const newEmail = process.env.RESET_NEW_EMAIL?.trim().toLowerCase()

const run = async () => {
  const payload = await getPayload({ config })

  // No email given: list the accounts so you can find yours.
  if (!email) {
    const users = await payload.find({
      collection: USERS_COLLECTION,
      limit: 100,
      depth: 0,
      overrideAccess: true,
    })

    if (users.docs.length === 0) {
      console.log('No admin users found. Visit /admin to create the first user.')
    } else {
      console.log('Admin accounts:')
      users.docs.forEach((user: any) => console.log(`  - ${user.email}`))
      console.log('\nRun again with RESET_EMAIL and RESET_PASSWORD set to reset one.')
    }
    process.exit(0)
  }

  if (!password || password.length < 8) {
    console.error('Set RESET_PASSWORD to at least 8 characters.')
    process.exit(1)
  }

  const data: Record<string, unknown> = {
    password,
    // Clears any lockout from too many failed login attempts
    loginAttempts: 0,
    lockUntil: null,
  }
  if (newEmail) data.email = newEmail

  const result = await payload.update({
    collection: USERS_COLLECTION,
    where: { email: { equals: email } },
    data: data as any,
    overrideAccess: true,
  })

  if (result.docs.length === 0) {
    console.error(`No user found with email ${email}. Run without RESET_EMAIL to list accounts.`)
    process.exit(1)
  }

  const loginEmail = newEmail || email
  console.log(`Password reset. Log in at /admin with ${loginEmail}.`)
  process.exit(0)
}

run().catch((err) => {
  console.error(err)
  process.exit(1)
})