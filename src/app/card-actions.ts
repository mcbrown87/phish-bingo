'use server';

import { getServerSession } from 'next-auth';
import { revalidatePath } from 'next/cache';
import { z } from 'zod';
import { authOptions } from '../server/auth';
import { prisma } from '../server/prisma';
import { songPositions } from './card-positions';
import { listHistoricalSetlists, listShows, listSongs } from './phishnet';
import { drawCardSongs, drawShowCardSongs, recentShowCount, recentSongWeights } from './card-song-selection';

type CardSong = { songId: string; songTitle: string };
type Square = CardSong & { position: number };
type SearchState = { songs: CardSong[]; message: string | null };

const songIdSchema = z.string().regex(/^[1-9]\d*$/).max(32);
const draftSchema = z.array(z.object({
  position: z.number().int(),
  songId: songIdSchema,
})).length(songPositions.length);

async function loadCatalog() {
  const apiKey = process.env.PHISH_NET_API_KEY?.trim();
  if (!apiKey) return { error: 'Connect Phish.net to create a bingo card.' } as const;

  const songs = await listSongs(apiKey).catch(() => null);
  if (!songs) return { error: 'Phish.net is unavailable right now. Try again shortly.' } as const;

  const catalog = new Map<string, string>();
  for (const song of songs) {
    const id = String(song.songid);
    if (songIdSchema.safeParse(id).success && typeof song.song === 'string' && song.song.trim()) {
      catalog.set(id, song.song.trim());
    }
  }
  return { catalog } as const;
}

async function saveCard(email: string, squares: Square[]) {
  try {
    await prisma.bingoCard.create({
      data: {
        user: { connect: { email } },
        squares: { create: squares },
      },
    });
  } catch (error) {
    console.error('Could not create bingo card', error instanceof Error ? error.name : 'Unknown error');
    return 'Could not save the bingo card. Try again.';
  }

  revalidatePath('/');
  return null;
}

export async function createCard(_previous: string | null, formData: FormData): Promise<string | null> {
  const session = await getServerSession(authOptions);
  const email = session?.user?.email;
  if (!email) return 'Sign in to create a bingo card.';

  const { catalog, error } = await loadCatalog();
  if (!catalog) return error;

  if (catalog.size < songPositions.length) {
    return 'The catalog needs at least 24 unique songs to generate a card.';
  }

  const showId = formData.get('show');
  if (!showId) return saveCard(email, drawCardSongs(catalog));

  const year = Number(formData.get('year'));
  if (!songIdSchema.safeParse(showId).success || !Number.isInteger(year) ||
      year < 1983 || year > new Date().getFullYear()) {
    return 'Choose a valid Phish show.';
  }

  const apiKey = process.env.PHISH_NET_API_KEY?.trim();
  if (!apiKey) return 'Connect Phish.net to create a show-weighted card.';

  let weights: Map<string, number>;
  try {
    const shows = await listShows(year, apiKey);
    const target = shows.find((show) => String(show.showid) === showId);
    if (!target) return 'Choose a valid Phish show.';

    const setlists = await listHistoricalSetlists(year, apiKey);
    if (setlists.filter((show) => show.date < target.showdate).length < recentShowCount && year > 1983) {
      setlists.push(...await listHistoricalSetlists(year - 1, apiKey));
    }
    weights = recentSongWeights(setlists, target.showdate);
  } catch {
    return 'Couldn’t load recent setlists. Try again shortly.';
  }
  if (![...weights.keys()].some((songId) => catalog.has(songId))) {
    return 'No earlier setlist songs are available for this show. Choose another show or create a random card.';
  }

  return saveCard(email, drawShowCardSongs(catalog, weights));
}

export async function searchCardSongs(_previous: SearchState, formData: FormData): Promise<SearchState> {
  const session = await getServerSession(authOptions);
  if (!session?.user?.email) return { songs: [], message: 'Sign in to build a bingo card.' };

  const input = formData.get('query');
  const query = typeof input === 'string' ? input.trim().slice(0, 100).toLowerCase() : '';
  if (!query) return { songs: [], message: 'Enter a song title to search.' };

  const { catalog, error } = await loadCatalog();
  if (!catalog) return { songs: [], message: error };

  const songs = [...catalog]
    .filter(([, title]) => title.toLowerCase().includes(query))
    .slice(0, 50)
    .map(([songId, songTitle]) => ({ songId, songTitle }));
  return { songs, message: songs.length ? null : 'No matching songs.' };
}

export async function createCustomCard(draft: unknown): Promise<string | null> {
  const session = await getServerSession(authOptions);
  const email = session?.user?.email;
  if (!email) return 'Sign in to create a bingo card.';

  const parsed = draftSchema.safeParse(draft);
  if (!parsed.success) return 'Fill all 24 squares before saving.';

  const positions = new Set(parsed.data.map(({ position }) => position));
  const songs = new Set(parsed.data.map(({ songId }) => songId));
  if (songs.size !== songPositions.length || !songPositions.every((position) => positions.has(position))) {
    return 'Use 24 different songs, one per open square.';
  }

  const { catalog, error } = await loadCatalog();
  if (!catalog) return error;

  const squares: Square[] = [];
  for (const { position, songId } of parsed.data) {
    const songTitle = catalog.get(songId);
    if (!songTitle) return 'A selected song is no longer in the catalog. Replace it and try again.';
    squares.push({ position, songId, songTitle });
  }

  return saveCard(email, squares);
}

export async function deleteCard(cardId: string): Promise<string | null> {
  const session = await getServerSession(authOptions);
  const email = session?.user?.email;
  if (!email) return 'Sign in to delete a bingo card.';
  if (!z.string().cuid().safeParse(cardId).success) return 'Card not found.';

  try {
    const { count } = await prisma.bingoCard.deleteMany({
      where: { id: cardId, user: { email } },
    });
    if (count === 0) return 'Card not found.';
  } catch (error) {
    console.error('Could not delete bingo card', error instanceof Error ? error.name : 'Unknown error');
    return 'Could not delete the card. Try again.';
  }

  revalidatePath('/');
  return null;
}
