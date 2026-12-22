import { useState } from "react";
import { ArrowsIn, Check, Eye, FolderSimple, HandTap, Plus, Stack, TextAa, TextT, X } from "@phosphor-icons/react";
import Section from "../components/Section/Section.jsx";
import Glass from "../components/Glass/Glass.jsx";
import SortableList from "../components/SortableList/SortableList.jsx";
import SizePicker from "../components/SizePicker/SizePicker.jsx";
import { kindOfTile } from "../components/Tile/size.js";
import { CONTROLS, GRAPH_HOURS, canInline, chooseControls, graphHoursOf, possibleControls, setInline, visibleControls } from "../components/Tile/controls.js";
import { GESTURES, TOGGLE_TEXT, actionsOf, powerDefault } from "../components/Tile/tapActions.js";
import { COLOR_NAMES, TAB_COLORS } from "../components/Background/Background.jsx";
import TextField from "../components/controls/TextField/TextField.jsx";
import ListGroup from "../components/ListGroup/ListGroup.jsx";
import Segmented from "../components/controls/Segmented/Segmented.jsx";
import Switch from "../components/controls/Switch/Switch.jsx";
import { COVER_KINDS, coverKindOf } from "../hass/covers.js";
import Select from "../components/controls/Select/Select.jsx";
import { NO_REMOTE, remoteOf } from "../hass/appletv.js";
import { useHass } from "../hass/HassContext.jsx";
import { useGoBack, useNavigate } from "../hass/navigation.js";
import { domainOf, entityName, mediaCan } from "../hass/selectors.js";
import { contentOptions } from "../hass/content.js";
import { entityIcon } from "../icons/index.js";
import SettingsF1Page from "./SettingsF1Page.jsx";
import Guard from "../components/Guard/Guard.jsx";
import SettingsHeadingPage from "./SettingsHeadingPage.jsx";
import { isF1, isHeading, splitBundle, withOption, tileName, inOrder, tabsFrom, moveTile, removeTile, updateTile } from "../settings/layout.js";
import { useSettings } from "../settings/store.js";
import { SizeFields, DangerButton, IconPicker, SettingsScreen, RowIcon, FieldRow, settingsPath } from "./parts.jsx";

// If the options of a tile cannot be shown, you can still remove it.
export default function SettingsTilePage(props) {
  const { hass } = useHass();
  const { tabId, groupId, tileId } = props;
  const back = useGoBack(settingsPath(tabId, groupId));
  return (
    <Guard
      name="the options of a tile" watch={[useSettings().values]}
      fallback={(
        <SettingsScreen title="Tegel" backTo={settingsPath(tabId, groupId)}>
          <Section note="De opties van deze tegel kunnen niet getoond worden. Het apparaat zelf blijft gewoon in Home Assistant bestaan.">
            <DangerButton
              label="Tegel weghalen"
              onClick={() => {
                back();
                removeTile(hass, tabId, groupId, tileId);
              }}
            />
          </Section>
        </SettingsScreen>
      )}
    >
      <TileOptions {...props} />
    </Guard>
  );
}

// Gear › tab › group › a tile. Only options that do something for this entity.
function TileOptions({ tabId, groupId, tileId }) {
  const { hass } = useHass();
  const { values } = useSettings();
  const tabs = tabsFrom(values);
  const tile = tabs.find((t) => t.id === tabId)?.groups.find((g) => g.id === groupId)?.tiles.find((x) => x.id === tileId);
  const e = tile && hass.states[tile.entity];
  const [part, setPart] = useState("size");
  if (isHeading(tile)) return <SettingsHeadingPage heading={tile} ids={{ tabId, groupId, tileId }} />;
  if (isF1(tile)) return <SettingsF1Page block={tile} ids={{ tabId, groupId, tileId }} />;
  const update = (fn) => updateTile(hass, tabId, groupId, tileId, fn);
  const props = { hass, tile, e, tabs, values, ids: { tabId, groupId, tileId }, update, set: (key, value) => update((x) => withOption(x, key, value)) };
  const parts = [
    { value: "size", label: "Formaat" }, { value: "look", label: "Uiterlijk" },
    e && { value: "touch", label: "Aanraken" }, { value: "more", label: "Meer" },
  ].filter(Boolean);

  return (
    <SettingsScreen title={tile && tileName(hass, tile)} subtitle={tile?.members ? "Gegroepeerde kaart" : tile?.entity} backTo={settingsPath(tabId, groupId)} exists={Boolean(tile)}>
      {tile && (
        <>
          <SizePicker tile={tile} onChange={(size) => update(({ inline: _i, ...x }) => ({ ...x, ...size }))} />
          <Segmented label="Onderdeel" value={part} options={parts} onChange={setPart} />
          {part === "size" && <SizePanel {...props} />}
          {part === "look" && <LookPanel {...props} />}
          {part === "touch" && <TouchPanel {...props} />}
          {part === "more" && <MorePanel {...props} />}
        </>
      )}
    </SettingsScreen>
  );
}

