import { useEffect, useMemo, useState } from "react";
import { useParams } from "react-router-dom";
import { CheckCircle, Eye, EyeSlash } from "@phosphor-icons/react";
import { Button, Collapsible, LayerCard, Select, Text } from "@fldr/ui";
import { ReadyButton } from "@/components/ReadyButton";
import { ReadyStatus } from "@/components/ReadyStatus";
import { RoleToken } from "@/components/RoleToken";
import { ScriptList, ScriptSheet } from "@/components/ScriptSheet";
import { TownSquare } from "@/components/TownSquare";
import { sendAction } from "@/lib/api";
import { loadPlayer } from "@/lib/session";
import { useCompletedRound } from "@/lib/useCompletedRound";
import { useCountdown } from "@/lib/useCountdown";
import { formatMs, useRoom } from "@/lib/useRoom";
import type { PlayerView } from "@/engine/types";

export default function PlayPage() {
  const { code: raw = "" } = useParams();
  const code = raw.toUpperCase();
  const [token, setToken] = useState<string | null>(null);
  const [hidden, setHidden] = useState(false);
  const [picks, setPicks] = useState<string[]>([]);
  const [tab, setTab] = useState<"table" | "journal" | "script">("table");
  const [error, setError] = useState<string | null>(null);
  const [pendingKey, setPendingKey] = useState<string | null>(null);

  useEffect(() => {
    setToken(loadPlayer(code)?.token ?? null);
  }, [code]);

  const { lobby, view, error: roomError, applyPayload } = useRoom(code, { playerToken: token ?? undefined });
  const playerView = view && "you" in view ? (view as PlayerView) : null;
  const remainingMs = useCountdown(playerView?.timer);

  const act = async (action: Parameters<typeof sendAction>[2]) => {
    if (!token) return;
    try {
      const payload = await sendAction(code, { playerToken: token }, action);
      applyPayload(payload);
      setPicks([]);
      setError(null);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Action failed");
    }
  };

  const prompt = playerView?.you.nightPrompt;
  const chooseCount = prompt?.chooseCount ?? 1;
  const completedRound = useCompletedRound(playerView?.nightRound ?? null);

  // Keyed to this exact prompt, so a pending tap never carries over to the next one.
  const promptKey = prompt ? `${playerView?.nightNumber}:${playerView?.nightRound}:${prompt.kind}` : null;
  const tapped = promptKey !== null && pendingKey === promptKey;
  const seats =
    playerView?.seats.map((seat) =>
      tapped && seat.id === playerView.you.playerId ? { ...seat, ready: true } : seat,
    ) ?? [];

  const confirmNight = async (action: Parameters<typeof sendAction>[2]) => {
    setPendingKey(promptKey);
    await act(action);
    setPendingKey(null);
  };

  const livingTargets = useMemo(
    () => playerView?.seats.filter((s) => !(prompt?.forbiddenIds ?? []).includes(s.id)) ?? [],
    [playerView, prompt],
  );

  if (!token) {
    return (
      <main className="page-shell grid min-h-dvh place-items-center text-center">
        Join this room first from the home screen or the invite link.
      </main>
    );
  }

  return (
    <main className="page-shell page-shell-narrow flex min-h-dvh flex-col">
      <header className="flex items-center justify-between gap-3 py-1">
        <div className="min-w-0">
          <Text variant="secondary">{code}</Text>
          <div className="truncate font-semibold">
            {playerView?.you.name ?? lobby?.seats.find((s) => s.connected)?.name ?? "Player"}
          </div>
        </div>
        {playerView && playerView.timer.kind !== "none" && (
          <div className="phone-timer">
            <span>{playerView.timer.kind}</span>
            <strong>{formatMs(remainingMs)}</strong>
          </div>
        )}
      </header>

      {(!playerView || playerView.phase === "lobby") && (
        <div className="py-3">
          <LayerCard>
            <LayerCard.Secondary>Lobby</LayerCard.Secondary>
            <LayerCard.Primary>
              <p className="text-kumo-subtle">Waiting for the host to start. Stay on this screen.</p>
              <div className="mt-3 flex flex-col gap-1">
                {lobby?.seats.map((seat) => (
                  <div key={seat.id} className="lobby-row">
                    <span>{seat.name}</span>
                    {!seat.connected && <span className="text-xs text-kumo-subtle">Away</span>}
                  </div>
                ))}
              </div>
              <ScriptSheet />
            </LayerCard.Primary>
          </LayerCard>
        </div>
      )}

      {playerView && playerView.phase !== "lobby" && (
        <>
          <button className="role-card" aria-pressed={!hidden} onClick={() => setHidden((v) => !v)}>
            <div className="role-card-head">
              <RoleToken
                role={
                  playerView.phase === "gameover" && playerView.you.actualRole
                    ? playerView.you.actualRole
                    : playerView.you.believedRole
                }
                size="lg"
              />
              <div className="min-w-0">
                <div className="role-card-eyebrow">Your role</div>
                <div className="role-card-name">{hidden ? "Hidden" : playerView.you.believedRoleName}</div>
                <div className="role-card-hint">
                  {hidden ? <Eye size={14} aria-hidden /> : <EyeSlash size={14} aria-hidden />}
                  {hidden ? "Tap to reveal" : "Tap to hide"}
                </div>
              </div>
            </div>
            {!hidden && (
              <div className="role-card-body">
                <p className="text-kumo-subtle">{playerView.you.believedAbility}</p>
                {playerView.you.teammates.length > 0 && (
                  <p className="mt-2 text-sm">
                    Evil: {playerView.you.teammates.map((t) => t.name).join(", ")}
                  </p>
                )}
                {playerView.you.bluffs.length > 0 && (
                  <p className="mt-1 text-sm">Bluffs: {playerView.you.bluffs.join(", ")}</p>
                )}
                {playerView.phase === "gameover" && playerView.you.actualRoleName && (
                  <p className="mt-2">You were the {playerView.you.actualRoleName}.</p>
                )}
              </div>
            )}
          </button>

          <div className="tab-row" role="tablist">
            {(["table", "journal", "script"] as const).map((key) => (
              <button
                key={key}
                role="tab"
                aria-selected={tab === key}
                className={tab === key ? "tab is-active" : "tab"}
                onClick={() => setTab(key)}
              >
                {key === "table" ? "Town" : key === "journal" ? "Journal" : "Script"}
              </button>
            ))}
          </div>

          {tab === "table" && (
            <div className="py-3">
              {playerView.phase === "night" && <ReadyStatus seats={seats} round={playerView.nightRound} showNames={false} />}
              <TownSquare seats={seats} highlightId={playerView.currentNomination?.nomineeId} />
              {(playerView.phase === "dawn" ? playerView.dawnMessage : playerView.executionMessage) && (
                <p className="phase-note">
                  {playerView.phase === "dawn" ? playerView.dawnMessage : playerView.executionMessage}
                </p>
              )}
              {playerView.phase === "gameover" && (
                <div className="mt-3 flex flex-col gap-2">
                  {playerView.seats.map((seat) => (
                    <div key={seat.id} className="flex items-center justify-between gap-2 rounded-xl bg-kumo-tint px-3 py-2 text-sm">
                      <span className="truncate">{seat.name}</span>
                      <span className="flex shrink-0 items-center gap-2">
                        {seat.revealedRole && <RoleToken role={seat.revealedRole} size="sm" />}
                        {seat.revealedRoleName}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {tab === "journal" && (
            <div className="flex flex-col gap-2 py-3">
              {[...playerView.you.journal].reverse().map((entry) => (
                <div key={entry.id} className="journal-entry">
                  {entry.text}
                </div>
              ))}
            </div>
          )}

          {tab === "script" && (
            <div className="py-3">
              <ScriptList />
            </div>
          )}

          <div className="phone-dock mt-auto flex flex-col gap-2">
            {playerView.phase === "night" && prompt && (
              <NightPanel
                prompt={prompt}
                picks={picks}
                targets={livingTargets}
                seats={seats}
                completedRound={completedRound}
                ready={seats.some((seat) => seat.id === playerView.you.playerId && seat.ready)}
                chooseCount={chooseCount}
                believedRole={playerView.you.believedRole}
                onPick={(id) =>
                  setPicks((current) =>
                    current.includes(id)
                      ? current.filter((x) => x !== id)
                      : [...current, id].slice(-chooseCount),
                  )
                }
                onConfirm={() => {
                  if (prompt.kind === "choose") void confirmNight({ type: "nightChoose", targetIds: picks });
                  else if (prompt.kind === "sleep") void confirmNight({ type: "nightReady" });
                  else void confirmNight({ type: "nightConfirm" });
                }}
              />
            )}

            {playerView.phase === "dawn" && (
              <div className="ready-done" role="status">
                <CheckCircle size={24} weight="fill" aria-hidden />
                Night complete, look up
              </div>
            )}

            {playerView.you.canUseSlayer && (
              <SlayerPanel
                seats={playerView.seats}
                onShoot={(targetId) => void act({ type: "slayerShot", targetId })}
              />
            )}

            {playerView.you.canNominate && (
              <TargetSelect
                label="Nominate"
                seats={playerView.seats.filter((s) => !s.beenNominatedToday && s.id !== playerView.you.playerId)}
                onPick={(targetId) => void act({ type: "nominate", targetId })}
              />
            )}

            {playerView.phase === "voting" && (
              <div className="grid grid-cols-2 gap-2">
                <Button
                  variant="primary"
                  size="lg"
                  disabled={!playerView.you.canVote}
                  onClick={() => void act({ type: "vote", yes: true })}
                >
                  Vote yes
                </Button>
                <Button
                  size="lg"
                  disabled={!playerView.you.canVote}
                  onClick={() => void act({ type: "vote", yes: false })}
                >
                  Vote no
                </Button>
              </div>
            )}

            {playerView.phase === "gameover" && (
              <p className="text-center">
                {playerView.winner === "good" ? "Good wins" : "Evil wins"}. {playerView.winReason}
              </p>
            )}
            {(error || roomError) && <p className="text-kumo-danger">{error ?? roomError}</p>}
          </div>
        </>
      )}
    </main>
  );
}

function NightPanel({
  prompt,
  picks,
  targets,
  seats,
  completedRound,
  ready,
  chooseCount,
  believedRole,
  onPick,
  onConfirm,
}: {
  prompt: NonNullable<PlayerView["you"]["nightPrompt"]>;
  picks: string[];
  targets: PlayerView["seats"];
  seats: PlayerView["seats"];
  completedRound: number | null;
  ready: boolean;
  chooseCount: number;
  believedRole: PlayerView["you"]["believedRole"];
  onPick: (id: string) => void;
  onConfirm: () => void;
}) {
  return (
    <LayerCard>
      <LayerCard.Secondary>{prompt.title}</LayerCard.Secondary>
      <LayerCard.Primary>
        <div className="mb-3 flex items-start gap-3">
          <RoleToken role={believedRole} size="sm" />
          <p className="text-sm text-kumo-subtle">{prompt.body}</p>
        </div>
        {prompt.infoLines?.map((line) => (
          <p key={line} className="font-medium">
            {line}
          </p>
        ))}
        {prompt.evilInfo && (
          <div className="text-sm">
            {prompt.evilInfo.demonName && <p>Demon: {prompt.evilInfo.demonName}</p>}
            {prompt.evilInfo.minionNames && <p>Minions: {prompt.evilInfo.minionNames.join(", ") || "none"}</p>}
            {prompt.evilInfo.bluffs && <p>Bluffs: {prompt.evilInfo.bluffs.join(", ")}</p>}
          </div>
        )}
        {prompt.grimoire && (
          <Collapsible.Root className="mb-2">
            <Collapsible.DefaultTrigger>Grimoire</Collapsible.DefaultTrigger>
            <Collapsible.DefaultPanel>
              <div className="max-h-40 overflow-auto text-sm">
                {prompt.grimoire.map((seat) => (
                  <div key={seat.playerId} className="flex items-center gap-2 py-1">
                    <RoleToken role={seat.role} size="sm" />
                    {seat.name}: {seat.roleName}
                  </div>
                ))}
              </div>
            </Collapsible.DefaultPanel>
          </Collapsible.Root>
        )}
        {!ready && prompt.kind === "choose" && chooseCount === 1 && (
          <Select
            className="w-full"
            size="lg"
            label="Choose a player"
            placeholder="Select a player"
            value={picks[0] ?? null}
            renderValue={(id) => targets.find((seat) => seat.id === id)?.name ?? "Choose a player"}
            onValueChange={(value) => {
              if (typeof value === "string" && picks[0] !== value) onPick(value);
            }}
          >
            {targets.map((seat) => (
              <Select.Option key={seat.id} value={seat.id}>
                {seat.name}
              </Select.Option>
            ))}
          </Select>
        )}
        {!ready && prompt.kind === "choose" && chooseCount !== 1 && (
          <div className="mb-2 grid grid-cols-2 gap-2">
            {targets.map((seat) => (
              <Button
                key={seat.id}
                variant={picks.includes(seat.id) ? "primary" : "secondary"}
                onClick={() => onPick(seat.id)}
              >
                {seat.name}
              </Button>
            ))}
          </div>
        )}
        <ReadyButton
          kind={prompt.kind}
          ready={ready}
          completedRound={completedRound}
          waitingCount={seats.filter((seat) => !seat.ready).length}
          disabled={prompt.kind === "choose" && picks.length !== chooseCount}
          onConfirm={onConfirm}
        />
      </LayerCard.Primary>
    </LayerCard>
  );
}

function TargetSelect({
  label,
  seats,
  onPick,
}: {
  label: string;
  seats: PlayerView["seats"];
  onPick: (id: string) => void;
}) {
  const [value, setValue] = useState<string | null>(null);
  return (
    <div className="flex flex-col gap-2">
      <Select
        className="w-full"
        size="lg"
        label={label}
        placeholder="Choose a player"
        value={value}
        renderValue={(id) => seats.find((seat) => seat.id === id)?.name ?? "Choose a player"}
        onValueChange={(next) => {
          if (typeof next === "string") setValue(next);
        }}
      >
        {seats.map((seat) => (
          <Select.Option key={seat.id} value={seat.id}>
            {seat.name}
          </Select.Option>
        ))}
      </Select>
      <Button variant="primary" disabled={!value} onClick={() => value && onPick(value)}>
        Confirm {label.toLowerCase()}
      </Button>
    </div>
  );
}

function SlayerPanel({
  seats,
  onShoot,
}: {
  seats: PlayerView["seats"];
  onShoot: (id: string) => void;
}) {
  const [open, setOpen] = useState(false);
  if (!open) {
    return (
      <Button variant="outline" onClick={() => setOpen(true)}>
        Claim Slayer
      </Button>
    );
  }
  return <TargetSelect label="Slayer shot" seats={seats} onPick={onShoot} />;
}
