"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabaseClient";

type Category =
  | "Work"
  | "Church"
  | "Rehearsal"
  | "Song Practice"
  | "Bible"
  | "Travel"
  | "Personal"
  | "Rest"
  | "Me Time"
  | "Prayer"
  | "Devotional";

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
};

type SongDatabaseItem = {
  id: string;
  name: string;
  defaultKey: string;
  spotifyLink: string;
  youtubeLink: string;
  notes: string;
  chordChartUrl: string;
  guideTrackUrl: string;
  backingTrackUrl: string;
};

const emptySongForm = {
  name: "",
  defaultKey: "",
  spotifyLink: "",
  youtubeLink: "",
  notes: "",
  chordChartUrl: "",
  guideTrackUrl: "",
  backingTrackUrl: "",
};

function cleanTime(time: string) {
  return time.slice(0, 5);
}

function isChurchEvent(event: EventItem) {
  return (
    event.category === "Church" ||
    event.category === "Rehearsal" ||
    event.category === "Song Practice"
  );
}

function getYouTubeEmbedUrl(url: string) {
  if (!url) return "";

  const watchMatch = url.match(/[?&]v=([^&]+)/);
  const shortMatch = url.match(/youtu\.be\/([^?&]+)/);
  const videoId = watchMatch?.[1] || shortMatch?.[1];

  return videoId ? `https://www.youtube.com/embed/${videoId}` : "";
}

function getSpotifyEmbedUrl(url: string) {
  if (!url) return "";

  const cleanUrl = url.split("?")[0];

  if (cleanUrl.includes("/track/")) {
    const id = cleanUrl.split("/track/")[1];
    return `https://open.spotify.com/embed/track/${id}`;
  }

  if (cleanUrl.includes("/playlist/")) {
    const id = cleanUrl.split("/playlist/")[1];
    return `https://open.spotify.com/embed/playlist/${id}`;
  }

  if (cleanUrl.includes("/album/")) {
    const id = cleanUrl.split("/album/")[1];
    return `https://open.spotify.com/embed/album/${id}`;
  }

  return "";
}

function isImageUrl(url: string) {
  return /\.(png|jpg|jpeg|webp|gif)$/i.test(url.split("?")[0]);
}

function isAudioUrl(url: string) {
  return /\.(mp3|wav|m4a|aac|ogg)$/i.test(url.split("?")[0]);
}

