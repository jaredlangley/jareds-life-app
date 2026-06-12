"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabaseClient";

type BibleDockTab = "notes" | "archive" | "devotionals" | "bible" | "record";

type SermonNote = {
  id: string;
  preacher: string;
  sermonTitle: string;
  seriesName: string;
  keyScriptures: string;
  body: string;
  transcript: string;
  pdfName: string;
  pdfLink: string;
  recordingName: string;
  recordingUrl: string;
  createdAt: string;
};

type BibleVerse = {
  book_name?: string;
  chapter?: number;
  verse?: number;
  text?: string;
};

type BibleApiResponse = {
  reference?: string;
  verses?: BibleVerse[];
  text?: string;
  translation_id?: string;
  translation_name?: string;
  error?: string;
};

type DevotionalItem = {
  id: string;
  sourceNoteId: string;
  devotionalDate: string;
  title: string;
  scripture: string;
  body: string;
  reflectionQuestion: string;
  prayer: string;
  seriesName: string;
  completedAt: string;
  createdAt: string;
};

type SelectedBibleVerse = {
  reference: string;
  text: string;
};

const emptyNoteForm = {
  preacher: "",
  sermonTitle: "",
  seriesName: "",
  keyScriptures: "",
  body: "",
  transcript: "",
  pdfName: "",
  pdfLink: "",
  recordingName: "",
  recordingUrl: "",
};


const emptyDevotionalForm = {
  sourceNoteId: "",
  devotionalDate: new Date().toISOString().slice(0, 10),
  title: "",
  scripture: "",
  body: "",
  reflectionQuestion: "",
  prayer: "",
  seriesName: "",
};

