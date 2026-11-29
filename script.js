/* =========================================================
   Interactive Arabic Web Presentation — Controller Script
   ========================================================= */

(() => {
  'use strict';

  const STORAGE_KEY = 'esu_presentation_edits_v1';

  // Core Elements
  const slides = Array.from(document.querySelectorAll('.slide'));
  const dots = Array.from(document.querySelectorAll('.dot'));
  const drawerItems = Array.from(document.querySelectorAll('.drawer-item'));

  const topProgressBar = document.getElementById('topProgressBar');
  const currentSectionTitle = document.getElementById('currentSectionTitle');
  const currentSlideNum = document.getElementById('currentSlideNum');
  const totalSlidesNum = document.getElementById('totalSlidesNum');
  const prevSlideBtn = document.getElementById('prevSlideBtn');
  const nextSlideBtn = document.getElementById('nextSlideBtn');
  const restartPresentationBtn = document.getElementById('restartPresentationBtn');

  // Drawer Elements
  const menuToggleBtn = document.getElementById('menuToggleBtn');
  const quickDrawer = document.getElementById('quickDrawer');
  const drawerBackdrop = document.getElementById('drawerBackdrop');
  const drawerCloseBtn = document.getElementById('drawerCloseBtn');

  // Fullscreen Elements
  const fullscreenBtn = document.getElementById('fullscreenBtn');
  const fsEnterIcon = document.getElementById('fsEnterIcon');
  const fsExitIcon = document.getElementById('fsExitIcon');

  // Timeline Elements (Slide 2)
  const timelineTabs = Array.from(document.querySelectorAll('.tl-tab'));
  const timelinePanels = Array.from(document.querySelectorAll('.tl-panel'));
  const timelineTrackFill = document.getElementById('timelineTrackFill');

  // Lightbox Elements
  const lightboxModal = document.getElementById('lightboxModal');
  const lbImage = document.getElementById('lbImage');
  const lbCaption = document.getElementById('lbCaption');
  const lbCloseBtn = document.getElementById('lbCloseBtn');
  const lbPrevBtn = document.getElementById('lbPrevBtn');
  const lbNextBtn = document.getElementById('lbNextBtn');

  // Edit Mode Elements
  const editModeBtn = document.getElementById('editModeBtn');
  const editModeLabel = document.getElementById('editModeLabel');
  const editToast = document.getElementById('editToast');
  const resetEditsBtn = document.getElementById('resetEditsBtn');
  const editableNodes = Array.from(document.querySelectorAll('[data-editable]'));

  // State
  let currentSlide = 0;
  let currentTimelineTab = 0;
  let isEditMode = false;
  let lbGroupItems = [];
  let lbCurrentIndex = 0;

  const totalSlides = slides.length;
  totalSlidesNum.textContent = String(totalSlides).padStart(2, '0');

  /* =======================================================
     1. Animated Counters
     ======================================================= */
  function animateCountersIn(container) {
    if (!container) return;
    const counters = container.querySelectorAll('.counter[data-target]');
    counters.forEach((el) => {
      const target = parseInt(el.getAttribute('data-target'), 10) || 0;
      const duration = 900;
      const startTime = performance.now();
      el.textContent = '0';

      function tick(now) {
        const elapsed = now - startTime;
        const progress = Math.min(elapsed / duration, 1);
        // Ease out quartic
        const eased = 1 - Math.pow(1 - progress, 4);
        const currentVal = Math.round(eased * target);
        el.textContent = String(currentVal);
        if (progress < 1) {
          requestAnimationFrame(tick);
        } else {
          el.textContent = String(target);
        }
      }

      requestAnimationFrame(tick);
    });
  }

  /* =======================================================
     2. Slide Navigation
     ======================================================= */
  function goToSlide(index) {
    if (index < 0 || index >= totalSlides) return;
    currentSlide = index;

    slides.forEach((slide, idx) => {
      const active = idx === currentSlide;
      slide.classList.toggle('active', active);
      if (active) {
        slide.scrollTop = 0;
      }
    });

    dots.forEach((dot, idx) => {
      dot.classList.toggle('active', idx === currentSlide);
    });

    drawerItems.forEach((item, idx) => {
      item.classList.toggle('active', idx === currentSlide);
    });

    const pct = ((currentSlide + 1) / totalSlides) * 100;
    topProgressBar.style.width = `${pct}%`;

    currentSlideNum.textContent = String(currentSlide + 1).padStart(2, '0');
    currentSectionTitle.textContent = slides[currentSlide].getAttribute('data-title') || '';

    prevSlideBtn.disabled = currentSlide === 0;
    nextSlideBtn.disabled = currentSlide === totalSlides - 1;

    // Trigger counters if entering Slide 2
    if (currentSlide === 1) {
      const activePanel = timelinePanels[currentTimelineTab];
      setTimeout(() => animateCountersIn(activePanel), 160);
    }
  }

  function nextSlide() {
    if (currentSlide < totalSlides - 1) {
      goToSlide(currentSlide + 1);
    }
  }

  function prevSlide() {
    if (currentSlide > 0) {
      goToSlide(currentSlide - 1);
    }
  }

  prevSlideBtn.addEventListener('click', prevSlide);
  nextSlideBtn.addEventListener('click', nextSlide);

  if (restartPresentationBtn) {
    restartPresentationBtn.addEventListener('click', () => goToSlide(0));
  }

  dots.forEach((dot) => {
    dot.addEventListener('click', () => {
      const target = parseInt(dot.getAttribute('data-goto'), 10);
      goToSlide(target);
    });
  });

  /* =======================================================
     3. Quick-Jump Sidebar Drawer
     ======================================================= */
  function toggleDrawer(forceState) {
    const shouldOpen = typeof forceState === 'boolean'
      ? forceState
      : !quickDrawer.classList.contains('open');

    quickDrawer.classList.toggle('open', shouldOpen);
    drawerBackdrop.classList.toggle('open', shouldOpen);
  }

  menuToggleBtn.addEventListener('click', () => toggleDrawer());
  drawerCloseBtn.addEventListener('click', () => toggleDrawer(false));
  drawerBackdrop.addEventListener('click', () => toggleDrawer(false));

  drawerItems.forEach((item) => {
    item.addEventListener('click', () => {
      const target = parseInt(item.getAttribute('data-goto'), 10);
      goToSlide(target);
      toggleDrawer(false);
    });
  });

  /* =======================================================
     4. Slide 2 Interactive Timeline / Tabs
     ======================================================= */
  function selectTimelineTab(tabIndex) {
    if (tabIndex < 0 || tabIndex >= timelineTabs.length) return;
    currentTimelineTab = tabIndex;

    timelineTabs.forEach((tab, idx) => {
      const active = idx === tabIndex;
      tab.classList.toggle('active', active);
      tab.setAttribute('aria-selected', String(active));
    });

    timelinePanels.forEach((panel, idx) => {
      panel.classList.toggle('active', idx === tabIndex);
    });

    if (timelineTrackFill) {
      const fillPct = ((tabIndex + 1) / timelineTabs.length) * 100;
      timelineTrackFill.style.width = `${fillPct}%`;
    }

    animateCountersIn(timelinePanels[tabIndex]);
  }

  timelineTabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      const idx = parseInt(tab.getAttribute('data-tab'), 10);
      selectTimelineTab(idx);
    });
  });

  /* =======================================================
     5. Fullscreen Toggle
     ======================================================= */
  function toggleFullscreen() {
    if (!document.fullscreenElement) {
      document.documentElement.requestFullscreen?.().catch(() => {});
    } else {
      document.exitFullscreen?.().catch(() => {});
    }
  }

  fullscreenBtn.addEventListener('click', toggleFullscreen);

  document.addEventListener('fullscreenchange', () => {
    const isFs = Boolean(document.fullscreenElement);
    fsEnterIcon.classList.toggle('hidden', isFs);
    fsExitIcon.classList.toggle('hidden', !isFs);
  });

  /* =======================================================
     6. Fullscreen Image Lightbox
     ======================================================= */
  function renderLightboxItem() {
    const currentTrigger = lbGroupItems[lbCurrentIndex];
    if (!currentTrigger) return;

    const src = currentTrigger.getAttribute('data-src');
    const caption = currentTrigger.getAttribute('data-caption') || '';

    lbImage.src = src;
    lbImage.alt = caption;
    lbCaption.textContent = caption;
    lbCaption.style.display = caption ? 'block' : 'none';

    const hasMultiple = lbGroupItems.length > 1;
    lbPrevBtn.classList.toggle('hidden', !hasMultiple);
    lbNextBtn.classList.toggle('hidden', !hasMultiple);
  }

  function openLightbox(triggerEl) {
    if (isEditMode) return;
    const groupName = triggerEl.getAttribute('data-group');
    if (groupName) {
      lbGroupItems = Array.from(document.querySelectorAll(`.lightbox-trigger[data-group="${groupName}"]`));
      lbCurrentIndex = Math.max(0, lbGroupItems.indexOf(triggerEl));
    } else {
      lbGroupItems = [triggerEl];
      lbCurrentIndex = 0;
    }

    renderLightboxItem();
    lightboxModal.classList.add('open');
    lightboxModal.setAttribute('aria-hidden', 'false');
  }

  function closeLightbox() {
    lightboxModal.classList.remove('open');
    lightboxModal.setAttribute('aria-hidden', 'true');
    setTimeout(() => {
      if (!lightboxModal.classList.contains('open')) {
        lbImage.src = '';
      }
    }, 280);
  }

  function stepLightbox(delta) {
    if (lbGroupItems.length <= 1) return;
    lbCurrentIndex = (lbCurrentIndex + delta + lbGroupItems.length) % lbGroupItems.length;
    renderLightboxItem();
  }

  document.querySelectorAll('.lightbox-trigger').forEach((trigger) => {
    trigger.addEventListener('click', () => openLightbox(trigger));
  });

  lbCloseBtn.addEventListener('click', closeLightbox);
  lbPrevBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    stepLightbox(-1);
  });
  lbNextBtn.addEventListener('click', (e) => {
    e.stopPropagation();
    stepLightbox(1);
  });

  lightboxModal.addEventListener('click', (e) => {
    if (e.target === lightboxModal) {
      closeLightbox();
    }
  });

  /* =======================================================
     7. Live Text Edit Mode (Optional Presenter Utility)
     ======================================================= */
  const defaultTexts = new Map();
  editableNodes.forEach((node) => {
    defaultTexts.set(node.getAttribute('data-editable'), node.innerHTML);
  });

  function loadSavedEdits() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      const saved = JSON.parse(raw);
      editableNodes.forEach((node) => {
        const key = node.getAttribute('data-editable');
        if (saved[key] !== undefined) {
          node.innerHTML = saved[key];
        }
      });
    } catch (_) {
      // Ignore storage issues
    }
  }

  function saveEdit(key, htmlContent) {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      const saved = raw ? JSON.parse(raw) : {};
      saved[key] = htmlContent;
      localStorage.setItem(STORAGE_KEY, JSON.stringify(saved));
    } catch (_) {
      // Ignore storage issues
    }
  }

  function setEditMode(enabled) {
    isEditMode = enabled;
    document.body.classList.toggle('edit-mode', isEditMode);
    editModeBtn.classList.toggle('active-edit', isEditMode);
    editModeBtn.setAttribute('aria-pressed', String(isEditMode));
    editModeLabel.textContent = isEditMode ? 'إنهاء التعديل' : 'تعديل النصوص';
    editToast.classList.toggle('visible', isEditMode);

    editableNodes.forEach((node) => {
      node.setAttribute('contenteditable', isEditMode ? 'true' : 'false');
    });
  }

  editModeBtn.addEventListener('click', () => setEditMode(!isEditMode));

  editableNodes.forEach((node) => {
    node.addEventListener('input', () => {
      saveEdit(node.getAttribute('data-editable'), node.innerHTML);
    });
  });

  resetEditsBtn.addEventListener('click', () => {
    try {
      localStorage.removeItem(STORAGE_KEY);
    } catch (_) {}
    editableNodes.forEach((node) => {
      const key = node.getAttribute('data-editable');
      if (defaultTexts.has(key)) {
        node.innerHTML = defaultTexts.get(key);
      }
    });
  });

  /* =======================================================
     8. Keyboard & Touch Navigation
     ======================================================= */
  document.addEventListener('keydown', (e) => {
    const activeEl = document.activeElement;
    const isTyping = activeEl && (
      activeEl.isContentEditable ||
      activeEl.tagName === 'INPUT' ||
      activeEl.tagName === 'TEXTAREA'
    );

    if (isTyping) {
      if (e.key === 'Escape') {
        activeEl.blur();
      }
      return;
    }

    // Lightbox keyboard controls
    if (lightboxModal.classList.contains('open')) {
      if (e.key === 'Escape') {
        e.preventDefault();
        closeLightbox();
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        stepLightbox(1);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        stepLightbox(-1);
      }
      return;
    }

    // Drawer escape
    if (quickDrawer.classList.contains('open') && e.key === 'Escape') {
      e.preventDefault();
      toggleDrawer(false);
      return;
    }

    switch (e.key) {
      // RTL Next: Left Arrow, Space, PageDown, Down Arrow
      case 'ArrowLeft':
      case 'PageDown':
      case 'ArrowDown':
        e.preventDefault();
        nextSlide();
        break;

      case ' ':
        // Only intercept Space if not focused on a button
        if (!activeEl || activeEl.tagName !== 'BUTTON') {
          e.preventDefault();
          nextSlide();
        }
        break;

      // RTL Previous: Right Arrow, PageUp, Up Arrow
      case 'ArrowRight':
      case 'PageUp':
      case 'ArrowUp':
        e.preventDefault();
        prevSlide();
        break;

      case 'Home':
        e.preventDefault();
        goToSlide(0);
        break;

      case 'End':
        e.preventDefault();
        goToSlide(totalSlides - 1);
        break;

      case 'f':
      case 'F':
        if (!e.metaKey && !e.ctrlKey) {
          e.preventDefault();
          toggleFullscreen();
        }
        break;

      case 'm':
      case 'M':
        if (!e.metaKey && !e.ctrlKey) {
          e.preventDefault();
          toggleDrawer();
        }
        break;

      default:
        // Direct jump keys 1-6
        if (/^[1-6]$/.test(e.key) && !e.metaKey && !e.ctrlKey && !e.altKey) {
          goToSlide(parseInt(e.key, 10) - 1);
        }
        break;
    }
  });

  // Touch Swipe Support (RTL: swipe right -> next slide, swipe left -> prev slide)
  let touchStartX = 0;
  let touchStartY = 0;

  document.addEventListener('touchstart', (e) => {
    if (e.touches.length !== 1) return;
    touchStartX = e.touches[0].clientX;
    touchStartY = e.touches[0].clientY;
  }, { passive: true });

  document.addEventListener('touchend', (e) => {
    if (lightboxModal.classList.contains('open') || quickDrawer.classList.contains('open')) return;
    if (e.changedTouches.length !== 1) return;

    const dx = e.changedTouches[0].clientX - touchStartX;
    const dy = e.changedTouches[0].clientY - touchStartY;

    if (Math.abs(dx) > 65 && Math.abs(dx) > Math.abs(dy) * 1.4) {
      if (dx > 0) {
        nextSlide(); // Swipe right in RTL advances forward
      } else {
        prevSlide();
      }
    }
  }, { passive: true });

  // Initialize
  loadSavedEdits();
  selectTimelineTab(0);
  goToSlide(0);
})();
