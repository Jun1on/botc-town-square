import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { Button, Input, LayerCard, Text } from "@fldr/ui";
import { createRoom, joinRoom } from "@/lib/api";
import { loadPlayer, saveHost, savePlayer } from "@/lib/session";

export default function HomePage() {
  const navigate = useNavigate();
  const [code, setCode] = useState("");
  const [name, setName] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const host = async () => {
    setBusy(true);
    setError(null);
    try {
      const room = await createRoom();
      saveHost({ code: room.code, hostToken: room.hostToken });
      navigate(`/host/${room.code}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not create a room");
    } finally {
      setBusy(false);
    }
  };

  const join = async () => {
    setBusy(true);
    setError(null);
    try {
      const roomCode = code.trim().toUpperCase();
      const existing = loadPlayer(roomCode);
      const joined = await joinRoom(roomCode, name, existing?.token);
      savePlayer({
        code: roomCode,
        token: joined.token,
        playerId: joined.playerId,
        name: name.trim(),
      });
      navigate(`/play/${roomCode}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not join");
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="page-shell flex min-h-dvh flex-col justify-center gap-8">
      <div className="max-w-2xl">
        <Text variant="secondary">Unofficial automated Storyteller</Text>
        <h1 className="mt-2 text-4xl font-semibold tracking-tight sm:text-5xl">Town Square</h1>
        <p className="mt-3 max-w-xl text-base text-kumo-subtle sm:text-lg">
          Host Trouble Brewing on a shared screen. Friends join from their phones. Nights, votes, and
          wins run themselves.
        </p>
      </div>
      <div className="grid gap-4 md:grid-cols-2">
        <LayerCard>
          <LayerCard.Secondary>Host a game</LayerCard.Secondary>
          <LayerCard.Primary>
            <p className="mb-4 text-kumo-subtle">
              Put this screen on a TV or Discord share. You get the room code, QR, and Town Square.
            </p>
            <Button className="w-full sm:w-auto" variant="primary" size="lg" loading={busy} onClick={() => void host()}>
              Create room
            </Button>
          </LayerCard.Primary>
        </LayerCard>
        <LayerCard>
          <LayerCard.Secondary>Join a room</LayerCard.Secondary>
          <LayerCard.Primary>
            <div className="flex flex-col gap-3">
              <Input
                label="Room code"
                value={code}
                onChange={(e) => setCode(e.target.value.toUpperCase().replace(/[^A-Z]/g, "").slice(0, 4))}
                autoCapitalize="characters"
                autoComplete="off"
                inputMode="text"
                placeholder="ABCD"
              />
              <Input
                label="Your name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                placeholder="Ada"
              />
              <Button
                className="w-full"
                size="lg"
                loading={busy}
                disabled={code.length !== 4 || !name.trim()}
                onClick={() => void join()}
              >
                Join
              </Button>
            </div>
          </LayerCard.Primary>
        </LayerCard>
      </div>
      {error && <p className="text-kumo-danger">{error}</p>}
    </main>
  );
}
