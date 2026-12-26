import { useEffect, useMemo, useState } from "react";
import { useParams } from "react-router-dom";
import { SpeakerHigh, SpeakerSlash } from "@phosphor-icons/react";
import { Badge, Button, ClipboardText, Collapsible, DropdownMenu, LayerCard, Select, Switch, Text } from "@fldr/ui";
import { RoleToken } from "@/components/RoleToken";
import { ScriptSheet } from "@/components/ScriptSheet";
import { ReadyStatus } from "@/components/ReadyStatus";
import { TownSquare } from "@/components/TownSquare";
import { fetchQr, sendAction, startRoom, updateLobby, type RoomPayload } from "@/lib/api";
import { loadSoundEnabled, saveSoundEnabled, unlockHostAudio } from "@/lib/hostAudio";
import { loadHost } from "@/lib/session";
import { useCountdown } from "@/lib/useCountdown";
import { useHostCues } from "@/lib/useHostCues";
import { formatMs, useRoom } from "@/lib/useRoom";
import { useSeatOrder } from "@/lib/useSeatOrder";
import type { HostView } from "@/engine/types";

const DISCUSSION_OPTIONS = [60, 90, 120, 180, 240, 300, 420, 600];
const VOTE_OPTIONS = [15, 30, 45, 60, 90, 120];
const NOMINATION_OPTIONS = [60, 90, 120, 180, 240, 300, 420, 600];

