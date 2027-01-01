"use client";

import dynamic from "next/dynamic";
import { useCallback, useState } from "react";
import { Bookmark, Compass, Heart, LoaderCircle, LocateFixed, MapPinned, MapPin, Navigation, Search, Trash2 } from "lucide-react";
import type { Place } from "@/db/schema";
import { useMemora } from "./context";
import { Badge, Button, Card, EmptyState, Field, IconButton, Input, Modal, Textarea } from "./ui";
import type { DraftPin, MapFocus } from "./map-canvas";

const MapCanvas = dynamic(() => import("./map-canvas"), { ssr: false, loading: () => <div className="map-loading"><LoaderCircle className="spin" size={28} /><p>Unfolding your map…</p></div> });

type SearchPlace = { name: string; address: string; latitude: number; longitude: number; type: string };

export function MemoryMap() {
  const { places, savePlace, deletePlace, entries, toast } = useMemora();
  const [query, setQuery] = useState("");
  const [results, setResults] = useState<SearchPlace[]>([]);
  const [searching, setSearching] = useState(false);
  const [focus, setFocus] = useState<MapFocus>(null);
  const [draftPin, setDraftPin] = useState<DraftPin>(null);
  const [modalOpen, setModalOpen] = useState(false);
  const [form, setForm] = useState({ name: "", address: "", latitude: 0, longitude: 0, note: "", category: "memory" });
  const locatedEntries = entries.filter((entry) => entry.location).slice(0, 4);

  const search = useCallback(async (event?: React.FormEvent) => {
    event?.preventDefault();
    if (query.trim().length < 2) return;
    setSearching(true);
    try {
      const response = await fetch(`/api/places/search?q=${encodeURIComponent(query)}`);
      const data = await response.json();
      setResults(data.places || []);
      if (!data.places?.length) toast("No matching places found. Try a more specific search.", "error");
    } catch { toast("Map search is unavailable right now.", "error"); }
    setSearching(false);
  }, [query, toast]);

  function beginSave(place: SearchPlace | { name: string; address: string; latitude: number; longitude: number }) {
    setForm({ name: place.name, address: place.address, latitude: place.latitude, longitude: place.longitude, note: "", category: "memory" });
    setDraftPin({ latitude: place.latitude, longitude: place.longitude });
    setFocus({ latitude: place.latitude, longitude: place.longitude, zoom: 15 });
    setModalOpen(true);
  }

  function mapClick(latitude: number, longitude: number) {
    beginSave({ name: "", address: `${latitude.toFixed(5)}, ${longitude.toFixed(5)}`, latitude, longitude });
  }

  function locateMe() {
    if (!navigator.geolocation) { toast("Location is not available in this browser.", "error"); return; }
    navigator.geolocation.getCurrentPosition((position) => {
      const point = { latitude: position.coords.latitude, longitude: position.coords.longitude };
      setFocus({ ...point, zoom: 15 });
      setDraftPin(point);
      toast("Found you. Your location stays in your browser until you save it.");
    }, () => toast("Location permission was not granted. You can still search or tap the map.", "error"));
  }

  async function submitPlace() {
    if (!form.name.trim()) { toast("Give this place a name.", "error"); return; }
    const saved = await savePlace(form);
    if (saved) { setModalOpen(false); setDraftPin(null); setResults([]); setQuery(""); }
  }

  const selectPlace = useCallback((place: Place) => setFocus({ latitude: place.latitude, longitude: place.longitude, zoom: 15 }), []);

  return <div className="view-stack">
    <header className="page-header"><div><p className="eyebrow">The places behind the memories</p><h1>Memory map</h1><p className="page-subtitle">Pin meaningful places, revisit your favorite corners, and give memories a home.</p></div><Button variant="secondary" onClick={locateMe}><LocateFixed size={17} /> Find me</Button></header>

    <div className="map-layout">
      <Card className="map-card">
        <form className="map-search" onSubmit={search}><Search size={18} /><input value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search a café, park, city…" aria-label="Search places" /><Button type="submit" size="sm" disabled={searching}>{searching ? <LoaderCircle size={15} className="spin" /> : "Search"}</Button></form>
        {results.length > 0 && <div className="map-search-results">{results.map((place, index) => <button key={`${place.latitude}-${index}`} onClick={() => { setFocus({ latitude: place.latitude, longitude: place.longitude, zoom: 15 }); setDraftPin({ latitude: place.latitude, longitude: place.longitude }); }}><MapPin size={16} /><span><strong>{place.name}</strong><small>{place.address}</small></span><span className="result-pin" role="button" onClick={(event) => { event.stopPropagation(); beginSave(place); }}>Pin</span></button>)}</div>}
        <MapCanvas places={places} focus={focus} draftPin={draftPin} onMapClick={mapClick} onSelectPlace={selectPlace} />
        <div className="map-tip"><Compass size={14} /> Tap anywhere on the map to save a memory</div>
      </Card>

      <aside className="map-sidebar">
        <Card className="map-stat-card"><span><MapPinned size={22} /></span><div><strong>{places.length}</strong><p>place{places.length === 1 ? "" : "s"} holding your stories</p></div></Card>
        <Card>
          <div className="card-heading"><div><p className="eyebrow">Your collection</p><h3>Saved places</h3></div><Heart size={18} /></div>
          {places.length ? <div className="place-list">{places.map((place) => <div className="place-item" key={place.id}><button className="place-item-main" onClick={() => selectPlace(place)}><span className="place-icon"><MapPin size={16} /></span><span><strong>{place.name}</strong><small>{place.address}</small>{place.note && <p>{place.note}</p>}<Badge>{place.category}</Badge></span></button><IconButton label="Remove place" onClick={() => deletePlace(place.id)}><Trash2 size={14} /></IconButton></div>)}</div> : <EmptyState icon={<MapPinned size={26} />} title="A map of your life" description="Search above or tap the map to save the first place that matters to you." />}
        </Card>
        <Card>
          <div className="card-heading"><div><p className="eyebrow">From your pages</p><h3>Journal locations</h3></div><Bookmark size={18} /></div>
          {locatedEntries.length ? <div className="located-entry-list">{locatedEntries.map((entry) => <div key={entry.id}><MapPin size={14} /><span><strong>{entry.location}</strong><small>{entry.title || "Untitled page"}</small></span></div>)}</div> : <p className="muted-copy">Add a location while writing, and it will appear here as part of your story.</p>}
        </Card>
        <p className="map-privacy">Map data © OpenStreetMap contributors. Place searches are sent only when you press Search.</p>
      </aside>
    </div>

    <Modal open={modalOpen} onClose={() => { setModalOpen(false); setDraftPin(null); }} title="Pin a meaningful place" description="Save the place and a note about why it matters.">
      <div className="form-grid"><Field label="Place name"><Input autoFocus value={form.name} onChange={(event) => setForm({ ...form, name: event.target.value })} placeholder="e.g. The café where I wrote my first chapter" /></Field><Field label="Kind"><select className="input" value={form.category} onChange={(event) => setForm({ ...form, category: event.target.value })}><option value="memory">Memory</option><option value="favorite">Favorite spot</option><option value="study">Study spot</option><option value="food">Food & drink</option><option value="nature">Nature</option><option value="travel">Travel</option></select></Field><Field label="Address or coordinates"><Input value={form.address} onChange={(event) => setForm({ ...form, address: event.target.value })} /></Field><Field label="Your note"><Textarea value={form.note} onChange={(event) => setForm({ ...form, note: event.target.value })} placeholder="What happened here? Why do you want to remember it?" /></Field></div>
      <div className="modal-actions"><Button variant="secondary" onClick={() => { setModalOpen(false); setDraftPin(null); }}>Cancel</Button><Button onClick={submitPlace}><MapPinned size={15} /> Save place</Button></div>
    </Modal>
  </div>;
}