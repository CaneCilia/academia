import type { Subject, Staff, Assignment } from './api';

export interface TimeSlot {
  day: string;
  timeIndex: number; // 0-7 for 8 hours a day
}

export interface ScheduledClass {
  subjectId: string;
  staffId: string;
  day: string;
  timeIndex: number;
}

const DAYS = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];
const HOURS_PER_DAY = 7; // e.g. 7 hours of classes per day

// Processing is now handled entirely in the API later

/**
 * Generates a weekly timetable based on constraints.
 */
export function generateTimetable(
  subjects: Subject[],
  staffList: Staff[],
  assignments: Assignment[],
  globalBlocks: {staffId: string, day: string, timeIndex: number}[] = []
): ScheduledClass[] {
  let schedule: ScheduledClass[] = [];
  
  const subjectToStaff = new Map<string, string>();
  assignments.forEach(a => subjectToStaff.set(a.subjectId, a.staffId));

  const remainingHours = new Map<string, number>();
  const subjectMap = new Map<string, Subject>();
  subjects.forEach(s => {
    subjectMap.set(s.id, s);
    if (subjectToStaff.has(s.id) || s.type === 'Common') {
      remainingHours.set(s.id, s.hours);
      // Give common subjects a dummy staff if not assigned to avoid algorithmic crash
      if (!subjectToStaff.has(s.id)) {
        subjectToStaff.set(s.id, 'NO-STAFF-COMMON');
      }
    }
  });

  const staffBookings = new Map<string, Set<string>>();
  staffList.forEach(s => staffBookings.set(s.id, new Set()));
  staffBookings.set('NO-STAFF-COMMON', new Set());

  // Pre-fill global bookings preventing cross-section overlaps!
  globalBlocks.forEach(block => {
     let bookings = staffBookings.get(block.staffId);
     if (!bookings) {
        bookings = new Set();
        staffBookings.set(block.staffId, bookings);
     }
     bookings.add(`${block.day}-${block.timeIndex}`);
  });

  const isTimeAvailable = (staffId: string, day: string, time: number) => {
    return !(staffBookings.get(staffId)?.has(`${day}-${time}`));
  };

  const markTime = (subId: string, staffId: string, day: string, time: number) => {
    schedule.push({ subjectId: subId, staffId, day, timeIndex: time });
    remainingHours.set(subId, (remainingHours.get(subId) || 0) - 1);
    staffBookings.get(staffId)?.add(`${day}-${time}`);
  };

  // 1. Schedule Labs (Need 4 contiguous hours)
  for (const [subId] of remainingHours.entries()) {
    const sub = subjectMap.get(subId);
    if (!sub || (sub.type !== 'Lab' && sub.type !== 'Practical')) continue;
    const staffId = subjectToStaff.get(subId);
    if (!staffId) continue;
    
    // Attempt to schedule 4 blocks contiguously
    while(remainingHours.get(subId)! > 0) {
      const blocksNeeded = Math.min(4, remainingHours.get(subId)!);
      let placed = false;
      for (const day of DAYS) {
        if (placed) break;
        for (let timeIndex = 0; timeIndex <= HOURS_PER_DAY - blocksNeeded; timeIndex++) {
           let canPlace = true;
           for(let i=0; i<blocksNeeded; i++) {
               if (!isTimeAvailable(staffId, day, timeIndex + i) || schedule.find(s => s.day === day && s.timeIndex === timeIndex + i)) {
                   canPlace = false;
                   break;
               }
           }
           if (canPlace) {
             for(let i=0; i<blocksNeeded; i++) {
                 markTime(subId, staffId, day, timeIndex + i);
             }
             placed = true;
             break;
           }
        }
      }
      if (!placed) {
          throw new Error(`Cannot fit 4 contiguous hours for laboratory course: ${sub.name}. Staff may be busy.`); 
      }
    }
  }

  // 2. Schedule Remaining Subjects (Theory, Common, OE)
  DAYS.forEach(day => {
    for (let timeIndex = 0; timeIndex < HOURS_PER_DAY; timeIndex++) {
      if (schedule.some(s => s.day === day && s.timeIndex === timeIndex)) continue; // Slot occupied by this division
      
      for (const [subId, hoursLeft] of remainingHours.entries()) {
        if (hoursLeft <= 0) continue;
        
        const sub = subjectMap.get(subId);
        
        // Skip Labs completely from greedy loop to prevent ANY splitting!
        if (sub && (sub.type === 'Lab' || sub.type === 'Practical')) continue;

        // OE Constraint: can only be set in the first two slots (index 0 and 1)
        if (sub && (sub.name.toLowerCase().includes('open elective') || sub.type === 'OE')) {
          if (timeIndex >= 2) continue; 
        }

        const staffId = subjectToStaff.get(subId);
        if (!staffId) continue;

        if (!isTimeAvailable(staffId, day, timeIndex)) continue;

        markTime(subId, staffId, day, timeIndex);
        break; // Division slot filled
      }
    }
  });

  return schedule;
}
