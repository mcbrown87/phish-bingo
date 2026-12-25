const { randomInt } = require('node:crypto');
const { hash } = require('bcryptjs');

const demoPlayers = [
  { email: 'dev+demo-riley@example.com', name: 'Riley (demo)' },
  { email: 'dev+demo-jules@example.com', name: 'Jules (demo)' },
];
const pastDates = ['1997-11-21', '1997-11-22'];
const songPositions = Array.from({ length: 25 }, (_, position) => position).filter(position => position !== 12);
const diagonal = [0, 6, 18, 24];

async function fetchRows(path, apiKey) {
  const response = await fetch(`https://api.phish.net/v5/${path}`, {
    headers: { 'X-API-KEY': apiKey, 'User-Agent': 'Phish Bingo/0.1 (local demo seed)' },
    redirect: 'error',
    signal: AbortSignal.timeout(15000),
  });
  if (!response.ok) throw new Error(`Phish.net demo seed request failed (HTTP ${response.status}).`);
  const result = await response.json();
  if (![false, 0, '0'].includes(result.error) || !Array.isArray(result.data)) {
    throw new Error('Phish.net returned an error while loading demo show data.');
  }
  return result.data;
}

function drawSongs(songs, count) {
  const pool = [...songs];
  return Array.from({ length: count }, () => pool.splice(randomInt(pool.length), 1)[0]);
}

async function seedDemoCards(prisma, bootstrapEmail) {
  const apiKey = process.env.PHISH_NET_API_KEY?.trim();
  if (!apiKey) throw new Error('Set PHISH_NET_API_KEY to seed real past and upcoming show cards.');

  const today = new Intl.DateTimeFormat('sv-SE', { timeZone: 'America/New_York', dateStyle: 'short' }).format();
  const year = Number(today.slice(0, 4));
  const [pastRows, upcomingRows, catalogRows] = await Promise.all([
    Promise.all(pastDates.map(date => fetchRows(`setlists/showdate/${date}.json`, apiKey))),
    Promise.all([year, year + 1].map(value => fetchRows(`shows/showyear/${value}.json`, apiKey))),
    fetchRows('songs.json?order_by=song', apiKey),
  ]);
  const pastShows = pastRows.map((rows, index) => {
    const performances = rows.filter(row => row.artist_name === 'Phish' && row.set !== 'S' && Number(row.songid) > 0);
    const first = performances[0];
    if (!first) throw new Error(`Phish.net did not return the ${pastDates[index]} demo setlist.`);
    return {
      id: String(first.showid),
      date: first.showdate,
      venue: first.venue,
      played: new Map(performances.map(row => [String(row.songid), row.song])),
    };
  });
  const upcomingShows = upcomingRows.flat()
    .filter(show => show.artist_name === 'Phish' && show.showdate > today)
    .sort((a, b) => a.showdate.localeCompare(b.showdate))
    .slice(0, 2)
    .map(show => ({ id: String(show.showid), date: show.showdate, venue: show.venue }));
  const catalog = new Map(catalogRows
    .filter(row => Number(row.songid) > 0 && typeof row.song === 'string' && row.song.trim())
    .map(row => [String(row.songid), row.song.trim()]));
  const rotation = new Map(pastShows.flatMap(show => [...show.played]));
  if (catalog.size < 24 || rotation.size < 24) throw new Error('Phish.net returned too few songs to seed demo cards.');

  const players = demoPlayers.filter(player => player.email !== bootstrapEmail);
  const passwordHash = await hash('phish-bingo-demo-123', 12);
  const shows = [...pastShows, ...upcomingShows];
  const seeded = await prisma.$transaction(async transaction => {
    await transaction.user.createMany({
      data: players.map(player => ({ ...player, passwordHash })),
      skipDuplicates: true,
    });
    const users = await transaction.user.findMany({
      where: { email: { in: [bootstrapEmail, ...players.map(player => player.email)] } },
      select: { id: true, email: true },
    });

    let count = 0;
    for (const show of shows) {
      for (const user of users) {
        const isBootstrap = user.email === bootstrapEmail;
        for (const variant of [0, 1]) {
          const cardId = `cdemo${user.id}${show.id}v${variant}`;
          const exists = await transaction.bingoCard.findUnique({ where: { id: cardId }, select: { id: true } });
          if (exists) continue;

          let songs;
          let positions = songPositions;
          if (show.played) {
            const hits = isBootstrap && variant === 0 ? 4 : variant + 1;
            const misses = [...catalog].filter(([id]) => !show.played.has(id));
            songs = [...drawSongs(show.played, hits), ...drawSongs(misses, 24 - hits)];
            if (hits === 4) positions = [...diagonal, ...songPositions.filter(position => !diagonal.includes(position))];
          } else {
            songs = drawSongs(rotation, 24);
          }
          const squares = songs.map(([songId, songTitle], index) => ({ position: positions[index], songId, songTitle }));
          const { count: inserted } = await transaction.bingoCard.createMany({
            data: [{ id: cardId, userId: user.id, showId: show.id, showDate: new Date(show.date), showVenue: show.venue }],
            skipDuplicates: true,
          });
          if (!inserted) continue;
          await transaction.bingoSquare.createMany({ data: squares.map(square => ({ ...square, cardId })) });
          count++;
        }
      }
    }
    return { count, players: users.length };
  });
  console.log(`Demo seed: ${seeded.count} new cards for ${seeded.players} players across ${pastShows.length} past and ${upcomingShows.length} upcoming shows.`);
  console.log(`Demo shows: ${shows.map(show => show.date).join(', ')}.`);
}

module.exports = { seedDemoCards };
