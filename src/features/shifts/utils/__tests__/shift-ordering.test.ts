import test, { describe } from "node:test";
import assert from "node:assert/strict";
import type { PersonalShift } from "@/lib/store/types";
import {
  isOngoingShift,
  isUpcomingShift,
  isCompletedShift,
  isMissedShift,
  getDisplayPriority,
  sortShiftsByDisplayPriority,
  sortShiftsByDateAndPriority,
  SHIFT_PRIORITY,
} from "../shift-ordering";

describe("Shift Ordering Utilities Matrix", () => {
  const dateIso = "2026-08-05";
  const dateLabel = "05 August 2026";

  const ongoingShift: PersonalShift = {
    id: "shift-ongoing",
    date: dateIso,
    dateLabel,
    hospital: "City Hospital",
    department: "Emergency",
    shiftType: "morning",
    scheduledStart: "08:00 AM",
    scheduledEnd: "04:00 PM",
    actualStart: "08:00 AM",
    status: "active",
  };

  const upcomingEarly: PersonalShift = {
    id: "shift-upcoming-early",
    date: dateIso,
    dateLabel,
    hospital: "City Hospital",
    department: "ICU",
    shiftType: "evening",
    scheduledStart: "04:00 PM",
    scheduledEnd: "08:00 PM",
    status: "upcoming",
  };

  const upcomingLate: PersonalShift = {
    id: "shift-upcoming-late",
    date: dateIso,
    dateLabel,
    hospital: "City Hospital",
    department: "Pediatrics",
    shiftType: "night",
    scheduledStart: "08:00 PM",
    scheduledEnd: "04:00 AM",
    status: "upcoming",
  };

  const completedEarly: PersonalShift = {
    id: "shift-completed-early",
    date: dateIso,
    dateLabel,
    hospital: "City Hospital",
    department: "Surgery",
    shiftType: "morning",
    scheduledStart: "06:00 AM",
    scheduledEnd: "12:00 PM",
    actualStart: "06:00 AM",
    actualEnd: "12:00 PM",
    status: "completed",
  };

  const completedLate: PersonalShift = {
    id: "shift-completed-late",
    date: dateIso,
    dateLabel,
    hospital: "City Hospital",
    department: "opd",
    shiftType: "custom",
    scheduledStart: "12:00 PM",
    scheduledEnd: "03:00 PM",
    actualStart: "12:00 PM",
    actualEnd: "03:00 PM",
    status: "completed",
  };

  test("1. Predicates check statuses accurately", () => {
    assert.equal(isOngoingShift(ongoingShift), true);
    assert.equal(isOngoingShift({ status: "on_break" }), true);
    assert.equal(isUpcomingShift(upcomingEarly), true);
    assert.equal(isCompletedShift(completedEarly), true);
    assert.equal(isMissedShift({ status: "missed" }), true);
  });

  test("2. Priority mapping returns explicit ranks", () => {
    assert.equal(getDisplayPriority(ongoingShift), SHIFT_PRIORITY.ONGOING);
    assert.equal(getDisplayPriority(upcomingEarly), SHIFT_PRIORITY.UPCOMING);
    assert.equal(getDisplayPriority(completedEarly), SHIFT_PRIORITY.COMPLETED);
    assert.equal(getDisplayPriority({ status: "missed" }), SHIFT_PRIORITY.OTHER);
  });

  test("3. Empty array and single item sorting", () => {
    assert.deepEqual(sortShiftsByDisplayPriority([]), []);
    assert.deepEqual(sortShiftsByDisplayPriority([ongoingShift]), [ongoingShift]);
  });

  test("4. Ongoing top, Upcoming middle (time-sorted), Completed bottom (latest completed first)", () => {
    const unsorted = [
      completedEarly,
      upcomingLate,
      ongoingShift,
      completedLate,
      upcomingEarly,
    ];

    const sorted = sortShiftsByDisplayPriority(unsorted);

    assert.deepEqual(
      sorted.map((s) => s.id),
      [
        "shift-ongoing",
        "shift-upcoming-early",
        "shift-upcoming-late",
        "shift-completed-late",
        "shift-completed-early",
      ]
    );
  });

  test("5. Stable sorting tie-breaker for duplicate start times", () => {
    const shiftA: PersonalShift = { ...upcomingEarly, id: "shift-a" };
    const shiftB: PersonalShift = { ...upcomingEarly, id: "shift-b" };

    const sorted1 = sortShiftsByDisplayPriority([shiftB, shiftA]);
    const sorted2 = sortShiftsByDisplayPriority([shiftA, shiftB]);

    assert.deepEqual(sorted1.map((s) => s.id), ["shift-a", "shift-b"]);
    assert.deepEqual(sorted2.map((s) => s.id), ["shift-a", "shift-b"]);
  });

  test("6. Overnight shifts and midnight crossing", () => {
    const overnightUpcoming: PersonalShift = {
      id: "overnight-1",
      date: dateIso,
      dateLabel,
      hospital: "General",
      department: "ICU",
      shiftType: "night",
      scheduledStart: "11:00 PM",
      scheduledEnd: "07:00 AM",
      status: "upcoming",
    };

    const sorted = sortShiftsByDisplayPriority([overnightUpcoming, upcomingEarly]);
    assert.equal(sorted[0].id, "shift-upcoming-early");
    assert.equal(sorted[1].id, "overnight-1");
  });

  test("7. Large dataset (20 shifts)", () => {
    const shifts: PersonalShift[] = [];
    for (let i = 0; i < 20; i++) {
      const status = i === 0 ? "active" : i % 2 === 0 ? "upcoming" : "completed";
      shifts.push({
        id: `shift-${i}`,
        date: dateIso,
        dateLabel,
        hospital: "City Hospital",
        department: "Dept",
        shiftType: "morning",
        scheduledStart: `${(i % 12) + 1}:00 PM`,
        scheduledEnd: `${(i % 12) + 2}:00 PM`,
        status: status as PersonalShift["status"],
      });
    }

    const sorted = sortShiftsByDisplayPriority(shifts);
    assert.equal(sorted[0].status, "active");
    assert.equal(sorted.length, 20);
  });

  test("8. Date-aware multi-day sorting for Activity view", () => {
    const day1Shift: PersonalShift = { ...upcomingEarly, date: "2026-08-04", id: "day1" };
    const day2Shift: PersonalShift = { ...upcomingEarly, date: "2026-08-05", id: "day2" };

    const sorted = sortShiftsByDateAndPriority([day1Shift, day2Shift]);
    assert.equal(sorted[0].id, "day2"); // Newest date first
    assert.equal(sorted[1].id, "day1");
  });
});
