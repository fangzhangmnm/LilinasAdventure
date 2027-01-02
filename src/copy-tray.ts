// GPT-6（小版本、变体未知）· Codex · 2027-01-02 美东
// The tray is a view of the project. Actions carry an actor id, never a row index or a display number.
import { el } from "./dialogs.ts";
import { onDrag, type Point } from "./input.ts";
import type { Instance, SpriteState, Project } from "./project.ts";
import { T } from "./strings.ts";

interface Placement {
  select(sprite: string, actor: string | null): void;
  change(q: Instance, after: Instance | null): void;
  preview(s: SpriteState | Instance, at: Point): HTMLElement | null;
  placeOriginal(id: string, at: Point): void;
  place(s: SpriteState, q: Instance | null, at: Point): void;
  picture(id: string): HTMLElement;
  name(s: SpriteState): string;
}

export function copyTray(button: HTMLElement, stage: HTMLElement, actions: Placement) {
  const box = button.closest<HTMLElement>("#folder")!, tray = el("div","copy-tray");
  const top = el("div","copy-top"), source = el("select"), hint = el("small");
  const strip = el("div","copy-strip"), foot = el("div","copy-foot");
  top.append(source,hint); tray.append(top,strip,foot); box.append(tray);
  const identity = el("output","actor-name");
  document.getElementById("tabs")!.after(identity);
  let active = false, scene = "", model = "", selected: string | null = null;
  let project: Project, stamp = false, layout = "", details = "";
  const original = () => project.sprites.find(s => s.kind === "sprite" && s.id === model);
  const lookup = (actor: string) => project.instances?.find(q => q.actor === actor && q.parentId === scene && q.id === model);
  function arm(on: boolean): void {
    stamp = on;
    stage.classList.toggle("placing-copy",on);
    strip.querySelector(".new-copy")?.setAttribute("aria-pressed",String(on));
    hint.textContent = on ? T.tapStage : T.sharedCode;
  }
  function toggle(on: boolean): void {
    active = on;
    arm(false);
    box.parentElement!.classList.toggle("show-copies",on);
    button.setAttribute("aria-expanded",String(on));
    button.textContent = on ? T.close : T.instances;
    layout = details = "";
    if (active) paint();
  }
  function control(cls: string, label: string, act: () => void): HTMLButtonElement {
    const b = el("button",cls);
    b.type = "button"; b.setAttribute("aria-label",label);
    b.addEventListener("click",act);
    return b;
  }
  function choose(actor: string | null) {
    arm(false);
    actions.select(model,actor);
  }
  source.setAttribute("aria-label",T.instances);
  source.onchange = () => { model = source.value; choose(null); };
  onDrag(stage, e => {
    const s = active && stamp && original();
    if (!s) return;
    e.preventDefault(); e.stopImmediatePropagation();
    return {
      move() {},
      end(p) { arm(false); if (p && active && s === original()) actions.place(s,null,p); },
    };
  }, true);
  onDrag(strip, e => {
    const tile = e.target instanceof Element && e.target.closest<HTMLElement>(".copy-tile");
    const s = original();
    if (!active || !tile || !s) return;
    const id = tile.dataset.actor;
    const copy = () => id ? lookup(id) : null;
    let preview: HTMLElement | null = null;
    return {
      scroll: {strip,axis:"x",destination:stage},
      move(p) {
        arm(false);
        preview?.remove();
        preview = actions.preview(copy() ?? s,p);
        if (preview) document.body.append(preview);
      },
      end(p,moved) {
        preview?.remove();
        if (!p || !moved || !active || s !== original() || !strip.contains(tile)) return;
        if (id === undefined) { actions.placeOriginal(s.id,p); return; }
        const q = copy();
        if (q !== undefined) actions.place(s,q,p);
      },
    };
  });
  document.addEventListener("keydown",e => {
    if (e.key !== "Escape" || !active || document.querySelector("dialog[open]")) return;
    if (stamp) arm(false); else toggle(false);
  });
  function paint() {
    const models = project.sprites.filter(s => s.kind === "sprite");
    const s = original() ?? models.find(q => q.parentId === scene) ?? models[0];
    if (!s) { toggle(false); return; }
    model = s.id;
    const copies = (project.instances ?? []).filter(q => q.id === model && q.parentId === scene);
    const key = JSON.stringify([scene, model, models.map(q=>[q.id,actions.name(q)]), s.costumeId, s.onStage,
      copies.map(q=>[q.actor,q.born,q.costumeId,q.onStage])]);
    if (key !== layout) {
      layout = key; details = "";
      source.replaceChildren(...models.map(q=>new Option(actions.name(q),q.id,false,q.id===model)));
      const add = control("copy-tile new-copy",T.copyHere,()=>arm(!stamp));
      add.dataset.actor = "";
      add.append(el("b","","＋"),el("span","",T.copyHere));
      const items = [add];
      const tile = (q: Instance | null) => {
        const who = q ?? s, label = q ? T.copyNo(q.born!) : T.originalSprite;
        const b = control("copy-tile",label,()=>choose(q?.actor ?? null));
        b.dataset.idOf = q?.actor ?? s.id;
        if (q) b.dataset.actor = q.actor;
        b.append(actions.picture(who.costumeId),el("b","",label),el("small","",who.onStage ? T.onStage : T.inBox));
        return b;
      };
      if (s.parentId === scene) items.push(tile(null));
      for (const q of copies) items.push(tile(q));
      strip.replaceChildren(...items);
      arm(stamp);
    }
    const q = selected && lookup(selected);
    const next = JSON.stringify([model,selected,q && [q.onStage,q.costumeId],s.costumeIds.map(id=>project.costumes.find(c=>c.id===id)?.name)]);
    if (next === details) return;
    details = next;
    for (const b of strip.querySelectorAll<HTMLElement>("[data-id-of]")) {
      const picked = b.dataset.idOf === (selected ?? model);
      b.setAttribute("aria-pressed",String(picked));
      if (picked) {
        const r = b.getBoundingClientRect(), area = strip.getBoundingClientRect();
        const left = strip.firstElementChild!.getBoundingClientRect().right + 8;
        strip.scrollLeft += Math.min(0,r.left-left) + Math.max(0,r.right-area.right+4);
      }
    }
    foot.replaceChildren();
    if (!q) { foot.textContent = selected ? T.temporary : T.howToCopy; return; }
    const costume = el("select");
    costume.setAttribute("aria-label",T.costumes);
    for (const id of s.costumeIds) costume.add(new Option(project.costumes.find(c=>c.id===id)!.name,id,false,q.costumeId===id));
    const alter = (fn: (live: Instance)=>Instance | null) => {
      const live = lookup(q.actor);
      if (live) actions.change(live,fn(live));
    };
    costume.onchange = () => alter(live=>({...live,costumeId:costume.value}));
    const put = control("put-copy",q.onStage?T.boxOne:T.placeOne,()=>alter(live=>({...live,onStage:!live.onStage})));
    put.textContent = q.onStage?T.boxOne:T.placeOne;
    const remove = control("delete-copy",T.removeOne,()=>alter(()=>null));
    remove.textContent = T.removeOne;
    foot.append(costume,put,remove);
  }
  return {
    open: () => { if (!active) toggle(true); },
    toggle: () => toggle(!active),
    close: () => { if (active) toggle(false); },
    show(p: Project, here: string, s: SpriteState, actor: string | null, born: number | null, count: number) {
      if (project !== p || scene !== here) { toggle(false); model = ""; selected = null; }
      project = p; scene = here;
      if (s.kind === "sprite" && (model !== s.id || selected !== actor)) { model = s.id; selected = actor; arm(false); }
      const role = born === null ? T.originalSprite : actor && lookup(actor) ? T.copyNo(born) : T.temporaryNo(born);
      const title = s.kind === "sprite" && (active || count || born !== null) ? s.name+" · "+role : "";
      if (identity.title !== title) {
        identity.title = title;
        identity.replaceChildren();
        if (title) identity.append(el("span","",s.name),title.slice(s.name.length));
      }
      if (active) paint();
      return role;
    },
  };
}
