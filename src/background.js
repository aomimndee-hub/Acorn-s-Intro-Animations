import OBR, { isImage } from "@owlbear-rodeo/sdk";
import { BASE, CHANNEL, ID, MODAL_ID, anchorPayload, animationById, assaultPayload, compassPayload, forsakenPayload, separatePayload, payloadFor, spicaPayload, starPayload } from "./shared.js";

async function openCutscene(data) {
  const anim = animationById(data?.animation);
  if (anim.maintenance) return; // switched off while it is being reworked
  const page = anim.page;
  const url = `${BASE}${page}#${encodeURIComponent(JSON.stringify(data))}`;
  try {
    await OBR.modal.close(MODAL_ID);
  } catch {
    /* nothing open */
  }
  await OBR.modal.open({ id: MODAL_ID, url, fullScreen: true, hidePaper: true });
}

OBR.onReady(() => {
  // Every client (GM and players) listens for the play signal.
  OBR.broadcast.onMessage(CHANNEL, ({ data }) => openCutscene(data));

  // GM-only right-click entry on a single image token.
  OBR.contextMenu.create({
    id: `${ID}/context-menu`,
    icons: [
      {
        icon: `${BASE}icon.svg`,
        label: "Break Through",
        filter: { roles: ["GM"], max: 1, every: [{ key: "type", value: "IMAGE" }] },
      },
    ],
    async onClick(context) {
      const item = context.items[0];
      if (!item || !isImage(item)) return;
      const payload = payloadFor(item, { revealBy: OBR.player.id });
      await OBR.broadcast.sendMessage(CHANNEL, payload, { destination: "ALL" });
    },
  });

  // GM-only right-click entry for the Anchor cutscene on a single image token.
  OBR.contextMenu.create({
    id: `${ID}/context-menu-anchor`,
    icons: [
      {
        icon: `${BASE}icon.svg`,
        label: "Anchor",
        filter: { roles: ["GM"], max: 1, every: [{ key: "type", value: "IMAGE" }] },
      },
    ],
    async onClick(context) {
      const item = context.items[0];
      if (!item || !isImage(item)) return;
      const payload = anchorPayload(item, { revealBy: OBR.player.id });
      await OBR.broadcast.sendMessage(CHANNEL, payload, { destination: "ALL" });
    },
  });

  // GM-only right-click entry for the Compass cutscene on a single image token.
  OBR.contextMenu.create({
    id: `${ID}/context-menu-compass`,
    icons: [
      {
        icon: `${BASE}icon.svg`,
        label: "Compass",
        filter: { roles: ["GM"], max: 1, every: [{ key: "type", value: "IMAGE" }] },
      },
    ],
    async onClick(context) {
      const item = context.items[0];
      if (!item || !isImage(item)) return;
      const payload = compassPayload(item, { revealBy: OBR.player.id });
      await OBR.broadcast.sendMessage(CHANNEL, payload, { destination: "ALL" });
    },
  });

  // GM-only right-click entry for the Spica cutscene on a single image token.
  OBR.contextMenu.create({
    id: `${ID}/context-menu-spica`,
    icons: [
      {
        icon: `${BASE}icon.svg`,
        label: "Spica",
        filter: { roles: ["GM"], max: 1, every: [{ key: "type", value: "IMAGE" }] },
      },
    ],
    async onClick(context) {
      const item = context.items[0];
      if (!item || !isImage(item)) return;
      const payload = spicaPayload(item, { revealBy: OBR.player.id });
      await OBR.broadcast.sendMessage(CHANNEL, payload, { destination: "ALL" });
    },
  });

  // GM-only right-click entry for Star that doesn't Exist on a single image token.
  OBR.contextMenu.create({
    id: `${ID}/context-menu-star`,
    icons: [
      {
        icon: `${BASE}icon.svg`,
        label: "Star that doesn't Exist",
        filter: { roles: ["GM"], max: 1, every: [{ key: "type", value: "IMAGE" }] },
      },
    ],
    async onClick(context) {
      const item = context.items[0];
      if (!item || !isImage(item)) return;
      const payload = starPayload(item, { revealBy: OBR.player.id });
      await OBR.broadcast.sendMessage(CHANNEL, payload, { destination: "ALL" });
    },
  });

  // GM-only right-click entry for SEPARATE on one or two image tokens.
  OBR.contextMenu.create({
    id: `${ID}/context-menu-separate`,
    icons: [
      {
        icon: `${BASE}icon.svg`,
        label: "SEPARATE",
        filter: { roles: ["GM"], max: 2, every: [{ key: "type", value: "IMAGE" }] },
      },
    ],
    async onClick(context) {
      if (!context.items.every(isImage)) return;
      // selection order: the first is the pink figure, the second the blue one
      const selection = (await OBR.player.getSelection()) || [];
      const rank = (item) => {
        const i = selection.indexOf(item.id);
        return i < 0 ? selection.length : i;
      };
      const [item, second] = [...context.items].sort((a, b) => rank(a) - rank(b));
      if (!item) return;
      const payload = separatePayload(item, { revealBy: OBR.player.id }, second || null);
      await OBR.broadcast.sendMessage(CHANNEL, payload, { destination: "ALL" });
    },
  });

  // GM-only right-click entry for Rochas313 on a single image token (uses the popover's role and display).
  OBR.contextMenu.create({
    id: `${ID}/context-menu-forsaken`,
    icons: [
      {
        icon: `${BASE}icon.svg`,
        label: "Rochas313",
        filter: { roles: ["GM"], max: 1, every: [{ key: "type", value: "IMAGE" }] },
      },
    ],
    async onClick(context) {
      const item = context.items[0];
      if (!item || !isImage(item)) return;
      const payload = forsakenPayload(item, { revealBy: OBR.player.id });
      await OBR.broadcast.sendMessage(CHANNEL, payload, { destination: "ALL" });
    },
  });

  // GM-only right-click entry for 2 to 5 selected image tokens.
  // All Out Attack is under maintenance, so its entry is only added when it is switched back on.
  if (!animationById("assault").maintenance) OBR.contextMenu.create({
    id: `${ID}/context-menu-assault`,
    icons: [
      {
        icon: `${BASE}icon.svg`,
        label: "All Out Attack",
        filter: { roles: ["GM"], min: 2, max: 5, every: [{ key: "type", value: "IMAGE" }] },
      },
    ],
    async onClick(context) {
      if (!context.items.every(isImage)) return;
      // Selection order: first token is the lead, last token is the target.
      const selection = (await OBR.player.getSelection()) || [];
      const rank = (item) => {
        const i = selection.indexOf(item.id);
        return i < 0 ? selection.length : i;
      };
      const ordered = [...context.items].sort((a, b) => rank(a) - rank(b));
      const target = ordered.pop();
      await OBR.broadcast.sendMessage(CHANNEL, assaultPayload(ordered, 0, target), { destination: "ALL" });
    },
  });
});
