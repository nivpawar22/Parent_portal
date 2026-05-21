import { describe, it, expect, beforeEach } from 'vitest'
import { loadModules } from './loadModules'

// Each describe block gets a fresh, isolated module load so tests don't share state
describe('Session.login', () => {
  it('returns the user for valid credentials', () => {
    const { Session } = loadModules()
    const user = Session.login('superadmin', 'admin123')
    expect(user).toBeTruthy()
    expect(user.role).toBe('superadmin')
  })

  it('returns null for wrong password', () => {
    const { Session } = loadModules()
    expect(Session.login('superadmin', 'wrong')).toBeNull()
  })

  it('returns null for unknown user', () => {
    const { Session } = loadModules()
    expect(Session.login('nobody', 'admin123')).toBeNull()
  })

  it('returns null for inactive user', () => {
    const { Session } = loadModules()
    // subadmin3 has active:false in seed data
    expect(Session.login('subadmin3', 'teacher123')).toBeNull()
  })

  it('sets current user after login', () => {
    const { Session } = loadModules()
    Session.login('parent1', 'parent123')
    const current = Session.current()
    expect(current).toBeTruthy()
    expect(current.role).toBe('parent')
  })
})

describe('Session.logout', () => {
  it('fully logs out a regular user and returns true', () => {
    const { Session } = loadModules()
    Session.login('parent1', 'parent123')
    const result = Session.logout()
    expect(result).toBe(true)
    expect(Session.current()).toBeNull()
  })

  it('returns false (and reverts to superadmin) when impersonating', () => {
    const { Session } = loadModules()
    Session.login('superadmin', 'admin123')
    Session.impersonate('u2')
    expect(Session.current().id).toBe('u2')

    const result = Session.logout()
    expect(result).toBe(false)             // did NOT fully log out
    expect(Session.current().role).toBe('superadmin') // back to superadmin
    expect(Session.isImpersonating()).toBe(false)
  })
})

describe('Session.impersonate', () => {
  it('switches from superadmin to a subadmin', () => {
    const { Session } = loadModules()
    Session.login('superadmin', 'admin123')
    const ok = Session.impersonate('u2')
    expect(ok).toBe(true)
    expect(Session.current().id).toBe('u2')
    expect(Session.isImpersonating()).toBe(true)
  })

  it('fails if current user is not superadmin', () => {
    const { Session } = loadModules()
    Session.login('subadmin1', 'teacher123')
    expect(Session.impersonate('u3')).toBe(false)
  })

  it('fails if target is not a subadmin', () => {
    const { Session } = loadModules()
    Session.login('superadmin', 'admin123')
    // p1 is a parent, not a subadmin
    expect(Session.impersonate('p1')).toBe(false)
  })

  it('fails if target does not exist', () => {
    const { Session } = loadModules()
    Session.login('superadmin', 'admin123')
    expect(Session.impersonate('u99')).toBe(false)
  })

  it('tracks original superadmin via originalUser()', () => {
    const { Session } = loadModules()
    Session.login('superadmin', 'admin123')
    const admin = Session.current()
    Session.impersonate('u2')
    expect(Session.originalUser().id).toBe(admin.id)
  })
})

describe('Session.hasPermission', () => {
  it('returns true for superadmin on any permission', () => {
    const { Session } = loadModules()
    Session.login('superadmin', 'admin123')
    expect(Session.hasPermission('grades')).toBe(true)
    expect(Session.hasPermission('anything')).toBe(true)
  })

  it('returns false for parent on any permission', () => {
    const { Session } = loadModules()
    Session.login('parent1', 'parent123')
    expect(Session.hasPermission('grades')).toBe(false)
    expect(Session.hasPermission('students')).toBe(false)
  })

  it('respects subadmin permissions (allowed)', () => {
    const { Session } = loadModules()
    // subadmin1 (u2) has grades:true in seed
    Session.login('subadmin1', 'teacher123')
    expect(Session.hasPermission('grades')).toBe(true)
    expect(Session.hasPermission('attendance')).toBe(true)
  })

  it('respects subadmin permissions (denied)', () => {
    const { Session } = loadModules()
    // hasPermission returns the raw property value; unknown keys → undefined (falsy)
    Session.login('subadmin1', 'teacher123')
    expect(Session.hasPermission('nonexistentperm')).toBeFalsy()
  })

  it('returns false when no user is logged in', () => {
    const { Session } = loadModules()
    expect(Session.hasPermission('grades')).toBe(false)
  })
})

describe('Session.canDelete', () => {
  it('returns true for superadmin not impersonating', () => {
    const { Session } = loadModules()
    Session.login('superadmin', 'admin123')
    expect(Session.canDelete()).toBe(true)
  })

  it('returns false for superadmin while impersonating', () => {
    const { Session } = loadModules()
    Session.login('superadmin', 'admin123')
    Session.impersonate('u2')
    expect(Session.canDelete()).toBe(false)
  })

  it('returns false for subadmin', () => {
    const { Session } = loadModules()
    Session.login('subadmin1', 'teacher123')
    expect(Session.canDelete()).toBe(false)
  })

  it('returns false for parent', () => {
    const { Session } = loadModules()
    Session.login('parent1', 'parent123')
    expect(Session.canDelete()).toBe(false)
  })

  it('returns falsy when no one is logged in', () => {
    const { Session } = loadModules()
    // canDelete returns `_user && …` which is null when no user is set
    expect(Session.canDelete()).toBeFalsy()
  })
})
