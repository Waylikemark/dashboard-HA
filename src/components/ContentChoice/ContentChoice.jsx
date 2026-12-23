import { TextT } from "@phosphor-icons/react";
import ListGroup from "../ListGroup/ListGroup.jsx";
import SortableList from "../SortableList/SortableList.jsx";
import Segmented from "../controls/Segmented/Segmented.jsx";
import Switch from "../controls/Switch/Switch.jsx";
import { contentChoice } from "../../hass/content.js";
import { useHass } from "../../hass/HassContext.jsx";
import { RowIcon } from "../../pages/parts.jsx";

// Which text is shown for an entity (tile, badge, subtitle): the default, nothing, or parts of your choice in your order.
// content: undefined = default, [] = nothing. What you chose is on top and can be dragged; the rest is below it.
export default function ContentChoice({ e, content, label, none, onChange }) {
  const { hass } = useHass();
  const { chosen, rest } = contentChoice(hass, e, content);
  const toggle = (o, on) => <Switch checked={on} label={o.label} onChange={(next) => onChange(next ? [...content, o.id] : content.filter((x) => x !== o.id))} />;
  return (
    <>
      <Segmented
        label={label} value={!content ? "default" : content.length ? "custom" : "none"}
        options={[{ value: "default", label: "Standaard" }, { value: "custom", label: "Zelf kiezen" }, { value: "none", label: none }]}
        onChange={(v) => onChange({ custom: content?.length ? content : ["state"], none: [] }[v])}
      />
      {chosen.length > 0 && (
        <>
          <SortableList
            items={chosen} onReorder={onChange}
            renderRow={(o) => <><RowIcon icon={TextT} tone="blue" /><span className="list-row-label">{o.label}</span>{toggle(o, true)}</>}
          />
          {rest.length > 0 && <ListGroup rows={rest.map((o) => ({ icon: TextT, tone: "gray", label: o.label, value: toggle(o, false) }))} />}
        </>
      )}
    </>
  );
}