// How large, and which controls are in it.
function SizePanel({ hass, tile, e, ids, update }) {
  const navigate = useNavigate();
  const back = useGoBack(settingsPath(ids.tabId, ids.groupId));
  const can = possibleControls(e);
  const included = visibleControls(tile, e);
  const row = (b) => (
    <>
      <span className="list-row-label">{CONTROLS[b]}</span>
      <Switch
        checked={included.includes(b)} label={CONTROLS[b]}
        onChange={(on) => update((x) => chooseControls(x, e, on ? (x.inline ? [b] : [...included, b]) : included.filter((y) => y !== b)))}
      />
    </>
  );
  const excluded = can.filter((b) => !included.includes(b));
  return (
    <>
      <Section title="Formaat" note="Sleep aan de blauwe hoek hierboven, of kies hier.">
        <SizeFields tiles={[tile]} onChange={(size) => update(({ inline: _i, ...x }) => ({ ...x, ...size }))} />
        {(tile.columns || tile.rows || tile.controls || tile.inline) && (
          <ListGroup rows={[{ icon: ArrowsIn, tone: "gray", label: "Terug naar standaardformaat", onClick: () => update(({ columns: _k, rows: _r, controls: _b, inline: _i, ...x }) => x) }]} />
        )}
      </Section>
      {can.length > 0 && (
        <Section title={can.join() === "graph" ? "In de tegel" : "Bediening in de tegel"} note={tile.inline ? "Inline: één bediening naast de naam, op volle breedte. Kies je een andere, dan wisselt hij." : "Zet je iets aan, dan groeit de tegel mee. Maak je hem zelf hoger, dan komt het volgende vanzelf in beeld."}>
          {canInline(e) && (
            <Segmented
              label="Plaats van de bediening" value={tile.inline ? "inline" : "below"}
              options={[{ value: "below", label: "Onderkant" }, { value: "inline", label: "Inline" }]}
              onChange={(v) => update((x) => setInline(x, e, v === "inline"))}
            />
          )}
          {included.length > 0 && (
            <SortableList items={included.map((b) => ({ id: b, label: CONTROLS[b] }))} renderRow={(b) => row(b.id)} onReorder={(list) => update((x) => chooseControls(x, e, list))} />
          )}
          {excluded.length > 0 && <Glass className="list-group">{excluded.map((b) => <div key={b} className="list-row">{row(b)}</div>)}</Glass>}
        </Section>
      )}
      {included.includes("graph") && (
        <Section title="Periode van de grafiek" note="Hoe hoger de tegel, hoe hoger de grafiek. Laagste, hoogste en de waarde per moment zie je in het detailblad.">
          <Segmented label="Periode van de grafiek" value={graphHoursOf(tile)} options={GRAPH_HOURS} onChange={(h) => update((x) => withOption(x, "graphHours", h === 24 ? undefined : h))} />
        </Section>
      )}
      {tile.members && (
        <Section title="In deze kaart" note="Tik op een naam om hem te wijzigen. Een losse tegel uit dezelfde groep die je kiest, verhuist hierheen.">
          {tile.members.length > 0 && (
            <SortableList
              items={tile.members.map((l) => ({ ...l, label: tileName(hass, l) }))}
              onReorder={(order) => update((x) => ({ ...x, members: inOrder(x.members, order) }))}
              renderRow={(l) => (
                <>
                  <RowIcon icon={entityIcon(l.entity, hass.states[l.entity], l.icon)} tone="blue" />
                  <span className="member-name">
                    <TextField
                      label={`Naam van ${l.label}`} value={l.name ?? ""} placeholder={tileName(hass, { entity: l.entity })}
                      onChange={(t) => update((x) => ({ ...x, members: x.members.map((y) => (y.id === l.id ? withOption(y, "name", t) : y)) }))}
                    />
                  </span>
                </>
              )}
            />
          )}
          <ListGroup
            rows={[
              { icon: Plus, tone: "green", label: "Apparaten kiezen", onClick: () => navigate(settingsPath(ids.tabId, ids.groupId, ids.tileId, "members")) },
              tile.members.length > 0 && {
                icon: Stack, tone: "gray", label: "Weer los zetten",
                onClick: () => {
                  back();
                  splitBundle(hass, ids.tabId, ids.groupId, ids.tileId);
                },
              },
            ].filter(Boolean)}
          />
        </Section>
      )}
    </>
  );
}

