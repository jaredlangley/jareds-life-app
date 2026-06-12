"use client";

import { useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabaseClient";

type Category =
  | "Work"
  | "Church"
  | "Meeting"
  | "Youth"
  | "Rehearsal"
  | "Song Practice"
  | "Bible"
  | "Travel"
  | "Personal"
  | "Rest"
  | "Me Time"
  | "Prayer"
  | "Devotional";

type RoutineCategory =
  | "Devotional"
  | "Prayer"
  | "Me Time"
  | "Song Practice"
  | "Rest"
  | "Personal";

type SongItem = {
  name: string;
  key: string;
  chordChart: string;
};

type EventItem = {
  id: string;
  title: string;
  category: Category;
  date: string;
  startTime: string;
  endTime: string;
  description: string;
  details: string[];
  songs: SongItem[];
  scriptures: string[];
  bibleNotes: string;
  googleCalendarEventId?: string;
  syncedToGoogle?: boolean;
};

type RoutineItem = {
  id: string;
  title: string;
  category: RoutineCategory;
  startTime: string;
  endTime: string;
  days: string[];
  description: string;
};

const eventCategoryColors: Record<Category, string> = {
  Work: "bg-red-500",
  Church: "bg-blue-500",
  Meeting: "bg-cyan-500",
  Youth: "bg-indigo-500",
  Rehearsal: "bg-blue-600",
  "Song Practice": "bg-purple-500",
  Bible: "bg-yellow-500",
  Travel: "bg-orange-500",
  Personal: "bg-green-500",
  Rest: "bg-gray-500",
  "Me Time": "bg-pink-500",
  Prayer: "bg-emerald-500",
  Devotional: "bg-yellow-500",
};

const routineCategoryColors: Record<RoutineCategory, string> = {
  Devotional: "bg-yellow-500",
  Prayer: "bg-emerald-500",
  "Me Time": "bg-pink-500",
  "Song Practice": "bg-purple-500",
  Rest: "bg-gray-500",
  Personal: "bg-green-500",
};

const eventCategories: Category[] = [
  "Work",
  "Church",
  "Meeting",
  "Youth",
  "Rehearsal",
  "Song Practice",
  "Bible",
  "Travel",
  "Personal",
  "Rest",
];

const routineCategories: RoutineCategory[] = [
  "Devotional",
  "Prayer",
  "Me Time",
  "Song Practice",
  "Rest",
  "Personal",
];

const weekDayOptions = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];

const today = getLocalDateString();

const emptyEventForm = {
  title: "",
  category: "Personal" as Category,
  date: today,
  startTime: "09:00",
  endTime: "10:00",
  description: "",
  detailsText: "",
  songsText: "",
  scripturesText: "",
  bibleNotes: "",
};

const emptyRoutineForm = {
  title: "",
  category: "Personal" as RoutineCategory,
  startTime: "06:30",
  endTime: "07:00",
  days: ["Mon", "Tue", "Wed", "Thu", "Fri"],
  description: "",
};

const starterRoutines = [
  {
    title: "Daily Devotional",
    category: "Devotional" as RoutineCategory,
    startTime: "06:30",
    endTime: "07:00",
    days: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat"],
    description: "Read the Word and reflect on the current sermon/series.",
  },
  {
    title: "Prayer",
    category: "Prayer" as RoutineCategory,
    startTime: "07:00",
    endTime: "07:15",
    days: ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"],
    description: "Prayer time.",
  },
  {
    title: "Me Time",
    category: "Me Time" as RoutineCategory,
    startTime: "18:00",
    endTime: "18:30",
    days: ["Mon", "Tue", "Thu", "Fri"],
    description: "Personal reset time.",
  },
];

function getLocalDateString(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function toDate(dateString: string) {
  const [year, month, day] = dateString.split("-").map(Number);
  return new Date(year, month - 1, day);
}

function toDateString(date: Date) {
  return getLocalDateString(date);
}

function getDayLabel(dateString: string) {
  return toDate(dateString).toLocaleDateString("en-ZA", { weekday: "short" });
}

function getCurrentDisplayDateTime(date = new Date()) {
  const day = date.getDate();
  const month = date.toLocaleDateString("en-ZA", { month: "long" });
  const time = date.toLocaleTimeString("en-ZA", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: false,
  });

  return `${day} ${month} | ${time}`;
}

function addDays(dateString: string, amount: number) {
  const date = toDate(dateString);
  date.setDate(date.getDate() + amount);
  return toDateString(date);
}

function addMonths(dateString: string, amount: number) {
  const date = toDate(dateString);
  date.setMonth(date.getMonth() + amount);
  return toDateString(date);
}

function getWeekDays(dateString: string) {
  const date = toDate(dateString);
  const day = date.getDay();
  const mondayOffset = day === 0 ? -6 : 1 - day;

  const monday = new Date(date);
  monday.setDate(date.getDate() + mondayOffset);

  return Array.from({ length: 7 }).map((_, index) => {
    const current = new Date(monday);
    current.setDate(monday.getDate() + index);
    return current;
  });
}

function getMonthDays(dateString: string) {
  const date = toDate(dateString);
  const year = date.getFullYear();
  const month = date.getMonth();

  const firstDay = new Date(year, month, 1);
  const lastDay = new Date(year, month + 1, 0);
  const startDay = firstDay.getDay() === 0 ? 6 : firstDay.getDay() - 1;

  const days: (Date | null)[] = [];

  for (let i = 0; i < startDay; i++) days.push(null);
  for (let day = 1; day <= lastDay.getDate(); day++) {
    days.push(new Date(year, month, day));
  }

  return days;
}

function hasSongFields(category: Category) {
  return (
    category === "Church" ||
    category === "Rehearsal" ||
    category === "Song Practice"
  );
}

function hasBibleFields(category: Category) {
  return category === "Bible";
}

function cleanTime(time: string) {
  return time.slice(0, 5);
}