export default function HostRoomPage() {
  const { code: raw = "" } = useParams();
  const code = raw.toUpperCase();
  const [hostToken, setHostToken] = useState<string | null>(null);
  const [qr, setQr] = useState<string | null>(null);
  const [joinUrl, setJoinUrl] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [soundOn, setSoundOn] = useState(true);

  useEffect(() => {
    const session = loadHost(code);
    setHostToken(session?.hostToken ?? null);
    setSoundOn(loadSoundEnabled());
    const url = `${window.location.origin}/join/${code}`;
    setJoinUrl(url);
    void fetchQr(url).then((res) => setQr(res.dataUrl)).catch(() => undefined);
  }, [code]);

  useEffect(() => {
    const unlock = () => void unlockHostAudio();
    window.addEventListener("pointerdown", unlock, { once: true });
    return () => window.removeEventListener("pointerdown", unlock);
  }, []);

  const { lobby, view, error: roomError, applyPayload: applyRoom, setLobby } = useRoom(code, { hostToken: hostToken ?? undefined });
  const hostView = view && "hostControls" in view ? (view as HostView) : null;
  useHostCues(hostView, lobby?.phase, soundOn);
  const remainingMs = useCountdown(hostView?.timer);

  const applyPayload = (payload: RoomPayload) => {
    applyRoom(payload);
    setError(null);
  };

  const toggleSound = () => {
    const next = !soundOn;
    setSoundOn(next);
    saveSoundEnabled(next);
    void unlockHostAudio();
    if (!next) window.speechSynthesis?.cancel();
  };

  const fail = (err: unknown) => setError(err instanceof Error ? err.message : "Something went wrong");
  const { seats, move } = useSeatOrder(code, hostToken, lobby?.seats ?? [], applyPayload, fail);
  const canStart = seats.length >= 5 && seats.length <= 15;

  const patchLobby = async (patch: { settings?: Partial<NonNullable<typeof lobby>["settings"]>; kickId?: string }) => {
    if (!hostToken || !lobby) return;
    const previous = lobby;
    if (patch.kickId) {
      setLobby({ ...lobby, seats: lobby.seats.filter((seat) => seat.id !== patch.kickId) });
    }
    if (patch.settings) {
      setLobby({ ...lobby, settings: { ...lobby.settings, ...patch.settings } });
    }
    try {
      applyPayload(await updateLobby(code, hostToken, patch));
    } catch (err) {
      setLobby(previous);
      fail(err);
    }
  };

  if (!hostToken) {
    return (
      <main className="page-shell grid min-h-dvh place-items-center text-center">
        This host screen needs the original host device.
      </main>
    );
  }

  return (
    <main className="page-shell flex min-h-dvh flex-col gap-4">
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <Text variant="secondary">Town Square</Text>
          <div className="flex items-center gap-3">
            <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">{code}</h1>
            <Badge variant="info">{hostView ? phaseName(hostView) : (lobby?.phase ?? "lobby")}</Badge>
          </div>
        </div>
        <div className="flex items-end gap-3">
          {hostView && hostView.timer.kind !== "none" && (
            <div className="text-right">
              <div className="text-sm capitalize text-kumo-subtle">{hostView.timer.kind}</div>
              <div className="timer-xl">{formatMs(remainingMs)}</div>
            </div>
          )}
          <Button
            variant="secondary"
            size="sm"
            aria-pressed={soundOn}
            onClick={toggleSound}
          >
            {soundOn ? <SpeakerHigh size={18} /> : <SpeakerSlash size={18} />}
            {soundOn ? "Sound on" : "Sound off"}
          </Button>
        </div>
      </header>

      {lobby?.phase === "lobby" && (
        <div className="host-lobby-grid">
          <LayerCard>
            <LayerCard.Secondary>Join</LayerCard.Secondary>
            <LayerCard.Primary>
              {qr && <img src={qr} alt="Join QR code" className="mb-3 w-full rounded-xl bg-white p-2" />}
              <ClipboardText text={code} />
              <div className="mt-2 break-all text-sm text-kumo-subtle">{joinUrl}</div>
            </LayerCard.Primary>
          </LayerCard>
          <LayerCard>
            <LayerCard.Secondary>Seats · clockwise</LayerCard.Secondary>
            <LayerCard.Primary>
              <div className="flex flex-col gap-2">
                {seats.map((seat, index) => (
                  <div key={seat.id} className="touch-row flex items-center justify-between gap-2 rounded-xl bg-kumo-tint px-3 py-2">
                    <div className="min-w-0">
                      <div className="truncate font-medium">{seat.name}</div>
                      <div className="text-xs text-kumo-subtle">Seat {index + 1}</div>
                    </div>
                    <DropdownMenu>
                      <DropdownMenu.Trigger render={<Button size="sm" variant="secondary">Seat</Button>} />
                      <DropdownMenu.Content align="end" collisionPadding={16}>
                        <DropdownMenu.Item onClick={() => move(seat.id, -1)}>Move up</DropdownMenu.Item>
                        <DropdownMenu.Item onClick={() => move(seat.id, 1)}>Move down</DropdownMenu.Item>
                        <DropdownMenu.Item
                          onClick={() => void patchLobby({ kickId: seat.id })}
                        >
                          Kick
                        </DropdownMenu.Item>
                      </DropdownMenu.Content>
                    </DropdownMenu>
                  </div>
                ))}
                {seats.length === 0 && <p className="text-kumo-subtle">Waiting for players to join.</p>}
              </div>
              <Collapsible.Root className="mt-4">
                <Collapsible.DefaultTrigger>Game settings</Collapsible.DefaultTrigger>
                <Collapsible.DefaultPanel>
                  <div className="grid gap-3">
                    <Select
                      className="w-full"
                      size="lg"
                      label="Discussion"
                      value={String(lobby?.settings.discussionSeconds ?? 180)}
                      renderValue={(value) => formatSeconds(Number(value))}
                      side="bottom"
                      collisionPadding={12}
                      onValueChange={(value) =>
                        value && void patchLobby({ settings: { discussionSeconds: Number(value) } })
                      }
                    >
                      {DISCUSSION_OPTIONS.map((seconds) => (
                        <Select.Option key={seconds} value={String(seconds)}>
                          {formatSeconds(seconds)}
                        </Select.Option>
                      ))}
                    </Select>
                    <Select
                      className="w-full"
                      size="lg"
                      label="Nominations"
                      value={String(lobby?.settings.nominationSeconds ?? 180)}
                      renderValue={(value) => formatSeconds(Number(value))}
                      side="bottom"
                      collisionPadding={12}
                      onValueChange={(value) =>
                        value && void patchLobby({ settings: { nominationSeconds: Number(value) } })
                      }
                    >
                      {NOMINATION_OPTIONS.map((seconds) => (
                        <Select.Option key={seconds} value={String(seconds)}>
                          {formatSeconds(seconds)}
                        </Select.Option>
                      ))}
                    </Select>
                    <Select
                      className="w-full"
                      size="lg"
                      label="Vote"
                      value={String(lobby?.settings.voteSeconds ?? 45)}
                      renderValue={(value) => formatSeconds(Number(value))}
                      side="bottom"
                      collisionPadding={12}
                      onValueChange={(value) =>
                        value && void patchLobby({ settings: { voteSeconds: Number(value) } })
                      }
                    >
                      {VOTE_OPTIONS.map((seconds) => (
                        <Select.Option key={seconds} value={String(seconds)}>
                          {formatSeconds(seconds)}
                        </Select.Option>
                      ))}
                    </Select>
                    <Switch
                      label="Teensyville"
                      checked={Boolean(lobby?.settings.teensyville)}
                      onCheckedChange={(checked) =>
                        void patchLobby({ settings: { teensyville: checked } })
                      }
                    />
                  </div>
                </Collapsible.DefaultPanel>
              </Collapsible.Root>
              <ScriptSheet />
              <div className="mt-4 flex flex-col gap-2 sm:flex-row sm:flex-wrap">
                <Button
                  className="w-full sm:w-auto"
                  variant="primary"
                  size="lg"
                  disabled={!canStart}
                  onClick={() =>
                    hostToken &&
                    void startRoom(code, hostToken)
                      .then(applyPayload)
                      .catch(fail)
                  }
                >
                  Start game
                </Button>
              </div>
              <p className="mt-2 text-sm text-kumo-subtle">Need 5 to 15 players. {seats.length} seated.</p>
            </LayerCard.Primary>
          </LayerCard>
        </div>
      )}

      {hostView && hostView.phase !== "lobby" && (
        <HostGame code={code} hostToken={hostToken} view={hostView} onPayload={applyPayload} onError={fail} />
      )}

      {(error || roomError) && <p className="text-kumo-danger">{error ?? roomError}</p>}
    </main>
  );
}

