import { describe, it, expect, beforeEach } from 'vitest'
import { loadModules } from './loadModules'

describe('DB.calcGrade', () => {
  const { DB } = loadModules()

  it('returns A+ for 97-100%', () => {
    expect(DB.calcGrade(97, 100)).toBe('A+')
    expect(DB.calcGrade(100, 100)).toBe('A+')
    expect(DB.calcGrade(194, 200)).toBe('A+')
  })

  it('returns A for 93-96%', () => {
    expect(DB.calcGrade(93, 100)).toBe('A')
    expect(DB.calcGrade(96, 100)).toBe('A')
  })

  it('returns A- for 90-92%', () => {
    expect(DB.calcGrade(90, 100)).toBe('A-')
    expect(DB.calcGrade(92, 100)).toBe('A-')
  })

  it('returns B+ for 87-89%', () => {
    expect(DB.calcGrade(87, 100)).toBe('B+')
    expect(DB.calcGrade(89, 100)).toBe('B+')
  })

  it('returns B for 83-86%', () => {
    expect(DB.calcGrade(83, 100)).toBe('B')
    expect(DB.calcGrade(86, 100)).toBe('B')
  })

  it('returns B- for 80-82%', () => {
    expect(DB.calcGrade(80, 100)).toBe('B-')
    expect(DB.calcGrade(82, 100)).toBe('B-')
  })

  it('returns C+ for 77-79%', () => {
    expect(DB.calcGrade(77, 100)).toBe('C+')
  })

  it('returns C for 73-76%', () => {
    expect(DB.calcGrade(73, 100)).toBe('C')
  })

  it('returns C- for 70-72%', () => {
    expect(DB.calcGrade(70, 100)).toBe('C-')
  })

  it('returns D for 60-69%', () => {
    expect(DB.calcGrade(60, 100)).toBe('D')
    expect(DB.calcGrade(69, 100)).toBe('D')
  })

  it('returns F below 60%', () => {
    expect(DB.calcGrade(59, 100)).toBe('F')
    expect(DB.calcGrade(0, 100)).toBe('F')
  })

  it('handles fractional percentages', () => {
    // 96.5 → A, not A+
    expect(DB.calcGrade(193, 200)).toBe('A')
  })
})

describe('DB.calcBMI', () => {
  const { DB } = loadModules()

  it('computes BMI correctly from height (cm) and weight (kg)', () => {
    // 142 cm, 36 kg → 36 / (1.42^2) ≈ 17.9
    expect(DB.calcBMI(142, 36)).toBe(17.9)
  })

  it('rounds to one decimal place', () => {
    // 170 cm, 70 kg → 70 / (1.7^2) = 70 / 2.89 ≈ 24.2
    expect(DB.calcBMI(170, 70)).toBe(24.2)
  })

  it('returns a number', () => {
    expect(typeof DB.calcBMI(155, 50)).toBe('number')
  })
})

describe('DB.getAttendanceSummary', () => {
  // Each loadModules() call gets a fresh in-memory localStorage with default seed data
  const { DB } = loadModules()

  it('counts present, absent, late and total for s1', () => {
    const summary = DB.getAttendanceSummary('s1')
    // Seed: a1 present, a2 present, a3 absent, a4 present, a5 late → 5 records
    expect(summary.total).toBe(5)
    expect(summary.present).toBe(3)
    expect(summary.absent).toBe(1)
    expect(summary.late).toBe(1)
  })

  it('calculates attendance percentage correctly', () => {
    const summary = DB.getAttendanceSummary('s1')
    expect(summary.pct).toBe(60) // 3/5 = 60%
  })

  it('returns zeros for a student with no attendance records', () => {
    const summary = DB.getAttendanceSummary('nonexistent')
    expect(summary.total).toBe(0)
    expect(summary.pct).toBe(0)
  })
})

describe('DB.findUser', () => {
  const { DB } = loadModules()

  it('returns a user for valid credentials', () => {
    const user = DB.findUser('superadmin', 'admin123')
    expect(user).toBeTruthy()
    expect(user.role).toBe('superadmin')
    expect(user.name).toBe('Dr. Sarah Mitchell')
  })

  it('returns undefined for wrong password', () => {
    expect(DB.findUser('superadmin', 'wrong')).toBeUndefined()
  })

  it('returns undefined for unknown username', () => {
    expect(DB.findUser('nobody', 'admin123')).toBeUndefined()
  })

  it('returns undefined for inactive user', () => {
    // subadmin3 (u4) has active: false in seed data
    expect(DB.findUser('subadmin3', 'teacher123')).toBeUndefined()
  })

  it('returns parent user with valid credentials', () => {
    const user = DB.findUser('parent1', 'parent123')
    expect(user).toBeTruthy()
    expect(user.role).toBe('parent')
  })
})

describe('DB.getStudents', () => {
  const { DB } = loadModules()

  it('returns all non-deleted students when no classId given', () => {
    const students = DB.getStudents()
    expect(students.length).toBe(5)
  })

  it('filters students by classId', () => {
    const cls1Students = DB.getStudents('cls1')
    expect(cls1Students.length).toBe(3) // s1, s2, s4
    cls1Students.forEach((s: any) => expect(s.classId).toBe('cls1'))
  })

  it('returns empty array for unknown classId', () => {
    expect(DB.getStudents('cls99')).toHaveLength(0)
  })
})

