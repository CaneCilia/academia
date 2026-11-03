import { describe, it, expect } from 'vitest';
import { generateTimetable } from '../schedulerWorker';
import type { Subject, Staff, Assignment } from '../api';

describe('schedulerWorker - generateTimetable', () => {
  const dummyStaff: Staff[] = [
    {
      id: 'staff-1',
      name: 'Dr. Alan Turing',
      specialization: 'Algorithms',
      max_courses: 5,
      max_hours: 20,
      courses_assigned: 1,
      hours: 4,
      maxCourses: 5,
      maxHours: 20,
      coursesAssigned: 1
    },
    {
      id: 'staff-2',
      name: 'Dr. Ada Lovelace',
      specialization: 'Programming',
      max_courses: 5,
      max_hours: 20,
      courses_assigned: 1,
      hours: 4,
      maxCourses: 5,
      maxHours: 20,
      coursesAssigned: 1
    }
  ];

  it('should successfully schedule theory courses with staff assignments', () => {
    const subjects: Subject[] = [
      { id: 'CS101', name: 'Computer Science 1', type: 'Theory', hours: 3 },
      { id: 'CS102', name: 'Computer Science 2', type: 'Theory', hours: 3 }
    ];

    const assignments: Assignment[] = [
      { subjectId: 'CS101', staffId: 'staff-1' },
      { subjectId: 'CS102', staffId: 'staff-2' }
    ];

    const schedule = generateTimetable(subjects, dummyStaff, assignments);

    expect(schedule.length).toBe(6);
    const cs101Slots = schedule.filter(s => s.subjectId === 'CS101');
    const cs102Slots = schedule.filter(s => s.subjectId === 'CS102');
    expect(cs101Slots.length).toBe(3);
    expect(cs102Slots.length).toBe(3);

    // Verify all staff IDs match
    cs101Slots.forEach(s => expect(s.staffId).toBe('staff-1'));
    cs102Slots.forEach(s => expect(s.staffId).toBe('staff-2'));
  });

  it('should schedule lab courses in exactly 4 contiguous hours on a single day', () => {
    const subjects: Subject[] = [
      { id: 'CS101L', name: 'CS Laboratory', type: 'Lab', hours: 4 }
    ];

    const assignments: Assignment[] = [
      { subjectId: 'CS101L', staffId: 'staff-1' }
    ];

    const schedule = generateTimetable(subjects, dummyStaff, assignments);

    expect(schedule.length).toBe(4);
    const day = schedule[0].day;
    // All 4 lab hours must be on the same day
    expect(schedule.every(s => s.day === day)).toBe(true);

    // Time indices must be strictly consecutive
    const timeSlots = schedule.map(s => s.timeIndex).sort((a, b) => a - b);
    for (let i = 0; i < timeSlots.length - 1; i++) {
      expect(timeSlots[i + 1] - timeSlots[i]).toBe(1);
    }
  });

  it('should rigidly lock Open Elective (OE) to specified slots', () => {
    const subjects: Subject[] = [
      { id: 'OE-101', name: 'Open Elective Humanities', type: 'OE', hours: 5 }
    ];

    const assignments: Assignment[] = [
      { subjectId: 'OE-101', staffId: 'staff-1' }
    ];

    const schedule = generateTimetable(subjects, dummyStaff, assignments);

    expect(schedule.length).toBe(5);
    const expectedSlots = [
      { day: 'Monday', timeIndex: 0 },
      { day: 'Wednesday', timeIndex: 0 },
      { day: 'Friday', timeIndex: 0 },
      { day: 'Saturday', timeIndex: 0 },
      { day: 'Saturday', timeIndex: 1 }
    ];

    expectedSlots.forEach(slot => {
      const match = schedule.find(s => s.day === slot.day && s.timeIndex === slot.timeIndex);
      expect(match).toBeDefined();
      expect(match?.subjectId).toBe('OE-101');
    });
  });

  it('should throw an error if an unplaced constraint cannot be fulfilled', () => {
    // 40 hours of lab courses for 1 staff member cannot fit within weekly limits
    const subjects: Subject[] = Array.from({ length: 10 }).map((_, i) => ({
      id: `LAB-${i}`,
      name: `Heavy Lab ${i}`,
      type: 'Lab',
      hours: 4
    }));

    const assignments: Assignment[] = subjects.map(s => ({
      subjectId: s.id,
      staffId: 'staff-1'
    }));

    expect(() => {
      generateTimetable(subjects, dummyStaff, assignments);
    }).toThrow();
  });
});