function HostGame({
  code,
  hostToken,
  view,
  onPayload,
  onError,
}: {
  code: string;
  hostToken: string;
  view: HostView;
  onPayload: (payload: RoomPayload) => void;
  onError: (error: unknown) => void;
}) {
  const phaseLabel = useMemo(() => {
    if (view.phase === "night") return `Night ${view.nightNumber}`;
    if (view.phase === "dawn") return view.dawnMessage;
    if (view.phase === "gameover") return `${view.winner === "good" ? "Good" : "Evil"} wins`;
    return `Day ${view.dayNumber}`;
  }, [view]);

  const act = (action: Parameters<typeof sendAction>[2]) =>
    void sendAction(code, { hostToken }, action).then(onPayload).catch(onError);

  return (
    <div className="host-game-grid">
      <section className="rounded-3xl border border-kumo-line bg-kumo-base p-3 sm:p-4">
        <div className="mb-3 text-center">
          <div className="phase-banner">{phaseLabel}</div>
          {view.currentNomination && (
            <div className="mt-2 text-xl font-semibold sm:text-2xl">
              {view.currentNomination.nominatorName} nominates {view.currentNomination.nomineeName}
              <div className="text-base text-kumo-subtle sm:text-lg">
                {view.currentNomination.yesCount} yes · need {view.voteThreshold}
              </div>
            </div>
          )}
          {view.onBlock && !view.currentNomination && (
            <div className="mt-2 text-lg sm:text-xl">On the block: {view.onBlock.name} ({view.onBlock.votes})</div>
          )}
          {view.executionMessage && view.phase !== "night" && (
            <div className="mt-2 text-lg sm:text-xl">{view.executionMessage}</div>
          )}
          {view.winReason && <div className="mt-2 text-lg text-kumo-subtle">{view.winReason}</div>}
        </div>
        {view.phase === "night" && <ReadyStatus seats={view.seats} round={view.nightRound} showNames />}
        <TownSquare seats={view.seats} highlightId={view.currentNomination?.nomineeId} />
      </section>
      <aside className="flex flex-col gap-3">
        <LayerCard>
          <LayerCard.Secondary>Host controls</LayerCard.Secondary>
          <LayerCard.Primary>
            <div className="flex flex-col gap-2">
              {view.phase === "discussion" && (
                <>
                  <Button onClick={() => act({ type: view.timer.paused ? "resumeDiscussion" : "pauseDiscussion" })}>
                    {view.timer.paused ? "Resume" : "Pause"}
                  </Button>
                  <Button onClick={() => act({ type: "addDiscussionMinute" })}>+1 min</Button>
                  <Button variant="primary" onClick={() => act({ type: "openNominations" })}>
                    Open nominations
                  </Button>
                </>
              )}
              {(view.phase === "nominations" || view.phase === "discussion") && (
                <Button variant="primary" onClick={() => act({ type: "endDay" })}>
                  End day
                </Button>
              )}
              {view.phase === "night" && (
                <Button variant="primary" onClick={() => act({ type: "skipNightWait" })}>
                  Skip waiting players
                </Button>
              )}
              {view.phase === "gameover" && (
                <Button variant="primary" onClick={() => act({ type: "playAgain" })}>
                  Play again
                </Button>
              )}
              <Collapsible.Root>
                <Collapsible.DefaultTrigger>More controls</Collapsible.DefaultTrigger>
                <Collapsible.DefaultPanel>
                  <Button className="w-full" onClick={() => act({ type: "advancePhase" })}>
                    Advance
                  </Button>
                </Collapsible.DefaultPanel>
              </Collapsible.Root>
            </div>
          </LayerCard.Primary>
        </LayerCard>
        {view.grimoire && (
          <Collapsible.Root defaultOpen>
            <Collapsible.DefaultTrigger>Grimoire</Collapsible.DefaultTrigger>
            <Collapsible.DefaultPanel>
              <div className="flex flex-col gap-2">
                {view.grimoire.map((seat) => (
                  <div key={seat.playerId} className="flex items-center justify-between gap-2 text-sm">
                    <span className="truncate">{seat.name}</span>
                    <span className="flex items-center gap-2">
                      <RoleToken role={seat.role} size="sm" />
                      {seat.roleName}
                      {seat.isDrunk ? " (Drunk)" : ""}
                    </span>
                  </div>
                ))}
              </div>
            </Collapsible.DefaultPanel>
          </Collapsible.Root>
        )}
        <Collapsible.Root>
          <Collapsible.DefaultTrigger>Log</Collapsible.DefaultTrigger>
          <Collapsible.DefaultPanel>
            <div className="flex max-h-64 flex-col gap-1 overflow-auto text-sm">
              {[...view.publicLog].reverse().map((entry) => (
                <div key={entry.id}>{entry.text}</div>
              ))}
            </div>
          </Collapsible.DefaultPanel>
        </Collapsible.Root>
        <ScriptSheet />
      </aside>
    </div>
  );
}

function phaseName(view: HostView) {
  switch (view.phase) {
    case "lobby":
      return "Lobby";
    case "night":
      return `Night ${view.nightNumber}`;
    case "dawn":
      return "Dawn";
    case "discussion":
      return `Day ${view.dayNumber}`;
    case "nominations":
      return "Nominations";
    case "voting":
      return "Voting";
    case "execution":
      return "Execution";
    case "gameover":
      return view.winner === "good" ? "Good wins" : "Evil wins";
    default: {
      const exhaustive: never = view.phase;
      return exhaustive;
    }
  }
}

function formatSeconds(seconds: number): string {
  if (seconds < 60) return `${seconds}s`;
  const minutes = seconds / 60;
  return Number.isInteger(minutes) ? `${minutes} min` : `${seconds}s`;
}
