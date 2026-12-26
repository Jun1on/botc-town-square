import { useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import { Button, Input, LayerCard } from "@fldr/ui";
import { joinRoom } from "@/lib/api";
import { loadPlayer, savePlayer } from "@/lib/session";

export default function JoinPage() {
  const { code = "" } = useParams();
  const navigate = useNavigate();
  const [name, setName] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const join = async () => {
    setBusy(true);
    try {
      const roomCode = code.toUpperCase();
      const existing = loadPlayer(roomCode);
      const joined = await joinRoom(roomCode, name || existing?.name || "", existing?.token);
      savePlayer({
        code: roomCode,
        token: joined.token,
        playerId: joined.playerId,
        name: name.trim() || existing?.name || "Player",
      });
      navigate(`/play/${roomCode}`);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Could not join");
    } finally {
      setBusy(false);
    }
  };

  return (
    <main className="page-shell page-shell-narrow flex min-h-dvh flex-col justify-center gap-4">
      <div className="text-center">
        <p className="text-sm text-kumo-subtle">You're joining</p>
        <h1 className="text-4xl font-semibold tracking-[0.2em]">{code.toUpperCase()}</h1>
      </div>
      <LayerCard>
        <LayerCard.Primary>
          <div className="flex flex-col gap-3">
            <Input
              label="Your name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ada"
              autoComplete="nickname"
            />
            <Button className="w-full" variant="primary" size="lg" loading={busy} disabled={!name.trim()} onClick={() => void join()}>
              Take a seat
            </Button>
            {error && <p className="text-kumo-danger">{error}</p>}
          </div>
        </LayerCard.Primary>
      </LayerCard>
    </main>
  );
}
