(() => {
  const root = document.documentElement;
  root.classList.add("js");

  const header = document.querySelector(".site-header");
  const menuButton = document.querySelector(".menu-toggle");
  const nav = document.querySelector(".main-nav");
  const navLinks = nav ? [...nav.querySelectorAll('a[href^="#"]')] : [];
  const progressBar = document.getElementById("scroll-progress-bar");
  const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  // Mobile navigation: close on selection, Escape, or switching to desktop.
  let lastFocusedElement = null;
  const closeMenu = ({ restoreFocus = false } = {}) => {
    if (!menuButton || !nav) return;
    menuButton.setAttribute("aria-expanded", "false");
    menuButton.setAttribute("aria-label", "Buka menu");
    nav.classList.remove("open");
    document.body.classList.remove("menu-open");
    if (restoreFocus && lastFocusedElement) lastFocusedElement.focus();
  };

  if (menuButton && nav) {
    menuButton.addEventListener("click", () => {
      const isOpen = menuButton.getAttribute("aria-expanded") === "true";
      if (isOpen) {
        closeMenu({ restoreFocus: true });
        return;
      }
      lastFocusedElement = document.activeElement;
      menuButton.setAttribute("aria-expanded", "true");
      menuButton.setAttribute("aria-label", "Tutup menu");
      nav.classList.add("open");
      document.body.classList.add("menu-open");
      const firstLink = nav.querySelector("a");
      window.setTimeout(() => firstLink?.focus(), reducedMotion ? 0 : 120);
    });

    navLinks.forEach((link) => link.addEventListener("click", () => closeMenu()));
    document.addEventListener("keydown", (event) => {
      if (event.key === "Escape") closeMenu({ restoreFocus: true });
    });
    window.addEventListener("resize", () => {
      if (window.innerWidth > 760) closeMenu();
    }, { passive: true });
  }

  // Header contact menu: accessible dropdown with social links.
  const contactWrap = document.querySelector(".nav-contact");
  const contactToggle = contactWrap?.querySelector(".nav-cta");
  const contactMenu = contactWrap?.querySelector(".contact-menu");
  const setContactMenu = (open, { restoreFocus = false } = {}) => {
    if (!contactWrap || !contactToggle || !contactMenu) return;
    contactWrap.classList.toggle("is-open", open);
    contactToggle.setAttribute("aria-expanded", String(open));
    contactMenu.setAttribute("aria-hidden", String(!open));
    if (restoreFocus) contactToggle.focus();
  };
  contactToggle?.addEventListener("click", (event) => {
    event.preventDefault();
    event.stopPropagation();
    const open = contactToggle.getAttribute("aria-expanded") !== "true";
    setContactMenu(open);
  });
  contactMenu?.addEventListener("click", (event) => {
    if (event.target.closest("a")) setContactMenu(false);
  });
  document.addEventListener("click", (event) => {
    if (contactWrap && !contactWrap.contains(event.target)) setContactMenu(false);
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && contactToggle?.getAttribute("aria-expanded") === "true") {
      setContactMenu(false, { restoreFocus: true });
    }
  });



  // Floating contact launcher: reveal WhatsApp, Instagram, and Facebook together.
  const floatingContact = document.getElementById("floating-contact");
  const floatingToggle = floatingContact?.querySelector(".floating-whatsapp");
  const floatingMenu = document.getElementById("floating-contact-menu");
  const setFloatingContact = (open, { restoreFocus = false } = {}) => {
    if (!floatingContact || !floatingToggle || !floatingMenu) return;
    floatingContact.classList.toggle("is-open", open);
    floatingToggle.setAttribute("aria-expanded", String(open));
    floatingMenu.setAttribute("aria-hidden", String(!open));
    if (restoreFocus) floatingToggle.focus();
  };
  floatingToggle?.addEventListener("click", (event) => {
    event.preventDefault();
    event.stopPropagation();
    setFloatingContact(floatingToggle.getAttribute("aria-expanded") !== "true");
  });
  floatingMenu?.addEventListener("click", (event) => {
    if (event.target.closest("a")) setFloatingContact(false);
  });
  document.addEventListener("click", (event) => {
    if (floatingContact && !floatingContact.contains(event.target)) setFloatingContact(false);
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && floatingToggle?.getAttribute("aria-expanded") === "true") {
      setFloatingContact(false, { restoreFocus: true });
    }
  });

  // Header state and reading progress are updated in one animation frame.
  let scrollTicking = false;
  const updateScrollUI = () => {
    const scrollable = document.documentElement.scrollHeight - window.innerHeight;
    const progress = scrollable > 0 ? (window.scrollY / scrollable) * 100 : 0;
    if (progressBar) progressBar.style.transform = `scaleX(${Math.min(100, Math.max(0, progress)) / 100})`;
    if (header) header.classList.toggle("scrolled", window.scrollY > 12);
    scrollTicking = false;
  };
  const requestScrollUpdate = () => {
    if (!scrollTicking) {
      window.requestAnimationFrame(updateScrollUI);
      scrollTicking = true;
    }
  };
  updateScrollUI();
  window.addEventListener("scroll", requestScrollUpdate, { passive: true });
  window.addEventListener("resize", requestScrollUpdate, { passive: true });

  // Reveal sections only when they enter the viewport.
  const revealItems = document.querySelectorAll(".reveal");
  if (!reducedMotion && "IntersectionObserver" in window) {
    const revealObserver = new IntersectionObserver((entries, observer) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add("is-visible");
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: "0px 0px -42px 0px" });
    revealItems.forEach((item) => revealObserver.observe(item));
  } else {
    revealItems.forEach((item) => item.classList.add("is-visible"));
  }

  // Keep the current section reflected in the desktop/mobile navigation.
  if ("IntersectionObserver" in window && navLinks.length) {
    const sections = navLinks
      .map((link) => document.querySelector(link.getAttribute("href")))
      .filter(Boolean);
    const sectionObserver = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        navLinks.forEach((link) => {
          const active = link.getAttribute("href") === `#${entry.target.id}`;
          if (active) link.setAttribute("aria-current", "location");
          else link.removeAttribute("aria-current");
        });
      });
    }, { rootMargin: "-28% 0px -62% 0px", threshold: 0 });
    sections.forEach((section) => sectionObserver.observe(section));
  }

  // Product category filters.
  const filterButtons = [...document.querySelectorAll("[data-filter]")];
  const productCards = [...document.querySelectorAll(".product-grid [data-categories]")];
  const productCount = document.getElementById("product-count");
  const applyFilter = (filter) => {
    let visible = 0;
    productCards.forEach((card) => {
      const categories = (card.dataset.categories || "").split(/\s+/);
      const show = filter === "all" || categories.includes(filter);
      card.hidden = !show;
      if (show) visible += 1;
    });
    if (productCount) productCount.textContent = `${visible} pilihan produk`;
  };
  filterButtons.forEach((button) => {
    button.addEventListener("click", () => {
      filterButtons.forEach((item) => {
        const active = item === button;
        item.classList.toggle("is-active", active);
        item.setAttribute("aria-pressed", String(active));
      });
      applyFilter(button.dataset.filter || "all");
    });
  });

  // Accessible native product dialog, populated from the selected product card.
  const dialog = document.getElementById("product-dialog");
  const dialogImage = document.getElementById("dialog-image");
  const dialogCategory = document.getElementById("dialog-category");
  const dialogTitle = document.getElementById("dialog-title");
  const dialogDescription = document.getElementById("dialog-description");
  const dialogContact = document.getElementById("dialog-contact");
  const closeDialogButton = dialog?.querySelector(".dialog-close");

  const openProductDialog = (button) => {
    const card = button.closest(".product-card");
    if (!card || !dialog) return;
    const title = card.querySelector("h3")?.textContent.trim() || "Produk Kopi 49";
    const category = card.querySelector(".product-category")?.textContent.trim() || "PILIHAN KOPI 49";
    const description = card.querySelector(".product-info p, .fine-card-content p")?.textContent.trim() || "Hubungi Rizky Kopi 49 untuk informasi lebih lanjut.";
    const image = card.querySelector(".product-image img")?.getAttribute("src") || "assets/hero-products.webp";
    const imageAlt = card.querySelector(".product-image img")?.getAttribute("alt") || title;
    const whatsapp = card.querySelector('a[href*="wa.me"]')?.getAttribute("href") || "https://wa.me/6285171561229";

    dialogTitle.textContent = title;
    dialogCategory.textContent = category;
    dialogDescription.textContent = description;
    dialogImage.src = image;
    dialogImage.alt = imageAlt;
    dialogContact.href = whatsapp;
    if (typeof dialog.showModal === "function") dialog.showModal();
  };

  document.querySelectorAll("[data-open-product]").forEach((button) => {
    button.addEventListener("click", () => openProductDialog(button));
  });
  closeDialogButton?.addEventListener("click", () => dialog.close());
  dialog?.addEventListener("click", (event) => {
    if (event.target === dialog) dialog.close();
  });

  // Small pointer-follow glow on desktop cards only; disabled on touch/reduced-motion devices.
  if (!reducedMotion && window.matchMedia("(hover: hover) and (pointer: fine)").matches) {
    document.querySelectorAll(".product-card").forEach((card) => {
      card.addEventListener("pointermove", (event) => {
        const rect = card.getBoundingClientRect();
        card.style.setProperty("--pointer-x", `${event.clientX - rect.left}px`);
        card.style.setProperty("--pointer-y", `${event.clientY - rect.top}px`);
      });
    });
  }

  const year = document.getElementById("year");
  if (year) year.textContent = new Date().getFullYear();
})();