describe('DB.getStudent', () => {
  const { DB } = loadModules()

  it('finds a student by id', () => {
    const s = DB.getStudent('s1')
    expect(s).toBeTruthy()
    expect(s.name).toBe('Emma Johnson')
  })

  it('returns undefined for unknown id', () => {
    expect(DB.getStudent('s99')).toBeUndefined()
  })
})

describe('DB.getStudentsByParent', () => {
  const { DB } = loadModules()

  it('returns children linked to a parent', () => {
    const children = DB.getStudentsByParent('p1')
    expect(children.map((c: any) => c.id)).toEqual(expect.arrayContaining(['s1', 's2']))
    expect(children).toHaveLength(2)
  })

  it('returns a single child for parent with one child', () => {
    const children = DB.getStudentsByParent('p2')
    expect(children).toHaveLength(1)
    expect(children[0].id).toBe('s3')
  })

  it('returns empty array for unknown parentId', () => {
    expect(DB.getStudentsByParent('pXXX')).toHaveLength(0)
  })
})

describe('DB.getGrades', () => {
  const { DB } = loadModules()

  it('returns all grades for a student', () => {
    const grades = DB.getGrades('s1')
    expect(grades.length).toBe(6) // 6 subjects in Term 1
  })

  it('filters by term', () => {
    const grades = DB.getGrades('s1', 'Term 1')
    expect(grades.length).toBe(6)
  })

  it('returns empty for non-existent term', () => {
    const grades = DB.getGrades('s1', 'Term 99')
    expect(grades).toHaveLength(0)
  })

  it('filters by year', () => {
    const grades = DB.getGrades('s1', null, '2024')
    expect(grades.length).toBeGreaterThan(0)
    grades.forEach((g: any) => expect(g.year).toBe('2024'))
  })
})

describe('DB.getAttendance', () => {
  const { DB } = loadModules()

  it('returns all attendance for a student', () => {
    const att = DB.getAttendance('s1')
    expect(att.length).toBe(5)
  })

  it('filters by month prefix', () => {
    const att = DB.getAttendance('s1', '2024-04')
    expect(att.length).toBe(5)
    att.forEach((a: any) => expect(a.date.startsWith('2024-04')).toBe(true))
  })

  it('returns empty for wrong month', () => {
    expect(DB.getAttendance('s1', '2023-01')).toHaveLength(0)
  })
})

describe('DB.getLeaves', () => {
  const { DB } = loadModules()

  it('returns all leaves when no filter applied', () => {
    expect(DB.getLeaves()).toHaveLength(3)
  })

  it('filters by studentId', () => {
    const leaves = DB.getLeaves('s1')
    expect(leaves).toHaveLength(1)
    expect(leaves[0].studentId).toBe('s1')
  })

  it('filters by parentId', () => {
    const leaves = DB.getLeaves(null, 'p3')
    expect(leaves).toHaveLength(1)
    expect(leaves[0].parentId).toBe('p3')
  })

  it('filters by classId', () => {
    // s1 and s2 are in cls1, s4 is also cls1; leaves for s1 (l1) and s4 (l3)
    const leaves = DB.getLeaves(null, null, 'cls1')
    expect(leaves.length).toBe(2)
  })
})

describe('DB.getAnnouncements', () => {
  const { DB } = loadModules()

  it('returns all announcements sorted newest first', () => {
    const ann = DB.getAnnouncements()
    expect(ann.length).toBe(3)
    expect(ann[0].date >= ann[1].date).toBe(true)
  })

  it('filters by classId', () => {
    const ann = DB.getAnnouncements('cls1')
    // ann2 targets cls1 and ann1/ann3 have classId:null (global) → included
    ann.forEach((a: any) => {
      expect(a.classId === null || a.classId === 'cls1').toBe(true)
    })
  })

  it('filters out announcements for wrong role', () => {
    // Only targetRole 'parent' or 'all' should match
    const ann = DB.getAnnouncements(null, 'parent')
    ann.forEach((a: any) => {
      expect(['all', 'parent']).toContain(a.targetRole)
    })
  })
})

describe('DB.getGrowth', () => {
  const { DB } = loadModules()

  it('returns growth records for a student sorted by date', () => {
    const growth = DB.getGrowth('s1')
    expect(growth.length).toBe(2)
    expect(growth[0].date <= growth[1].date).toBe(true)
  })

  it('returns empty array for unknown student', () => {
    expect(DB.getGrowth('s99')).toHaveLength(0)
  })
})

describe('DB.getSyllabus', () => {
  const { DB } = loadModules()

  it('returns syllabus entries for a class', () => {
    const syl = DB.getSyllabus('cls1')
    expect(syl.length).toBe(2)
  })

  it('filters by term', () => {
    const syl = DB.getSyllabus('cls1', 'Term 1')
    expect(syl.length).toBe(2)
  })

  it('returns empty for no match', () => {
    expect(DB.getSyllabus('cls1', 'Term 99')).toHaveLength(0)
  })
})
