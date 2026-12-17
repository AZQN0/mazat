import { t } from "./i18n.js";
export function libraryBrowser(library, bytes) {
  const $ = (id) => document.getElementById(id);
  let limit = 48,
    stock = null,
    listRevision = 0;
  async function showItems() {
    const revision = ++listRevision;
    const factory = $("collection").value === "stock";
    if (factory && !stock) {
      try {
        stock = JSON.parse(
          new TextDecoder().decode(await bytes("stock/index.json")),
        );
      } catch {
        if (revision === listRevision) {
          $("count").textContent =
            "Import a local Studio data bundle to browse factory resources.";
          $("items").replaceChildren();
          $("more").hidden = true;
        }
        return;
      }
    }
    if (revision !== listRevision) return;
    const query = $("filter").value.trim().toLowerCase();
    $("items").replaceChildren();
    const matches = (factory ? stock : library.items).filter((x) =>
      (x.label + " " + x.category + " " + x.source)
        .toLowerCase()
        .includes(query),
    );
    $("count").textContent =
      matches.length +
      " · " +
      t(
        factory
          ? "Select a resource to download its source data."
          : "Select an item to download it for Studio.",
      );
    $("more").hidden = matches.length <= limit;
    for (const item of matches.slice(0, limit)) {
      const link = document.createElement("a");
      link.href = "/library/" + item.file;
      if (factory) {
        link.download = item.file.split("/").pop();
      } else {
        const id = item.id.slice(0, 8);
        const name = /^[A-Za-z0-9 -]+$/.test(item.label) ? item.label : "Item";
        const stem = name.endsWith(" - " + id) ? name : name + " - " + id;
        link.download = stem + ".vroidcustomitem";
      }
      if (item.thumbnail) {
        const img = document.createElement("img");
        img.loading = "lazy";
        img.alt = "";
        img.src = "/library/" + item.thumbnail;
        link.append(img);
      }
      const kind = document.createElement("small");
      kind.textContent = item.category;
      link.append(kind, document.createTextNode(item.label));
      $("items").append(link);
      if (item.images?.length) {
        const group = document.createElement("div");
        link.replaceWith(group);
        group.append(link);
        item.images.forEach((path, i) => {
          const imageLink = document.createElement("a");
          imageLink.href = "/library/" + path;
          imageLink.download = path.split("/").pop();
          imageLink.textContent = t("PNG layer") + " " + (i + 1);
          group.append(imageLink);
        });
      }
    }
  }
  $("open-library").onclick = () => {
    if (library) {
      showItems();
      $("library").showModal();
    }
  };
  $("close").onclick = () => $("library").close();
  $("filter").oninput = $("collection").onchange = () => {
    limit = 48;
    showItems();
  };
  $("more").onclick = () => {
    limit += 48;
    showItems();
  };
}