// Name, text below it, color and icon.
function LookPanel({ hass, tile, e, update, set }) {
  const kind = kindOfTile(tile);
  const content = tile.content;
  const options = e ? contentOptions(hass, e) : [];
  const setContent = (list) => update(({ content: _removed, ...x }) => (list ? { ...x, content: list } : x));
  const graph = visibleControls(tile, e).includes("graph");
  const ownColor = graph || e && ["toggle", "cover", "vacuum"].includes(kind) && domainOf(tile.entity) !== "light";
  return (
    <>
      <Section title="Naam" note={tile.members ? undefined : "Laat leeg voor de naam uit Home Assistant."}>
        <FieldRow icon={TextAa} label="Naam" value={tile.name ?? ""} placeholder={tileName(hass, { ...tile, name: "" })} onChange={(t) => set("name", t)} />
      </Section>
      {e && (
        <Section title="Tekst onder de naam" note={content?.length ? "Meldt het apparaat iets even niet, dan blijft het weg." : undefined}>
          <Segmented
            label="Tekst onder de naam" value={!content ? "default" : content.length ? "custom" : "none"}
            options={[{ value: "default", label: "Standaard" }, { value: "custom", label: "Zelf kiezen" }, { value: "none", label: "Geen" }]}
            onChange={(v) => setContent({ custom: content?.length ? content : ["state"], none: [] }[v])}
          />
          {content?.length > 0 && (
            <ListGroup
              rows={[...options].map((o) => ({
                icon: TextT, tone: content.includes(o.id) ? "blue" : "gray", label: o.label,
                value: (
                  <Switch
                    checked={content.includes(o.id)} label={o.label}
                    onChange={(on) => setContent(on ? [...content, o.id] : content.filter((x) => x !== o.id))}
                  />
                ),
              }))}
            />
          )}
        </Section>
      )}
      {ownColor && (
        <Section title={graph ? "Kleur van de grafiek" : "Kleur als hij aan is"}>
          <div className="settings-colors" role="radiogroup" aria-label="Kleur">
            <button type="button" role="radio" aria-checked={!tile.color} aria-label="Automatisch" className="is-auto" style={{ "--color": "var(--gray)" }} onClick={() => set("color", undefined)}>A</button>
            {TAB_COLORS.map((k) => (
              <button key={k} type="button" role="radio" aria-label={COLOR_NAMES[k]} aria-checked={tile.color === k} style={{ "--color": `var(--${k})` }} onClick={() => set("color", k)} />
            ))}
          </div>
        </Section>
      )}
      {e && domainOf(tile.entity) === "cover" && (
        <Section title="Soort" note="Home Assistant meldt het soort zelf (device_class); hier kun je het voor deze tegel veranderen. Het bepaalt icoon, pijlen en de tekening in het detailblad.">
          <Select
            label="Soort" value={tile.coverType ?? null}
            options={[{ value: null, label: `Automatisch (${COVER_KINDS.find((k) => k.id === coverKindOf(e))?.label})` }, ...COVER_KINDS.map((k) => ({ value: k.id, label: k.label }))]}
            onChange={(v) => set("coverType", v ?? undefined)}
          />
        </Section>
      )}
      {e && domainOf(tile.entity) === "media_player" && <RemoteChoice hass={hass} tile={tile} e={e} set={set} />}
      <Section title="Icoon">
        <IconPicker
          selected={tile.icon} automatic={entityIcon(tile.entity ?? tile.members[0]?.entity ?? "", e, undefined, tileName(hass, tile), tile.coverType)} onChange={(id) => set("icon", id)}
        />
      </Section>
    </>
  );
}

// Media player: which remote entity belongs to it (apps, remote and typing in the detail sheet need it).
function RemoteChoice({ hass, tile, e, set }) {
  const found = remoteOf(hass, e, { ...tile, remote: undefined });
  const remotes = Object.values(hass.states).filter((s) => s.entity_id.startsWith("remote."));
  if (!found && !remotes.length && !tile.remote) return null;
  return (
    <Section title="Afstandsbediening" note="Voor een Apple TV of ander streamingkastje: de remote-entiteit van hetzelfde apparaat. Zonder remote zie je in het detailblad geen knoppen.">
      <Select
        label="Afstandsbediening" value={tile.remote ?? null}
        options={[
          { value: null, label: found ? `Automatisch (${found.entity_id})` : "Automatisch (niets gevonden)" },
          { value: NO_REMOTE, label: "Geen" },
          ...remotes.map((r) => ({ value: r.entity_id, label: `${entityName(r)} (${r.entity_id})` })),
        ]}
        onChange={(v) => set("remote", v ?? undefined)}
      />
    </Section>
  );
}