export default function LifeApp() {
  const supabase = createClient();

  const [view, setView] = useState<"day" | "week" | "month" | "routines">(
    "day"
  );
  const [events, setEvents] = useState<EventItem[]>([]);
  const [routines, setRoutines] = useState<RoutineItem[]>([]);
  const [isLoadingData, setIsLoadingData] = useState(true);
  const [currentDisplayDateTime, setCurrentDisplayDateTime] = useState(
    getCurrentDisplayDateTime()
  );
  const [notificationPermission, setNotificationPermission] = useState("default");
  const [lastNotificationMessage, setLastNotificationMessage] = useState("");

  const [selectedEvent, setSelectedEvent] = useState<EventItem | null>(null);
  const [selectedRoutine, setSelectedRoutine] = useState<RoutineItem | null>(
    null
  );

  const [isEventFormOpen, setIsEventFormOpen] = useState(false);
  const [isRoutineFormOpen, setIsRoutineFormOpen] = useState(false);

  const [editingEvent, setEditingEvent] = useState<EventItem | null>(null);
  const [editingRoutine, setEditingRoutine] = useState<RoutineItem | null>(null);

  const [selectedDate, setSelectedDate] = useState(today);
  const [eventForm, setEventForm] = useState(emptyEventForm);
  const [routineForm, setRoutineForm] = useState(emptyRoutineForm);

  useEffect(() => {
    loadData();
  }, []);

  useEffect(() => {
    const interval = setInterval(() => {
      setCurrentDisplayDateTime(getCurrentDisplayDateTime());
    }, 30000);

    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    if ("Notification" in window) {
      setNotificationPermission(Notification.permission);
    }
  }, []);

  useEffect(() => {
    const interval = setInterval(() => {
      const today = new Date().toISOString().slice(0, 10);

      events
        .filter((event) => event.date === today)
        .filter((event) => shouldNotifyCategory(event.category))
        .forEach((event) => {
          const minutesUntilEvent = getMinutesUntilEvent(event);

          if (minutesUntilEvent === 10) {
            const key = `notification-${event.id}-10`;
            if (!hasNotificationAlreadySent(key)) {
              showNotification(
                `${event.title} in 10 minutes`,
                `${event.startTime} - ${event.endTime}`
              );
              markNotificationAsSent(key);
            }
          }

          if (minutesUntilEvent === 0) {
            const key = `notification-${event.id}-start`;
            if (!hasNotificationAlreadySent(key)) {
              showNotification(
                `${event.title} is starting now`,
                `${event.startTime} - ${event.endTime}`
              );
              markNotificationAsSent(key);
            }
          }
        });
    }, 30000);

    return () => clearInterval(interval);
  }, [events]);

  async function getUserId() {
    const {
      data: { user },
    } = await supabase.auth.getUser();

    return user?.id;
  }

  async function connectGoogleCalendar() {
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      alert("Please login first.");
      return;
    }

    window.location.href = `/api/google/connect?userId=${user.id}`;
  }

  async function syncEventToGoogle(event: EventItem) {
    const userId = await getUserId();

    if (!userId) return;

    const response = await fetch("/api/google/sync-event", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        userId,
        eventId: event.id,
        title: event.title,
        description: event.description,
        date: event.date,
        startTime: event.startTime,
        endTime: event.endTime,
        category: event.category,
        googleCalendarEventId: event.googleCalendarEventId || "",
      }),
    });

    const data = await response.json();

    if (!response.ok) {
      alert(data.error || "Could not sync event.");
      return;
    }

    setEvents((current) =>
      current.map((item) =>
        item.id === event.id
          ? {
              ...item,
              googleCalendarEventId: data.googleEventId || item.googleCalendarEventId,
              syncedToGoogle: true,
            }
          : item
      )
    );

    alert("Event synced to Google Calendar.");
  }

  async function enableNotifications() {
    if (!("Notification" in window)) {
      alert("This browser does not support notifications.");
      return;
    }

    const permission = await Notification.requestPermission();
    setNotificationPermission(permission);

    if (permission === "granted") {
      showNotification("Notifications enabled", "You will receive reminders for upcoming events.");
    } else {
      alert("Notifications were not enabled.");
    }
  }

  function showNotification(title: string, body: string) {
    setLastNotificationMessage(`${title}: ${body}`);

    if ("Notification" in window && Notification.permission === "granted") {
      new Notification(title, {
        body,
        icon: "/favicon.ico",
      });
    }
  }

  function shouldNotifyCategory(category: Category) {
    return ["Work", "Church", "Rehearsal", "Meeting", "Youth"].includes(category);
  }

  function getMinutesUntilEvent(event: EventItem) {
    const eventDateTime = new Date(`${event.date}T${event.startTime}:00`);
    const now = new Date();

    return Math.round((eventDateTime.getTime() - now.getTime()) / 60000);
  }

  function hasNotificationAlreadySent(key: string) {
    return localStorage.getItem(key) === "sent";
  }

  function markNotificationAsSent(key: string) {
    localStorage.setItem(key, "sent");
  }

  async function loadData() {
    setIsLoadingData(true);

    const userId = await getUserId();

    if (!userId) {
      setIsLoadingData(false);
      return;
    }

    const [eventsResponse, routinesResponse] = await Promise.all([
      supabase
        .from("events")
        .select("*")
        .eq("user_id", userId)
        .order("date", { ascending: true })
        .order("start_time", { ascending: true }),

      supabase
        .from("routines")
        .select("*")
        .eq("user_id", userId)
        .order("start_time", { ascending: true }),
    ]);

    if (eventsResponse.error) alert(eventsResponse.error.message);
    if (routinesResponse.error) alert(routinesResponse.error.message);

    const mappedEvents: EventItem[] = (eventsResponse.data || []).map(
      (event) => ({
        id: event.id,
        title: event.title,
        category: event.category,
        date: event.date,
        startTime: cleanTime(event.start_time),
        endTime: cleanTime(event.end_time),
        description: event.description || "",
        details: event.details || [],
        songs: event.songs || [],
        scriptures: event.scriptures || [],
        bibleNotes: event.bible_notes || "",
        googleCalendarEventId: event.google_calendar_event_id || "",
        syncedToGoogle: event.synced_to_google || false,
      })
    );

    const mappedRoutines: RoutineItem[] = (routinesResponse.data || []).map(
      (routine) => ({
        id: routine.id,
        title: routine.title,
        category: routine.category,
        startTime: cleanTime(routine.start_time),
        endTime: cleanTime(routine.end_time),
        days: routine.days || [],
        description: routine.description || "",
      })
    );

    setEvents(mappedEvents);

    if (mappedRoutines.length === 0) {
      await createStarterRoutines(userId);
    } else {
      setRoutines(mappedRoutines);
    }

    setIsLoadingData(false);
  }

  async function createStarterRoutines(userId: string) {
    const rows = starterRoutines.map((routine) => ({
      user_id: userId,
      title: routine.title,
      category: routine.category,
      start_time: routine.startTime,
      end_time: routine.endTime,
      days: routine.days,
      description: routine.description,
    }));

    const { data, error } = await supabase.from("routines").insert(rows).select();

    if (error) {
      alert(error.message);
      setRoutines([]);
      return;
    }

    setRoutines(
      (data || []).map((routine) => ({
        id: routine.id,
        title: routine.title,
        category: routine.category,
        startTime: cleanTime(routine.start_time),
        endTime: cleanTime(routine.end_time),
        days: routine.days || [],
        description: routine.description || "",
      }))
    );
  }

  const dayEvents = useMemo(() => {
    return [...events]
      .filter((event) => event.date === selectedDate)
      .sort((a, b) => a.startTime.localeCompare(b.startTime));
  }, [events, selectedDate]);

  const dayRoutines = useMemo(() => {
    const dayLabel = getDayLabel(selectedDate);

    return [...routines]
      .filter((routine) => routine.days.includes(dayLabel))
      .sort((a, b) => a.startTime.localeCompare(b.startTime));
  }, [routines, selectedDate]);

  const combinedDayPlan = useMemo(() => {
    const eventItems = dayEvents.map((event) => ({
      id: `event-${event.id}`,
      type: "event" as const,
      startTime: event.startTime,
      endTime: event.endTime,
      title: event.title,
      category: event.category,
      item: event,
    }));

    const routineItems = dayRoutines.map((routine) => ({
      id: `routine-${routine.id}`,
      type: "routine" as const,
      startTime: routine.startTime,
      endTime: routine.endTime,
      title: routine.title,
      category: routine.category,
      item: routine,
    }));

    return [...eventItems, ...routineItems].sort((a, b) =>
      a.startTime.localeCompare(b.startTime)
    );
  }, [dayEvents, dayRoutines]);

  const weekDays = getWeekDays(selectedDate);
  const monthDays = getMonthDays(selectedDate);

  function eventsForDate(dateString: string) {
    return events
      .filter((event) => event.date === dateString)
      .sort((a, b) => a.startTime.localeCompare(b.startTime));
  }

  function routinesForDate(dateString: string) {
    const dayLabel = getDayLabel(dateString);

    return routines
      .filter((routine) => routine.days.includes(dayLabel))
      .sort((a, b) => a.startTime.localeCompare(b.startTime));
  }

  function parseSongs(text: string): SongItem[] {
    return text
      .split("\n")
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line) => {
        const [namePart, keyPart = "", chordPart = ""] = line.split("|");
        return {
          name: namePart.trim(),
          key: keyPart.replace("Key:", "").trim(),
          chordChart: chordPart.replace("Chord:", "").trim(),
        };
      });
  }

  function songsToText(songs: SongItem[]) {
    return songs
      .map((song) => {
        const key = song.key ? ` | Key: ${song.key}` : "";
        const chord = song.chordChart ? ` | Chord: ${song.chordChart}` : "";
        return `${song.name}${key}${chord}`;
      })
      .join("\n");
  }

  function goPrevious() {
    if (view === "day") setSelectedDate(addDays(selectedDate, -1));
    if (view === "week") setSelectedDate(addDays(selectedDate, -7));
    if (view === "month") setSelectedDate(addMonths(selectedDate, -1));
  }

  function goNext() {
    if (view === "day") setSelectedDate(addDays(selectedDate, 1));
    if (view === "week") setSelectedDate(addDays(selectedDate, 7));
    if (view === "month") setSelectedDate(addMonths(selectedDate, 1));
  }

  function getViewTitle() {
    if (view === "day") {
      return toDate(selectedDate).toLocaleDateString("en-ZA", {
        weekday: "long",
        day: "numeric",
        month: "long",
        year: "numeric",
      });
    }

    if (view === "week") {
      const first = weekDays[0];
      const last = weekDays[6];

      return `${first.toLocaleDateString("en-ZA", {
        day: "numeric",
        month: "short",
      })} - ${last.toLocaleDateString("en-ZA", {
        day: "numeric",
        month: "short",
        year: "numeric",
      })}`;
    }

    if (view === "month") {
      return toDate(selectedDate).toLocaleDateString("en-ZA", {
        month: "long",
        year: "numeric",
      });
    }

    return "Automatic Routines";
  }

  function openAddEventForm() {
    setEditingEvent(null);
    setEventForm({ ...emptyEventForm, date: selectedDate });
    setIsEventFormOpen(true);
  }

  function openEditEventForm(event: EventItem) {
    setEditingEvent(event);
    setEventForm({
      title: event.title,
      category: event.category,
      date: event.date,
      startTime: event.startTime,
      endTime: event.endTime,
      description: event.description,
      detailsText: event.details?.join("\n") || "",
      songsText: songsToText(event.songs || []),
      scripturesText: event.scriptures?.join("\n") || "",
      bibleNotes: event.bibleNotes || "",
    });
    setSelectedEvent(null);
    setIsEventFormOpen(true);
  }

  async function saveEvent() {
    if (!eventForm.title.trim()) {
      alert("Please add a title.");
      return;
    }

    const userId = await getUserId();
    if (!userId) return;

    const row = {
      user_id: userId,
      title: eventForm.title,
      category: eventForm.category,
      date: eventForm.date,
      start_time: eventForm.startTime,
      end_time: eventForm.endTime,
      description: eventForm.description,
      details: eventForm.detailsText
        .split("\n")
        .map((item) => item.trim())
        .filter(Boolean),
      songs: hasSongFields(eventForm.category) ? parseSongs(eventForm.songsText) : [],
      scriptures: hasBibleFields(eventForm.category)
        ? eventForm.scripturesText
            .split("\n")
            .map((item) => item.trim())
            .filter(Boolean)
        : [],
      bible_notes: hasBibleFields(eventForm.category) ? eventForm.bibleNotes : "",
    };

    if (editingEvent) {
      const { error } = await supabase
        .from("events")
        .update(row)
        .eq("id", editingEvent.id)
        .eq("user_id", userId);

      if (error) {
        alert(error.message);
        return;
      }

      setEvents((current) =>
        current.map((event) =>
          event.id === editingEvent.id
            ? {
                id: editingEvent.id,
                title: eventForm.title,
                category: eventForm.category,
                date: eventForm.date,
                startTime: eventForm.startTime,
                endTime: eventForm.endTime,
                description: eventForm.description,
                details: row.details,
                songs: row.songs,
                scriptures: row.scriptures,
                bibleNotes: row.bible_notes,
                googleCalendarEventId: event.googleCalendarEventId,
                syncedToGoogle: event.syncedToGoogle,
              }
            : event
        )
      );
    } else {
      const { data, error } = await supabase.from("events").insert(row).select().single();

      if (error) {
        alert(error.message);
        return;
      }

      const newEvent: EventItem = {
        id: data.id,
        title: data.title,
        category: data.category,
        date: data.date,
        startTime: cleanTime(data.start_time),
        endTime: cleanTime(data.end_time),
        description: data.description || "",
        details: data.details || [],
        songs: data.songs || [],
        scriptures: data.scriptures || [],
        bibleNotes: data.bible_notes || "",
        googleCalendarEventId: data.google_calendar_event_id || "",
        syncedToGoogle: data.synced_to_google || false,
      };

      setEvents((current) => [...current, newEvent]);
    }

    setSelectedDate(eventForm.date);
    setIsEventFormOpen(false);
    setEditingEvent(null);
    setEventForm(emptyEventForm);
  }

  async function deleteEvent(id: string) {
    const shouldDelete = confirm("Delete this event?");
    if (!shouldDelete) return;

    const userId = await getUserId();
    if (!userId) return;

    const { error } = await supabase
      .from("events")
      .delete()
      .eq("id", id)
      .eq("user_id", userId);

    if (error) {
      alert(error.message);
      return;
    }

    setEvents((current) => current.filter((event) => event.id !== id));
    setSelectedEvent(null);
  }

  function openAddRoutineForm() {
    setEditingRoutine(null);
    setRoutineForm(emptyRoutineForm);
    setIsRoutineFormOpen(true);
  }

  function openEditRoutineForm(routine: RoutineItem) {
    setEditingRoutine(routine);
    setRoutineForm({
      title: routine.title,
      category: routine.category,
      startTime: routine.startTime,
      endTime: routine.endTime,
      days: routine.days,
      description: routine.description,
    });
    setSelectedRoutine(null);
    setIsRoutineFormOpen(true);
  }

  function toggleRoutineDay(day: string) {
    setRoutineForm((current) => {
      const hasDay = current.days.includes(day);

      return {
        ...current,
        days: hasDay
          ? current.days.filter((item) => item !== day)
          : [...current.days, day],
      };
    });
  }

  async function saveRoutine() {
    if (!routineForm.title.trim()) {
      alert("Please add a routine title.");
      return;
    }

    if (routineForm.days.length === 0) {
      alert("Please choose at least one day.");
      return;
    }

    const userId = await getUserId();
    if (!userId) return;

    const row = {
      user_id: userId,
      title: routineForm.title,
      category: routineForm.category,
      start_time: routineForm.startTime,
      end_time: routineForm.endTime,
      days: routineForm.days,
      description: routineForm.description,
    };

    if (editingRoutine) {
      const { error } = await supabase
        .from("routines")
        .update(row)
        .eq("id", editingRoutine.id)
        .eq("user_id", userId);

      if (error) {
        alert(error.message);
        return;
      }

      setRoutines((current) =>
        current.map((routine) =>
          routine.id === editingRoutine.id
            ? {
                id: editingRoutine.id,
                title: routineForm.title,
                category: routineForm.category,
                startTime: routineForm.startTime,
                endTime: routineForm.endTime,
                days: routineForm.days,
                description: routineForm.description,
              }
            : routine
        )
      );
    } else {
      const { data, error } = await supabase
        .from("routines")
        .insert(row)
        .select()
        .single();

      if (error) {
        alert(error.message);
        return;
      }

      const newRoutine: RoutineItem = {
        id: data.id,
        title: data.title,
        category: data.category,
        startTime: cleanTime(data.start_time),
        endTime: cleanTime(data.end_time),
        days: data.days || [],
        description: data.description || "",
      };

      setRoutines((current) => [...current, newRoutine]);
    }

    setIsRoutineFormOpen(false);
    setEditingRoutine(null);
    setRoutineForm(emptyRoutineForm);
  }

  async function deleteRoutine(id: string) {
    const shouldDelete = confirm("Delete this routine?");
    if (!shouldDelete) return;

    const userId = await getUserId();
    if (!userId) return;

    const { error } = await supabase
      .from("routines")
      .delete()
      .eq("id", id)
      .eq("user_id", userId);

    if (error) {
      alert(error.message);
      return;
    }

    setRoutines((current) => current.filter((routine) => routine.id !== id));
    setSelectedRoutine(null);
  }

  if (isLoadingData) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-neutral-950 text-white">
        <div className="rounded-2xl bg-neutral-900 p-4 sm:p-4 sm:p-6 text-center">
          <h1 className="text-lg font-bold sm:text-xl sm:text-2xl">Loading Life App...</h1>
          <p className="mt-2 text-neutral-400">Getting your cloud data</p>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-neutral-950 px-3 py-4 text-white sm:p-4">
      <div className="mx-auto w-full max-w-6xl">
        <header className="mb-4 sm:mb-6 flex flex-col gap-3 sm:gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-lg font-bold sm:text-xl sm:text-2xl sm:text-3xl">Life App</h1>
            <p className="text-neutral-400">
              Fixed events + automatic daily routines
            </p>
          </div>

          <div className="rounded-2xl bg-neutral-900 px-3 py-3 text-sm sm:px-4 sm:text-base text-sm font-semibold text-neutral-200">
            {currentDisplayDateTime}
          </div>

          <nav className="flex gap-2">
            <Link href="/" className="rounded-xl bg-white px-3 py-2 text-sm text-black sm:px-4 sm:text-base">
              Life
            </Link>
            <Link href="/church" className="rounded-xl bg-neutral-800 px-3 py-2 text-sm sm:px-4 sm:text-base">
              Church
            </Link>
            <Link href="/bible" className="rounded-xl bg-neutral-800 px-3 py-2 text-sm sm:px-4 sm:text-base">
              Bible
            </Link>
          </nav>
        </header>

        <section className="mb-4 sm:mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex flex-wrap gap-2">
            {(["day", "week", "month", "routines"] as const).map((item) => (
              <button
                key={item}
                onClick={() => setView(item)}
                className={`rounded-xl px-3 py-2 text-sm sm:px-4 sm:text-base capitalize ${
                  view === item ? "bg-white text-black" : "bg-neutral-800"
                }`}
              >
                {item}
              </button>
            ))}
          </div>

          <div className="flex flex-wrap gap-2">
            {view !== "routines" && (
              <>
                <button
                  onClick={goPrevious}
                  className="rounded-xl bg-neutral-800 px-3 py-2 text-sm font-semibold sm:px-4 sm:text-base"
                >
                  ←
                </button>

                <input
                  type="date"
                  value={selectedDate}
                  onChange={(event) => setSelectedDate(event.target.value)}
                  className="rounded-xl bg-neutral-800 px-3 py-2 text-sm sm:px-4 sm:text-base"
                />

                <button
                  onClick={goNext}
                  className="rounded-xl bg-neutral-800 px-3 py-2 text-sm font-semibold sm:px-4 sm:text-base"
                >
                  →
                </button>
              </>
            )}

            {view === "routines" ? (
              <button
                onClick={openAddRoutineForm}
                className="rounded-xl bg-green-500 px-3 py-2 text-sm font-semibold text-black sm:px-4 sm:text-base"
              >
                + Add Routine
              </button>
            ) : (
              <>
                <button
                  onClick={enableNotifications}
                  title={
                    notificationPermission === "granted"
                      ? "Notifications are on"
                      : "Enable notifications"
                  }
                  aria-label={
                    notificationPermission === "granted"
                      ? "Notifications are on"
                      : "Enable notifications"
                  }
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full font-semibold ${
                    notificationPermission === "granted"
                      ? "bg-yellow-500 text-black"
                      : "bg-neutral-800 text-white"
                  }`}
                >
                  🔔
                </button>

                <button
                  onClick={connectGoogleCalendar}
                  className="rounded-xl bg-blue-500 px-3 py-2 text-sm font-semibold text-white sm:px-4 sm:text-base"
                >
                  Connect Google Calendar
                </button>

                <button
                  onClick={openAddEventForm}
                  className="rounded-xl bg-green-500 px-3 py-2 text-sm font-semibold text-black sm:px-4 sm:text-base"
                >
                  + Add Event
                </button>
              </>
            )}
          </div>
        </section>

        {view !== "routines" && (
          <section className="mb-4 sm:mb-6 rounded-2xl bg-neutral-900 p-4">
            <p className="text-sm text-neutral-400">Viewing</p>
            <h2 className="text-lg font-bold sm:text-xl">{getViewTitle()}</h2>
          </section>
        )}

        {lastNotificationMessage && (
          <section className="mb-4 rounded-2xl bg-yellow-500 p-3 text-sm text-black sm:mb-4 sm:mb-6 sm:p-4 sm:text-base">
            <p className="text-sm font-semibold">Latest Notification</p>
            <p>{lastNotificationMessage}</p>
          </section>
        )}

        {view === "day" && (
          <section className="space-y-6">
            <div>
              <h2 className="mb-3 text-lg font-bold sm:text-xl">Today&apos;s Full Plan</h2>

              <div className="space-y-3">
                {combinedDayPlan.length === 0 && (
                  <div className="rounded-2xl bg-neutral-900 p-4 sm:p-4 sm:p-6 text-neutral-400">
                    No events or routines for this day yet.
                  </div>
                )}

                {combinedDayPlan.map((item) => {
                  const isEvent = item.type === "event";
                  const color = isEvent
                    ? eventCategoryColors[item.category as Category]
                    : routineCategoryColors[item.category as RoutineCategory];

                  return (
                    <button
                      key={item.id}
                      onClick={() =>
                        isEvent
                          ? setSelectedEvent(item.item as EventItem)
                          : setSelectedRoutine(item.item as RoutineItem)
                      }
                      className="w-full rounded-2xl bg-neutral-900 p-4 text-left hover:bg-neutral-800"
                    >
                      <div className="flex items-center gap-3 sm:gap-4">
                        <div className={`h-16 w-2 rounded-full ${color}`} />

                        <div className="flex-1">
                          <p className="text-sm text-neutral-400">
                            {item.startTime} - {item.endTime}
                          </p>

                          <h3 className="text-xl font-semibold">{item.title}</h3>

                          <p className="text-sm text-neutral-400">
                            {item.category} • {isEvent ? "Fixed Event" : "Auto Routine"}
                          </p>
                        </div>
                      </div>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid gap-3 md:grid-cols-2">
              <div className="rounded-2xl bg-neutral-900 p-4 sm:p-4 sm:p-5">
                <h2 className="mb-3 text-lg font-bold">Fixed Events</h2>

                <div className="space-y-2">
                  {dayEvents.length === 0 && (
                    <p className="text-sm text-neutral-500">
                      No fixed events for this date.
                    </p>
                  )}

                  {dayEvents.map((event) => (
                    <button
                      key={event.id}
                      onClick={() => setSelectedEvent(event)}
                      className="w-full rounded-xl bg-neutral-800 p-3 text-left"
                    >
                      <p className="text-sm text-neutral-400">
                        {event.startTime} - {event.endTime}
                      </p>
                      <p className="font-semibold">{event.title}</p>
                    </button>
                  ))}
                </div>
              </div>

              <div className="rounded-2xl bg-neutral-900 p-4 sm:p-4 sm:p-5">
                <h2 className="mb-3 text-lg font-bold">Automatic Routines</h2>

                <div className="space-y-2">
                  {dayRoutines.length === 0 && (
                    <p className="text-sm text-neutral-500">
                      No routines for this date.
                    </p>
                  )}

                  {dayRoutines.map((routine) => (
                    <button
                      key={routine.id}
                      onClick={() => setSelectedRoutine(routine)}
                      className="w-full rounded-xl bg-neutral-800 p-3 text-left"
                    >
                      <p className="text-sm text-neutral-400">
                        {routine.startTime} - {routine.endTime}
                      </p>
                      <p className="font-semibold">{routine.title}</p>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          </section>
        )}

        {view === "week" && (
          <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-7">
            {weekDays.map((date) => {
              const dateString = toDateString(date);
              const items = eventsForDate(dateString);
              const routineItems = routinesForDate(dateString);

              return (
                <div
                  key={dateString}
                  className="min-h-72 rounded-2xl bg-neutral-900 p-3"
                >
                  <h2 className="mb-3 font-bold">
                    {date.toLocaleDateString("en-ZA", {
                      weekday: "short",
                      day: "numeric",
                    })}
                  </h2>

                  <div className="space-y-2">
                    {items.map((event) => (
                      <button
                        key={event.id}
                        onClick={() => setSelectedEvent(event)}
                        className="w-full rounded-xl bg-neutral-800 p-2 text-left text-sm"
                      >
                        <div
                          className={`mb-2 h-1 rounded ${
                            eventCategoryColors[event.category]
                          }`}
                        />
                        <p className="text-neutral-400">{event.startTime}</p>
                        <p className="font-semibold">{event.title}</p>
                      </button>
                    ))}

                    {routineItems.slice(0, 3).map((routine) => (
                      <button
                        key={routine.id}
                        onClick={() => setSelectedRoutine(routine)}
                        className="w-full rounded-xl bg-neutral-800/60 p-2 text-left text-sm"
                      >
                        <div
                          className={`mb-2 h-1 rounded ${
                            routineCategoryColors[routine.category]
                          }`}
                        />
                        <p className="text-neutral-400">{routine.startTime}</p>
                        <p className="font-semibold">{routine.title}</p>
                        <p className="text-xs text-neutral-500">Auto Routine</p>
                      </button>
                    ))}

                    {items.length === 0 && routineItems.length === 0 && (
                      <p className="text-sm text-neutral-500">No items</p>
                    )}
                  </div>
                </div>
              );
            })}
          </section>
        )}

        {view === "month" && (
          <section>
            <div className="mb-2 grid grid-cols-7 gap-2 text-center text-sm text-neutral-400">
              {["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"].map((day) => (
                <div key={day}>{day}</div>
              ))}
            </div>

            <div className="grid grid-cols-7 gap-2">
              {monthDays.map((date, index) => {
                if (!date) {
                  return (
                    <div
                      key={`blank-${index}`}
                      className="min-h-28 rounded-xl bg-neutral-950"
                    />
                  );
                }

                const dateString = toDateString(date);
                const items = eventsForDate(dateString);
                const routineItems = routinesForDate(dateString);

                return (
                  <div
                    key={dateString}
                    className="min-h-28 rounded-xl bg-neutral-900 p-2"
                  >
                    <p className="mb-2 text-sm text-neutral-400">
                      {date.getDate()}
                    </p>

                    <div className="space-y-1">
                      {items.slice(0, 2).map((event) => (
                        <button
                          key={event.id}
                          onClick={() => setSelectedEvent(event)}
                          className={`block w-full truncate rounded px-2 py-1 text-left text-xs ${
                            eventCategoryColors[event.category]
                          }`}
                        >
                          {event.startTime} {event.title}
                        </button>
                      ))}

                      {routineItems.length > 0 && (
                        <p className="truncate rounded bg-neutral-700 px-2 py-1 text-xs">
                          {routineItems.length} routine
                          {routineItems.length > 1 ? "s" : ""}
                        </p>
                      )}

                      {items.length > 2 && (
                        <p className="text-xs text-neutral-500">
                          +{items.length - 2} more events
                        </p>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </section>
        )}

        {view === "routines" && (
          <section>
            <div className="mb-4">
              <h2 className="text-lg font-bold sm:text-xl sm:text-2xl">Automatic Routines</h2>
              <p className="text-neutral-400">
                These appear in your day automatically. Your calendar stays for fixed commitments.
              </p>
            </div>

            <div className="grid gap-3 md:grid-cols-2">
              {routines.length === 0 && (
                <div className="rounded-2xl bg-neutral-900 p-4 sm:p-4 sm:p-6 text-neutral-400">
                  No routines yet.
                </div>
              )}

              {routines
                .slice()
                .sort((a, b) => a.startTime.localeCompare(b.startTime))
                .map((routine) => (
                  <button
                    key={routine.id}
                    onClick={() => setSelectedRoutine(routine)}
                    className="rounded-2xl bg-neutral-900 p-4 text-left hover:bg-neutral-800 sm:p-4 sm:p-5"
                  >
                    <div className={`mb-3 h-2 rounded ${routineCategoryColors[routine.category]}`} />
                    <p className="text-sm text-neutral-400">
                      {routine.startTime} - {routine.endTime}
                    </p>
                    <h3 className="text-lg font-bold sm:text-xl">{routine.title}</h3>
                    <p className="mb-3 text-neutral-400">{routine.category}</p>
                    <p className="text-sm text-neutral-400">
                      Days: {routine.days.join(", ")}
                    </p>
                  </button>
                ))}
            </div>
          </section>
        )}

        {selectedEvent && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-3 sm:p-4">
            <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-neutral-900 p-4 sm:p-4 sm:p-6">
              <div className={`mb-4 h-2 rounded ${eventCategoryColors[selectedEvent.category]}`} />
              <h2 className="mb-1 text-lg font-bold sm:text-xl sm:text-2xl">{selectedEvent.title}</h2>
              <p className="mb-2 text-neutral-400">
                {selectedEvent.date} • {selectedEvent.startTime} - {selectedEvent.endTime}
              </p>
              <p className="mb-2 text-neutral-400">{selectedEvent.category} • Fixed Event</p>

              {selectedEvent.syncedToGoogle && (
                <p className="mb-4 inline-block rounded-full bg-blue-500 px-3 py-1 text-xs font-semibold text-white">
                  Synced to Google Calendar
                </p>
              )}

              <p className="mb-4">{selectedEvent.description || "No description added."}</p>

              {selectedEvent.details.length > 0 && (
                <div className="mb-4">
                  <h3 className="mb-2 font-semibold">Details</h3>
                  <ul className="space-y-2">
                    {selectedEvent.details.map((detail) => (
                      <li key={detail} className="rounded-xl bg-neutral-800 p-3">{detail}</li>
                    ))}
                  </ul>
                </div>
              )}

              {selectedEvent.songs.length > 0 && (
                <div className="mb-4">
                  <h3 className="mb-2 font-semibold">Songs</h3>
                  <div className="space-y-2">
                    {selectedEvent.songs.map((song, index) => (
                      <div key={index} className="rounded-xl bg-neutral-800 p-3">
                        <p className="font-semibold">{song.name}</p>
                        {song.key && <p className="text-sm text-neutral-400">Key: {song.key}</p>}
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {selectedEvent.scriptures.length > 0 && (
                <div className="mb-4">
                  <h3 className="mb-2 font-semibold">Scriptures</h3>
                  <div className="space-y-2">
                    {selectedEvent.scriptures.map((scripture, index) => (
                      <div key={index} className="rounded-xl bg-neutral-800 p-3">{scripture}</div>
                    ))}
                  </div>
                </div>
              )}

              {selectedEvent.bibleNotes && (
                <div className="mb-4">
                  <h3 className="mb-2 font-semibold">Bible Notes</h3>
                  <p className="whitespace-pre-wrap rounded-xl bg-neutral-800 p-3">{selectedEvent.bibleNotes}</p>
                </div>
              )}

              <div className="grid gap-2 sm:grid-cols-2">
                <button
                  onClick={() => syncEventToGoogle(selectedEvent)}
                  className="rounded-xl bg-blue-500 px-3 py-2 text-sm font-semibold text-white sm:px-4 sm:text-base"
                >
                  {selectedEvent.syncedToGoogle
                    ? "Update Google Calendar"
                    : "Sync to Google Calendar"}
                </button>

                <button
                  onClick={() => openEditEventForm(selectedEvent)}
                  className="rounded-xl bg-neutral-700 px-3 py-2 text-sm sm:px-4 sm:text-base font-semibold"
                >
                  Edit
                </button>

                <button
                  onClick={() => deleteEvent(selectedEvent.id)}
                  className="rounded-xl bg-red-500 px-3 py-2 text-sm sm:px-4 sm:text-base font-semibold"
                >
                  Delete
                </button>

                <button
                  onClick={() => setSelectedEvent(null)}
                  className="rounded-xl bg-white px-3 py-2 text-sm sm:px-4 sm:text-base font-semibold text-black"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        )}

        {selectedRoutine && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-3 sm:p-4">
            <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-neutral-900 p-4 sm:p-4 sm:p-6">
              <div className={`mb-4 h-2 rounded ${routineCategoryColors[selectedRoutine.category]}`} />
              <h2 className="mb-1 text-lg font-bold sm:text-xl sm:text-2xl">{selectedRoutine.title}</h2>
              <p className="mb-2 text-neutral-400">
                {selectedRoutine.startTime} - {selectedRoutine.endTime}
              </p>
              <p className="mb-4 text-neutral-400">
                {selectedRoutine.category} • Auto Routine
              </p>
              <p className="mb-4">{selectedRoutine.description || "No description added."}</p>
              <p className="mb-4 rounded-xl bg-neutral-800 p-3 text-sm text-neutral-300">
                Days: {selectedRoutine.days.join(", ")}
              </p>

              <div className="grid gap-2 sm:grid-cols-3">
                <button
                  onClick={() => openEditRoutineForm(selectedRoutine)}
                  className="rounded-xl bg-blue-500 px-3 py-2 text-sm sm:px-4 sm:text-base font-semibold"
                >
                  Edit
                </button>

                <button
                  onClick={() => deleteRoutine(selectedRoutine.id)}
                  className="rounded-xl bg-red-500 px-3 py-2 text-sm sm:px-4 sm:text-base font-semibold"
                >
                  Delete
                </button>

                <button
                  onClick={() => setSelectedRoutine(null)}
                  className="rounded-xl bg-white px-3 py-2 text-sm sm:px-4 sm:text-base font-semibold text-black"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        )}

        {isEventFormOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-3 sm:p-4">
            <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-neutral-900 p-4 sm:p-4 sm:p-6">
              <h2 className="mb-4 text-lg font-bold sm:text-xl sm:text-2xl">
                {editingEvent ? "Edit Event" : "Add Fixed Event"}
              </h2>

              <label className="mb-2 block text-sm text-neutral-400">Title</label>
              <input
                value={eventForm.title}
                onChange={(event) => setEventForm({ ...eventForm, title: event.target.value })}
                placeholder="Rehearsal"
                className="mb-4 w-full rounded-xl bg-neutral-800 p-3 outline-none"
              />

              <label className="mb-2 block text-sm text-neutral-400">Category</label>
              <select
                value={eventForm.category}
                onChange={(event) => setEventForm({ ...eventForm, category: event.target.value as Category })}
                className="mb-4 w-full rounded-xl bg-neutral-800 p-3 outline-none"
              >
                {eventCategories.map((category) => <option key={category}>{category}</option>)}
              </select>

              <label className="mb-2 block text-sm text-neutral-400">Date</label>
              <input
                type="date"
                value={eventForm.date}
                onChange={(event) => setEventForm({ ...eventForm, date: event.target.value })}
                className="mb-4 w-full rounded-xl bg-neutral-800 p-3 outline-none"
              />

              <div className="mb-4 grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-2 block text-sm text-neutral-400">Start</label>
                  <input
                    type="time"
                    value={eventForm.startTime}
                    onChange={(event) => setEventForm({ ...eventForm, startTime: event.target.value })}
                    className="w-full rounded-xl bg-neutral-800 p-3 outline-none"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm text-neutral-400">End</label>
                  <input
                    type="time"
                    value={eventForm.endTime}
                    onChange={(event) => setEventForm({ ...eventForm, endTime: event.target.value })}
                    className="w-full rounded-xl bg-neutral-800 p-3 outline-none"
                  />
                </div>
              </div>

              <label className="mb-2 block text-sm text-neutral-400">Description</label>
              <textarea
                value={eventForm.description}
                onChange={(event) => setEventForm({ ...eventForm, description: event.target.value })}
                placeholder="Add notes about this event..."
                className="mb-4 min-h-24 w-full rounded-xl bg-neutral-800 p-3 outline-none"
              />

              <label className="mb-2 block text-sm text-neutral-400">Details</label>
              <textarea
                value={eventForm.detailsText}
                onChange={(event) => setEventForm({ ...eventForm, detailsText: event.target.value })}
                placeholder="One item per line"
                className="mb-4 min-h-24 w-full rounded-xl bg-neutral-800 p-3 outline-none"
              />

              {hasSongFields(eventForm.category) && (
                <>
                  <label className="mb-2 block text-sm text-neutral-400">Songs</label>
                  <textarea
                    value={eventForm.songsText}
                    onChange={(event) => setEventForm({ ...eventForm, songsText: event.target.value })}
                    placeholder={"Known By You | Key: D\nI Surrender Lord | Key: G"}
                    className="mb-4 min-h-32 w-full rounded-xl bg-neutral-800 p-3 outline-none"
                  />
                </>
              )}

              {hasBibleFields(eventForm.category) && (
                <>
                  <label className="mb-2 block text-sm text-neutral-400">Scriptures</label>
                  <textarea
                    value={eventForm.scripturesText}
                    onChange={(event) => setEventForm({ ...eventForm, scripturesText: event.target.value })}
                    placeholder={"Matthew 6:33\nPsalm 23"}
                    className="mb-4 min-h-24 w-full rounded-xl bg-neutral-800 p-3 outline-none"
                  />

                  <label className="mb-2 block text-sm text-neutral-400">Bible Notes</label>
                  <textarea
                    value={eventForm.bibleNotes}
                    onChange={(event) => setEventForm({ ...eventForm, bibleNotes: event.target.value })}
                    placeholder="Bible notes..."
                    className="mb-4 min-h-32 w-full rounded-xl bg-neutral-800 p-3 outline-none"
                  />
                </>
              )}

              <div className="grid gap-2 sm:grid-cols-2">
                <button
                  onClick={saveEvent}
                  className="rounded-xl bg-green-500 px-3 py-3 text-sm sm:px-4 sm:text-base font-semibold text-black"
                >
                  Save Event
                </button>

                <button
                  onClick={() => {
                    setIsEventFormOpen(false);
                    setEditingEvent(null);
                  }}
                  className="rounded-xl bg-neutral-700 px-3 py-3 text-sm sm:px-4 sm:text-base font-semibold"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        )}

        {isRoutineFormOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-3 sm:p-4">
            <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-neutral-900 p-4 sm:p-4 sm:p-6">
              <h2 className="mb-4 text-lg font-bold sm:text-xl sm:text-2xl">
                {editingRoutine ? "Edit Routine" : "Add Automatic Routine"}
              </h2>

              <label className="mb-2 block text-sm text-neutral-400">Title</label>
              <input
                value={routineForm.title}
                onChange={(event) => setRoutineForm({ ...routineForm, title: event.target.value })}
                placeholder="Me Time"
                className="mb-4 w-full rounded-xl bg-neutral-800 p-3 outline-none"
              />

              <label className="mb-2 block text-sm text-neutral-400">Category</label>
              <select
                value={routineForm.category}
                onChange={(event) => setRoutineForm({ ...routineForm, category: event.target.value as RoutineCategory })}
                className="mb-4 w-full rounded-xl bg-neutral-800 p-3 outline-none"
              >
                {routineCategories.map((category) => <option key={category}>{category}</option>)}
              </select>

              <div className="mb-4 grid grid-cols-2 gap-3">
                <div>
                  <label className="mb-2 block text-sm text-neutral-400">Start</label>
                  <input
                    type="time"
                    value={routineForm.startTime}
                    onChange={(event) => setRoutineForm({ ...routineForm, startTime: event.target.value })}
                    className="w-full rounded-xl bg-neutral-800 p-3 outline-none"
                  />
                </div>

                <div>
                  <label className="mb-2 block text-sm text-neutral-400">End</label>
                  <input
                    type="time"
                    value={routineForm.endTime}
                    onChange={(event) => setRoutineForm({ ...routineForm, endTime: event.target.value })}
                    className="w-full rounded-xl bg-neutral-800 p-3 outline-none"
                  />
                </div>
              </div>

              <label className="mb-2 block text-sm text-neutral-400">Days</label>
              <div className="mb-4 flex flex-wrap gap-2">
                {weekDayOptions.map((day) => (
                  <button
                    key={day}
                    type="button"
                    onClick={() => toggleRoutineDay(day)}
                    className={`rounded-xl px-3 py-2 text-sm ${
                      routineForm.days.includes(day)
                        ? "bg-white text-black"
                        : "bg-neutral-800"
                    }`}
                  >
                    {day}
                  </button>
                ))}
              </div>

              <label className="mb-2 block text-sm text-neutral-400">Description</label>
              <textarea
                value={routineForm.description}
                onChange={(event) => setRoutineForm({ ...routineForm, description: event.target.value })}
                placeholder="What should happen in this routine?"
                className="mb-4 min-h-24 w-full rounded-xl bg-neutral-800 p-3 outline-none"
              />

              <div className="grid gap-2 sm:grid-cols-2">
                <button
                  onClick={saveRoutine}
                  className="rounded-xl bg-green-500 px-3 py-3 text-sm sm:px-4 sm:text-base font-semibold text-black"
                >
                  Save Routine
                </button>

                <button
                  onClick={() => {
                    setIsRoutineFormOpen(false);
                    setEditingRoutine(null);
                  }}
                  className="rounded-xl bg-neutral-700 px-3 py-3 text-sm sm:px-4 sm:text-base font-semibold"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
