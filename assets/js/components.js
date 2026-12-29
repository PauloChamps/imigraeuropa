(function () {
  "use strict";

  const siteData = window.IMIGRA_EUROPA;

  if (!siteData) {
    console.error("As configurações do ImigraEuropa não foram encontradas.");
    return;
  }

  const root = document.body.dataset.root || "";

  /**
   * Adiciona o caminho relativo necessário para cada página.
   */
  function getUrl(path) {
    return root + path;
  }

  /**
   * Cria um elemento HTML.
   */
  function createElement(tag, className, text) {
    const element = document.createElement(tag);

    if (className) {
      element.className = className;
    }

    if (text !== undefined && text !== null) {
      element.textContent = text;
    }

    return element;
  }

  /**
   * Cria um link interno do site.
   */
  function createLink(label, path, className) {
    const anchor = createElement("a", className, label);
    anchor.href = getUrl(path);

    return anchor;
  }

  /**
   * Converte itens do formato antigo para o novo formato.
   *
   * Formato antigo:
   * ["Documentação", "portugal/documentacao.html"]
   *
   * Formato novo:
   * {
   *   label: "Documentação",
   *   url: "portugal/documentacao.html",
   *   children: []
   * }
   */
  function normalizeMenuItem(item) {
    if (Array.isArray(item)) {
      return {
        label: item[0],
        url: item[1],
        children: []
      };
    }

    return {
      label: item.label || "",
      url: item.url || "",
      children: Array.isArray(item.children) ? item.children : []
    };
  }

  /**
   * Cria um item do menu lateral.
   * A função também suporta subpáginas.
   */
  function createMenuItem(menuItem, level) {
    const item = normalizeMenuItem(menuItem);
    const listItem = createElement("li", "menu-item");

    listItem.dataset.menuLevel = String(level);

    if (item.children.length === 0) {
      if (item.url) {
        listItem.append(
          createLink(item.label, item.url, "menu-link")
        );
      } else {
        listItem.append(
          createElement("span", "menu-label", item.label)
        );
      }

      return listItem;
    }

    const details = createElement("details", "menu-submenu");

    const summary = createElement(
      "summary",
      "menu-submenu-title",
      item.label
    );

    details.append(summary);

    const submenuList = createElement("ul", "menu-submenu-list");

    /*
     * Cria um link para a página principal da categoria.
     */
    if (item.url && item.url !== "portugal/documentacoes/index.html") {
      const overviewItem = createElement(
        "li",
        "menu-item menu-overview-item"
      );

      overviewItem.dataset.menuLevel = String(level + 1);

      overviewItem.append(
        createLink(
          "Todos os guias de " + item.label,
          item.url,
          "menu-link menu-overview-link"
        )
      );

      submenuList.append(overviewItem);
    }

    /*
     * Cria as subpáginas.
     */
    item.children.forEach(function (child) {
      submenuList.append(
        createMenuItem(child, level + 1)
      );
    });

    details.append(submenuList);
    listItem.append(details);

    return listItem;
  }

  /**
   * Monta o cabeçalho.
   */
  function renderHeader() {
    const host = document.querySelector("#site-header");

    if (!host) {
      return;
    }

    host.className = "site-header";
    host.replaceChildren();

    /*
     * Botão do menu móvel.
     */
    const menuButton = createElement(
      "button",
      "menu-toggle",
      "☰ Menu"
    );

    menuButton.type = "button";
    menuButton.dataset.menuOpen = "";
    menuButton.setAttribute("aria-controls", "site-sidebar");
    menuButton.setAttribute("aria-expanded", "false");
    menuButton.setAttribute("aria-label", "Abrir menu principal");

    host.append(menuButton);

    /*
     * Nome ou logótipo do site.
     */
    const brand = createLink(
      siteData.name || "ImigraEuropa",
      "index.html",
      "brand"
    );

    host.append(brand);

    /*
     * Acesso rápido aos países.
     */
    const countryNavigation = createElement(
      "nav",
      "quick-nav"
    );

    countryNavigation.setAttribute(
      "aria-label",
      "Acesso rápido aos países"
    );

    const countryList = createElement("ul");

    siteData.countries.forEach(function (country) {
      const listItem = createElement("li");

      if (country.url) {
        listItem.append(createLink(country.label, country.url));
      } else {
        const label = createElement("span", "menu-label", country.label);
        label.setAttribute("aria-disabled", "true");
        listItem.append(label);
      }

      countryList.append(listItem);
    });

    countryNavigation.append(countryList);
    host.append(countryNavigation);

    /*
     * Campo de pesquisa.
     */
    const searchForm = createElement(
      "form",
      "header-search"
    );

    searchForm.action = getUrl("busca.html");
    searchForm.method = "get";
    searchForm.setAttribute("role", "search");

    const searchLabel = createElement(
      "label",
      "sr-only",
      "Pesquisar no ImigraEuropa"
    );

    searchLabel.htmlFor = "header-q";

    const searchInput = createElement("input");

    searchInput.id = "header-q";
    searchInput.name = "q";
    searchInput.type = "search";
    searchInput.placeholder = "Pesquisar";
    searchInput.autocomplete = "off";
    searchInput.setAttribute(
      "aria-label",
      "Pesquisar no ImigraEuropa"
    );

    const searchButton = createElement(
      "button",
      "",
      "Buscar"
    );

    searchButton.type = "submit";

    searchForm.append(
      searchLabel,
      searchInput,
      searchButton
    );

    host.append(searchForm);
  }

  /**
   * Monta o menu lateral.
   */

  // Ajustes visuais exclusivos do menu de Portugal.
  function stylePortugalMenu() {
    if (document.getElementById("imigra-portugal-menu-style")) return;
    const style = document.createElement("style");
    style.id = "imigra-portugal-menu-style";
    style.textContent = `
      .menu-country[data-menu-country="Portugal"] > .menu-country-title {
        font-size: 0.92rem;
      }
      .menu-country[data-menu-country="Portugal"] .menu-submenu-title {
        font-size: 0.88rem;
      }
      .menu-country[data-menu-country="Portugal"] > .menu-country-title:hover,
      .menu-country[data-menu-country="Portugal"] .menu-submenu-title:hover,
      .menu-country[data-menu-country="Portugal"] .menu-link:hover {
        background-color: rgba(35, 116, 210, 0.075);
        border-radius: 6px;
      }
    `;
    document.head.append(style);
  }

  function renderSidebar() {
    stylePortugalMenu();
    const host = document.querySelector("#site-sidebar");

    if (!host) {
      return;
    }

    host.className = "sidebar";
    host.replaceChildren();

    /*
     * Cabeçalho do menu lateral.
     */
    const sidebarTop = createElement(
      "div",
      "sidebar-top"
    );

    const closeButton = createElement(
      "button",
      "sidebar-close",
      "×"
    );

    closeButton.type = "button";
    closeButton.dataset.menuClose = "";
    closeButton.setAttribute(
      "aria-label",
      "Fechar menu principal"
    );

    sidebarTop.append(closeButton);
    host.append(sidebarTop);

    /*
     * Navegação principal.
     */
    const navigation = createElement("nav");

    navigation.setAttribute(
      "aria-label",
      "Navegação principal"
    );

    siteData.countries.forEach(function (country) {
      const countryDetails = createElement(
        "details",
        "menu-country"
      );

      /*
       * Portugal começa aberto.
       
      if (countryIndex === 0) {
        countryDetails.open = true;
      }*/

      if (country.label === "Portugal") countryDetails.dataset.menuCountry = "Portugal";

      const countrySummary = createElement(
        "summary",
        "menu-country-title",
        country.label
      );

      countryDetails.append(countrySummary);

      const countryList = createElement(
        "ul",
        "menu-country-list"
      );

      const children = Array.isArray(country.children)
        ? country.children
        : [];

      /*
       * Verifica se a página inicial do país já foi cadastrada
       * como "Visão geral", evitando links duplicados.
       */
      const hasCountryOverview = children.some(function (child) {
        const normalizedChild = normalizeMenuItem(child);
        return normalizedChild.url === country.url;
      });

      if (!hasCountryOverview && country.url && country.label !== "Portugal" && country.label !== "Espanha") {
        const overviewItem = createElement(
          "li",
          "menu-item menu-overview-item"
        );

        overviewItem.dataset.menuLevel = "1";

        overviewItem.append(
          createLink(
            "Página principal",
            country.url,
            "menu-link menu-overview-link"
          )
        );

        countryList.append(overviewItem);
      }

      children.forEach(function (child) {
        countryList.append(
          createMenuItem(child, 1)
        );
      });

      countryDetails.append(countryList);
      navigation.append(countryDetails);
    });

    host.append(navigation);
  }

  /**
   * Monta o rodapé.
   */
  function renderFooter() {
    const host = document.querySelector("#site-footer");

    if (!host) {
      return;
    }

    host.className = "site-footer";
    host.replaceChildren();

    /*
     * Informações institucionais.
     */
    const about = createElement(
      "div",
      "footer-about"
    );

    const footerBrand = createLink(
      siteData.name || "ImigraEuropa",
      "index.html",
      "footer-brand"
    );

    const disclaimer = createElement(
      "p",
      "",
      "Informação para planejar sua vida na Europa. Consulte também as fontes oficiais."
    );

    about.append(footerBrand, disclaimer);
    host.append(about);

    /*
     * Links do rodapé.
     */
    const jobsPath = "portugal/trabalho/trabalhar-na-europa-oportunidades-de-emprego.html/index.html";
    const footerItems = Array.isArray(siteData.footer)
      ? siteData.footer.map(normalizeMenuItem)
      : [];
    let hasJobsLink = false;

    footerItems.forEach(function (item) {
      if (item.label.trim().toLowerCase() === "vagas") {
        item.url = jobsPath;
        hasJobsLink = true;
      }
    });

    if (!hasJobsLink) {
      footerItems.push({ label: "Vagas", url: jobsPath, children: [] });
    }

    if (footerItems.length > 0) {
      const footerNavigation = createElement("nav");

      footerNavigation.setAttribute(
        "aria-label",
        "Links do rodapé"
      );

      const footerList = createElement(
        "ul",
        "footer-links"
      );

      footerItems.forEach(function (footerItem) {
        const normalizedItem = normalizeMenuItem(footerItem);
        const listItem = createElement("li");

        listItem.append(
          createLink(
            normalizedItem.label,
            normalizedItem.url
          )
        );

        footerList.append(listItem);
      });

      footerNavigation.append(footerList);
      host.append(footerNavigation);
    }

    /*
     * Redes sociais.
     */
    const socialItems = [
      { label: "YouTube", url: "https://www.youtube.com/@IMIGRAEUROPA" },
      { label: "Instagram", url: "https://www.instagram.com/imigraeuropa.oficial/" },
      { label: "Canal no WhatsApp", url: "https://whatsapp.com/channel/0029Vb9iZiSDp2Q6Wp9e1M39" }
    ];

    // Preserva outras redes configuradas, sem duplicar YouTube ou Instagram.
    if (Array.isArray(siteData.socials)) {
      siteData.socials.forEach(function (item) {
        const label = String(item.label || "").toLowerCase();
        const url = String(item.url || "");
        if (!/youtube|instagram|whatsapp/.test(label) &&
            !/(?:youtube\.com|youtu\.be|instagram\.com|whatsapp\.com)/i.test(url)) {
          socialItems.push(item);
        }
      });
    }

    if (socialItems.length > 0) {
      const socialNavigation = createElement("nav");

      socialNavigation.setAttribute(
        "aria-label",
        "Redes sociais"
      );

      const socialList = createElement(
        "ul",
        "footer-links footer-socials"
      );

      socialItems.forEach(function (socialItem) {
        const listItem = createElement("li");

        const socialLink = createElement(
          "a",
          "",
          socialItem.label
        );

        socialLink.href = socialItem.url;
        socialLink.target = "_blank";
        socialLink.rel = "noopener noreferrer";

        listItem.append(socialLink);
        socialList.append(listItem);
      });

      socialNavigation.append(socialList);
      host.append(socialNavigation);
    }

    /*
     * Direitos autorais.
     */
    const currentYear = new Date().getFullYear();

    const copyright = createElement(
      "p",
      "copyright",
      "© " + currentYear + " ImigraEuropa. Todos os direitos reservados."
    );

    host.append(copyright);
  }

  /**
   * Carrega os vídeos configurados nas páginas.
   */
  function renderVideos() {
    if (
      !siteData.video ||
      typeof siteData.video.render !== "function"
    ) {
      return;
    }

    const videoTargets = document.querySelectorAll(
      "[data-video-id]"
    );

    videoTargets.forEach(function (target) {
      siteData.video.render(
        target,
        target.dataset.videoId,
        target.dataset.videoTitle,
        target.dataset.videoCaption
      );
    });
  }

  /**
   * Confirma se o site está no domínio oficial.
   */
  function isOfficialDomain() {
    const hostname = window.location.hostname.toLowerCase();

    return (
      hostname === "imigraeuropa.com.br" ||
      hostname === "www.imigraeuropa.com.br"
    );
  }

  /**
   * Carrega o Google AdSense somente no domínio oficial.
   */
  function renderAds() {
    if (!siteData.adsEnabled || !isOfficialDomain()) {
      return;
    }

    /*
     * Evita carregar o script do AdSense mais de uma vez.
     */
    const existingScript = document.querySelector(
      'script[src*="pagead2.googlesyndication.com/pagead/js/adsbygoogle.js"]'
    );

    if (!existingScript) {
      const adsenseScript = document.createElement("script");

      adsenseScript.async = true;
      adsenseScript.crossOrigin = "anonymous";
      adsenseScript.src =
        "https://pagead2.googlesyndication.com/pagead/js/adsbygoogle.js" +
        "?client=" +
        encodeURIComponent(siteData.adsPublisher);

      document.head.append(adsenseScript);
    }

    const adSlots = document.querySelectorAll(
      ".ad-slot[data-real-ad]"
    );

    adSlots.forEach(function (slot) {
      if (slot.dataset.initialized === "true") {
        return;
      }

      slot.dataset.initialized = "true";

      const ad = createElement("ins", "adsbygoogle");

      ad.style.display = "block";
      ad.dataset.adClient = siteData.adsPublisher;
      ad.dataset.adSlot = siteData.adsSlot;
      ad.dataset.adFormat = "auto";
      ad.dataset.fullWidthResponsive = "true";

      slot.replaceChildren(ad);

      try {
        window.adsbygoogle = window.adsbygoogle || [];
        window.adsbygoogle.push({});
      } catch (error) {
        console.warn(
          "Não foi possível inicializar este espaço publicitário.",
          error
        );
      }
    });
  }

  /**
   * Inicialização dos componentes compartilhados.
   */
  function renderPageIntro() {
    const heading = document.querySelector("main h1");
    if (!heading || heading.closest(".hero")) return;
    const parent = heading.parentElement;
    if (parent.matches(".pt-hero, .country-intro")) {
      parent.classList.add("hero");
      return;
    }
    const previous = heading.previousElementSibling;
    const lead = heading.nextElementSibling;
    const eyebrow = previous && previous.matches(".eyebrow, .pt-eyebrow") ? previous : null;
    const header = createElement("header", "hero ie-page-hero");
    parent.insertBefore(header, eyebrow || heading);
    if (eyebrow) header.append(eyebrow);
    header.append(heading);
    if (lead && lead.matches("p.lead, p.pt-lead")) header.append(lead);
  }

  function initializeComponents() {
    renderPageIntro();
    renderHeader();
    renderSidebar();
    renderFooter();
    renderVideos();
    renderAds();
  }

  initializeComponents();
})();