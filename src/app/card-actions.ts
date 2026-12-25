'use server';

import { randomInt } from 'node:crypto';
import { getServerSession } from 'next-auth';
import { revalidatePath } from 'next/cache';
import { authOptions } from '../server/auth';
import { prisma } from '../server/prisma';
import { songPositions } from './card-positions';
import { listSongs } from './phishnet';

export async function createCard(): Promise<string | null> {
  const session = await getServerSession(authOptions);
  const email = session?.user?.email;
  if (!email) return 'Sign in to create a bingo card.';

  const apiKey = process.env.PHISH_NET_API_KEY?.trim();
  if (!apiKey) return 'Connect Phish.net to generate a bingo card.';

  const songs = await listSongs(apiKey).catch(() => null);
  if (!songs) return 'Phish.net is unavailable right now. Try again shortly.';

  const uniqueSongs = new Map<string, string>();
  for (const song of songs) {
    const id = String(song.songid);
    if (/^[1-9]\d*$/.test(id) && typeof song.song === 'string' && song.song.trim()) {
      uniqueSongs.set(id, song.song.trim());
    }
  }

  const candidates = [...uniqueSongs];
  if (candidates.length < songPositions.length) {
    return 'The catalog needs at least 24 unique songs to generate a card.';
  }

  const squares = songPositions.map((position, index) => {
    const selected = randomInt(index, candidates.length);
    [candidates[index], candidates[selected]] = [candidates[selected], candidates[index]];
    const [songId, songTitle] = candidates[index];
    return { position, songId, songTitle };
  });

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