function getTodayDateString() {
  const date = new Date();
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function addDaysToDate(dateString: string, amount: number) {
  const [year, month, day] = dateString.split("-").map(Number);
  const date = new Date(year, month - 1, day);
  date.setDate(date.getDate() + amount);

  const nextYear = date.getFullYear();
  const nextMonth = String(date.getMonth() + 1).padStart(2, "0");
  const nextDay = String(date.getDate()).padStart(2, "0");

  return `${nextYear}-${nextMonth}-${nextDay}`;
}


const bibleBooks = [
  { name: "Genesis", chapters: 50 },
  { name: "Exodus", chapters: 40 },
  { name: "Leviticus", chapters: 27 },
  { name: "Numbers", chapters: 36 },
  { name: "Deuteronomy", chapters: 34 },
  { name: "Joshua", chapters: 24 },
  { name: "Judges", chapters: 21 },
  { name: "Ruth", chapters: 4 },
  { name: "1 Samuel", chapters: 31 },
  { name: "2 Samuel", chapters: 24 },
  { name: "1 Kings", chapters: 22 },
  { name: "2 Kings", chapters: 25 },
  { name: "1 Chronicles", chapters: 29 },
  { name: "2 Chronicles", chapters: 36 },
  { name: "Ezra", chapters: 10 },
  { name: "Nehemiah", chapters: 13 },
  { name: "Esther", chapters: 10 },
  { name: "Job", chapters: 42 },
  { name: "Psalms", chapters: 150 },
  { name: "Proverbs", chapters: 31 },
  { name: "Ecclesiastes", chapters: 12 },
  { name: "Song of Songs", chapters: 8 },
  { name: "Isaiah", chapters: 66 },
  { name: "Jeremiah", chapters: 52 },
  { name: "Lamentations", chapters: 5 },
  { name: "Ezekiel", chapters: 48 },
  { name: "Daniel", chapters: 12 },
  { name: "Hosea", chapters: 14 },
  { name: "Joel", chapters: 3 },
  { name: "Amos", chapters: 9 },
  { name: "Obadiah", chapters: 1 },
  { name: "Jonah", chapters: 4 },
  { name: "Micah", chapters: 7 },
  { name: "Nahum", chapters: 3 },
  { name: "Habakkuk", chapters: 3 },
  { name: "Zephaniah", chapters: 3 },
  { name: "Haggai", chapters: 2 },
  { name: "Zechariah", chapters: 14 },
  { name: "Malachi", chapters: 4 },
  { name: "Matthew", chapters: 28 },
  { name: "Mark", chapters: 16 },
  { name: "Luke", chapters: 24 },
  { name: "John", chapters: 21 },
  { name: "Acts", chapters: 28 },
  { name: "Romans", chapters: 16 },
  { name: "1 Corinthians", chapters: 16 },
  { name: "2 Corinthians", chapters: 13 },
  { name: "Galatians", chapters: 6 },
  { name: "Ephesians", chapters: 6 },
  { name: "Philippians", chapters: 4 },
  { name: "Colossians", chapters: 4 },
  { name: "1 Thessalonians", chapters: 5 },
  { name: "2 Thessalonians", chapters: 3 },
  { name: "1 Timothy", chapters: 6 },
  { name: "2 Timothy", chapters: 4 },
  { name: "Titus", chapters: 3 },
  { name: "Philemon", chapters: 1 },
  { name: "Hebrews", chapters: 13 },
  { name: "James", chapters: 5 },
  { name: "1 Peter", chapters: 5 },
  { name: "2 Peter", chapters: 3 },
  { name: "1 John", chapters: 5 },
  { name: "2 John", chapters: 1 },
  { name: "3 John", chapters: 1 },
  { name: "Jude", chapters: 1 },
  { name: "Revelation", chapters: 22 },
];

const translations = [
  { id: "kjv", label: "KJV" },
  { id: "web", label: "WEB" },
  { id: "bbe", label: "BBE" },
  { id: "oeb-cw", label: "OEB" },
];


function getBookWriter(bookName: string) {
  const writers: Record<string, string> = {
    Genesis: "Moses",
    Exodus: "Moses",
    Leviticus: "Moses",
    Numbers: "Moses",
    Deuteronomy: "Moses",
    Joshua: "Joshua",
    Judges: "Samuel",
    Ruth: "Samuel",
    "1 Samuel": "Samuel",
    "2 Samuel": "Samuel",
    "1 Kings": "Jeremiah",
    "2 Kings": "Jeremiah",
    "1 Chronicles": "Ezra",
    "2 Chronicles": "Ezra",
    Ezra: "Ezra",
    Nehemiah: "Nehemiah",
    Esther: "Mordecai",
    Job: "Moses",
    Psalms: "David",
    Proverbs: "Solomon",
    Ecclesiastes: "Solomon",
    "Song of Songs": "Solomon",
    Isaiah: "Prophet Isaiah",
    Jeremiah: "Prophet Jeremiah",
    Lamentations: "Prophet Jeremiah",
    Ezekiel: "Prophet Ezekiel",
    Daniel: "Prophet Daniel",
    Hosea: "Prophet Hosea",
    Joel: "Prophet Joel",
    Amos: "Prophet Amos",
    Obadiah: "Prophet Obadiah",
    Jonah: "Prophet Jonah",
    Micah: "Prophet Micah",
    Nahum: "Prophet Nahum",
    Habakkuk: "Prophet Habakkuk",
    Zephaniah: "Prophet Zephaniah",
    Haggai: "Prophet Haggai",
    Zechariah: "Prophet Zechariah",
    Malachi: "Prophet Malachi",
    Matthew: "Apostle Matthew",
    Mark: "John Mark",
    Luke: "Luke",
    John: "Apostle John",
    Acts: "Luke",
    Romans: "Apostle Paul",
    "1 Corinthians": "Apostle Paul",
    "2 Corinthians": "Apostle Paul",
    Galatians: "Apostle Paul",
    Ephesians: "Apostle Paul",
    Philippians: "Apostle Paul",
    Colossians: "Apostle Paul",
    "1 Thessalonians": "Apostle Paul",
    "2 Thessalonians": "Apostle Paul",
    "1 Timothy": "Apostle Paul",
    "2 Timothy": "Apostle Paul",
    Titus: "Apostle Paul",
    Philemon: "Apostle Paul",
    Hebrews: "Unknown",
    James: "James",
    "1 Peter": "Apostle Peter",
    "2 Peter": "Apostle Peter",
    "1 John": "Apostle John",
    "2 John": "Apostle John",
    "3 John": "Apostle John",
    Jude: "Jude",
    Revelation: "Apostle John",
  };

  return writers[bookName] || "";
}

function isRedLetterBook(bookName: string) {
  return ["Matthew", "Mark", "Luke", "John"].includes(bookName);
}

function findScriptureReferences(text: string) {
  const regex =
    /\b(?:[1-3]\s*)?(?:Genesis|Exodus|Leviticus|Numbers|Deuteronomy|Joshua|Judges|Ruth|Samuel|Kings|Chronicles|Ezra|Nehemiah|Esther|Job|Psalm|Psalms|Proverbs|Ecclesiastes|Song of Songs|Isaiah|Jeremiah|Lamentations|Ezekiel|Daniel|Hosea|Joel|Amos|Obadiah|Jonah|Micah|Nahum|Habakkuk|Zephaniah|Haggai|Zechariah|Malachi|Matthew|Mark|Luke|John|Acts|Romans|Corinthians|Galatians|Ephesians|Philippians|Colossians|Thessalonians|Timothy|Titus|Philemon|Hebrews|James|Peter|Jude|Revelation)\s+\d{1,3}:\d{1,3}(?:-\d{1,3}(?::\d{1,3})?)?(?:,\s*\d{1,3}(?:-\d{1,3})?)*\b/gi;

  return Array.from(new Set(text.match(regex) || []));
}

function bibleGatewayUrl(reference: string) {
  return `https://www.biblegateway.com/passage/?search=${encodeURIComponent(
    reference
  )}&version=NKJV`;
}

function normaliseReference(reference: string) {
  return reference.toLowerCase().replace(/\s+/g, " ").trim();
}

function noteContainsReference(note: SermonNote, reference: string) {
  const normalisedReference = normaliseReference(reference);
  const searchableText = `${note.keyScriptures}\n${note.body}\n${note.transcript}`.toLowerCase();

  return searchableText.includes(normalisedReference);
}

function HighlightedText({
  text,
  notes,
  onReadScripture,
  onViewSermons,
  onAddNote,
}: {
  text: string;
  notes: SermonNote[];
  onReadScripture: (reference: string) => void;
  onViewSermons: (reference: string) => void;
  onAddNote: (reference: string) => void;
}) {
  const references = findScriptureReferences(text);

  if (references.length === 0) {
    return <span className="whitespace-pre-wrap">{text}</span>;
  }

  const escapedReferences = references.map((ref) =>
    ref.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")
  );

  const splitRegex = new RegExp(`(${escapedReferences.join("|")})`, "gi");
  const parts = text.split(splitRegex);

  return (
    <span className="whitespace-pre-wrap">
      {parts.map((part, index) => {
        const matchedReference = references.find(
          (ref) => ref.toLowerCase() === part.toLowerCase()
        );

        if (!matchedReference) return <span key={index}>{part}</span>;

        const sermonCount = notes.filter((note) =>
          noteContainsReference(note, matchedReference)
        ).length;

        return (
          <span
            key={index}
            className="mx-1 inline-flex flex-wrap items-center gap-1 rounded-lg bg-yellow-500/15 px-1 py-1"
          >
            <span className="rounded-md bg-yellow-500 px-1 font-semibold text-black">
              {part}
            </span>

            <button
              type="button"
              onClick={() => onReadScripture(matchedReference)}
              className="rounded-full bg-neutral-800 px-2 py-1 text-[11px] font-semibold text-yellow-300"
            >
              📖 Read
            </button>

            <button
              type="button"
              onClick={() => onViewSermons(matchedReference)}
              className="rounded-full bg-neutral-800 px-2 py-1 text-[11px] font-semibold text-blue-300"
            >
              🗂 {sermonCount}
            </button>

            <button
              type="button"
              onClick={() => onAddNote(matchedReference)}
              className="rounded-full bg-neutral-800 px-2 py-1 text-[11px] font-semibold text-green-300"
            >
              ✍
            </button>
          </span>
        );
      })}
    </span>
  );
}

function ScriptureActionPanel({
  references,
  notes,
  onReadScripture,
  onViewSermons,
  onAddNote,
}: {
  references: string[];
  notes: SermonNote[];
  onReadScripture: (reference: string) => void;
  onViewSermons: (reference: string) => void;
  onAddNote: (reference: string) => void;
}) {
  if (references.length === 0) return null;

  return (
    <div className="mt-3 rounded-xl bg-neutral-800 p-3">
      <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-neutral-400">
        Scripture Actions
      </p>

      <div className="space-y-2">
        {references.map((reference) => {
          const sermonCount = notes.filter((note) =>
            noteContainsReference(note, reference)
          ).length;

          return (
            <div
              key={reference}
              className="flex flex-wrap items-center gap-2 rounded-xl bg-neutral-900 p-2"
            >
              <span className="rounded-md bg-yellow-500 px-2 py-1 text-xs font-semibold text-black">
                {reference}
              </span>

              <button
                type="button"
                onClick={() => onReadScripture(reference)}
                className="rounded-full bg-neutral-700 px-2 py-1 text-xs font-semibold text-yellow-300"
              >
                📖 Read
              </button>

              <button
                type="button"
                onClick={() => onViewSermons(reference)}
                className="rounded-full bg-neutral-700 px-2 py-1 text-xs font-semibold text-blue-300"
              >
                🗂 {sermonCount} Sermon{sermonCount === 1 ? "" : "s"}
              </button>

              <button
                type="button"
                onClick={() => onAddNote(reference)}
                className="rounded-full bg-neutral-700 px-2 py-1 text-xs font-semibold text-green-300"
              >
                ✍ Add Note
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}

export default function BiblePage() {
  const supabase = createClient();

  const [activeDockTab, setActiveDockTab] = useState<BibleDockTab>("notes");
  const [notes, setNotes] = useState<SermonNote[]>([]);
  const [devotionals, setDevotionals] = useState<DevotionalItem[]>([]);
  const [isLoadingData, setIsLoadingData] = useState(true);
  const [archiveSearch, setArchiveSearch] = useState("");
  const [selectedDevotional, setSelectedDevotional] = useState<DevotionalItem | null>(null);
  const [isDevotionalFormOpen, setIsDevotionalFormOpen] = useState(false);
  const [editingDevotional, setEditingDevotional] = useState<DevotionalItem | null>(null);
  const [devotionalForm, setDevotionalForm] = useState(emptyDevotionalForm);

  const [selectedNote, setSelectedNote] = useState<SermonNote | null>(null);
  const [isNoteFormOpen, setIsNoteFormOpen] = useState(false);
  const [editingNote, setEditingNote] = useState<SermonNote | null>(null);
  const [noteForm, setNoteForm] = useState(emptyNoteForm);

  const [selectedBook, setSelectedBook] = useState("Matthew");
  const [selectedChapter, setSelectedChapter] = useState(1);
  const [selectedTranslation, setSelectedTranslation] = useState("kjv");
  const [biblePassage, setBiblePassage] = useState<BibleApiResponse | null>(
    null
  );
  const [isLoadingBible, setIsLoadingBible] = useState(false);
  const [bibleError, setBibleError] = useState("");

  const [scriptureModalReference, setScriptureModalReference] = useState("");
  const [scriptureModalPassage, setScriptureModalPassage] =
    useState<BibleApiResponse | null>(null);
  const [isScriptureModalLoading, setIsScriptureModalLoading] = useState(false);

  const [previousSermonsReference, setPreviousSermonsReference] = useState("");
  const [selectedBibleVerse, setSelectedBibleVerse] = useState<SelectedBibleVerse | null>(null);

  const recognitionRef = useRef<any>(null);
  const [recordingText, setRecordingText] = useState("");
  const [isRecording, setIsRecording] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [liveTranscript, setLiveTranscript] = useState("");
  const [isUploadingRecording, setIsUploadingRecording] = useState(false);

  const [pdfPreviewUrl, setPdfPreviewUrl] = useState("");
  const [selectedPdfPreviewUrl, setSelectedPdfPreviewUrl] = useState("");

  useEffect(() => {
    loadNotes();
    loadDevotionals();
  }, []);

  useEffect(() => {
    if (activeDockTab === "bible") {
      loadBibleChapter();
    }
  }, [activeDockTab, selectedBook, selectedChapter, selectedTranslation]);

  useEffect(() => {
    return () => {
      if (pdfPreviewUrl) URL.revokeObjectURL(pdfPreviewUrl);
      if (selectedPdfPreviewUrl) URL.revokeObjectURL(selectedPdfPreviewUrl);
      if (recognitionRef.current) recognitionRef.current.stop();
    };
  }, [pdfPreviewUrl, selectedPdfPreviewUrl]);

  const sortedNotes = useMemo(() => {
    return [...notes].sort((a, b) => b.createdAt.localeCompare(a.createdAt));
  }, [notes]);

  const filteredArchiveNotes = useMemo(() => {
    const query = archiveSearch.toLowerCase().trim();

    if (!query) return sortedNotes;

    return sortedNotes.filter((note) => {
      const searchableText = `${note.sermonTitle} ${note.preacher} ${note.keyScriptures} ${note.body} ${note.transcript}`.toLowerCase();
      return searchableText.includes(query);
    });
  }, [archiveSearch, sortedNotes]);


  const sortedDevotionals = useMemo(() => {
    return [...devotionals].sort((a, b) =>
      a.devotionalDate.localeCompare(b.devotionalDate)
    );
  }, [devotionals]);

  const todaysDevotional = useMemo(() => {
    const today = getTodayDateString();
    return sortedDevotionals.find((item) => item.devotionalDate === today && !item.completedAt) || null;
  }, [sortedDevotionals]);

  const activeDevotionals = useMemo(() => {
    const today = getTodayDateString();

    return sortedDevotionals.filter(
      (item) => !item.completedAt && item.devotionalDate >= today
    );
  }, [sortedDevotionals]);

  const archivedDevotionals = useMemo(() => {
    const today = getTodayDateString();

    return sortedDevotionals
      .filter((item) => item.completedAt || item.devotionalDate < today)
      .sort((a, b) => b.devotionalDate.localeCompare(a.devotionalDate));
  }, [sortedDevotionals]);

  const currentDevotionalStreak = useMemo(() => {
    const completedDates = Array.from(
      new Set(
        devotionals
          .filter((item) => item.completedAt)
          .map((item) => item.completedAt.slice(0, 10))
      )
    );

    let streak = 0;
    let currentDate = getTodayDateString();

    while (completedDates.includes(currentDate)) {
      streak += 1;
      currentDate = addDaysToDate(currentDate, -1);
    }

    return streak;
  }, [devotionals]);

  const currentBook = bibleBooks.find((book) => book.name === selectedBook);

  const liveNoteReferences = useMemo(() => {
    return findScriptureReferences(
      `${noteForm.keyScriptures}\n${noteForm.body}\n${noteForm.transcript}`
    );
  }, [noteForm.keyScriptures, noteForm.body, noteForm.transcript]);

  const previousSermons = useMemo(() => {
    if (!previousSermonsReference) return [];

    return notes.filter((note) =>
      noteContainsReference(note, previousSermonsReference)
    );
  }, [notes, previousSermonsReference]);

  async function getUserId() {
    const {
      data: { user },
    } = await supabase.auth.getUser();

    return user?.id;
  }

  async function loadNotes() {
    setIsLoadingData(true);

    const userId = await getUserId();

    if (!userId) {
      setIsLoadingData(false);
      return;
    }

    const { data, error } = await supabase
      .from("bible_notes")
      .select("*")
      .eq("user_id", userId)
      .order("created_at", { ascending: false });

    if (error) {
      alert(error.message);
      setIsLoadingData(false);
      return;
    }

    const mappedNotes: SermonNote[] = (data || []).map((note) => ({
      id: note.id,
      preacher: note.preacher || "",
      sermonTitle: note.sermon_title || "",
      seriesName: note.series_name || "",
      keyScriptures: note.key_scriptures || "",
      body: note.body || "",
      transcript: note.transcript || "",
      pdfName: note.pdf_name || "",
      pdfLink: note.pdf_link || "",
      recordingName: note.recording_name || "",
      recordingUrl: note.recording_url || "",
      createdAt: note.created_at || new Date().toISOString(),
    }));

    setNotes(mappedNotes);
    setIsLoadingData(false);
  }


  async function loadDevotionals() {
    const userId = await getUserId();
    if (!userId) return;

    const { data, error } = await supabase
      .from("devotionals")
      .select("*")
      .eq("user_id", userId)
      .order("devotional_date", { ascending: true });

    if (error) {
      alert(error.message);
      return;
    }

    const mappedDevotionals: DevotionalItem[] = (data || []).map((item) => ({
      id: item.id,
      sourceNoteId: item.source_note_id || "",
      devotionalDate: item.devotional_date || "",
      title: item.title || "",
      scripture: item.scripture || "",
      body: item.body || "",
      reflectionQuestion: item.reflection_question || "",
      prayer: item.prayer || "",
      seriesName: item.series_name || "",
      completedAt: item.completed_at || "",
      createdAt: item.created_at || new Date().toISOString(),
    }));

    setDevotionals(mappedDevotionals);
  }

  function openAddDevotionalForm(sourceNote?: SermonNote) {
    setEditingDevotional(null);
    setDevotionalForm({
      ...emptyDevotionalForm,
      sourceNoteId: sourceNote?.id || "",
      title: sourceNote ? `Devotional from ${sourceNote.sermonTitle}` : "",
      scripture: sourceNote?.keyScriptures || "",
      seriesName: sourceNote?.seriesName || sourceNote?.sermonTitle || "",
      body: sourceNote?.body
        ? `Based on sermon: ${sourceNote.sermonTitle}\n\n${sourceNote.body.slice(0, 700)}`
        : "",
    });
    setIsDevotionalFormOpen(true);
  }

  function openEditDevotionalForm(devotional: DevotionalItem) {
    setEditingDevotional(devotional);
    setDevotionalForm({
      sourceNoteId: devotional.sourceNoteId,
      devotionalDate: devotional.devotionalDate,
      title: devotional.title,
      scripture: devotional.scripture,
      body: devotional.body,
      reflectionQuestion: devotional.reflectionQuestion,
      prayer: devotional.prayer,
      seriesName: devotional.seriesName,
    });
    setSelectedDevotional(null);
    setIsDevotionalFormOpen(true);
  }

  async function saveDevotional() {
    if (!devotionalForm.title.trim()) {
      alert("Please add a devotional title.");
      return;
    }

    const userId = await getUserId();
    if (!userId) return;

    const row = {
      user_id: userId,
      source_note_id: devotionalForm.sourceNoteId || null,
      devotional_date: devotionalForm.devotionalDate,
      title: devotionalForm.title,
      scripture: devotionalForm.scripture,
      body: devotionalForm.body,
      reflection_question: devotionalForm.reflectionQuestion,
      prayer: devotionalForm.prayer,
      series_name: devotionalForm.seriesName,
    };

    if (editingDevotional) {
      const { error } = await supabase
        .from("devotionals")
        .update(row)
        .eq("id", editingDevotional.id)
        .eq("user_id", userId);

      if (error) {
        alert(error.message);
        return;
      }

      const updatedDevotional: DevotionalItem = {
        id: editingDevotional.id,
        sourceNoteId: devotionalForm.sourceNoteId,
        devotionalDate: devotionalForm.devotionalDate,
        title: devotionalForm.title,
        scripture: devotionalForm.scripture,
        body: devotionalForm.body,
        reflectionQuestion: devotionalForm.reflectionQuestion,
        prayer: devotionalForm.prayer,
        seriesName: devotionalForm.seriesName,
        completedAt: editingDevotional.completedAt,
        createdAt: editingDevotional.createdAt,
      };

      setDevotionals((current) =>
        current.map((item) =>
          item.id === editingDevotional.id ? updatedDevotional : item
        )
      );
    } else {
      const { data, error } = await supabase
        .from("devotionals")
        .insert(row)
        .select()
        .single();

      if (error) {
        alert(error.message);
        return;
      }

      const newDevotional: DevotionalItem = {
        id: data.id,
        sourceNoteId: data.source_note_id || "",
        devotionalDate: data.devotional_date || "",
        title: data.title || "",
        scripture: data.scripture || "",
        body: data.body || "",
        reflectionQuestion: data.reflection_question || "",
        prayer: data.prayer || "",
        seriesName: data.series_name || "",
        completedAt: data.completed_at || "",
        createdAt: data.created_at || new Date().toISOString(),
      };

      setDevotionals((current) => [...current, newDevotional]);
    }

    setIsDevotionalFormOpen(false);
    setEditingDevotional(null);
    setDevotionalForm(emptyDevotionalForm);
  }


  async function generateDevotionalsFromSermon(note: SermonNote) {
    const userId = await getUserId();
    if (!userId) return;

    const startDate = getTodayDateString();
    const seriesName = note.seriesName || note.sermonTitle;

    const sourceText = [
      note.body,
      note.transcript,
      note.keyScriptures,
    ]
      .filter(Boolean)
      .join("\n\n")
      .slice(0, 1200);

    const devotionalsToCreate = Array.from({ length: 7 }).map((_, index) => ({
      user_id: userId,
      source_note_id: note.id,
      devotional_date: addDaysToDate(startDate, index),
      title: `${seriesName} - Day ${index + 1}`,
      scripture: note.keyScriptures,
      body:
        sourceText ||
        `Reflect on the message "${note.sermonTitle}" and apply it today.`,
      reflection_question:
        "What is one practical way you can live out this message today?",
      prayer:
        "Lord, help me receive Your Word, apply it with faith, and walk in obedience today.",
      generated_by_ai: false,
      series_name: seriesName,
    }));

    const { error } = await supabase
      .from("devotionals")
      .insert(devotionalsToCreate);

    if (error) {
      alert(error.message);
      return;
    }

    await loadDevotionals();
    setActiveDockTab("devotionals");
    alert("7 devotionals created.");
  }

  async function markDevotionalComplete(devotional: DevotionalItem) {
    const userId = await getUserId();
    if (!userId) return;

    const completedAt = new Date().toISOString();

    const { error } = await supabase
      .from("devotionals")
      .update({ completed_at: completedAt })
      .eq("id", devotional.id)
      .eq("user_id", userId);

    if (error) {
      alert(error.message);
      return;
    }

    setDevotionals((current) =>
      current.map((item) =>
        item.id === devotional.id ? { ...item, completedAt } : item
      )
    );

    setSelectedDevotional(null);
  }

  async function deleteDevotional(id: string) {
    const shouldDelete = confirm("Delete this devotional?");
    if (!shouldDelete) return;

    const userId = await getUserId();
    if (!userId) return;

    const { error } = await supabase
      .from("devotionals")
      .delete()
      .eq("id", id)
      .eq("user_id", userId);

    if (error) {
      alert(error.message);
      return;
    }

    setDevotionals((current) => current.filter((item) => item.id !== id));
    setSelectedDevotional(null);
  }

  async function loadBibleChapter() {
    setIsLoadingBible(true);
    setBibleError("");

    const passage = `${selectedBook} ${selectedChapter}`;
    const url = `https://bible-api.com/${encodeURIComponent(
      passage
    )}?translation=${selectedTranslation}`;

    try {
      const response = await fetch(url);
      const data: BibleApiResponse = await response.json();

      if (!response.ok || data.error) {
        setBibleError(data.error || "Could not load this Bible chapter.");
        setBiblePassage(null);
      } else {
        setBiblePassage(data);
      }
    } catch {
      setBibleError("Could not connect to the Bible API.");
      setBiblePassage(null);
    }

    setIsLoadingBible(false);
  }

  async function readScripture(reference: string) {
    setScriptureModalReference(reference);
    setScriptureModalPassage(null);
    setIsScriptureModalLoading(true);

    const url = `https://bible-api.com/${encodeURIComponent(
      reference
    )}?translation=${selectedTranslation}`;

    try {
      const response = await fetch(url);
      const data: BibleApiResponse = await response.json();

      if (!response.ok || data.error) {
        setScriptureModalPassage({
          reference,
          error: data.error || "Could not load this scripture.",
        });
      } else {
        setScriptureModalPassage(data);
      }
    } catch {
      setScriptureModalPassage({
        reference,
        error: "Could not connect to the Bible API.",
      });
    }

    setIsScriptureModalLoading(false);
  }

  function viewPreviousSermons(reference: string) {
    setPreviousSermonsReference(reference);
  }

  function addScriptureNote(reference: string) {
    setActiveDockTab("notes");
    setEditingNote(null);
    setSelectedNote(null);
    setPreviousSermonsReference("");
    setScriptureModalReference("");

    setNoteForm({
      ...emptyNoteForm,
      sermonTitle: `Notes on ${reference}`,
      keyScriptures: reference,
      body: "",
    });

    setIsNoteFormOpen(true);
  }

  function openBibleVerseActions(verse: BibleVerse) {
    const reference = `${verse.book_name || selectedBook} ${
      verse.chapter || selectedChapter
    }:${verse.verse}`;

    setSelectedBibleVerse({
      reference,
      text: `${verse.verse}. ${verse.text?.trim() || ""}`,
    });
  }

  function addBibleVerseToNewNote(reference: string, text: string) {
    setActiveDockTab("notes");
    setEditingNote(null);
    setSelectedNote(null);
    setSelectedBibleVerse(null);

    setNoteForm({
      ...emptyNoteForm,
      sermonTitle: `Notes on ${reference}`,
      keyScriptures: reference,
      body: text,
    });

    setIsNoteFormOpen(true);
  }

  async function addBibleVerseToExistingNote(note: SermonNote, reference: string, text: string) {
    const userId = await getUserId();
    if (!userId) return;

    const addition = `\n\n${reference}\n${text}`;
    const updatedBody = `${note.body || ""}${addition}`.trim();
    const updatedKeyScriptures = note.keyScriptures
      ? note.keyScriptures.includes(reference)
        ? note.keyScriptures
        : `${note.keyScriptures}\n${reference}`
      : reference;

    const { error } = await supabase
      .from("bible_notes")
      .update({
        body: updatedBody,
        key_scriptures: updatedKeyScriptures,
      })
      .eq("id", note.id)
      .eq("user_id", userId);

    if (error) {
      alert(error.message);
      return;
    }

    const updatedNote: SermonNote = {
      ...note,
      body: updatedBody,
      keyScriptures: updatedKeyScriptures,
    };

    setNotes((current) =>
      current.map((item) => (item.id === note.id ? updatedNote : item))
    );
    setSelectedBibleVerse(null);
  }

  function openAddNoteForm() {
    setEditingNote(null);
    setNoteForm(emptyNoteForm);
    setPdfPreviewUrl("");
    setIsNoteFormOpen(true);
  }

  function openEditNoteForm(note: SermonNote) {
    setEditingNote(note);
    setNoteForm({
      preacher: note.preacher,
      sermonTitle: note.sermonTitle,
      seriesName: note.seriesName,
      keyScriptures: note.keyScriptures,
      body: note.body,
      transcript: note.transcript,
      pdfName: note.pdfName,
      pdfLink: note.pdfLink,
      recordingName: note.recordingName,
      recordingUrl: note.recordingUrl,
    });
    setPdfPreviewUrl("");
    setSelectedNote(null);
    setIsNoteFormOpen(true);
  }

  function handlePdfUpload(file: File) {
    if (pdfPreviewUrl) {
      URL.revokeObjectURL(pdfPreviewUrl);
    }

    const previewUrl = URL.createObjectURL(file);

    setPdfPreviewUrl(previewUrl);
    setNoteForm((current) => ({
      ...current,
      pdfName: file.name,
      pdfLink: "",
    }));
  }


  async function uploadRecordingFile(file: File) {
    const userId = await getUserId();

    if (!userId) return "";

    setIsUploadingRecording(true);

    const safeFileName = file.name
      .replace(/\s+/g, "-")
      .replace(/[^a-zA-Z0-9.\-_]/g, "")
      .toLowerCase();

    const filePath = `${userId}/recordings/${Date.now()}-${safeFileName}`;

    const { error } = await supabase.storage
      .from("bible-files")
      .upload(filePath, file, {
        cacheControl: "3600",
        upsert: false,
      });

    if (error) {
      alert(error.message);
      setIsUploadingRecording(false);
      return "";
    }

    const { data } = await supabase.storage
      .from("bible-files")
      .createSignedUrl(filePath, 60 * 60 * 24 * 365);

    setIsUploadingRecording(false);

    return data?.signedUrl || "";
  }

  async function uploadRecordingToNewNote(file: File) {
    const url = await uploadRecordingFile(file);

    if (!url) return;

    setActiveDockTab("notes");
    setEditingNote(null);
    setSelectedNote(null);
    setNoteForm({
      ...emptyNoteForm,
      sermonTitle: file.name.replace(/\.[^/.]+$/, ""),
      recordingName: file.name,
      recordingUrl: url,
    });
    setIsNoteFormOpen(true);
  }

  async function saveNote() {
    if (!noteForm.sermonTitle.trim()) {
      alert("Please add a sermon title.");
      return;
    }

    const userId = await getUserId();

    if (!userId) return;

    const row = {
      user_id: userId,
      preacher: noteForm.preacher,
      sermon_title: noteForm.sermonTitle,
      series_name: noteForm.seriesName,
      key_scriptures: noteForm.keyScriptures,
      body: noteForm.body,
      transcript: noteForm.transcript,
      pdf_name: noteForm.pdfName,
      pdf_link: noteForm.pdfLink,
      recording_name: noteForm.recordingName,
      recording_url: noteForm.recordingUrl,
    };

    if (editingNote) {
      const { error } = await supabase
        .from("bible_notes")
        .update(row)
        .eq("id", editingNote.id)
        .eq("user_id", userId);

      if (error) {
        alert(error.message);
        return;
      }

      const updatedNote: SermonNote = {
        id: editingNote.id,
        preacher: noteForm.preacher,
        sermonTitle: noteForm.sermonTitle,
        seriesName: noteForm.seriesName,
        keyScriptures: noteForm.keyScriptures,
        body: noteForm.body,
        transcript: noteForm.transcript,
        pdfName: noteForm.pdfName,
        pdfLink: noteForm.pdfLink,
        recordingName: noteForm.recordingName,
        recordingUrl: noteForm.recordingUrl,
        createdAt: editingNote.createdAt,
      };

      setNotes((current) =>
        current.map((note) => (note.id === editingNote.id ? updatedNote : note))
      );
    } else {
      const { data, error } = await supabase
        .from("bible_notes")
        .insert(row)
        .select()
        .single();

      if (error) {
        alert(error.message);
        return;
      }

      const newNote: SermonNote = {
        id: data.id,
        preacher: data.preacher || "",
        sermonTitle: data.sermon_title || "",
        seriesName: data.series_name || "",
        keyScriptures: data.key_scriptures || "",
        body: data.body || "",
        transcript: data.transcript || "",
        pdfName: data.pdf_name || "",
        pdfLink: data.pdf_link || "",
        recordingName: data.recording_name || "",
        recordingUrl: data.recording_url || "",
        createdAt: data.created_at || new Date().toISOString(),
      };

      setNotes((current) => [newNote, ...current]);
    }

    setIsNoteFormOpen(false);
    setEditingNote(null);
    setNoteForm(emptyNoteForm);
    setPdfPreviewUrl("");
  }

  async function deleteNote(id: string) {
    const shouldDelete = confirm("Delete this note?");
    if (!shouldDelete) return;

    const userId = await getUserId();

    if (!userId) return;

    const { error } = await supabase
      .from("bible_notes")
      .delete()
      .eq("id", id)
      .eq("user_id", userId);

    if (error) {
      alert(error.message);
      return;
    }

    setNotes((current) => current.filter((note) => note.id !== id));
    setSelectedNote(null);
  }

  function startLiveTranscription() {
    const SpeechRecognition =
      (window as any).SpeechRecognition ||
      (window as any).webkitSpeechRecognition;

    if (!SpeechRecognition) {
      alert(
        "Live transcription is not supported in this browser. Try Chrome or Edge."
      );
      return;
    }

    if (recognitionRef.current) {
      recognitionRef.current.stop();
    }

    const recognition = new SpeechRecognition();
    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = "en-US";

    recognition.onresult = (event: any) => {
      let transcript = "";

      for (let i = 0; i < event.results.length; i++) {
        transcript += event.results[i][0].transcript + " ";
      }

      const cleanedTranscript = transcript.trim();
      setLiveTranscript(cleanedTranscript);
      setRecordingText(cleanedTranscript);
    };

    recognition.onerror = (event: any) => {
      alert(event.error || "Live transcription stopped because of an error.");
      setIsListening(false);
      setIsRecording(false);
    };

    recognition.onend = () => {
      setIsListening(false);
      setIsRecording(false);
    };

    recognitionRef.current = recognition;
    recognition.start();
    setIsListening(true);
    setIsRecording(true);
  }

  function stopLiveTranscription() {
    if (recognitionRef.current) {
      recognitionRef.current.stop();
      recognitionRef.current = null;
    }

    setIsListening(false);
    setIsRecording(false);
  }

  function clearLiveTranscript() {
    setLiveTranscript("");
    setRecordingText("");
  }

  function addTranscriptToNewNote() {
    const transcriptToSave = liveTranscript || recordingText;

    setActiveDockTab("notes");
    setEditingNote(null);
    setNoteForm({
      ...emptyNoteForm,
      sermonTitle: "Live Sermon Transcript",
      transcript: transcriptToSave,
    });
    setIsNoteFormOpen(true);
  }

  function openPdfPreviewForSelectedNote(file: File) {
    if (selectedPdfPreviewUrl) {
      URL.revokeObjectURL(selectedPdfPreviewUrl);
    }

    const previewUrl = URL.createObjectURL(file);
    setSelectedPdfPreviewUrl(previewUrl);
  }

  function addCurrentChapterToNewNote() {
    const chapterReference = `${selectedBook} ${selectedChapter}`;

    setActiveDockTab("notes");
    setEditingNote(null);
    setNoteForm({
      ...emptyNoteForm,
      sermonTitle: `Notes on ${chapterReference}`,
      keyScriptures: chapterReference,
      body:
        biblePassage?.verses
          ?.map((verse) => `${verse.verse}. ${verse.text?.trim()}`)
          .join("\n") || "",
    });
    setIsNoteFormOpen(true);
  }

  if (isLoadingData) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-neutral-950 text-white">
        <div className="rounded-2xl bg-neutral-900 p-4 sm:p-4 sm:p-6 text-center">
          <h1 className="text-lg font-bold sm:text-xl sm:text-2xl">Loading Bible App...</h1>
          <p className="mt-2 text-neutral-400">Getting your cloud notes</p>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-neutral-950 px-3 py-4 pb-28 text-white sm:p-4">
      <div className="mx-auto w-full max-w-6xl">
        <header className="mb-4 sm:mb-6">
          <h1 className="text-lg font-bold sm:text-xl sm:text-2xl sm:text-3xl">Bible App</h1>
          <p className="text-neutral-400">
            Sermon notes, scripture actions, Bible reader and recording
          </p>
        </header>

        <nav className="mb-4 flex flex-wrap gap-2 sm:mb-6">
          <Link href="/" className="rounded-xl bg-neutral-800 px-3 py-2 text-sm sm:px-4 sm:text-base">
            Life
          </Link>

          <Link href="/church" className="rounded-xl bg-neutral-800 px-3 py-2 text-sm sm:px-4 sm:text-base">
            Church
          </Link>

          <Link
            href="/bible"
            className="rounded-xl bg-white px-3 py-2 text-sm sm:px-4 sm:text-base text-black"
          >
            Bible
          </Link>
        </nav>

        {activeDockTab === "notes" && (
          <>
            <section className="mb-4 sm:mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="text-lg font-bold sm:text-xl sm:text-2xl">Notes</h2>
                <p className="text-neutral-400">Your sermon notes library</p>
              </div>

              <button
                onClick={openAddNoteForm}
                className="rounded-xl bg-green-500 px-3 py-2 text-sm sm:px-4 sm:text-base font-semibold text-black"
              >
                + New Note
              </button>
            </section>

            <section className="grid gap-3 md:grid-cols-2">
              {sortedNotes.length === 0 && (
                <div className="rounded-2xl bg-neutral-900 p-4 sm:p-4 sm:p-6 text-neutral-400">
                  No notes yet. Create your first sermon note.
                </div>
              )}

              {sortedNotes.map((note) => {
                const refs = findScriptureReferences(
                  `${note.keyScriptures}\n${note.body}`
                );

                return (
                  <button
                    key={note.id}
                    onClick={() => setSelectedNote(note)}
                    className="rounded-2xl bg-neutral-900 p-4 sm:p-4 sm:p-5 text-left hover:bg-neutral-800"
                  >
                    <p className="text-sm text-neutral-400">
                      {new Date(note.createdAt).toLocaleDateString("en-ZA")}
                    </p>

                    <h3 className="text-lg font-bold sm:text-xl">{note.sermonTitle}</h3>

                    <p className="mb-1 text-neutral-400">
                      {note.preacher || "No preacher added"}
                    </p>

                    {note.seriesName && (
                      <p className="mb-3 text-sm text-neutral-500">
                        Series: {note.seriesName}
                      </p>
                    )}

                    {refs.length > 0 && (
                      <div className="mb-3 flex flex-wrap gap-2">
                        {refs.slice(0, 4).map((ref) => (
                          <span
                            key={ref}
                            className="rounded-full bg-yellow-500 px-2 py-1 text-xs font-semibold text-black"
                          >
                            {ref}
                          </span>
                        ))}
                      </div>
                    )}

                    <p className="line-clamp-3 text-sm text-neutral-400">
                      {note.body || note.transcript || "No note body yet."}
                    </p>
                  </button>
                );
              })}
            </section>
          </>
        )}

        {activeDockTab === "archive" && (
          <section>
            <div className="mb-4 sm:mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="text-lg font-bold sm:text-xl sm:text-2xl">Sermon Archive</h2>
                <p className="text-neutral-400">Search by title, preacher, scripture, topic, or transcript.</p>
              </div>

              <button
                onClick={openAddNoteForm}
                className="rounded-xl bg-green-500 px-3 py-2 text-sm sm:px-4 sm:text-base font-semibold text-black"
              >
                + New Sermon
              </button>
            </div>

            <input
              value={archiveSearch}
              onChange={(event) => setArchiveSearch(event.target.value)}
              placeholder="Search sermons, scriptures, preacher..."
              className="mb-4 sm:mb-6 w-full rounded-xl bg-neutral-800 p-3 sm:p-4 outline-none"
            />

            <div className="mb-4 grid gap-3 sm:grid-cols-3">
              <div className="rounded-2xl bg-neutral-900 p-4">
                <p className="text-sm text-neutral-400">Total Sermons</p>
                <p className="text-lg font-bold sm:text-xl sm:text-2xl">{notes.length}</p>
              </div>

              <div className="rounded-2xl bg-neutral-900 p-4">
                <p className="text-sm text-neutral-400">With Scripture</p>
                <p className="text-lg font-bold sm:text-xl sm:text-2xl">
                  {notes.filter((note) => findScriptureReferences(`${note.keyScriptures} ${note.body}`).length > 0).length}
                </p>
              </div>

              <div className="rounded-2xl bg-neutral-900 p-4">
                <p className="text-sm text-neutral-400">Search Results</p>
                <p className="text-lg font-bold sm:text-xl sm:text-2xl">{filteredArchiveNotes.length}</p>
              </div>
            </div>

            <div className="space-y-3 sm:space-y-4">
              {filteredArchiveNotes.length === 0 && (
                <div className="rounded-2xl bg-neutral-900 p-4 sm:p-4 sm:p-6 text-neutral-400">
                  No sermons found.
                </div>
              )}

              {filteredArchiveNotes.map((note) => {
                const refs = findScriptureReferences(`${note.keyScriptures} ${note.body} ${note.transcript}`);

                return (
                  <button
                    key={note.id}
                    onClick={() => setSelectedNote(note)}
                    className="w-full rounded-2xl bg-neutral-900 p-4 sm:p-4 sm:p-5 text-left hover:bg-neutral-800"
                  >
                    <div className="mb-3 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                      <div>
                        <h3 className="text-lg font-bold sm:text-xl">{note.sermonTitle}</h3>
                        <p className="text-neutral-400">
                          {note.preacher || "No preacher added"} • {new Date(note.createdAt).toLocaleDateString("en-ZA")}
                        </p>
                        {note.seriesName && (
                          <p className="text-sm text-neutral-500">
                            Series: {note.seriesName}
                          </p>
                        )}
                      </div>

                      {note.pdfName && (
                        <span className="rounded-full bg-red-500 px-3 py-1 text-xs font-semibold text-white">
                          PDF
                        </span>
                      )}
                    </div>

                    {refs.length > 0 && (
                      <div className="mb-3 flex flex-wrap gap-2">
                        {refs.slice(0, 8).map((ref) => (
                          <span
                            key={ref}
                            className="rounded-full bg-yellow-500 px-2 py-1 text-xs font-semibold text-black"
                          >
                            {ref}
                          </span>
                        ))}
                      </div>
                    )}

                    <p className="line-clamp-3 text-sm text-neutral-400">
                      {note.body || note.transcript || "No notes added yet."}
                    </p>
                  </button>
                );
              })}
            </div>
          </section>
        )}

        {activeDockTab === "bible" && (
          <section>
            <div className="mb-4 sm:mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="text-lg font-bold sm:text-xl sm:text-2xl">Bible Reader</h2>
                <p className="text-neutral-400">
                  KJV
                </p>
              </div>

              <button
                onClick={addCurrentChapterToNewNote}
                className="rounded-xl bg-green-500 px-3 py-2 text-sm sm:px-4 sm:text-base font-semibold text-black"
              >
                + Add Chapter to Notes
              </button>
            </div>

            <div className="mb-4 sm:mb-6 grid gap-3 sm:grid-cols-3">
              <div>
                <label className="mb-2 block text-sm text-neutral-400">
                  Translation
                </label>
                <select
                  value={selectedTranslation}
                  onChange={(event) => setSelectedTranslation(event.target.value)}
                  className="w-full rounded-xl bg-neutral-800 p-3 outline-none"
                >
                  {translations.map((translation) => (
                    <option key={translation.id} value={translation.id}>
                      {translation.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-2 block text-sm text-neutral-400">
                  Book
                </label>
                <select
                  value={selectedBook}
                  onChange={(event) => {
                    setSelectedBook(event.target.value);
                    setSelectedChapter(1);
                  }}
                  className="w-full rounded-xl bg-neutral-800 p-3 outline-none"
                >
                  {bibleBooks.map((book) => (
                    <option key={book.name}>{book.name}</option>
                  ))}
                </select>
              </div>

              <div>
                <label className="mb-2 block text-sm text-neutral-400">
                  Chapter
                </label>
                <select
                  value={selectedChapter}
                  onChange={(event) =>
                    setSelectedChapter(Number(event.target.value))
                  }
                  className="w-full rounded-xl bg-neutral-800 p-3 outline-none"
                >
                  {Array.from({ length: currentBook?.chapters || 1 }).map(
                    (_, index) => (
                      <option key={index + 1}>{index + 1}</option>
                    )
                  )}
                </select>
              </div>
            </div>

            <div className="rounded-2xl bg-neutral-900 p-4 sm:p-4 sm:p-6">
              <div className="mb-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                <div>
                  <h3 className="text-lg font-bold sm:text-xl">
                    {selectedBook} {selectedChapter}
                    {getBookWriter(selectedBook) && (
                      <span className="ml-2 text-sm font-normal text-neutral-400">
                        {getBookWriter(selectedBook)}
                      </span>
                    )}
                  </h3>

                  <p className="text-sm text-neutral-400">
                    {biblePassage?.translation_name ||
                      selectedTranslation.toUpperCase()}
                  </p>
                </div>

                <button
                  onClick={loadBibleChapter}
                  className="rounded-xl bg-neutral-800 px-3 py-2 text-sm sm:px-4 sm:text-base font-semibold"
                >
                  Reload
                </button>
              </div>

              {isLoadingBible && (
                <div className="rounded-xl bg-neutral-800 p-3 sm:p-4 text-neutral-400">
                  Loading Bible chapter...
                </div>
              )}

              {bibleError && (
                <div className="rounded-xl bg-red-500/20 p-4 text-red-200">
                  {bibleError}
                </div>
              )}

              {!isLoadingBible && !bibleError && biblePassage?.verses && (
                <div className="rounded-xl bg-neutral-950/40 p-4 text-base leading-8 sm:text-lg sm:leading-9 text-neutral-100">
                  {biblePassage.verses.map((verse) => (
                    <button
                      key={`${verse.chapter}-${verse.verse}`}
                      type="button"
                      onClick={() => openBibleVerseActions(verse)}
                      className={`inline rounded-md px-1 text-left hover:bg-neutral-800 ${
                        isRedLetterBook(selectedBook) ? "text-red-400" : "text-neutral-100"
                      }`}
                      title="Add this verse to a note"
                    >
                      <sup className="mr-1 text-xs font-bold text-yellow-400">
                        {verse.verse}
                      </sup>
                      {verse.text?.trim()} {" "}
                    </button>
                  ))}
                </div>
              )}

              {!isLoadingBible && !bibleError && !biblePassage?.verses && (
                <p className="text-neutral-400">No chapter loaded yet.</p>
              )}
            </div>
          </section>
        )}

        {activeDockTab === "devotionals" && (
          <section>
            <div className="mb-4 sm:mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="text-lg font-bold sm:text-xl sm:text-2xl">Devotionals</h2>
                <p className="text-neutral-400">
                  Daily devotionals connected to sermon notes and series.
                </p>
              </div>

              <button
                onClick={() => openAddDevotionalForm()}
                className="rounded-xl bg-green-500 px-3 py-2 text-sm sm:px-4 sm:text-base font-semibold text-black"
              >
                + New Devotional
              </button>
            </div>

            <div className="mb-4 sm:mb-6 grid gap-3 sm:grid-cols-3">
              <div className="rounded-2xl bg-neutral-900 p-4">
                <p className="text-sm text-neutral-400">Current Streak</p>
                <p className="text-lg font-bold sm:text-xl sm:text-2xl">{currentDevotionalStreak} Day{currentDevotionalStreak === 1 ? "" : "s"}</p>
              </div>

              <div className="rounded-2xl bg-neutral-900 p-4">
                <p className="text-sm text-neutral-400">Active</p>
                <p className="text-lg font-bold sm:text-xl sm:text-2xl">{activeDevotionals.length}</p>
              </div>

              <div className="rounded-2xl bg-neutral-900 p-4">
                <p className="text-sm text-neutral-400">Archived</p>
                <p className="text-lg font-bold sm:text-xl sm:text-2xl">{archivedDevotionals.length}</p>
              </div>
            </div>

            {todaysDevotional && (
              <button
                onClick={() => setSelectedDevotional(todaysDevotional)}
                className="mb-4 sm:mb-6 w-full rounded-2xl bg-yellow-500 p-4 sm:p-5 text-left text-black"
              >
                <p className="text-sm font-semibold opacity-80">Today&apos;s Devotional</p>
                <h3 className="text-lg font-bold sm:text-xl sm:text-2xl">{todaysDevotional.title}</h3>
                {todaysDevotional.seriesName && (
                  <p className="mt-1 text-sm font-semibold opacity-80">
                    Series: {todaysDevotional.seriesName}
                  </p>
                )}
                <p className="mt-2 font-semibold">{todaysDevotional.scripture}</p>
                <p className="mt-3 line-clamp-3">{todaysDevotional.body}</p>
              </button>
            )}

            <div className="mb-4 sm:mb-6 rounded-2xl bg-neutral-900 p-4 sm:p-4 sm:p-5">
              <h3 className="mb-3 text-lg font-bold">Create from Sermon</h3>
              <div className="grid gap-3 md:grid-cols-2">
                {sortedNotes.slice(0, 6).map((note) => (
                  <div
                    key={note.id}
                    className="rounded-xl bg-neutral-800 p-3 sm:p-4"
                  >
                    <button
                      onClick={() => openAddDevotionalForm(note)}
                      className="w-full text-left"
                    >
                      <p className="text-xs text-neutral-400">
                        {new Date(note.createdAt).toLocaleDateString("en-ZA")}
                      </p>
                      <p className="font-semibold">{note.sermonTitle}</p>
                      {note.seriesName && (
                        <p className="text-sm text-neutral-400">
                          Series: {note.seriesName}
                        </p>
                      )}
                      <p className="text-sm text-neutral-400">
                        {note.keyScriptures || "No scripture added"}
                      </p>
                    </button>

                    <button
                      onClick={() => generateDevotionalsFromSermon(note)}
                      className="mt-3 rounded-xl bg-neutral-700 px-3 py-2 text-sm font-semibold hover:bg-neutral-600"
                    >
                      Generate 7 Days
                    </button>
                  </div>
                ))}
              </div>
            </div>

            <div className="mb-4 sm:mb-6">
              <h3 className="mb-3 text-lg font-bold sm:text-xl">Active Devotionals</h3>

              <div className="grid gap-3 md:grid-cols-2">
                {activeDevotionals.length === 0 && (
                  <div className="rounded-2xl bg-neutral-900 p-4 sm:p-4 sm:p-6 text-neutral-400">
                    No active devotionals. Create one manually or from a sermon note.
                  </div>
                )}

                {activeDevotionals.map((devotional) => (
                  <button
                    key={devotional.id}
                    onClick={() => setSelectedDevotional(devotional)}
                    className="rounded-2xl bg-neutral-900 p-4 sm:p-4 sm:p-5 text-left hover:bg-neutral-800"
                  >
                    <p className="text-sm text-neutral-400">
                      {new Date(devotional.devotionalDate).toLocaleDateString("en-ZA")}
                    </p>
                    <h3 className="text-lg font-bold sm:text-xl">{devotional.title}</h3>
                    {devotional.seriesName && (
                      <p className="text-sm text-neutral-400">
                        Series: {devotional.seriesName}
                      </p>
                    )}
                    <p className="mb-3 text-neutral-400">
                      {devotional.scripture || "No scripture added"}
                    </p>
                    <p className="line-clamp-3 text-sm text-neutral-300">
                      {devotional.body || "No devotional body yet."}
                    </p>
                  </button>
                ))}
              </div>
            </div>

            <div>
              <h3 className="mb-3 text-lg font-bold sm:text-xl">Archived Devotionals</h3>

              <div className="grid gap-3 md:grid-cols-2">
                {archivedDevotionals.length === 0 && (
                  <div className="rounded-2xl bg-neutral-900 p-4 sm:p-4 sm:p-6 text-neutral-400">
                    No archived devotionals yet.
                  </div>
                )}

                {archivedDevotionals.map((devotional) => (
                  <button
                    key={devotional.id}
                    onClick={() => setSelectedDevotional(devotional)}
                    className="rounded-2xl bg-neutral-900 p-4 sm:p-4 sm:p-5 text-left opacity-80 hover:bg-neutral-800"
                  >
                    <p className="text-sm text-neutral-400">
                      {new Date(devotional.devotionalDate).toLocaleDateString("en-ZA")}
                      {devotional.completedAt ? " • Completed" : " • Archived"}
                    </p>
                    <h3 className="text-lg font-bold sm:text-xl">{devotional.title}</h3>
                    {devotional.seriesName && (
                      <p className="text-sm text-neutral-400">
                        Series: {devotional.seriesName}
                      </p>
                    )}
                    <p className="mb-3 text-neutral-400">
                      {devotional.scripture || "No scripture added"}
                    </p>
                    <p className="line-clamp-3 text-sm text-neutral-300">
                      {devotional.body || "No devotional body yet."}
                    </p>
                  </button>
                ))}
              </div>
            </div>
          </section>
        )}

        {activeDockTab === "record" && (
          <section>
            <h2 className="mb-2 text-lg font-bold sm:text-xl sm:text-2xl">Record</h2>
            <p className="mb-4 sm:mb-6 text-neutral-400">
              Upload sermon recordings or transcribe live while someone is speaking.
            </p>

            <div className="mb-4 rounded-2xl bg-neutral-900 p-4 sm:p-4 sm:p-6">
              <h3 className="mb-3 text-lg font-bold">Upload Recording</h3>
              <input
                type="file"
                accept="audio/*,video/*"
                onChange={async (event) => {
                  const file = event.target.files?.[0];
                  if (file) await uploadRecordingToNewNote(file);
                }}
                className="mb-3 w-full rounded-xl bg-neutral-800 p-3"
              />
              <p className="text-sm text-neutral-400">
                This uploads the recording to Supabase Storage and opens a new sermon note with the recording attached. Uploaded recordings do not auto-transcribe yet.
              </p>
            </div>

            <div className="rounded-2xl bg-neutral-900 p-4 sm:p-4 sm:p-6">
              <h3 className="mb-3 text-lg font-bold">Live Transcription</h3>

              <div className="mb-4 flex flex-wrap gap-2">
                {!isListening ? (
                  <button
                    onClick={startLiveTranscription}
                    className="rounded-xl bg-red-500 px-3 py-3 text-sm sm:px-4 sm:text-base font-semibold"
                  >
                    🎙 Start Live Transcription
                  </button>
                ) : (
                  <button
                    onClick={stopLiveTranscription}
                    className="rounded-xl bg-white px-3 py-3 text-sm sm:px-4 sm:text-base font-semibold text-black"
                  >
                    Stop
                  </button>
                )}

                <button
                  onClick={addTranscriptToNewNote}
                  disabled={!recordingText}
                  className="rounded-xl bg-green-500 px-3 py-3 text-sm sm:px-4 sm:text-base font-semibold text-black disabled:opacity-40"
                >
                  Save as Note
                </button>

                <button
                  onClick={clearLiveTranscript}
                  disabled={!recordingText}
                  className="rounded-xl bg-neutral-700 px-3 py-3 text-sm sm:px-4 sm:text-base font-semibold disabled:opacity-40"
                >
                  Clear
                </button>
              </div>

              <div className="min-h-40 sm:min-h-52 rounded-xl bg-neutral-800 p-3 sm:p-4">
                <div className="mb-2 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                  <h4 className="font-semibold">Live Transcript</h4>
                  {isListening && (
                    <span className="rounded-full bg-red-500 px-2 py-1 text-xs font-semibold">
                      Listening
                    </span>
                  )}
                </div>

                <p className="whitespace-pre-wrap text-neutral-300">
                  {recordingText || "Start live transcription and begin speaking..."}
                </p>
              </div>
            </div>
          </section>
        )}

        {selectedNote && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-3 sm:p-4">
            <div className="max-h-[90vh] w-full max-w-4xl overflow-y-auto rounded-2xl bg-neutral-900 p-4 sm:p-4 sm:p-6">
              <p className="text-sm text-neutral-400">
                {new Date(selectedNote.createdAt).toLocaleDateString("en-ZA")}
              </p>

              <h2 className="mb-2 text-lg font-bold sm:text-xl sm:text-2xl">
                {selectedNote.sermonTitle}
              </h2>

              <p className="mb-2 text-neutral-400">
                Preacher: {selectedNote.preacher || "Not added"}
              </p>

              {selectedNote.seriesName && (
                <p className="mb-4 rounded-xl bg-neutral-800 px-3 py-2 text-sm text-neutral-300">
                  Series: {selectedNote.seriesName}
                </p>
              )}

              {selectedNote.recordingUrl && (
                <div className="mb-4 rounded-2xl bg-neutral-800 p-4">
                  <h3 className="mb-2 font-semibold">Recording</h3>
                  {selectedNote.recordingName && (
                    <p className="mb-3 text-sm text-neutral-300">
                      {selectedNote.recordingName}
                    </p>
                  )}
                  <audio controls className="w-full">
                    <source src={selectedNote.recordingUrl} />
                  </audio>
                </div>
              )}

              {(selectedNote.pdfName || selectedNote.pdfLink) && (
                <div className="mb-4 rounded-2xl bg-neutral-800 p-4">
                  <h3 className="mb-2 font-semibold">PDF Notes</h3>

                  {selectedNote.pdfName && (
                    <p className="mb-3 text-neutral-300">{selectedNote.pdfName}</p>
                  )}

                  {selectedNote.pdfLink && (
                    <a
                      href={selectedNote.pdfLink}
                      target="_blank"
                      rel="noreferrer"
                      className="mb-3 inline-block rounded-xl bg-red-500 px-3 py-2 text-sm sm:px-4 sm:text-base font-semibold text-white"
                    >
                      Open PDF Link
                    </a>
                  )}

                  <label className="mb-2 block text-sm text-neutral-400">
                    Preview a local PDF for this note
                  </label>
                  <input
                    type="file"
                    accept="application/pdf"
                    onChange={(event) => {
                      const file = event.target.files?.[0];
                      if (file) openPdfPreviewForSelectedNote(file);
                    }}
                    className="mb-4 w-full rounded-xl bg-neutral-700 p-3"
                  />

                  {selectedPdfPreviewUrl && (
                    <iframe
                      src={selectedPdfPreviewUrl}
                      className="h-[60vh] sm:h-[70vh] w-full rounded-xl bg-white"
                    />
                  )}
                </div>
              )}

              {selectedNote.keyScriptures && (
                <div className="mb-4">
                  <h3 className="mb-2 font-semibold">Key Scriptures</h3>
                  <div className="rounded-xl bg-neutral-800 p-3">
                    <HighlightedText
                      text={selectedNote.keyScriptures}
                      notes={notes}
                      onReadScripture={readScripture}
                      onViewSermons={viewPreviousSermons}
                      onAddNote={addScriptureNote}
                    />
                  </div>
                </div>
              )}

              {selectedNote.body && (
                <div className="mb-4">
                  <h3 className="mb-2 font-semibold">Notes</h3>
                  <div className="rounded-xl bg-neutral-800 p-3">
                    <HighlightedText
                      text={selectedNote.body}
                      notes={notes}
                      onReadScripture={readScripture}
                      onViewSermons={viewPreviousSermons}
                      onAddNote={addScriptureNote}
                    />
                  </div>
                </div>
              )}

              {selectedNote.transcript && (
                <div className="mb-4">
                  <h3 className="mb-2 font-semibold">Transcript</h3>
                  <div className="rounded-xl bg-neutral-800 p-3">
                    <HighlightedText
                      text={selectedNote.transcript}
                      notes={notes}
                      onReadScripture={readScripture}
                      onViewSermons={viewPreviousSermons}
                      onAddNote={addScriptureNote}
                    />
                  </div>
                </div>
              )}

              <div className="grid gap-2 sm:grid-cols-3">
                <button
                  onClick={() => openEditNoteForm(selectedNote)}
                  className="rounded-xl bg-blue-500 px-3 py-3 text-sm sm:px-4 sm:text-base font-semibold"
                >
                  Edit
                </button>

                <button
                  onClick={() => deleteNote(selectedNote.id)}
                  className="rounded-xl bg-red-500 px-3 py-3 text-sm sm:px-4 sm:text-base font-semibold"
                >
                  Delete
                </button>

                <button
                  onClick={() => {
                    setSelectedNote(null);
                    setSelectedPdfPreviewUrl("");
                  }}
                  className="rounded-xl bg-white px-3 py-3 text-sm sm:px-4 sm:text-base font-semibold text-black"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        )}

        {isNoteFormOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-3 sm:p-4">
            <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-neutral-900 p-4 sm:p-4 sm:p-6">
              <input
                value={noteForm.sermonTitle}
                onChange={(event) =>
                  setNoteForm({ ...noteForm, sermonTitle: event.target.value })
                }
                placeholder="Sermon Title"
                className="mb-4 w-full rounded-xl bg-transparent p-1 text-lg font-bold sm:text-xl sm:text-2xl outline-none placeholder:text-neutral-500"
              />

              <label className="mb-2 block text-sm text-neutral-400">
                Preacher
              </label>
              <input
                value={noteForm.preacher}
                onChange={(event) =>
                  setNoteForm({ ...noteForm, preacher: event.target.value })
                }
                placeholder="Pastor name"
                className="mb-4 w-full rounded-xl bg-neutral-800 p-3 outline-none"
              />

              <label className="mb-2 block text-sm text-neutral-400">
                Series
              </label>
              <input
                value={noteForm.seriesName}
                onChange={(event) =>
                  setNoteForm({ ...noteForm, seriesName: event.target.value })
                }
                placeholder="Current sermon series"
                className="mb-4 w-full rounded-xl bg-neutral-800 p-3 outline-none"
              />

              <label className="mb-2 block text-sm text-neutral-400">
                Key Scriptures
              </label>
              <textarea
                value={noteForm.keyScriptures}
                onChange={(event) =>
                  setNoteForm({ ...noteForm, keyScriptures: event.target.value })
                }
                placeholder={"Matthew 6:33\nPsalm 23"}
                className="mb-3 min-h-24 w-full rounded-xl bg-neutral-800 p-3 outline-none"
              />

              <label className="mb-2 block text-sm text-neutral-400">
                Notes
              </label>
              <textarea
                value={noteForm.body}
                onChange={(event) =>
                  setNoteForm({ ...noteForm, body: event.target.value })
                }
                placeholder="Start typing your sermon notes..."
                className="mb-3 min-h-48 sm:min-h-64 w-full rounded-xl bg-neutral-800 p-3 outline-none"
              />

              <ScriptureActionPanel
                references={liveNoteReferences}
                notes={notes}
                onReadScripture={readScripture}
                onViewSermons={viewPreviousSermons}
                onAddNote={addScriptureNote}
              />

              <label className="mb-2 block text-sm text-neutral-400">
                Upload PDF Preview
              </label>
              <input
                type="file"
                accept="application/pdf"
                onChange={(event) => {
                  const file = event.target.files?.[0];
                  if (file) handlePdfUpload(file);
                }}
                className="mb-4 w-full rounded-xl bg-neutral-800 p-3"
              />

              {noteForm.pdfName && (
                <p className="mb-4 rounded-xl bg-neutral-800 p-3 text-sm text-neutral-300">
                  Selected PDF: {noteForm.pdfName}
                </p>
              )}

              {pdfPreviewUrl && (
                <iframe
                  src={pdfPreviewUrl}
                  className="mb-4 h-72 sm:h-96 w-full rounded-xl bg-white"
                />
              )}

              <label className="mb-2 block text-sm text-neutral-400">
                Upload Sermon Recording
              </label>
              <input
                type="file"
                accept="audio/*,video/*"
                onChange={async (event) => {
                  const file = event.target.files?.[0];
                  if (!file) return;

                  const url = await uploadRecordingFile(file);
                  if (url) {
                    setNoteForm((current) => ({
                      ...current,
                      recordingName: file.name,
                      recordingUrl: url,
                    }));
                  }
                }}
                className="mb-3 w-full rounded-xl bg-neutral-800 p-3"
              />

              {noteForm.recordingName && (
                <div className="mb-4 rounded-xl bg-neutral-800 p-3">
                  <p className="mb-2 text-sm text-neutral-300">
                    Recording: {noteForm.recordingName}
                  </p>
                  {noteForm.recordingUrl && (
                    <audio controls className="w-full">
                      <source src={noteForm.recordingUrl} />
                    </audio>
                  )}
                </div>
              )}

              <label className="mb-2 block text-sm text-neutral-400">
                Transcript
              </label>
              <textarea
                value={noteForm.transcript}
                onChange={(event) =>
                  setNoteForm({ ...noteForm, transcript: event.target.value })
                }
                placeholder="Recorded transcript..."
                className="mb-4 min-h-32 w-full rounded-xl bg-neutral-800 p-3 outline-none"
              />

              <div className="grid gap-2 sm:grid-cols-2">
                <button
                  onClick={saveNote}
                  disabled={isUploadingRecording}
                  className="rounded-xl bg-green-500 px-3 py-3 text-sm sm:px-4 sm:text-base font-semibold text-black disabled:opacity-50"
                >
                  {isUploadingRecording ? "Uploading..." : "Save Note"}
                </button>

                <button
                  onClick={() => {
                    setIsNoteFormOpen(false);
                    setEditingNote(null);
                    setNoteForm(emptyNoteForm);
                    setPdfPreviewUrl("");
                  }}
                  className="rounded-xl bg-neutral-700 px-3 py-3 text-sm sm:px-4 sm:text-base font-semibold"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        )}

        {selectedBibleVerse && (
          <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/70 p-3 sm:p-4">
            <div className="max-h-[80vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-neutral-900 p-4 sm:p-4 sm:p-5">
              <h2 className="mb-2 text-lg font-bold sm:text-xl">
                {selectedBibleVerse.reference}
              </h2>

              <p className="mb-4 rounded-xl bg-neutral-800 p-3 leading-7 text-neutral-100">
                {selectedBibleVerse.text}
              </p>

              <div className="mb-4 grid gap-2 sm:grid-cols-2">
                <button
                  onClick={() => readScripture(selectedBibleVerse.reference)}
                  className="rounded-xl bg-yellow-500 px-3 py-2 text-sm font-semibold text-black"
                >
                  📖 Read Scripture
                </button>

                <button
                  onClick={() =>
                    addBibleVerseToNewNote(
                      selectedBibleVerse.reference,
                      selectedBibleVerse.text
                    )
                  }
                  className="rounded-xl bg-green-500 px-3 py-2 text-sm font-semibold text-black"
                >
                  ✍ Create New Note
                </button>
              </div>

              <div className="rounded-xl bg-neutral-800 p-3">
                <h3 className="mb-3 text-sm font-semibold text-neutral-300">
                  Add to existing sermon/note
                </h3>

                <div className="max-h-64 space-y-2 overflow-y-auto">
                  {sortedNotes.length === 0 && (
                    <p className="text-sm text-neutral-400">
                      No existing notes yet.
                    </p>
                  )}

                  {sortedNotes.map((note) => (
                    <button
                      key={note.id}
                      onClick={() =>
                        addBibleVerseToExistingNote(
                          note,
                          selectedBibleVerse.reference,
                          selectedBibleVerse.text
                        )
                      }
                      className="w-full rounded-xl bg-neutral-900 p-3 text-left hover:bg-neutral-700"
                    >
                      <p className="font-semibold">{note.sermonTitle}</p>
                      <p className="text-xs text-neutral-400">
                        {note.preacher || "No preacher"} • {new Date(note.createdAt).toLocaleDateString("en-ZA")}
                      </p>
                    </button>
                  ))}
                </div>
              </div>

              <button
                onClick={() => setSelectedBibleVerse(null)}
                className="mt-4 w-full rounded-xl bg-white px-3 py-2 text-sm font-semibold text-black"
              >
                Close
              </button>
            </div>
          </div>
        )}

        {scriptureModalReference && (
          <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/70 p-3 sm:p-4">
            <div className="max-h-[80vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-neutral-900 p-4 sm:p-4 sm:p-5">
              <h2 className="mb-3 text-lg font-bold sm:text-xl">
                📖 {scriptureModalReference}
              </h2>

              {isScriptureModalLoading && (
                <p className="rounded-xl bg-neutral-800 p-3 text-neutral-400">
                  Loading scripture...
                </p>
              )}

              {scriptureModalPassage?.error && (
                <p className="rounded-xl bg-red-500/20 p-3 text-red-200">
                  {scriptureModalPassage.error}
                </p>
              )}

              {scriptureModalPassage?.verses && (
                <div className="space-y-3">
                  {scriptureModalPassage.verses.map((verse) => (
                    <p
                      key={`${verse.chapter}-${verse.verse}`}
                      className="leading-7 text-neutral-100"
                    >
                      <span className="mr-2 rounded bg-neutral-800 px-2 py-1 text-xs font-bold text-yellow-400">
                        {verse.verse}
                      </span>
                      {verse.text}
                    </p>
                  ))}
                </div>
              )}

              <div className="mt-4 grid gap-2 sm:grid-cols-3">
                <button
                  onClick={() => viewPreviousSermons(scriptureModalReference)}
                  className="rounded-xl bg-blue-500 px-3 py-2 text-sm font-semibold"
                >
                  🗂 Sermons
                </button>

                <button
                  onClick={() => addScriptureNote(scriptureModalReference)}
                  className="rounded-xl bg-green-500 px-3 py-2 text-sm font-semibold text-black"
                >
                  ✍ Add Note
                </button>

                <button
                  onClick={() => setScriptureModalReference("")}
                  className="rounded-xl bg-white px-3 py-2 text-sm font-semibold text-black"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        )}

        {previousSermonsReference && (
          <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/70 p-3 sm:p-4">
            <div className="max-h-[80vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-neutral-900 p-4 sm:p-4 sm:p-5">
              <h2 className="mb-2 text-lg font-bold sm:text-xl">
                🗂 Previous Sermons
              </h2>

              <p className="mb-4 text-sm text-neutral-400">
                {previousSermonsReference}
              </p>

              <div className="space-y-3">
                {previousSermons.length === 0 && (
                  <p className="rounded-xl bg-neutral-800 p-3 text-neutral-400">
                    No previous sermons linked to this scripture yet.
                  </p>
                )}

                {previousSermons.map((note) => (
                  <button
                    key={note.id}
                    onClick={() => {
                      setPreviousSermonsReference("");
                      setSelectedNote(note);
                    }}
                    className="w-full rounded-xl bg-neutral-800 p-3 sm:p-4 text-left hover:bg-neutral-700"
                  >
                    <p className="text-xs text-neutral-400">
                      {new Date(note.createdAt).toLocaleDateString("en-ZA")}
                    </p>
                    <p className="font-semibold">{note.sermonTitle}</p>
                    <p className="text-sm text-neutral-400">
                      {note.preacher || "No preacher added"}
                    </p>
                  </button>
                ))}
              </div>

              <div className="mt-4 grid gap-2 sm:grid-cols-2">
                <button
                  onClick={() => addScriptureNote(previousSermonsReference)}
                  className="rounded-xl bg-green-500 px-3 py-2 text-sm font-semibold text-black"
                >
                  ✍ Add Note
                </button>

                <button
                  onClick={() => setPreviousSermonsReference("")}
                  className="rounded-xl bg-white px-3 py-2 text-sm font-semibold text-black"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        )}

        {selectedDevotional && (
          <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/70 p-3 sm:p-4">
            <div className="max-h-[85vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-neutral-900 p-4 sm:p-4 sm:p-6">
              <p className="text-sm text-neutral-400">
                {new Date(selectedDevotional.devotionalDate).toLocaleDateString("en-ZA")}
              </p>
              <h2 className="mb-2 text-lg font-bold sm:text-xl sm:text-2xl">{selectedDevotional.title}</h2>
              {selectedDevotional.seriesName && (
                <p className="mb-3 rounded-xl bg-neutral-800 px-3 py-2 text-sm text-neutral-300">
                  Series: {selectedDevotional.seriesName}
                </p>
              )}
              {selectedDevotional.completedAt && (
                <p className="mb-3 rounded-xl bg-green-500/20 px-3 py-2 text-sm text-green-200">
                  Completed on {new Date(selectedDevotional.completedAt).toLocaleDateString("en-ZA")}
                </p>
              )}
              {selectedDevotional.scripture && (
                <p className="mb-4 rounded-xl bg-yellow-500 px-3 py-2 font-semibold text-black">
                  {selectedDevotional.scripture}
                </p>
              )}

              {selectedDevotional.body && (
                <div className="mb-4">
                  <h3 className="mb-2 font-semibold">Reading</h3>
                  <p className="whitespace-pre-wrap rounded-xl bg-neutral-800 p-3 sm:p-4 text-neutral-100">
                    {selectedDevotional.body}
                  </p>
                </div>
              )}

              {selectedDevotional.reflectionQuestion && (
                <div className="mb-4">
                  <h3 className="mb-2 font-semibold">Reflection Question</h3>
                  <p className="whitespace-pre-wrap rounded-xl bg-neutral-800 p-3 sm:p-4 text-neutral-100">
                    {selectedDevotional.reflectionQuestion}
                  </p>
                </div>
              )}

              {selectedDevotional.prayer && (
                <div className="mb-4">
                  <h3 className="mb-2 font-semibold">Prayer</h3>
                  <p className="whitespace-pre-wrap rounded-xl bg-neutral-800 p-3 sm:p-4 text-neutral-100">
                    {selectedDevotional.prayer}
                  </p>
                </div>
              )}

              <div className="grid gap-2 sm:grid-cols-4">
                {!selectedDevotional.completedAt && (
                  <button
                    onClick={() => markDevotionalComplete(selectedDevotional)}
                    className="rounded-xl bg-green-500 px-3 py-3 text-sm sm:px-4 sm:text-base font-semibold text-black"
                  >
                    Complete
                  </button>
                )}

                <button
                  onClick={() => openEditDevotionalForm(selectedDevotional)}
                  className="rounded-xl bg-blue-500 px-3 py-3 text-sm sm:px-4 sm:text-base font-semibold"
                >
                  Edit
                </button>
                <button
                  onClick={() => deleteDevotional(selectedDevotional.id)}
                  className="rounded-xl bg-red-500 px-3 py-3 text-sm sm:px-4 sm:text-base font-semibold"
                >
                  Delete
                </button>
                <button
                  onClick={() => setSelectedDevotional(null)}
                  className="rounded-xl bg-white px-3 py-3 text-sm sm:px-4 sm:text-base font-semibold text-black"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        )}

        {isDevotionalFormOpen && (
          <div className="fixed inset-0 z-[60] flex items-center justify-center bg-black/70 p-3 sm:p-4">
            <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl bg-neutral-900 p-4 sm:p-4 sm:p-6">
              <h2 className="mb-4 text-lg font-bold sm:text-xl sm:text-2xl">
                {editingDevotional ? "Edit Devotional" : "New Devotional"}
              </h2>

              <label className="mb-2 block text-sm text-neutral-400">Date</label>
              <input
                type="date"
                value={devotionalForm.devotionalDate}
                onChange={(event) =>
                  setDevotionalForm({ ...devotionalForm, devotionalDate: event.target.value })
                }
                className="mb-4 w-full rounded-xl bg-neutral-800 p-3 outline-none"
              />

              <label className="mb-2 block text-sm text-neutral-400">Title</label>
              <input
                value={devotionalForm.title}
                onChange={(event) =>
                  setDevotionalForm({ ...devotionalForm, title: event.target.value })
                }
                placeholder="Seek First the Kingdom"
                className="mb-4 w-full rounded-xl bg-neutral-800 p-3 outline-none"
              />

              <label className="mb-2 block text-sm text-neutral-400">Series</label>
              <input
                value={devotionalForm.seriesName}
                onChange={(event) =>
                  setDevotionalForm({ ...devotionalForm, seriesName: event.target.value })
                }
                placeholder="Current sermon series"
                className="mb-4 w-full rounded-xl bg-neutral-800 p-3 outline-none"
              />

              <label className="mb-2 block text-sm text-neutral-400">Scripture</label>
              <input
                value={devotionalForm.scripture}
                onChange={(event) =>
                  setDevotionalForm({ ...devotionalForm, scripture: event.target.value })
                }
                placeholder="Matthew 6:33"
                className="mb-4 w-full rounded-xl bg-neutral-800 p-3 outline-none"
              />

              <label className="mb-2 block text-sm text-neutral-400">Body</label>
              <textarea
                value={devotionalForm.body}
                onChange={(event) =>
                  setDevotionalForm({ ...devotionalForm, body: event.target.value })
                }
                placeholder="Write the devotional reading..."
                className="mb-4 min-h-40 sm:min-h-52 w-full rounded-xl bg-neutral-800 p-3 outline-none"
              />

              <label className="mb-2 block text-sm text-neutral-400">
                Reflection Question
              </label>
              <textarea
                value={devotionalForm.reflectionQuestion}
                onChange={(event) =>
                  setDevotionalForm({
                    ...devotionalForm,
                    reflectionQuestion: event.target.value,
                  })
                }
                placeholder="What is God asking me to surrender today?"
                className="mb-4 min-h-24 w-full rounded-xl bg-neutral-800 p-3 outline-none"
              />

              <label className="mb-2 block text-sm text-neutral-400">Prayer</label>
              <textarea
                value={devotionalForm.prayer}
                onChange={(event) =>
                  setDevotionalForm({ ...devotionalForm, prayer: event.target.value })
                }
                placeholder="Lord, help me..."
                className="mb-4 min-h-24 w-full rounded-xl bg-neutral-800 p-3 outline-none"
              />

              <div className="grid gap-2 sm:grid-cols-2">
                <button
                  onClick={saveDevotional}
                  className="rounded-xl bg-green-500 px-3 py-3 text-sm sm:px-4 sm:text-base font-semibold text-black"
                >
                  Save Devotional
                </button>
                <button
                  onClick={() => {
                    setIsDevotionalFormOpen(false);
                    setEditingDevotional(null);
                    setDevotionalForm(emptyDevotionalForm);
                  }}
                  className="rounded-xl bg-neutral-700 px-3 py-3 text-sm sm:px-4 sm:text-base font-semibold"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        )}

        <div className="fixed bottom-4 left-1/2 z-40 flex w-[92%] max-w-2xl -translate-x-1/2 justify-around rounded-2xl bg-neutral-900 p-3 shadow-xl ring-1 ring-neutral-800">
          <button
            onClick={() => setActiveDockTab("bible")}
            className={`rounded-xl px-3 py-2 text-sm sm:px-4 sm:text-base ${
              activeDockTab === "bible" ? "bg-white text-black" : ""
            }`}
          >
            Bible
          </button>

          <button
            onClick={() => setActiveDockTab("archive")}
            className={`rounded-xl px-3 py-2 text-sm sm:px-4 sm:text-base ${
              activeDockTab === "archive" ? "bg-white text-black" : ""
            }`}
          >
            Archive
          </button>

          <button
            onClick={() => setActiveDockTab("devotionals")}
            className={`rounded-xl px-3 py-2 text-sm sm:px-4 sm:text-base ${
              activeDockTab === "devotionals" ? "bg-white text-black" : ""
            }`}
          >
            Devotions
          </button>

          <button
            onClick={() => setActiveDockTab("notes")}
            className={`rounded-xl px-3 py-2 text-sm sm:px-4 sm:text-base ${
              activeDockTab === "notes" ? "bg-white text-black" : ""
            }`}
          >
            Notes
          </button>

          <button
            onClick={() => setActiveDockTab("record")}
            className={`rounded-xl px-3 py-2 text-sm sm:px-4 sm:text-base ${
              activeDockTab === "record" ? "bg-white text-black" : ""
            }`}
          >
            Record
          </button>
        </div>
      </div>
    </main>
  );
}
