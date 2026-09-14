/* ============================================================
   Mac's Talk — main.js
   Orden: utilidades → navegación → secciones → formulario.
   ============================================================ */

document.addEventListener('DOMContentLoaded', () => {

  /* ─── Utilidades ─────────────────────────────────────────── */

  // Espera a que el usuario deje de disparar el evento antes de ejecutar (resize, etc.)
  const debounce = (func, delay) => {
    let timeoutId;
    return function (...args) {
      clearTimeout(timeoutId);
      timeoutId = setTimeout(() => func.apply(this, args), delay);
    };
  };

  // Para scroll va rAF y no debounce: con debounce el nav recién se compacta
  // cuando el usuario frena; así se actualiza en cada frame.
  const rafThrottle = (func) => {
    let ticking = false;
    return function (...args) {
      if (ticking) return;
      ticking = true;
      requestAnimationFrame(() => {
        ticking = false;
        func.apply(this, args);
      });
    };
  };

  const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
  const prefersReducedMotion = () => motionQuery.matches;

  /* Envía un evento a la herramienta de analítica que esté cargada: Vercel,
     Plausible o Umami. Si no hay ninguna, no hace nada.
     En el plan gratuito de Vercel los eventos personalizados se ignoran;
     empiezan a registrarse solos si el proyecto pasa a Pro. */
  const track = (evento, props) => {
    try {
      if (typeof window.va === 'function') {
        window.va('event', { name: evento, data: props });
      } else if (typeof window.plausible === 'function') {
        window.plausible(evento, props ? { props } : undefined);
      } else if (window.umami && typeof window.umami.track === 'function') {
        window.umami.track(evento, props);
      }
    } catch (_) {
      /* La analítica nunca debe cortar un flujo del usuario */
    }
  };

  // Bloqueo de scroll compartido entre el menú móvil y el modal. Se cuenta con
  // un contador porque si se abren encadenados, el primero en cerrarse
  // desbloquearía la página del otro.
  let scrollLocks = 0;
  const lockScroll = () => {
    scrollLocks++;
    document.body.style.overflow = 'hidden';
  };
  const unlockScroll = () => {
    scrollLocks = Math.max(0, scrollLocks - 1);
    if (scrollLocks === 0) document.body.style.overflow = '';
  };

  const nav = document.getElementById('mainNav');
  const navHeight = () => (nav ? nav.offsetHeight : 0);

  // Scroll suave compensando el nav fijo
  const scrollToSection = (id) => {
    const target = document.getElementById(id);
    if (!target) return;
    const top = target.getBoundingClientRect().top + window.scrollY - navHeight();
    window.scrollTo({ top, behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
  };

  /* ─── Animaciones al entrar en pantalla ──────────────────── */

  const revealObserver = new IntersectionObserver((entries, obs) => {
    entries.forEach(entry => {
      if (!entry.isIntersecting) return;
      entry.target.classList.add('visible');
      obs.unobserve(entry.target);
    });
  }, { threshold: 0.1 });

  document.querySelectorAll('.reveal').forEach(el => revealObserver.observe(el));

  /* ─── Barra de navegación ────────────────────────────────── */

  if (nav) {
    const handleNavScroll = rafThrottle(() => {
      nav.classList.toggle('nav-scrolled', window.scrollY > 40);
    });
    window.addEventListener('scroll', handleNavScroll, { passive: true });
    handleNavScroll();
  }

  // Botones con data-scroll-to
  document.querySelectorAll('button[data-scroll-to]').forEach(btn => {
    btn.addEventListener('click', function () {
      scrollToSection(this.getAttribute('data-scroll-to'));
    });
  });

  // Links internos con href="#seccion"
  document.querySelectorAll('a[href^="#"]').forEach(link => {
    link.addEventListener('click', function (e) {
      const id = this.getAttribute('href').slice(1);
      if (!id) return;
      const target = document.getElementById(id);
      if (!target) return;
      e.preventDefault();
      scrollToSection(id);
      // Mantiene la URL compartible sin provocar el salto brusco del navegador
      history.replaceState(null, '', `#${id}`);
    });
  });

  /* ─── Sección activa en el menú (scrollspy) ──────────────── */

  const navAnchors = Array.from(document.querySelectorAll('.nav-links a[href^="#"]'));
  const spySections = navAnchors
    .map(a => document.getElementById(a.getAttribute('href').slice(1)))
    .filter(Boolean);

  if (spySections.length) {
    const spyObserver = new IntersectionObserver((entries) => {
      entries.forEach(entry => {
        if (!entry.isIntersecting) return;
        navAnchors.forEach(a => {
          a.classList.toggle('active', a.getAttribute('href') === `#${entry.target.id}`);
        });
      });
    }, { rootMargin: '-45% 0px -50% 0px', threshold: 0 });

    spySections.forEach(sec => spyObserver.observe(sec));
  }

  /* ─── Menú hamburguesa (móvil y tablet) ──────────────────── */

  const hamburger = document.getElementById('hamburger');
  const navLinks = document.getElementById('navLinks');
  const mobileOverlay = document.getElementById('mobileOverlay');

  if (hamburger && navLinks) {
    let lastMenuFocus = null;

    const getNavFocusable = () => navLinks.querySelectorAll(
      'a, button:not([disabled]), [tabindex]:not([tabindex="-1"])'
    );

    function navFocusTrap(e) {
      if (e.key === 'Escape') {
        toggleMenu(false);
        return;
      }
      if (e.key !== 'Tab') return;

      const focusable = Array.from(getNavFocusable());
      if (!focusable.length) return;

      const first = focusable[0];
      const last = focusable[focusable.length - 1];

      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }

    const toggleMenu = (open) => {
      const isOpen = typeof open === 'boolean' ? open : !navLinks.classList.contains('open');
      if (isOpen === navLinks.classList.contains('open')) return;

      navLinks.classList.toggle('open', isOpen);
      hamburger.classList.toggle('active', isOpen);
      hamburger.setAttribute('aria-expanded', String(isOpen));
      hamburger.setAttribute('aria-label', isOpen ? 'Cerrar menú' : 'Abrir menú');
      if (mobileOverlay) mobileOverlay.classList.toggle('active', isOpen);

      if (isOpen) {
        lockScroll();
        lastMenuFocus = document.activeElement;
        const focusable = getNavFocusable();
        if (focusable.length) focusable[0].focus();
        document.addEventListener('keydown', navFocusTrap);
      } else {
        unlockScroll();
        document.removeEventListener('keydown', navFocusTrap);
        if (lastMenuFocus) {
          lastMenuFocus.focus();
          lastMenuFocus = null;
        } else {
          hamburger.focus();
        }
      }
    };

    // En escritorio el panel es una barra siempre visible, no un diálogo. Con
    // role="dialog" fijo, los lectores de pantalla lo anuncian como una ventana
    // modal permanentemente abierta.
    const syncMenuRole = () => {
      if (window.innerWidth > 1024) {
        navLinks.removeAttribute('role');
        navLinks.removeAttribute('aria-label');
      } else {
        navLinks.setAttribute('role', 'dialog');
        navLinks.setAttribute('aria-label', 'Menú de navegación');
      }
    };
    syncMenuRole();

    hamburger.addEventListener('click', () => toggleMenu());

    if (mobileOverlay) {
      mobileOverlay.addEventListener('click', () => toggleMenu(false));
    }

    navLinks.querySelectorAll('a, .mobile-menu-cta').forEach(el => {
      el.addEventListener('click', () => toggleMenu(false));
    });

    // Si el usuario rota el celular o agranda la ventana hasta desktop, el menú
    // quedaría abierto e invisible con el scroll bloqueado.
    window.addEventListener('resize', debounce(() => {
      if (window.innerWidth > 1024) toggleMenu(false);
      syncMenuRole();
    }, 150));
  }

  /* ─── Acordeón de preguntas frecuentes ───────────────────── */

  document.querySelectorAll('.faq-q').forEach(button => {
    button.addEventListener('click', function () {
      const faqItem = this.closest('.faq-item');
      const answer = faqItem.querySelector('.faq-a');
      const icon = faqItem.querySelector('.faq-icon');
      const willOpen = !answer.classList.contains('open');

      // Cierra todas y deja abierta solo la seleccionada
      document.querySelectorAll('.faq-item').forEach(item => {
        item.querySelector('.faq-a')?.classList.remove('open');
        item.querySelector('.faq-icon')?.classList.remove('rot');
        item.querySelector('.faq-q')?.setAttribute('aria-expanded', 'false');
      });

      if (willOpen) {
        answer.classList.add('open');
        icon?.classList.add('rot');
        this.setAttribute('aria-expanded', 'true');
      }
    });
  });

  /* ─── Modal de cursos ────────────────────────────────────── */

  /* La clave es el atributo data-course del HTML, no el título visible de la
     tarjeta: cualquier retoque de copy —una tilde, una mayúscula, un "&"
     escapado— rompería la búsqueda sin dar aviso. */
  const courseDetails = {
    "conversacion": "Este curso está diseñado para romper la barrera del miedo a hablar. Trabajaremos con debates, role-plays y situaciones reales. Ideal para quienes entienden el idioma al leerlo pero se bloquean al intentar comunicarse oralmente.",
    "examenes": "Programa intensivo enfocado 100% en estrategias para rendir. Hacemos simulacros cronometrados, analizamos la estructura de los exámenes y te enseñamos exactamente qué buscan los evaluadores en cada habilidad.",
    "jovenes-adultos": "Clases de inglés desde nivel básico hasta avanzado. Dinámicas y personalizadas. Aprendemos de forma simple y con una metodología comunicativa, conectando el idioma con tus intereses. No enseñamos de manera tradicional: trabajamos con situaciones reales y métodos actuales que hacen el aprendizaje más natural y motivador.",
    "viajes": "Destinado para los amantes del turismo y viajes. Vas a aprender a enfrentar situaciones en aeropuertos, hacer check-in, pedir comida con especificaciones, ubicarte en la ciudad y manejar emergencias médicas o de transporte.",
    "entrevistas": "Simularemos entrevistas reales orientadas a tu rubro. Chequeamos tu CV en inglés, prepararemos respuestas para las preguntas 'capciosas' de RRHH y te ayudamos a proyectar tu voz con confianza y profesionalismo.",
    "particulares": "Apoyo personalizado para nivel secundario o universitario. Traes tu material, temario o trabajos prácticos y lo resolvemos. El objetivo es que entiendas todos los temas para que puedas aprobar con seguridad."
  };

  const modal = document.getElementById('courseModal');
  const modalIcon = document.getElementById('modalIcon');
  const modalDesc = document.getElementById('modalDescription');
  const modalTitle = document.getElementById('modalTitle');
  const modalCta = document.getElementById('modalCta');
  const closeModalBtn = document.querySelector('.modal-close');
  const courseInterest = document.getElementById('course-interest');
  let lastFocusedElement = null;

  if (modal) {
    const getFocusableElements = () => modal.querySelectorAll(
      'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'
    );

    function trapFocus(e) {
      if (e.key !== 'Tab') return;
      const focusable = Array.from(getFocusableElements());
      if (!focusable.length) return;

      const first = focusable[0];
      const last = focusable[focusable.length - 1];

      if (e.shiftKey && document.activeElement === first) {
        e.preventDefault();
        last.focus();
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault();
        first.focus();
      }
    }

    function openModal(card) {
      const title = card.querySelector('h3').textContent.trim();
      const glyph = card.querySelector('.course-glyph');
      const key = card.dataset.course;
      const detalle = courseDetails[key];

      // Falla ruidosa en consola: si agregás una tarjeta y te olvidás del texto,
      // te enterás en el momento y no cuando lo ve un visitante.
      if (!detalle) {
        console.warn(`[cursos] No hay descripción para data-course="${key}" (tarjeta: "${title}")`);
      }

      // El glifo es un <svg>, así que se clona el nodo en lugar de copiar texto
      if (modalIcon) modalIcon.replaceChildren(...glyph.cloneNode(true).childNodes);
      if (modalTitle) modalTitle.textContent = title;
      if (modalDesc) modalDesc.textContent = detalle || 'Próximamente más detalles sobre este curso.';

      track('abrio_modal_curso', { curso: title });

      lastFocusedElement = document.activeElement;

      modal.classList.add('active');
      modal.setAttribute('aria-hidden', 'false');
      lockScroll();

      requestAnimationFrame(() => closeModalBtn?.focus());
      modal.addEventListener('keydown', trapFocus);
    }

    function closeModalHandler() {
      if (!modal.classList.contains('active')) return;
      modal.classList.remove('active');
      modal.setAttribute('aria-hidden', 'true');
      unlockScroll();

      modal.removeEventListener('keydown', trapFocus);
      if (lastFocusedElement) {
        lastFocusedElement.focus();
        lastFocusedElement = null;
      }
    }

    document.querySelectorAll('.course-card').forEach(card => {
      card.addEventListener('click', () => openModal(card));

      // La tarjeta es un div con role="button": Enter y Espacio hay que
      // manejarlos a mano, no los dispara el navegador.
      card.addEventListener('keydown', (e) => {
        if (e.key === 'Enter' || e.key === ' ' || e.key === 'Spacebar') {
          e.preventDefault();
          openModal(card);
        }
      });
    });

    closeModalBtn?.addEventListener('click', closeModalHandler);

    // El listener va en el propio overlay y no en window para no procesar
    // cada clic de la página.
    modal.addEventListener('click', (e) => {
      if (e.target === modal) closeModalHandler();
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && modal.classList.contains('active')) closeModalHandler();
    });

    if (modalCta) {
      modalCta.addEventListener('click', () => {
        const courseName = modalTitle ? modalTitle.textContent.trim() : '';
        if (courseInterest) courseInterest.value = courseName;
        closeModalHandler();
        // Este botón NO debe llevar data-scroll-to en el HTML: sumaría un
        // segundo scroll encimado al de esta línea.
        scrollToSection('contacto');
      });
    }
  }

  /* ─── Efecto 3D de la tarjeta de "Cómo funciona" ─────────── */

  const card3d = document.querySelector('.card-3d');
  if (card3d && !prefersReducedMotion() && window.matchMedia('(hover: hover)').matches) {
    const applyTilt = rafThrottle((clientX, clientY) => {
      const rect = card3d.getBoundingClientRect();
      const x = (clientX - rect.left) / rect.width - 0.5;
      const y = (clientY - rect.top) / rect.height - 0.5;
      card3d.style.transform = `rotateY(${x * 20}deg) rotateX(${-y * 10}deg)`;
    });

    card3d.addEventListener('mousemove', (e) => applyTilt(e.clientX, e.clientY));
    card3d.addEventListener('mouseleave', () => {
      card3d.style.transform = 'rotateY(-12deg) rotateX(6deg)';
    });
  }

  /* ─── Carrusel infinito de testimonios ───────────────────── */
  /* El movimiento lo maneja únicamente este bucle de requestAnimationFrame.
     Se pausa fuera de pantalla, con la pestaña oculta, al hacer hover y al
     enfocar con teclado, y respeta prefers-reduced-motion. */

  const testiSlider = document.querySelector('.testi-slider');
  const testiTrack = document.querySelector('.testi-track');

  if (testiSlider && testiTrack) {
    const SPEED = 60; // px por segundo

    // El HTML trae un único set de tarjetas. Las repeticiones necesarias para
    // que el loop sea continuo las genera renderTrack() según el ancho real.
    const uniqueCards = Array.from(testiTrack.children).map(node => node.cloneNode(true));

    let rafId = null;
    let lastTime = null;
    let pos = 0;
    let loopWidth = 0;
    let hovering = false;
    let focused = false;
    let onScreen = true;

    // Repite el set completo un número PAR de veces hasta cubrir el doble del
    // ancho visible. Así translateX(-mitad) siempre cae sobre contenido idéntico
    // y el salto del loop es invisible. Se reconstruye desde cero en cada resize
    // para que los clones no se acumulen.
    function renderTrack(repeats) {
      testiTrack.innerHTML = '';
      for (let i = 0; i < repeats; i++) {
        uniqueCards.forEach(node => {
          const copy = node.cloneNode(true);
          if (i > 0) copy.setAttribute('aria-hidden', 'true'); // los lectores de pantalla leen el set una sola vez
          testiTrack.appendChild(copy);
        });
      }
    }

    function step(timestamp) {
      if (hovering || focused || !onScreen || document.hidden) {
        lastTime = timestamp;
        rafId = requestAnimationFrame(step);
        return;
      }
      if (lastTime === null) lastTime = timestamp;
      const delta = timestamp - lastTime;
      lastTime = timestamp;

      pos += (SPEED * delta) / 1000;
      if (pos >= loopWidth) pos -= loopWidth;
      testiTrack.style.transform = `translateX(-${pos}px)`;
      rafId = requestAnimationFrame(step);
    }

    function stop() {
      if (rafId) cancelAnimationFrame(rafId);
      rafId = null;
      lastTime = null;
    }

    function setup() {
      stop();

      // Con movimiento reducido: set único, sin loop, en varias filas si hace falta
      if (prefersReducedMotion()) {
        renderTrack(1);
        testiTrack.style.transform = '';
        testiTrack.style.width = '100%';
        testiTrack.style.flexWrap = 'wrap';
        testiTrack.style.justifyContent = 'center';
        return;
      }

      testiTrack.style.width = '';
      testiTrack.style.flexWrap = '';
      testiTrack.style.justifyContent = '';

      renderTrack(2);
      const setWidth = testiTrack.scrollWidth / 2;
      const needed = Math.ceil((testiSlider.clientWidth * 2) / Math.max(setWidth, 1));
      const repeats = Math.min(8, Math.max(2, needed + (needed % 2))); // siempre par, con tope de seguridad
      if (repeats !== 2) renderTrack(repeats);

      loopWidth = testiTrack.scrollWidth / 2;
      pos = 0;
      lastTime = null;
      rafId = requestAnimationFrame(step);
    }

    // Pausas: hover, foco de teclado, fuera de pantalla y pestaña oculta
    testiSlider.addEventListener('mouseenter', () => { hovering = true; });
    testiSlider.addEventListener('mouseleave', () => { hovering = false; });
    testiSlider.addEventListener('focusin', () => { focused = true; });
    testiSlider.addEventListener('focusout', () => { focused = false; });
    document.addEventListener('visibilitychange', () => { lastTime = null; });

    new IntersectionObserver((entries) => {
      onScreen = entries[0].isIntersecting;
    }, { threshold: 0 }).observe(testiSlider);

    window.addEventListener('resize', debounce(setup, 200));
    motionQuery.addEventListener('change', setup);

    setup();
  }

  /* ─── Calendly bajo demanda ──────────────────────────────── */
  /* El CSS y el JS de Calendly se inyectan al enfocar el formulario (precarga)
     o al enviarlo, no en el <head>: casi ninguna visita llega a usarlos. */

  const CALENDLY_URL = 'https://calendly.com/macarenacaceres2023/30min';
  let calendlyPromise = null;

  function loadCalendly() {
    if (window.Calendly) return Promise.resolve();
    if (calendlyPromise) return calendlyPromise;

    calendlyPromise = new Promise((resolve, reject) => {
      const css = document.createElement('link');
      css.rel = 'stylesheet';
      css.href = 'https://assets.calendly.com/assets/external/widget.css';
      document.head.appendChild(css);

      const script = document.createElement('script');
      script.src = 'https://assets.calendly.com/assets/external/widget.js';
      script.async = true;
      script.onload = resolve;
      script.onerror = () => {
        calendlyPromise = null;
        reject(new Error('No se pudo cargar Calendly'));
      };
      document.head.appendChild(script);
    });

    return calendlyPromise;
  }

  function openCalendly() {
    return loadCalendly().then(() => {
      if (window.Calendly) {
        window.Calendly.initPopupWidget({
          url: CALENDLY_URL,
          color: '#1a1528',
          textColor: '#f0eeff',
          primaryColor: '#9c6cfe'
        });
      } else {
        window.open(CALENDLY_URL, '_blank', 'noopener');
      }
    });
  }

  /* ─── Formulario de contacto ─────────────────────────────── */

  const contactForm = document.getElementById('contactForm');
  const submitBtn = document.getElementById('submitBtn');
  const formMessage = document.getElementById('formMessage');

  if (contactForm) {
    const emailInput = document.getElementById('user-email');
    const phoneInput = document.getElementById('user-phone');

    const setFieldError = (input, message) => {
      const span = document.getElementById(`error-${input.name}`);
      if (span) span.textContent = message;
      input.classList.toggle('input-error', Boolean(message));
    };

    const clearAllErrors = () => {
      contactForm.querySelectorAll('.form-error').forEach(span => { span.textContent = ''; });
      contactForm.querySelectorAll('.input-error').forEach(el => el.classList.remove('input-error'));
    };

    const setMessage = (text, type) => {
      formMessage.textContent = text;
      formMessage.classList.remove('error', 'success');
      if (type) formMessage.classList.add(type);
    };

    function validateEmail() {
      if (!emailInput) return true;
      const value = emailInput.value.trim();
      const ok = !value || /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(value);
      setFieldError(emailInput, ok ? '' : 'Ingresá un email válido (ejemplo: nombre@correo.com)');
      return ok;
    }

    function validatePhone() {
      if (!phoneInput) return true;
      const value = phoneInput.value.trim();
      const ok = !value || /^[0-9\s]{6,}$/.test(value);
      setFieldError(phoneInput, ok ? '' : 'Ingresá solo números, sin 0 y sin 15 (ejemplo: 3455 123456)');
      return ok;
    }

    emailInput?.addEventListener('blur', validateEmail);
    phoneInput?.addEventListener('blur', validatePhone);

    // Al escribir se limpia el error del campo y el mensaje general de error
    contactForm.querySelectorAll('input, select').forEach(field => {
      field.addEventListener('input', function () {
        setFieldError(this, '');
        if (formMessage.classList.contains('error')) setMessage('', null);
      });
    });

    // Precarga Calendly en cuanto el usuario toca el formulario: cuando envía, ya está listo
    contactForm.addEventListener('focusin', () => { loadCalendly().catch(() => {}); }, { once: true });

    contactForm.addEventListener('submit', async (e) => {
      e.preventDefault();
      clearAllErrors();

      if (!contactForm.checkValidity()) {
        let firstInvalid = null;
        contactForm.querySelectorAll(':invalid').forEach(input => {
          if (!firstInvalid) firstInvalid = input;
          setFieldError(input, 'Este campo es obligatorio.');
        });
        setMessage('Por favor, completá los campos obligatorios.', 'error');
        firstInvalid?.focus();
        return;
      }

      const emailOk = validateEmail();
      const phoneOk = validatePhone();
      if (!emailOk || !phoneOk) {
        setMessage('Revisá el formato del email o del teléfono.', 'error');
        (emailOk ? phoneInput : emailInput)?.focus();
        return;
      }

      // Si el visitante no entró desde una tarjeta de curso, se envía un valor legible
      if (courseInterest && !courseInterest.value) courseInterest.value = 'Consulta general';

      const formData = new FormData(contactForm);

      submitBtn.classList.add('loading');
      submitBtn.disabled = true;
      setMessage('', null);

      try {
        const response = await fetch(contactForm.action, {
          method: 'POST',
          body: formData,
          headers: { 'Accept': 'application/json' }
        });

        if (!response.ok) throw new Error(`Formspree respondió ${response.status}`);

        track('envio_formulario', { curso: courseInterest ? courseInterest.value : 'Consulta general' });

        setMessage('✓ Datos guardados. Abriendo el calendario...', 'success');
        contactForm.reset();
        if (courseInterest) courseInterest.value = '';
        submitBtn.classList.remove('loading');

        setTimeout(() => {
          openCalendly()
            .then(() => {
              track('abrio_calendly');
              setMessage('', null);
            })
            .catch(() => {
              setMessage('✓ Datos guardados. Te escribimos por WhatsApp para coordinar el horario.', 'success');
            })
            .finally(() => { submitBtn.disabled = false; });
        }, 1200);

      } catch (error) {
        console.error('Error al enviar el formulario:', error);
        setMessage('No pudimos enviar el formulario. Escribinos por WhatsApp al +54 3455 461946 y lo resolvemos.', 'error');
        submitBtn.classList.remove('loading');
        submitBtn.disabled = false;
      }
    });
  }

  /* ─── Año del pie de página ──────────────────────────────── */
  const footerYear = document.getElementById('footerYear');
  if (footerYear) footerYear.textContent = String(new Date().getFullYear());

});
