import { Collapsible } from "@fldr/ui";
import { RoleToken } from "@/components/RoleToken";
import { DEMON_IDS, MINION_IDS, OUTSIDER_IDS, ROLES, TOWNSFOLK_IDS } from "@/engine/roles";
import type { RoleId, RoleType } from "@/engine/types";

const GROUPS: { type: RoleType; ids: RoleId[] }[] = [
  { type: "townsfolk", ids: TOWNSFOLK_IDS },
  { type: "outsider", ids: OUTSIDER_IDS },
  { type: "minion", ids: MINION_IDS },
  { type: "demon", ids: DEMON_IDS },
];

export function ScriptList() {
  return (
    <div className="flex flex-col gap-4">
      {GROUPS.map((group) => (
        <section key={group.type}>
          <h3 className="mb-2 text-xs uppercase tracking-[0.18em] text-kumo-subtle">{group.type}</h3>
          <div className="flex flex-col gap-2">
            {group.ids.map((id) => (
              <div key={id} className="flex items-start gap-3">
                <RoleToken role={id} size="sm" />
                <div>
                  <div className="font-medium">{ROLES[id].name}</div>
                  <p className="text-sm text-kumo-subtle">{ROLES[id].ability}</p>
                </div>
              </div>
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}

export function ScriptSheet() {
  return (
    <Collapsible.Root className="script-sheet">
      <Collapsible.DefaultTrigger>Trouble Brewing script</Collapsible.DefaultTrigger>
      <Collapsible.DefaultPanel>
        <ScriptList />
      </Collapsible.DefaultPanel>
    </Collapsible.Root>
  );
}