// What happens on tap, icon tap, hold and double tap.
function TouchPanel({ tile, e, tabs, values, update, set }) {
  const { hass } = useHass();
  const kind = kindOfTile(tile);
  const actionName = (action) =>
    ({ toggle: TOGGLE_TEXT[kind], power: "Aan of uit", detail: "Bediening openen", ha: "Home Assistant-venster", none: "Niets" })[action] ?? `Naar ${tabs.find((t) => `tab:${t.id}` === action)?.name ?? "tabblad"}`;
  const canPower = kind === "media" && e && mediaCan(e).power; // a media player that can be switched on and off
  const defaults = powerDefault(hass, e);
  const choices = [TOGGLE_TEXT[kind] && "toggle", canPower && "power", "detail", "ha", ...tabs.map((t) => `tab:${t.id}`), "none"].filter(Boolean);
  const setAction = (gesture, action) =>
    update(({ actions, ...x }) => {
      const next = withOption(actions ?? {}, gesture, action ?? undefined);
      return Object.keys(next).length ? { ...x, actions: next } : x;
    });
  const now = actionsOf(tile, defaults);
  return (
    <div className="touch-panel">
      <Section title="Aanraken" note="Bediening openen: het blad met alles wat dit apparaat kan, zoals helderheid en kleur.">
        <ListGroup
          rows={GESTURES.map(([gesture, label]) => {
            const { [gesture]: _removed, ...rest } = tile.actions ?? {};
            const fallback = actionsOf({ ...tile, actions: rest }, defaults)[gesture];
            return {
              label,
              value: (
                <Select
                  label={label} value={tile.actions?.[gesture] ?? null} onChange={(action) => setAction(gesture, action)}
                  options={[
                    { value: null, label: actionName(fallback) },
                    ...choices.map((k) => ({ value: k, label: k === fallback ? `${actionName(k)} (altijd)` : actionName(k) })),
                  ]}
                />
              ),
            };
          })}
        />
        {kind === "toggle" && (
          <ListGroup rows={[{ icon: HandTap, tone: "blue", label: "Tikken en lang indrukken omdraaien", onClick: () => update((x) => ({ ...x, actions: { ...x.actions, tap: now.hold, hold: now.tap } })) }]} />
        )}
      </Section>
      {kind === "action" && (
        <Section note="Je moet dan twee keer tikken. Handig voor bijvoorbeeld de garagepoort.">
          <ListGroup rows={[{ icon: Check, tone: "orange", label: "Eerst bevestigen", value: <Switch checked={Boolean(tile.confirm)} label="Eerst bevestigen" onChange={(v) => set("confirm", v)} /> }]} />
        </Section>
      )}
    </div>
  );
}

// Where the tile is, when you see it, and removing it.
export function MorePanel({ hass, tile, tabs, ids: { tabId, groupId, tileId }, set }) {
  const navigate = useNavigate();
  const back = useGoBack(settingsPath(tabId, groupId));
  const condition = tile.showIf;
  const conditionEntity = condition && hass.states[condition.entity];
  return (
    <>
      <Section title="Plek">
        <ListGroup
          rows={[{
            icon: FolderSimple, tone: "teal", label: "Staat in",
            value: (
              <Select
                label="Staat in" value={`${tabId}/${groupId}`}
                options={tabs.flatMap((t) => t.groups.map((g) => ({ value: `${t.id}/${g.id}`, label: `${t.name} › ${g.name || "zonder naam"}` })))}
                onChange={(to) => {
                  if (!to || to === `${tabId}/${groupId}`) return;
                  back();
                  moveTile(hass, tabId, groupId, tileId, to);
                }}
              />
            ),
          }]}
        />
      </Section>
      <Section title="Alleen tonen als" note={condition ? `${isF1(tile) ? "Het blok" : "De tegel"} verschijnt alleen zolang deze stand klopt.` : "Bijvoorbeeld: ovenknoppen alleen als de oven draait."}>
        <ListGroup rows={[{ icon: Eye, tone: "blue", label: condition ? (conditionEntity ? entityName(conditionEntity) : condition.entity) : "Altijd tonen", onClick: () => navigate(settingsPath(tabId, groupId, tileId, "condition")) }]} />
        {condition && (
          <>
            <FieldRow icon={Eye} label="heeft stand" value={condition.state} placeholder={conditionEntity?.state} onChange={(t) => t && set("showIf", { ...condition, state: t })} />
            {conditionEntity && <p className="section-note">Stand op dit moment: {conditionEntity.state}</p>}
            <ListGroup rows={[{ icon: X, tone: "gray", label: "Voorwaarde weghalen", onClick: () => set("showIf", undefined) }]} />
          </>
        )}
      </Section>
      <Section note={isF1(tile) ? undefined : "Het apparaat zelf blijft gewoon in Home Assistant bestaan."}>
        <DangerButton
          label={isF1(tile) ? "Blok weghalen" : "Tegel weghalen"}
          onClick={() => {
            back();
            removeTile(hass, tabId, groupId, tileId);
          }}
        />
      </Section>
    </>
  );
}
