'use client';

import { useId, useState } from 'react';

type Choice = { id: string; title: string; detail?: string };

export default function GamePicker({ games, initialId = '', label = 'Game' }: { games: Choice[]; initialId?: string; label?: string }) {
  const id = useId();
  const initial = games.find(game => game.id === initialId);
  const [query, setQuery] = useState(initial?.title ?? '');
  const [selected, setSelected] = useState(initial?.id ?? '');
  const matches = (game: Choice, value: string) => value.toLocaleLowerCase().trim().split(/\s+/).every(word => game.title.toLocaleLowerCase().includes(word));
  const filtered = games.filter(game => matches(game, query));

  return <div className="gj-game-picker">
    <label htmlFor={`${id}-search`}>{label} — search by name</label>
    <input id={`${id}-search`} type="search" value={query} placeholder="Type a game name…" autoComplete="off" onChange={event => {
      const value = event.target.value;
      setQuery(value);
      if (!games.some(game => game.id === selected && matches(game, value))) setSelected('');
    }}/>
    <label htmlFor={`${id}-select`}>Select a matching game</label>
    <select id={`${id}-select`} name="game" required value={selected} onChange={event => setSelected(event.target.value)}>
      <option value="" disabled>{filtered.length ? 'Choose a game' : 'No matching games'}</option>
      {filtered.map(game => <option key={game.id} value={game.id}>{game.title}{game.detail ? ` · ${game.detail}` : ''}</option>)}
    </select>
    <p className="gj-muted gj-small" aria-live="polite">{filtered.length} {filtered.length === 1 ? 'matching game' : 'matching games'}</p>
  </div>;
}
