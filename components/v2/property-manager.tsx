"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";

type PropertyOption = { id: string; name: string; roomCount: number | null };

export const propertyManagerErrorText = (error: string | undefined, message: string | undefined, issues?: Array<{ message: string }>) => {
  if (error === "INVALID_PROPERTY_INPUT") return issues?.[0]?.message ?? "Check the property details.";
  if (error === "HOTEL_PROFILE_REQUIRED") return "No active hotel profile is available for this account. Complete or relink the organisation profile first.";
  if (error === "HOTEL_PROFILE_AMBIGUOUS") return "Multiple active hotel profiles exist for this organisation. Bind your account to a specific hotel or ask an administrator to resolve the duplicate profiles.";
  if (error === "PROPERTY_SCOPE_REQUIRED") return "Your account is not bound to a property. Ask an administrator to link your account to a property.";
  if (error === "ORDER_CREATE_PERMISSION_REQUIRED") return "Your role cannot add properties. Ask an owner or manager.";
  return message ?? error ?? "The property could not be saved. Try again.";
};

/**
 * Hotel onboarding companion: add each property of the group with its room
 * count, or set the room count of an existing property. Room count is what
 * makes the occupied-rooms driver in the requirement plan work.
 */
export function PropertyManager({ properties }: { properties: PropertyOption[] }) {
  const router = useRouter();
  const [open, setOpen] = useState(false);
  const [name, setName] = useState("");
  const [city, setCity] = useState("");
  const [governorate, setGovernorate] = useState("");
  const [address, setAddress] = useState("");
  const [rooms, setRooms] = useState("");
  const [selected, setSelected] = useState(properties.find((property) => property.roomCount === null)?.id ?? properties[0]?.id ?? "");
  const [selectedRooms, setSelectedRooms] = useState(() => {
    const first = properties.find((property) => property.roomCount === null) ?? properties[0];
    return first?.roomCount != null ? String(first.roomCount) : "";
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [saved, setSaved] = useState<string | null>(null);

  async function request(url: string, method: "POST" | "PATCH", body: unknown, success: string) {
    setBusy(true);
    setError(null);
    setSaved(null);
    try {
      const response = await fetch(url, { method, headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) });
      const payload = await response.json().catch(() => null) as { error?: string; message?: string; issues?: Array<{ message: string }> } | null;
      if (!response.ok) {
        setError(propertyManagerErrorText(payload?.error, payload?.message, payload?.issues));
        return false;
      }
      setSaved(success);
      router.refresh();
      return true;
    } catch {
      setError("The service is unavailable. Nothing was saved.");
      return false;
    } finally {
      setBusy(false);
    }
  }

  async function addProperty(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setError(null);
    setSaved(null);
    if (name.trim().length < 2 || !city.trim()) {
      setError("Property name and city are required.");
      return;
    }
    const roomNumber = rooms.trim() === "" ? undefined : Number(rooms);
    if (roomNumber !== undefined && (!Number.isInteger(roomNumber) || roomNumber < 1 || roomNumber > 20_000)) {
      setError("Rooms must be a whole number between 1 and 20,000.");
      return;
    }
    const ok = await request("/api/v2/properties", "POST", {
      name: name.trim(), city: city.trim(), ...(governorate.trim() ? { governorate: governorate.trim() } : {}),
      ...(address.trim() ? { address: address.trim() } : {}), ...(roomNumber !== undefined ? { roomCount: roomNumber } : {}),
    }, `${name.trim()} added.`);
    if (ok) { setName(""); setCity(""); setGovernorate(""); setAddress(""); setRooms(""); }
  }

  async function saveRooms(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!selected) return;
    const roomNumber = Number(selectedRooms);
    if (!Number.isInteger(roomNumber) || roomNumber < 1 || roomNumber > 20_000) {
      setError("Rooms must be a whole number between 1 and 20,000.");
      return;
    }
    await request(`/api/v2/properties/${encodeURIComponent(selected)}`, "PATCH", { roomCount: roomNumber }, "Room count saved.");
  }

  return (
    <details className="ops-form" open={open} onToggle={(event) => setOpen((event.target as HTMLDetailsElement).open)}>
      <summary className="btn btn-ghost">Add a property or set its rooms</summary>
      <div className="ops-form" style={{ marginTop: 12 }}>
        <form className="ops-form" onSubmit={addProperty} noValidate>
          <strong>Add a property</strong>
          <div className="ops-form-grid">
            <label className="ops-field">Property name
              <input type="text" value={name} maxLength={160} placeholder="e.g. Hurghada Resort" onChange={(event) => setName(event.target.value)} required />
            </label>
            <label className="ops-field">City
              <input type="text" value={city} maxLength={100} onChange={(event) => setCity(event.target.value)} required />
            </label>
            <label className="ops-field">Governorate
              <input type="text" value={governorate} maxLength={100} placeholder="defaults to city" onChange={(event) => setGovernorate(event.target.value)} />
            </label>
            <label className="ops-field">Address
              <input type="text" value={address} maxLength={300} placeholder="optional" onChange={(event) => setAddress(event.target.value)} />
            </label>
            <label className="ops-field">Rooms
              <input type="number" inputMode="numeric" min={1} max={20000} value={rooms} placeholder="optional" onChange={(event) => setRooms(event.target.value)} />
            </label>
          </div>
          <div className="ops-actions">
            <button type="submit" className="btn btn-blue" disabled={busy}>{busy ? "Saving…" : "Add property"}</button>
          </div>
        </form>

        {properties.length > 0 ? (
          <form className="ops-form" onSubmit={saveRooms} noValidate>
            <strong>Set the room count of a property</strong>
            <div className="ops-form-grid">
              <label className="ops-field">Property
                <select value={selected} onChange={(event) => {
                  setSelected(event.target.value);
                  const picked = properties.find((property) => property.id === event.target.value);
                  setSelectedRooms(picked?.roomCount != null ? String(picked.roomCount) : "");
                }}>
                  {properties.map((property) => (
                    <option key={property.id} value={property.id}>{property.name}{property.roomCount === null ? " (rooms not recorded)" : ` (${property.roomCount} rooms)`}</option>
                  ))}
                </select>
              </label>
              <label className="ops-field">Rooms
                <input type="number" inputMode="numeric" min={1} max={20000} value={selectedRooms} onChange={(event) => setSelectedRooms(event.target.value)} />
              </label>
            </div>
            <div className="ops-actions">
              <button type="submit" className="btn btn-ghost" disabled={busy || !selected || selectedRooms.trim() === ""}>Save room count</button>
              <small>Rooms drive the occupied-rooms requirement calculation; without a room count the property plans on guests instead.</small>
            </div>
          </form>
        ) : null}
        {error ? <p role="alert" className="workspace-status">{error}</p> : null}
        {saved ? <p role="status" className="workspace-status">{saved}</p> : null}
      </div>
    </details>
  );
}
