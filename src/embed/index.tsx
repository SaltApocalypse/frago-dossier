import { createRoot } from "react-dom/client";

import { DossierCard } from "../components/DossierCard";
import { DEFAULT_DOSSIER } from "../data/dossier";
import { initLanguage } from "../i18n";
import embedCss from "../index.css?inline";
import { decodeCardData } from "../lib/embed";

const lang = initLanguage();
const shadowCss = `${embedCss}
:host { display: block; width: 100%; }
.frago-embed { --tw-border-style: solid; display: flex; justify-content: center; background: transparent; }`;

class FragoCardElement extends HTMLElement {
  static get observedAttributes() {
    return ["data"];
  }

  private root: ReturnType<typeof createRoot> | null = null;

  connectedCallback() {
    if (this.shadowRoot) {
      this.render();
      return;
    }

    const shadow = this.attachShadow({ mode: "open" });
    const style = document.createElement("style");
    style.textContent = shadowCss;

    const wrapper = document.createElement("div");
    wrapper.className = "frago-embed";

    wrapper.lang = lang;
    shadow.append(style, wrapper);

    this.root = createRoot(wrapper);
    this.render();
  }

  attributeChangedCallback() {
    this.render();
  }

  private render() {
    if (!this.root) return;
    const payload = decodeCardData(this.getAttribute("data"));
    const data = {
      ...DEFAULT_DOSSIER,
      ...payload,
    };
    this.root.render(<DossierCard data={data} />);
  }
}

if (!customElements.get("frago-card")) {
  customElements.define("frago-card", FragoCardElement);
}