export default function ChurchPage() {
  const supabase = createClient();

  const [activeTab, setActiveTab] = useState<"events" | "songs">("events");
  const [events, setEvents] = useState<EventItem[]>([]);
  const [songs, setSongs] = useState<SongDatabaseItem[]>([]);
  const [isLoadingData, setIsLoadingData] = useState(true);
  const [isUploading, setIsUploading] = useState(false);

  const [isSongFormOpen, setIsSongFormOpen] = useState(false);
  const [editingSong, setEditingSong] = useState<SongDatabaseItem | null>(null);
  const [songForm, setSongForm] = useState(emptySongForm);
  const [selectedSong, setSelectedSong] = useState<SongDatabaseItem | null>(
    null
  );

  useEffect(() => {
    loadData();
  }, []);

  async function getUserId() {
    const {
      data: { user },
    } = await supabase.auth.getUser();

    return user?.id;
  }

  async function loadData() {
    setIsLoadingData(true);

    const userId = await getUserId();

    if (!userId) {
      setIsLoadingData(false);
      return;
    }

    const [eventsResponse, songsResponse] = await Promise.all([
      supabase
        .from("events")
        .select("*")
        .eq("user_id", userId)
        .in("category", ["Church", "Rehearsal", "Song Practice"])
        .order("date", { ascending: true })
        .order("start_time", { ascending: true }),

      supabase
        .from("songs")
        .select("*")
        .eq("user_id", userId)
        .order("name", { ascending: true }),
    ]);

    if (eventsResponse.error) alert(eventsResponse.error.message);
    if (songsResponse.error) alert(songsResponse.error.message);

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
      })
    );

    const mappedSongs: SongDatabaseItem[] = (songsResponse.data || []).map(
      (song) => ({
        id: song.id,
        name: song.name,
        defaultKey: song.default_key || "",
        spotifyLink: song.spotify_link || "",
        youtubeLink: song.youtube_link || "",
        notes: song.notes || "",
        chordChartUrl: song.chord_chart_url || "",
        guideTrackUrl: song.guide_track_url || "",
        backingTrackUrl: song.backing_track_url || "",
      })
    );

    setEvents(mappedEvents.filter(isChurchEvent));
    setSongs(mappedSongs);
    setIsLoadingData(false);
  }

  async function uploadSongFile(
    file: File,
    folder: "chord-charts" | "guide-tracks" | "backing-tracks"
  ) {
    const userId = await getUserId();

    if (!userId) return "";

    setIsUploading(true);

    const safeFileName = file.name
      .replace(/\s+/g, "-")
      .replace(/[^a-zA-Z0-9.\-_]/g, "")
      .toLowerCase();

    const filePath = `${userId}/${folder}/${Date.now()}-${safeFileName}`;

    const { error } = await supabase.storage
      .from("song-files")
      .upload(filePath, file, {
        cacheControl: "3600",
        upsert: false,
      });

    if (error) {
      alert(error.message);
      setIsUploading(false);
      return "";
    }

    const { data } = await supabase.storage
      .from("song-files")
      .createSignedUrl(filePath, 60 * 60 * 24 * 365);

    setIsUploading(false);

    return data?.signedUrl || "";
  }

  function openAddSongForm() {
    setEditingSong(null);
    setSongForm(emptySongForm);
    setIsSongFormOpen(true);
  }

  function openEditSongForm(song: SongDatabaseItem) {
    setEditingSong(song);
    setSongForm({
      name: song.name,
      defaultKey: song.defaultKey,
      spotifyLink: song.spotifyLink,
      youtubeLink: song.youtubeLink,
      notes: song.notes,
      chordChartUrl: song.chordChartUrl,
      guideTrackUrl: song.guideTrackUrl,
      backingTrackUrl: song.backingTrackUrl,
    });
    setSelectedSong(null);
    setIsSongFormOpen(true);
  }

  async function saveSong() {
    if (!songForm.name.trim()) {
      alert("Please add a song name.");
      return;
    }

    const userId = await getUserId();

    if (!userId) return;

    const row = {
      user_id: userId,
      name: songForm.name,
      default_key: songForm.defaultKey,
      spotify_link: songForm.spotifyLink,
      youtube_link: songForm.youtubeLink,
      notes: songForm.notes,
      chord_chart_url: songForm.chordChartUrl,
      guide_track_url: songForm.guideTrackUrl,
      backing_track_url: songForm.backingTrackUrl,
    };

    if (editingSong) {
      const { error } = await supabase
        .from("songs")
        .update(row)
        .eq("id", editingSong.id)
        .eq("user_id", userId);

      if (error) {
        alert(error.message);
        return;
      }

      const updatedSong: SongDatabaseItem = {
        id: editingSong.id,
        name: songForm.name,
        defaultKey: songForm.defaultKey,
        spotifyLink: songForm.spotifyLink,
        youtubeLink: songForm.youtubeLink,
        notes: songForm.notes,
        chordChartUrl: songForm.chordChartUrl,
        guideTrackUrl: songForm.guideTrackUrl,
        backingTrackUrl: songForm.backingTrackUrl,
      };

      setSongs((current) =>
        current.map((song) => (song.id === editingSong.id ? updatedSong : song))
      );
    } else {
      const { data, error } = await supabase
        .from("songs")
        .insert(row)
        .select()
        .single();

      if (error) {
        alert(error.message);
        return;
      }

      const newSong: SongDatabaseItem = {
        id: data.id,
        name: data.name,
        defaultKey: data.default_key || "",
        spotifyLink: data.spotify_link || "",
        youtubeLink: data.youtube_link || "",
        notes: data.notes || "",
        chordChartUrl: data.chord_chart_url || "",
        guideTrackUrl: data.guide_track_url || "",
        backingTrackUrl: data.backing_track_url || "",
      };

      setSongs((current) =>
        [...current, newSong].sort((a, b) => a.name.localeCompare(b.name))
      );
    }

    setSongForm(emptySongForm);
    setEditingSong(null);
    setIsSongFormOpen(false);
  }

  async function deleteSong(id: string) {
    const shouldDelete = confirm("Delete this song?");
    if (!shouldDelete) return;

    const userId = await getUserId();

    if (!userId) return;

    const { error } = await supabase
      .from("songs")
      .delete()
      .eq("id", id)
      .eq("user_id", userId);

    if (error) {
      alert(error.message);
      return;
    }

    setSongs((current) => current.filter((song) => song.id !== id));
    setSelectedSong(null);
  }

  function renderSongPlayer(song: SongDatabaseItem) {
    const youtubeEmbed = getYouTubeEmbedUrl(song.youtubeLink);
    const spotifyEmbed = getSpotifyEmbedUrl(song.spotifyLink);

    return (
      <div className="space-y-3 sm:space-y-4">
        {song.guideTrackUrl && (
          <div>
            <h3 className="mb-2 font-semibold">Guide Track</h3>
            {isAudioUrl(song.guideTrackUrl) ? (
              <audio controls className="w-full">
                <source src={song.guideTrackUrl} />
              </audio>
            ) : (
              <a
                href={song.guideTrackUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-block rounded-xl bg-green-500 px-3 py-2 text-sm sm:px-4 sm:text-base font-semibold text-black"
              >
                Open Guide Track
              </a>
            )}
          </div>
        )}

        {song.backingTrackUrl && (
          <div>
            <h3 className="mb-2 font-semibold">Backing Track</h3>
            {isAudioUrl(song.backingTrackUrl) ? (
              <audio controls className="w-full">
                <source src={song.backingTrackUrl} />
              </audio>
            ) : (
              <a
                href={song.backingTrackUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-block rounded-xl bg-green-500 px-3 py-2 text-sm sm:px-4 sm:text-base font-semibold text-black"
              >
                Open Backing Track
              </a>
            )}
          </div>
        )}

        {youtubeEmbed && (
          <div>
            <h3 className="mb-2 font-semibold">YouTube</h3>
            <iframe
              src={youtubeEmbed}
              className="aspect-video w-full rounded-xl"
              allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
              allowFullScreen
            />
          </div>
        )}

        {spotifyEmbed && (
          <div>
            <h3 className="mb-2 font-semibold">Spotify</h3>
            <iframe
              src={spotifyEmbed}
              className="h-32 w-full rounded-xl sm:h-40"
              allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
              loading="lazy"
            />
          </div>
        )}

        {!youtubeEmbed &&
          !spotifyEmbed &&
          !song.guideTrackUrl &&
          !song.backingTrackUrl && (
            <p className="rounded-xl bg-neutral-800 p-3 text-neutral-400">
              No playable link or track added yet.
            </p>
          )}
      </div>
    );
  }

  function renderChordChart(song: SongDatabaseItem) {
    if (!song.chordChartUrl) {
      return (
        <div className="mb-4 flex h-64 items-center justify-center rounded-xl bg-neutral-800 text-neutral-500">
          No chord chart uploaded yet
        </div>
      );
    }

    if (isImageUrl(song.chordChartUrl)) {
      return (
        <img
          src={song.chordChartUrl}
          alt={`${song.name} chord chart`}
          className="mb-4 w-full rounded-xl object-contain"
        />
      );
    }

    return (
      <div className="mb-4 rounded-xl bg-neutral-800 p-3 sm:p-4">
        <p className="mb-3 font-semibold">Chord Chart</p>
        <a
          href={song.chordChartUrl}
          target="_blank"
          rel="noreferrer"
          className="inline-block rounded-xl bg-blue-500 px-3 py-2 text-sm sm:px-4 sm:text-base font-semibold"
        >
          Open Chord Chart
        </a>

        <iframe
          src={song.chordChartUrl}
          className="mt-4 h-[60vh] sm:h-[70vh] w-full rounded-xl bg-white"
        />
      </div>
    );
  }

  if (isLoadingData) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-neutral-950 text-white">
        <div className="rounded-2xl bg-neutral-900 p-4 sm:p-4 sm:p-6 text-center">
          <h1 className="text-lg font-bold sm:text-xl sm:text-2xl">Loading Church App...</h1>
          <p className="mt-2 text-neutral-400">Getting your cloud data</p>
        </div>
      </main>
    );
  }

  return (
    <main className="min-h-screen bg-neutral-950 px-3 py-4 text-white sm:p-4">
      <div className="mx-auto w-full max-w-6xl">
        <header className="mb-4 sm:mb-6">
          <h1 className="text-lg font-bold sm:text-xl sm:text-2xl sm:text-3xl">Church App</h1>
          <p className="text-neutral-400">
            Rehearsals, songs, chord charts and tracks
          </p>
        </header>

        <nav className="mb-4 flex flex-wrap gap-2 sm:mb-6">
          <Link href="/" className="rounded-xl bg-neutral-800 px-3 py-2 text-sm sm:px-4 sm:text-base">
            Life
          </Link>

          <Link
            href="/church"
            className="rounded-xl bg-white px-3 py-2 text-sm sm:px-4 sm:text-base text-black"
          >
            Church
          </Link>

          <Link href="/bible" className="rounded-xl bg-neutral-800 px-3 py-2 text-sm sm:px-4 sm:text-base">
            Bible
          </Link>
        </nav>

        <section className="mb-4 sm:mb-6 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex gap-2">
            <button
              onClick={() => setActiveTab("events")}
              className={`rounded-xl px-3 py-2 text-sm sm:px-4 sm:text-base ${
                activeTab === "events"
                  ? "bg-white text-black"
                  : "bg-neutral-800"
              }`}
            >
              Events
            </button>

            <button
              onClick={() => setActiveTab("songs")}
              className={`rounded-xl px-3 py-2 text-sm sm:px-4 sm:text-base ${
                activeTab === "songs"
                  ? "bg-white text-black"
                  : "bg-neutral-800"
              }`}
            >
              Songs
            </button>
          </div>

          {activeTab === "songs" && (
            <button
              onClick={openAddSongForm}
              className="rounded-xl bg-green-500 px-3 py-2 text-sm sm:px-4 sm:text-base font-semibold text-black"
            >
              + Add Song
            </button>
          )}
        </section>

        {activeTab === "events" && (
          <section className="space-y-3 sm:space-y-4">
            {events.length === 0 && (
              <div className="rounded-2xl bg-neutral-900 p-4 sm:p-4 sm:p-6 text-neutral-400">
                No church, rehearsal, or song practice events yet.
              </div>
            )}

            {events.map((event) => (
              <div key={event.id} className="rounded-2xl bg-neutral-900 p-4 sm:p-4 sm:p-5">
                <p className="text-sm text-neutral-400">
                  {event.date} • {event.startTime} - {event.endTime}
                </p>

                <h2 className="mb-2 text-lg font-bold sm:text-xl sm:text-2xl">{event.title}</h2>
                <p className="mb-4 text-neutral-400">{event.category}</p>

                {event.description && (
                  <p className="mb-4">{event.description}</p>
                )}

                {event.songs.length > 0 && (
                  <div>
                    <h3 className="mb-3 font-semibold">Songs</h3>

                    <div className="space-y-3">
                      {event.songs.map((song, index) => {
                        const matchingSong = songs.find(
                          (savedSong) =>
                            savedSong.name.toLowerCase().trim() ===
                            song.name.toLowerCase().trim()
                        );

                        return (
                          <div
                            key={index}
                            className="rounded-xl bg-neutral-800 p-3 sm:p-4"
                          >
                            <p className="font-semibold">{song.name}</p>

                            <p className="text-sm text-neutral-400">
                              Key:{" "}
                              {song.key ||
                                matchingSong?.defaultKey ||
                                "No key added"}
                            </p>

                            {matchingSong ? (
                              <button
                                onClick={() => setSelectedSong(matchingSong)}
                                className="mt-3 rounded-lg bg-green-500 px-3 py-2 text-sm font-semibold text-black"
                              >
                                Open Song
                              </button>
                            ) : (
                              <p className="mt-3 rounded-lg bg-neutral-700 px-3 py-2 text-sm text-neutral-300">
                                Song not in database yet
                              </p>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            ))}
          </section>
        )}

        {activeTab === "songs" && (
          <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {songs.length === 0 && (
              <div className="rounded-2xl bg-neutral-900 p-4 sm:p-4 sm:p-6 text-neutral-400">
                No songs saved yet. Add your first song.
              </div>
            )}

            {songs.map((song) => (
              <button
                key={song.id}
                onClick={() => setSelectedSong(song)}
                className="rounded-2xl bg-neutral-900 p-4 sm:p-4 sm:p-5 text-left hover:bg-neutral-800"
              >
                <h2 className="text-lg font-bold sm:text-xl">{song.name}</h2>

                <p className="mb-3 text-neutral-400">
                  Key: {song.defaultKey || "Not set"}
                </p>

                <div className="mb-3 flex h-40 items-center justify-center rounded-xl bg-neutral-800 text-neutral-500">
                  {song.chordChartUrl ? "Chord Chart Added" : "No Chord Chart"}
                </div>

                <div className="flex flex-wrap gap-2 text-xs">
                  {song.chordChartUrl && (
                    <span className="rounded-full bg-blue-500 px-2 py-1 text-white">
                      Chord Chart
                    </span>
                  )}

                  {song.guideTrackUrl && (
                    <span className="rounded-full bg-purple-500 px-2 py-1 text-white">
                      Guide Track
                    </span>
                  )}

                  {song.backingTrackUrl && (
                    <span className="rounded-full bg-purple-500 px-2 py-1 text-white">
                      Backing Track
                    </span>
                  )}

                  {song.spotifyLink && (
                    <span className="rounded-full bg-green-500 px-2 py-1 text-black">
                      Spotify
                    </span>
                  )}

                  {song.youtubeLink && (
                    <span className="rounded-full bg-green-500 px-2 py-1 text-black">
                      YouTube
                    </span>
                  )}
                </div>
              </button>
            ))}
          </section>
        )}

        {isSongFormOpen && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-3 sm:p-4">
            <div className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-2xl bg-neutral-900 p-4 sm:p-4 sm:p-6">
              <h2 className="mb-4 text-lg font-bold sm:text-xl sm:text-2xl">
                {editingSong ? "Edit Song" : "Add Song"}
              </h2>

              <label className="mb-2 block text-sm text-neutral-400">
                Song Title
              </label>
              <input
                value={songForm.name}
                onChange={(event) =>
                  setSongForm({ ...songForm, name: event.target.value })
                }
                placeholder="Known By You"
                className="mb-4 w-full rounded-xl bg-neutral-800 p-3 outline-none"
              />

              <label className="mb-2 block text-sm text-neutral-400">
                Key
              </label>
              <input
                value={songForm.defaultKey}
                onChange={(event) =>
                  setSongForm({ ...songForm, defaultKey: event.target.value })
                }
                placeholder="D"
                className="mb-4 w-full rounded-xl bg-neutral-800 p-3 outline-none"
              />

              <label className="mb-2 block text-sm text-neutral-400">
                Upload Chord Chart
              </label>
              <input
                type="file"
                accept="image/*,application/pdf"
                onChange={async (event) => {
                  const file = event.target.files?.[0];
                  if (!file) return;

                  const url = await uploadSongFile(file, "chord-charts");
                  if (url) {
                    setSongForm((current) => ({
                      ...current,
                      chordChartUrl: url,
                    }));
                  }
                }}
                className="mb-4 w-full rounded-xl bg-neutral-800 p-3"
              />

              {songForm.chordChartUrl && (
                <p className="mb-4 rounded-xl bg-neutral-800 p-3 text-sm text-neutral-300">
                  Chord chart uploaded
                </p>
              )}

              <label className="mb-2 block text-sm text-neutral-400">
                Upload Guide Track
              </label>
              <input
                type="file"
                accept="audio/*"
                onChange={async (event) => {
                  const file = event.target.files?.[0];
                  if (!file) return;

                  const url = await uploadSongFile(file, "guide-tracks");
                  if (url) {
                    setSongForm((current) => ({
                      ...current,
                      guideTrackUrl: url,
                    }));
                  }
                }}
                className="mb-4 w-full rounded-xl bg-neutral-800 p-3"
              />

              {songForm.guideTrackUrl && (
                <p className="mb-4 rounded-xl bg-neutral-800 p-3 text-sm text-neutral-300">
                  Guide track uploaded
                </p>
              )}

              <label className="mb-2 block text-sm text-neutral-400">
                Upload Backing Track
              </label>
              <input
                type="file"
                accept="audio/*"
                onChange={async (event) => {
                  const file = event.target.files?.[0];
                  if (!file) return;

                  const url = await uploadSongFile(file, "backing-tracks");
                  if (url) {
                    setSongForm((current) => ({
                      ...current,
                      backingTrackUrl: url,
                    }));
                  }
                }}
                className="mb-4 w-full rounded-xl bg-neutral-800 p-3"
              />

              {songForm.backingTrackUrl && (
                <p className="mb-4 rounded-xl bg-neutral-800 p-3 text-sm text-neutral-300">
                  Backing track uploaded
                </p>
              )}

              <label className="mb-2 block text-sm text-neutral-400">
                Spotify Link
              </label>
              <input
                value={songForm.spotifyLink}
                onChange={(event) =>
                  setSongForm({ ...songForm, spotifyLink: event.target.value })
                }
                placeholder="https://open.spotify.com/track/..."
                className="mb-4 w-full rounded-xl bg-neutral-800 p-3 outline-none"
              />

              <label className="mb-2 block text-sm text-neutral-400">
                YouTube Link
              </label>
              <input
                value={songForm.youtubeLink}
                onChange={(event) =>
                  setSongForm({ ...songForm, youtubeLink: event.target.value })
                }
                placeholder="https://www.youtube.com/watch?v=..."
                className="mb-4 w-full rounded-xl bg-neutral-800 p-3 outline-none"
              />

              <label className="mb-2 block text-sm text-neutral-400">
                Notes
              </label>
              <textarea
                value={songForm.notes}
                onChange={(event) =>
                  setSongForm({ ...songForm, notes: event.target.value })
                }
                placeholder="Arrangement notes, intro, bridge, etc."
                className="mb-4 min-h-28 w-full rounded-xl bg-neutral-800 p-3 outline-none"
              />

              <div className="grid gap-2 sm:grid-cols-2">
                <button
                  onClick={saveSong}
                  disabled={isUploading}
                  className="rounded-xl bg-green-500 px-3 py-3 text-sm sm:px-4 sm:text-base font-semibold text-black disabled:opacity-50"
                >
                  {isUploading ? "Uploading..." : "Save Song"}
                </button>

                <button
                  onClick={() => {
                    setIsSongFormOpen(false);
                    setEditingSong(null);
                    setSongForm(emptySongForm);
                  }}
                  className="rounded-xl bg-neutral-700 px-3 py-3 text-sm sm:px-4 sm:text-base font-semibold"
                >
                  Cancel
                </button>
              </div>
            </div>
          </div>
        )}

        {selectedSong && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-3 sm:p-4">
            <div className="max-h-[90vh] w-full max-w-4xl overflow-y-auto rounded-2xl bg-neutral-900 p-4 sm:p-4 sm:p-6">
              <h2 className="mb-2 text-lg font-bold sm:text-xl sm:text-2xl">{selectedSong.name}</h2>

              <p className="mb-4 text-neutral-400">
                Key: {selectedSong.defaultKey || "Not set"}
              </p>

              {renderChordChart(selectedSong)}

              {renderSongPlayer(selectedSong)}

              {selectedSong.notes && (
                <div className="mt-4">
                  <h3 className="mb-2 font-semibold">Notes</h3>
                  <p className="whitespace-pre-wrap rounded-xl bg-neutral-800 p-3">
                    {selectedSong.notes}
                  </p>
                </div>
              )}

              <div className="mt-4 grid gap-2 sm:grid-cols-3">
                <button
                  onClick={() => openEditSongForm(selectedSong)}
                  className="rounded-xl bg-blue-500 px-3 py-3 text-sm sm:px-4 sm:text-base font-semibold"
                >
                  Edit Song
                </button>

                <button
                  onClick={() => deleteSong(selectedSong.id)}
                  className="rounded-xl bg-red-500 px-3 py-3 text-sm sm:px-4 sm:text-base font-semibold"
                >
                  Delete Song
                </button>

                <button
                  onClick={() => setSelectedSong(null)}
                  className="rounded-xl bg-white px-3 py-3 text-sm sm:px-4 sm:text-base font-semibold text-black"
                >
                  Close
                </button>
              </div>
            </div>
          </div>
        )}
      </div>
    </main>
  );
}
