(function siteScript() {
    /* a picture whose link has died shows nothing rather than a broken image icon */
    Array.prototype.forEach.call(document.images, function (img) {
      var hide = function () { img.style.visibility = 'hidden'; };
      if (img.complete && img.naturalWidth === 0) hide();
      img.addEventListener('error', hide);
    });
    var doc = document.documentElement;
    doc.classList.remove('no-js');
    /* a link to a section has to survive a reload, and a reload is where the browser is least
       reliable: it puts back the pixel offset it happens to remember, or nothing at all, and an
       offset it does remember can point at different words once the fonts and pictures above the
       section have finished loading. So the page takes the section to the top itself, once the
       layout has settled, and stops the moment the visitor scrolls or taps anything. */
    var hashId = function () {
      var raw = window.location.hash || '';
      if (raw.length < 2) return '';
      var id = raw.slice(1);
      try { id = decodeURIComponent(id); } catch (e) { }
      return id;
    };
    var startHashLanding = function () {
      var el = document.getElementById(hashId());
      if (!el) return;
      /* the offset the browser remembers must not land on top of this */
      var hadRestore = false;
      try { if ('scrollRestoration' in history) { history.scrollRestoration = 'manual'; hadRestore = true; } } catch (e) { hadRestore = false; }
      var landing = true;
      var landOnHash = function () {
        if (!landing) return;
        var at = window.pageYOffset || doc.scrollTop || 0;
        var top = el.getBoundingClientRect().top + at;
        var gap = 0;
        try { gap = parseFloat(window.getComputedStyle(el).scrollMarginTop) || 0; } catch (e2) { gap = 0; }
        var y = Math.max(0, Math.round(top - gap));
        if (Math.abs(at - y) < 2) return;
        var was = doc.style.scrollBehavior;
        doc.style.scrollBehavior = 'auto';
        try { window.scrollTo(0, y); } catch (e3) { }
        doc.style.scrollBehavior = was;
      };
      var stopLanding = function () {
        if (!landing) return;
        landing = false;
        if (hadRestore) { try { history.scrollRestoration = 'auto'; } catch (e4) { } }
      };
      landOnHash();
      if (document.fonts && document.fonts.ready && document.fonts.ready.then) document.fonts.ready.then(landOnHash);
      if (document.readyState === 'complete') {
        setTimeout(landOnHash, 60);
        setTimeout(landOnHash, 400);
      } else {
        window.addEventListener('load', function () {
          landOnHash();
          setTimeout(landOnHash, 200);
          setTimeout(landOnHash, 800);
        });
      }
      window.addEventListener('wheel', stopLanding, { passive: true });
      window.addEventListener('touchstart', stopLanding, { passive: true });
      window.addEventListener('pointerdown', stopLanding, { passive: true });
      window.addEventListener('keydown', stopLanding);
      setTimeout(stopLanding, 3000);
    };
    if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', startHashLanding);
    else startHashLanding();

    /* a browser without declarative shadow DOM leaves a code block's template inert, so the block's
       own HTML is moved into the element instead: the content shows, with its style applied to the
       page. Browsers that support it keep the sealed version and never reach this */
    Array.prototype.forEach.call(document.querySelectorAll('.code-seal'), function (seal) {
      if (seal.shadowRoot || !seal.querySelector('template')) return;
      var tpl = seal.querySelector('template');
      seal.innerHTML = tpl.innerHTML;
    });

    /* an Instagram post that has been deleted or made private never fills its frame: Instagram leaves
       an iframe in it with no height at all. After a few seconds a card like that says the post is gone
       instead of holding a tall blank box, and keeps its View on Instagram link */
    var igCards = document.querySelectorAll('.ig-card');
    if (igCards.length) {
      setTimeout(function () {
        Array.prototype.forEach.call(igCards, function (card) {
          var emb = card.querySelector('.ig-card__frame iframe');
          var h = emb ? emb.getBoundingClientRect().height : 0;
          if (h < 40) card.classList.add('is-gone');
        });
      }, 4000);
    }

    /* photo slider: one photo is just a photo; two or more get arrows, dots, keys and swipe */
    Array.prototype.forEach.call(document.querySelectorAll('[data-slider]'), function (sl) {
      var slides = Array.prototype.slice.call(sl.querySelectorAll('.slider__slide'));
      if (slides.length < 2) return;
      var dots = Array.prototype.slice.call(sl.querySelectorAll('.slider__dot'));
      var prev = sl.querySelector('.slider__nav--prev');
      var next = sl.querySelector('.slider__nav--next');
      var dotsBox = sl.querySelector('.slider__dots');
      var at = 0;
      var go = function (n) {
        at = (n + slides.length) % slides.length;
        slides.forEach(function (sl2, k) {
          if (k === at) { sl2.classList.add('is-active'); sl2.removeAttribute('aria-hidden'); }
          else { sl2.classList.remove('is-active'); sl2.setAttribute('aria-hidden', 'true'); }
        });
        dots.forEach(function (d, k) {
          if (k === at) d.setAttribute('aria-current', 'true');
          else d.removeAttribute('aria-current');
        });
      };
      sl.classList.add('is-live');
      if (prev) { prev.hidden = false; prev.addEventListener('click', function () { go(at - 1); }); }
      if (next) { next.hidden = false; next.addEventListener('click', function () { go(at + 1); }); }
      if (dotsBox) dotsBox.hidden = false;
      dots.forEach(function (d, k) { d.addEventListener('click', function () { go(k); }); });
      sl.addEventListener('keydown', function (e) {
        if (e.key === 'ArrowLeft') { go(at - 1); e.preventDefault(); }
        else if (e.key === 'ArrowRight') { go(at + 1); e.preventDefault(); }
      });
      var startX = null, startY = null;
      sl.addEventListener('touchstart', function (e) {
        if (!e.touches.length) return;
        startX = e.touches[0].clientX;
        startY = e.touches[0].clientY;
      }, { passive: true });
      sl.addEventListener('touchend', function (e) {
        if (startX === null || !e.changedTouches.length) return;
        var dx = e.changedTouches[0].clientX - startX;
        var dy = e.changedTouches[0].clientY - startY;
        if (Math.abs(dx) > 40 && Math.abs(dx) > Math.abs(dy)) go(dx < 0 ? at + 1 : at - 1);
        startX = null; startY = null;
      }, { passive: true });
      go(0);
    });

    /* before and after */
    var frames = document.querySelectorAll('.compare__frame');
    Array.prototype.forEach.call(frames, function (frame) {
      var range = frame.querySelector('.compare__range');
      if (!range) return;
      var apply = function () { frame.style.setProperty('--pos', range.value + '%'); };
      range.addEventListener('input', apply);
      range.addEventListener('change', apply);
      apply();
    });

    /* Testimonial filters belong to their own section. All is always the initial view. */
    Array.prototype.forEach.call(document.querySelectorAll('.voices .voice-nav'), function (nav) {
      var section = nav.closest('.voices');
      var cards = section.querySelectorAll('.voices__list > .vcard[data-lang]');
      var buttons = nav.querySelectorAll('button[data-lang]');
      function pick(lang) {
        Array.prototype.forEach.call(cards, function (card) { card.hidden = !!lang && card.getAttribute('data-lang') !== lang; });
        Array.prototype.forEach.call(buttons, function (button) { button.setAttribute('aria-pressed', String(button.getAttribute('data-lang') === lang)); });
      }
      Array.prototype.forEach.call(buttons, function (button) { button.addEventListener('click', function () { pick(button.getAttribute('data-lang')); }); });
      pick('');
    });

    /* share: the links are rebuilt here so the address is whatever this page is
       actually served from. Opened from disk there is no address to share, so the
       buttons that need one stay hidden and the rest fall back to the caption. */
    var copyText = function (text, done, fail) {
      var legacy = function () {
        var ta = document.createElement('textarea');
        ta.value = text;
        ta.setAttribute('readonly', '');
        ta.style.position = 'fixed';
        ta.style.top = '-1000px';
        document.body.appendChild(ta);
        ta.select();
        var ok = false;
        try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
        document.body.removeChild(ta);
        if (ok) done(); else fail();
      };
      if (navigator.clipboard && navigator.clipboard.writeText) {
        navigator.clipboard.writeText(text).then(done, legacy);
      } else {
        legacy();
      }
    };
    Array.prototype.forEach.call(document.querySelectorAll('section.share'), function (sec) {
      var caption = sec.getAttribute('data-caption') || '';
      var title = sec.getAttribute('data-title') || caption;
      var baked = sec.getAttribute('data-share-url') || '';
      var live = /^https?:$/.test(location.protocol) ? location.href.split('#')[0] : '';
      /* the campaign's own address is the one people are meant to share; the address
         the page is served from is the fallback for a page that has none set */
      var url = baked || live;
      var note = sec.querySelector('.share__note');
      var fallback = sec.querySelector('.share__fallback');
      var box = fallback ? fallback.querySelector('.share__fallback-box') : null;
      var say = function (msg) {
        if (!note) return;
        note.textContent = msg || '';
        note.hidden = !msg;
      };
      var hrefFor = function (ch) {
        var enc = encodeURIComponent;
        var full = url ? (caption ? caption + ' ' + url : url) : caption;
        if (ch === 'whatsapp') return 'https://wa.me/?text=' + enc(full);
        if (ch === 'x') return 'https://twitter.com/intent/tweet?text=' + enc(caption) + (url ? '&url=' + enc(url) : '');
        if (ch === 'facebook') return 'https://www.facebook.com/sharer/sharer.php?u=' + enc(url || '');
        if (ch === 'telegram') return 'https://t.me/share/url?' + (url ? 'url=' + enc(url) + '&' : '') + 'text=' + enc(caption);
        if (ch === 'linkedin') return 'https://www.linkedin.com/sharing/share-offsite/?url=' + enc(url || '');
        if (ch === 'instagram') return 'https://www.instagram.com/';
        if (ch === 'reddit') return 'https://www.reddit.com/submit?' + (url ? 'url=' + enc(url) + '&' : '') + 'title=' + enc(caption);
        if (ch === 'email') return 'mailto:?subject=' + enc(title || caption) + '&body=' + enc(full);
        return '';
      };
      var showFallback = function (text) {
        if (fallback && box) {
          box.value = text;
          fallback.hidden = false;
          box.focus();
          box.select();
        }
        say('This browser would not let the page copy. Select the text and copy it.');
      };
      Array.prototype.forEach.call(sec.querySelectorAll('[data-share]'), function (el) {
        var ch = el.getAttribute('data-share');
        var needsUrl = el.hasAttribute('data-needs-url');
        if (needsUrl && !url) {
          el.hidden = true;
          return;
        }
        el.hidden = false;
        if (el.tagName === 'A') el.setAttribute('href', hrefFor(ch));
        var label = el.querySelector('.action__btn__label');
        var was = label ? label.textContent : '';
        var ico = el.querySelector('.ico');
        var icoWas = ico ? ico.outerHTML : '';
        var tick = '<svg class="ico" viewBox="0 0 24 24" width="1em" height="1em" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false"><path d="m4.6 12.4 4.9 4.9L19.4 6.6"/></svg>';
        var flash = function (word, msg) {
          el.classList.add('is-copied');
          if (label) label.textContent = word;
          if (icoWas) el.innerHTML = tick + (label ? '<span class="action__btn__label">' + word + '</span>' : '');
          say(msg);
          setTimeout(function () {
            el.classList.remove('is-copied');
            if (icoWas) {
              el.innerHTML = icoWas + (label ? '<span class="action__btn__label">' + was + '</span>' : '');
            } else if (label) {
              label.textContent = was;
            }
          }, 2000);
        };
        el.addEventListener('click', function (ev) {
          var copy = el.getAttribute('data-copy');
          var first = el.getAttribute('data-copy-first');
          if (!copy && !first) return;
          var shareText = caption;
          if (url && caption.indexOf(url) === -1) shareText = caption ? caption + '\n' + url : url;
          var text = copy === 'both' ? shareText : (copy === 'link' ? url : (copy === 'caption' ? caption : shareText));
          if (copy) ev.preventDefault();
          var openAfter = el.getAttribute('data-open');
          copyText(text, function () {
            if (copy) flash('Copied', copy === 'both' ? 'Address and caption copied.' : (copy === 'link' ? 'Address copied.' : 'Caption copied.'));
            else say(el.getAttribute('data-note') || 'Caption copied. Paste it into the post.');
            if (openAfter) {
              /* the copy has landed: now open the site, so the paste has something to paste */
              setTimeout(function () {
                try { window.open(openAfter, '_blank', 'noopener'); } catch (e) { window.location.href = openAfter; }
              }, 120);
            }
          }, function () {
            showFallback(text);
          });
        });
      });
      if (!url) say('Add the address where the page will live, or open this page from a web address, to turn on Facebook, LinkedIn, Reddit and copy link.');
    });

    /* video: nothing loads until the link is pressed */
    /* the player needs a real referrer to be allowed to embed, so the iframe sets one
       explicitly and the privacy host is used. A plain link always sits under it. */
    var embedFor = function (url) {
      var m;
      if ((m = /(?:youtube\.com\/(?:watch\?v=|embed\/|shorts\/)|youtu\.be\/)([A-Za-z0-9_-]{6,})/.exec(url))) {
        return {
          kind: 'iframe',
          src: 'https://www.youtube-nocookie.com/embed/' + m[1] + '?rel=0&playsinline=1&modestbranding=1&fs=0',
          fallback: 'https://www.youtube.com/watch?v=' + m[1],
          label: 'Watch on YouTube'
        };
      }
      if ((m = /vimeo\.com\/(?:video\/)?(\d+)/.exec(url))) {
        return {
          kind: 'iframe',
          src: 'https://player.vimeo.com/video/' + m[1] + '?dnt=1',
          fallback: 'https://vimeo.com/' + m[1],
          label: 'Watch on Vimeo'
        };
      }
      if (/\.(mp4|webm|ogv|ogg|mov)(\?|#|$)/i.test(url)) {
        return { kind: 'video', src: url, fallback: url, label: 'Open the video file' };
      }
      return null;
    };
    /* A video never opens over the page. A click swaps the card's picture for the player, in the
       same box, at the same size, and the box keeps its shape because the frame is filled, not
       resized. No fullscreen button on either kind of player. */
    var playInline = function (info, hit) {
      var thumb = hit.querySelector('.vcard__thumb');
      /* a card with no picture still needs a box to play in, at the same shape as one with */
      if (!thumb) {
        thumb = document.createElement('span');
        thumb.className = 'vcard__thumb';
        hit.insertBefore(thumb, hit.firstChild);
      }
      if (thumb.querySelector('iframe,video')) return;
      var media;
      if (info.kind === 'iframe') {
        media = document.createElement('iframe');
        media.setAttribute('title', 'Video');
        media.setAttribute('referrerpolicy', 'strict-origin-when-cross-origin');
        /* no fullscreen in the player's own controls either */
        media.setAttribute('allow', 'accelerometer; encrypted-media; picture-in-picture');
        media.setAttribute('frameborder', '0');
        media.src = info.src;
      } else {
        media = document.createElement('video');
        media.controls = true;
        media.playsInline = true;
        media.setAttribute('playsinline', '');
        media.setAttribute('preload', 'auto');
        media.setAttribute('controlsList', 'nodownload nofullscreen noremoteplayback');
        media.setAttribute('disablepictureinpicture', '');
        media.setAttribute('disableRemotePlayback', '');
        media.src = info.src;
      }
      media.className = 'vcard__player';
      var play = thumb.querySelector('.vcard__play');
      var scrim = thumb.querySelector('.vcard__scrim');
      if (play) play.parentNode.removeChild(play);
      if (scrim) scrim.parentNode.removeChild(scrim);
      thumb.appendChild(media);
      hit.classList.add('is-playing');
      hit.removeAttribute('data-video');
      if (info.kind === 'video') { try { media.play(); } catch (err) {} }
    };
    /* YouTube's largest still is not there for every video; when it is missing the smaller one is,
       which is always present. The box keeps its shape either way. */
    Array.prototype.forEach.call(document.querySelectorAll('img[data-ytthumb]'), function (im) {
      var swap = function () {
        var id = im.getAttribute('data-ytthumb');
        if (!id || im.getAttribute('data-fell')) return;
        im.setAttribute('data-fell', '1');
        im.src = 'https://i.ytimg.com/vi/' + id + '/hqdefault.jpg';
      };
      im.addEventListener('error', swap);
      if (im.complete && im.naturalWidth === 0) swap();
    });
    Array.prototype.forEach.call(document.querySelectorAll('a[data-video]'), function (a) {
      var info = embedFor(a.getAttribute('data-video'));
      if (!info) return;
      a.addEventListener('click', function (e) {
        if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;
        e.preventDefault();
        playInline(info, a);
      });
    });

    /* stage sequence: tabs beside the open stage on a wide screen, an accordion on a phone */
    Array.prototype.forEach.call(document.querySelectorAll('.stages'), function (sec) {
      var nav = sec.querySelector('.stage-nav');
      if (!nav) return;
      var wrap = nav.parentNode;
      var panelsHost = wrap.querySelector('.stage-panels');
      var chain = wrap.querySelector('.stage-chain');
      var segs = chain ? Array.prototype.slice.call(chain.children) : [];
      var tabs = Array.prototype.slice.call(nav.querySelectorAll('.stage-tab'));
      var panels = tabs.map(function (t) { return document.getElementById(t.getAttribute('aria-controls')); });
      var at = 0;
      var open = true;
      var accordion = false;
      var mq = window.matchMedia('(max-width: 819px)');

      var paint = function (animate) {
        tabs.forEach(function (tab, i) {
          var on = i === at && open;
          tab.classList.toggle('is-on', on);
          if (accordion) {
            tab.setAttribute('aria-expanded', on ? 'true' : 'false');
          } else {
            tab.setAttribute('aria-selected', on ? 'true' : 'false');
            tab.tabIndex = on ? 0 : -1;
          }
        });
        panels.forEach(function (p, i) {
          if (!p) return;
          var on = i === at && open;
          p.hidden = !on;
          if (on && animate) {
            p.classList.remove('is-in');
            void p.offsetWidth;
            p.classList.add('is-in');
          }
        });
        segs.forEach(function (seg, i) {
          seg.classList.toggle('is-on', i === at && open);
          seg.classList.toggle('is-done', i < at);
        });
      };

      var select = function (i, focus) {
        at = (i + tabs.length) % tabs.length;
        open = true;
        paint(true);
        if (focus && tabs[at]) tabs[at].focus();
      };

      var setMode = function (narrow) {
        if (narrow === accordion) return;
        accordion = narrow;
        if (narrow) {
          nav.setAttribute('role', 'group');
          tabs.forEach(function (tab, i) {
            var item = document.createElement('div');
            item.className = 'stage-item';
            nav.insertBefore(item, tab);
            item.appendChild(tab);
            if (panels[i]) item.appendChild(panels[i]);
            tab.setAttribute('role', 'button');
            tab.removeAttribute('aria-selected');
            if (panels[i]) panels[i].setAttribute('role', 'region');
          });
          nav.classList.add('is-accordion');
        } else {
          nav.setAttribute('role', 'tablist');
          tabs.forEach(function (tab, i) {
            var item = tab.parentNode;
            nav.insertBefore(tab, item);
            if (panels[i] && panelsHost) panelsHost.appendChild(panels[i]);
            if (item.parentNode) item.parentNode.removeChild(item);
            tab.setAttribute('role', 'tab');
            if (panels[i]) panels[i].setAttribute('role', 'tabpanel');
          });
          nav.classList.remove('is-accordion');
        }
        open = true;
        paint(false);
      };

      tabs.forEach(function (tab, i) {
        tab.addEventListener('click', function () {
          if (accordion && i === at) { open = !open; paint(true); return; }
          select(i);
        });
        tab.addEventListener('keydown', function (e) {
          var last = tabs.length - 1;
          if (e.key === 'ArrowRight' || e.key === 'ArrowDown') { e.preventDefault(); select(at + 1, true); }
          else if (e.key === 'ArrowLeft' || e.key === 'ArrowUp') { e.preventDefault(); select(at - 1, true); }
          else if (e.key === 'Home') { e.preventDefault(); select(0, true); }
          else if (e.key === 'End') { e.preventDefault(); select(last, true); }
        });
      });

      if (mq.addEventListener) mq.addEventListener('change', function (e) { setMode(e.matches); });
      setMode(mq.matches);
      paint(false);
    });

    /* numbers count up the first time they are seen; the real number is in the HTML from the start */
    /* The editor preview always counts, even when the machine has animations switched off: he asked
       for the effect and cannot see it otherwise. A published page still respects the setting. */
    var inPreview = !!window.__cePreview;
    var reduce = !inPreview && window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    var counters = document.querySelectorAll('.count[data-to]');
    if (counters.length && !reduce && 'IntersectionObserver' in window) {
      var fmt = function (n, el) {
        var v = Math.round(n);
        if (el.getAttribute('data-group') !== '1') return String(v);
        var loc = el.getAttribute('data-locale') || 'en-US';
        try { return v.toLocaleString(loc); } catch (e) { return v.toLocaleString('en-US'); }
      };
      var run = function (el) {
        var to = Number(el.getAttribute('data-to'));
        var start = null;
        var dur = 900;
        var step = function (ts) {
          if (start === null) start = ts;
          var p = Math.min(1, (ts - start) / dur);
          var eased = 1 - Math.pow(1 - p, 3);
          el.textContent = fmt(to * eased, el);
          if (p < 1) requestAnimationFrame(step);
          else el.textContent = fmt(to, el);
        };
        el.textContent = fmt(0, el);
        requestAnimationFrame(step);
      };
      /* The numbers count when the figures are actually looked at, not when the page happens to
         finish loading. A section already on screen when the page opens waits a moment first, so
         the count is seen rather than over before anyone looks; and it plays again every time the
         figures leave the view and come back, which is what a re-render needs. While it is out of
         view the number is put back to its real value, so nothing is ever left showing a 0. */
      var settle = inPreview ? 90 : 400;
      var real = function (el) {
        return fmt(Number(el.getAttribute('data-to')), el);
      };
      var io = new IntersectionObserver(function (entries) {
        entries.forEach(function (en) {
          var el = en.target;
          if (en.isIntersecting) {
            if (el.__counting || el.__counted) return;
            el.__counting = 1;
            setTimeout(function () {
              el.__counting = 0;
              if (el.__counted) return;
              el.__counted = 1;
              run(el);
            }, settle);
          } else {
            el.__counted = 0;
            el.__counting = 0;
            el.textContent = real(el);
          }
        });
      }, { threshold: 0.2 });
      Array.prototype.forEach.call(counters, function (c) { io.observe(c); });
      /* the figures can already be on screen when the page opens, which is exactly the case in
         the editor preview. The observer reports that, but a preview pane that is still being
         laid out can miss it, so anything already in the viewport is started here as well. */
      setTimeout(function () {
        Array.prototype.forEach.call(counters, function (c) {
          if (c.__counted || c.__counting) return;
          var r = c.getBoundingClientRect();
          if (r.width === 0 && r.height === 0) return;
          if (r.top < (window.innerHeight || document.documentElement.clientHeight) && r.bottom > 0) {
            c.__counting = 1;
            setTimeout(function () { c.__counting = 0; if (c.__counted) return; c.__counted = 1; run(c); }, settle);
          }
        });
      }, 120);
    }

    /* The timeline line fills with the accent as the reader comes down the page, tied to where the
       section sits in the viewport rather than to a one-off animation, so scrolling back up takes the
       colour back out. One passive listener, one frame per scroll. With animations switched off the
       line is simply blue: --tl-fill defaults to 1 and nothing is written. */
    var timelineLists = document.querySelectorAll('.timeline, .stages--cards .scards');
    if (timelineLists.length && !reduce) {
      var tlFrame = 0;
      var paintTimeline = function () {
        tlFrame = 0;
        var vh = window.innerHeight || document.documentElement.clientHeight;
        Array.prototype.forEach.call(timelineLists, function (list) {
          var r = list.getBoundingClientRect();
          var p;
          if (r.bottom <= vh && r.top >= 0) p = 1;            /* the whole list is on screen */
          else if (r.bottom < 0) p = 1;                        /* already read, stays full */
          else {
            var marker = vh * 0.62;
            p = (marker - r.top) / Math.max(1, r.height);
            if (p < 0) p = 0;
            if (p > 1) p = 1;
          }
          /* the rule is drawn per row, so each stretch of it needs its own stop: the fraction is
             turned into a position in the whole line, then measured against that row's own height */
          Array.prototype.forEach.call(list.children, function (row) {
            var rr = row.getBoundingClientRect();
            var local = (p * r.height - (rr.top - r.top)) / Math.max(1, rr.height);
            if (local < 0) local = 0;
            if (local > 1) local = 1;
            row.style.setProperty('--tl-fill', local.toFixed(4));
          });
        });
      };
      var onTimelineScroll = function () {
        if (tlFrame) return;
        tlFrame = requestAnimationFrame(paintTimeline);
      };
      window.addEventListener('scroll', onTimelineScroll, { passive: true });
      window.addEventListener('resize', onTimelineScroll);
      paintTimeline();
    }

    /* The bar under a stage section's heading fills as the reader moves through the cards, and the
       marker rides the same fraction, clamped so it cannot leave either end of the bar. One passive
       listener, one frame per scroll. With animations switched off nothing is written: --sp defaults
       to 1, so the bar is full and the marker sits at the end. */
    var stageSections = document.querySelectorAll('section.stages--cards');
    /* a drawing keeps its own proportions: the size field sets its height and its width follows, so the
       clamp that keeps it inside the bar needs the width the drawing actually took */
    var measureMarkers = function () {
      Array.prototype.forEach.call(stageSections, function (sec) {
        var mk = sec.querySelector('.stages__marker');
        if (!mk) return;
        var w = Math.round(mk.getBoundingClientRect().width);
        if (w > 0) sec.style.setProperty('--mkw', w + 'px');
      });
    };
    measureMarkers();
    Array.prototype.forEach.call(document.querySelectorAll('.stages__marker img'), function (im) {
      if (im && !im.complete) im.addEventListener('load', measureMarkers);
    });
    window.addEventListener('load', measureMarkers);
    window.addEventListener('resize', measureMarkers);
    /* the pinned block sits directly under the site header, measured once the header is on the page */
    var setPin = function () {
      var bar = document.querySelector('.site-bar[data-stick="on"]');
      var h = bar ? Math.round(bar.getBoundingClientRect().height) : 0;
      document.documentElement.style.setProperty('--pin-top', h + 'px');
      return h;
    };
    setPin();

    /* The card view holds the whole block (heading, bar, pile) while the section is read. Every card is
       laid on the same spot and rides up into its slot as the page moves, so the last card always lands
       whole, nothing is squeezed by a list edge, and the block lets go in one piece at the end. */
    var stageStep = 8;
    var paintStages = function () {
      var pinTop = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--pin-top')) || 0;
      Array.prototype.forEach.call(stageSections, function (sec) {
        var st = sec._stage;
        if (!st) return;
        var top = sec.getBoundingClientRect().top + window.pageYOffset;
        var p = st.run > 0 ? (window.pageYOffset - (top - pinTop)) / st.run : 1;
        if (p < 0) p = 0;
        if (p > 1) p = 1;
        sec.style.setProperty('--sp', p.toFixed(4));
        var topIdx = 0;
        if (p >= 0.999) topIdx = st.n - 1;
        st.cards.forEach(function (c, k) {
          var slot = k * st.step;
          if (k === 0 || st.run === 0) { c.style.setProperty('--y', slot + 'px'); return; }
          var t = p * (st.n - 1) - (k - 1);
          if (t < 0) t = 0;
          if (t > 1) t = 1;
          if (t >= 0.999 && k > topIdx) topIdx = k;
          c.style.setProperty('--y', Math.round(slot + (1 - t) * (st.wait - slot)) + 'px');
        });
        /* a wide screen stacks the cards: every card that has landed sits under the one on top, and
           the ones that are shorter than it would show their lower edge below the stack, so each is
           clipped at the bottom edge of the card on top. The card still riding up is left alone. */
        if (st.wide) {
          var floor = topIdx * st.step + st.heights[topIdx];
          st.cards.forEach(function (c, k) {
            if (k < topIdx) {
              var over = Math.round(floor - (k * st.step + st.heights[k]));
              c.style.clipPath = over > 0 ? 'inset(0px 0px ' + over + 'px 0px)' : 'none';
            } else if (c.style.clipPath) c.style.clipPath = 'none';
          });
        }
        /* the rail says the same thing as the pile: the dot for the stage now on top is filled and the
           line has filled down to it, so the number the card no longer carries is still there */
        var rail = sec.querySelector('.scards-rail');
        if (rail) {
          var railFill = rail.querySelector('.scards-rail__fill');
          if (railFill) railFill.style.height = (st.n > 1 ? (topIdx / (st.n - 1)) * 100 : 0) + '%';
          Array.prototype.forEach.call(rail.querySelectorAll('.scards-rail__dot'), function (d, i) {
            d.classList.toggle('is-on', i === topIdx);
          });
        }
        /* a phone shows one card at a time: the box is exactly as tall as the card now on top, so a
           taller card underneath is never seen poking out below it */
        if (!st.wide && st.list && st.heights && st.heights.length) {
          var h = st.heights[topIdx] + 'px';
          if (st.list.style.getPropertyValue('--pile') !== h) st.list.style.setProperty('--pile', h);
        }
      });
    };
    var layoutStages = function () {
      var vh = window.innerHeight || document.documentElement.clientHeight;
      setPin();
      Array.prototype.forEach.call(stageSections, function (sec) {
        var list = sec.querySelector('[data-scards]');
        if (!list) return;
        var cards = Array.prototype.slice.call(list.querySelectorAll('.scards__item'));
        if (!cards.length) return;
        /* measure every card at its own height, with no stretch left over from the last pass */
        cards.forEach(function (c) { c.style.minHeight = ''; c.style.setProperty('--y', '0px'); });
        var n = cards.length;
        var wide = (window.innerWidth || document.documentElement.clientWidth) >= 900;
        /* a phone is a plain list: nothing is piled, nothing is measured against the screen, and each
           photograph keeps its own size, so there is no pile height and no run to hold */
        if (!wide) {
          cards.forEach(function (c) {
            var im = c.querySelector('.scards__img');
            if (im) { im.style.width = ''; im.style.height = ''; }
            c.style.minHeight = '';
            c.style.removeProperty('--y');
            if (c.style.clipPath) c.style.clipPath = 'none';
          });
          list.style.removeProperty('--pile');
          var runEl0 = sec.querySelector('.stages__run');
          if (runEl0) runEl0.style.height = '0px';
          sec._stage = { cards: cards, n: n, pileH: 0, run: 0, wait: 0, step: 0, heights: [], list: list, wide: false };
          return;
        }
        /* how much room a card actually has: what is left of the screen under the pinned heading, the
           gap above the pile and a little air at the bottom, less the slivers of the cards behind it */
        var pinEl = sec.querySelector('.stages__pin');
        var pinH = pinEl ? Math.round(pinEl.getBoundingClientRect().height) : 0;
        var pinTopNow = parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--pin-top')) || 0;
        var gapAbove = Math.round(parseFloat(getComputedStyle(list).marginTop) || 0);
        var floorGap = 14;
        var listW = Math.round(list.getBoundingClientRect().width);
        var slivers = wide ? (n - 1) * stageStep : 0;
        var avail = Math.max(220, Math.round(vh - pinTopNow - pinH - gapAbove - floorGap - slivers));
        /* every photograph fills a 5:4 frame: the height comes from the room its card has, the width is
           five quarters of that height, and the picture covers the frame, so every card carries the
           same shape and nothing runs off the bottom of the screen. A phone stacks the words under the
           picture, so the words come off the height first. */
        var sizePhotos = function (room) {
        cards.forEach(function (c) {
          var im = c.querySelector('.scards__img');
          if (!im) return;
          var media = c.querySelector('.scards__media');
          var text = c.querySelector('.scards__text');
          var mcs = media ? getComputedStyle(media) : null;
          var mpad = mcs ? (parseFloat(mcs.paddingTop) || 0) + (parseFloat(mcs.paddingBottom) || 0) : 0;
          var box = 2;
          var nw = im.naturalWidth || parseFloat(im.getAttribute('width')) || 0;
          var nh = im.naturalHeight || parseFloat(im.getAttribute('height')) || 0;
          /* 5:4, whatever shape the photograph came in: the frame is the shape, the picture fills it */
          var ar = 1.25;
          var maxW, capH;
          if (wide) {
            maxW = Math.round(listW * 0.52);
            capH = room - mpad - box;
          } else {
            maxW = Math.round(listW - mpad - box);
            var textH = text ? Math.round(text.getBoundingClientRect().height) : 0;
            capH = room - textH - mpad - box;
          }
          if (capH < 120) capH = 120;
          var ph = capH;
          var pw = ph * ar;
          if (pw > maxW) { pw = maxW; ph = pw / ar; }
          /* a photograph smaller than the frame is not blown up: the frame comes down to its width
             and keeps the 5:4 shape, so a small picture stays sharp */
          if (nw > 0 && pw > nw) { pw = nw; ph = pw / ar; }
          im.style.width = Math.round(pw) + 'px';
          im.style.height = Math.round(ph) + 'px';
        });
        };
        sizePhotos(avail);
        var maxH = 0;
        cards.forEach(function (c) { maxH = Math.max(maxH, Math.round(c.getBoundingClientRect().height)); });
        /* a card measured taller than the room it was given (a word the type set wider, a picture that
           came in with its own shape) is taken down once more, by exactly what it went over */
        var photoCards = cards.filter(function (c) { return !!c.querySelector('.scards__img'); });
        var tries = 0;
        while (photoCards.length && maxH > avail + 1 && tries < 3) {
          sizePhotos(Math.max(160, avail - (maxH - avail) - 2));
          maxH = 0;
          cards.forEach(function (c) { maxH = Math.max(maxH, Math.round(c.getBoundingClientRect().height)); });
          tries++;
        }
        /* on a desktop every card takes the tallest height, so the one on top covers the others cleanly.
           On a phone the cards are tall and their heights differ a lot, so each is stretched only a
           little; the rest of a taller card shows as a plain card edge, never as a half-cut line. */
        /* a wide screen shows a sliver of every card that has landed, so they all take the tallest
           height. A phone shows one card at a time at its own height, so a photograph keeps its whole
           frame and a short card is not stretched into empty space. */
        var step = wide ? stageStep : 0;
        /* a card is exactly as tall as its own words and picture: no card is stretched to match the
           tallest one, so no card carries an empty band inside it. A shorter card that sits under a
           taller one is clipped at the edge of the card on top, so nothing shows below the stack. */
        var heights = cards.map(function (c) { return Math.round(c.getBoundingClientRect().height); });
        var pileH = 0;
        heights.forEach(function (h, k) { pileH = Math.max(pileH, h + k * step); });
        list.style.setProperty('--pile', pileH + 'px');
        /* how long the block is held: enough for each card to arrive and be read, short enough that it
           never feels stuck, and nothing at all when animations are switched off */
        var run = reduce ? 0 : Math.max(240, Math.round((n - 1) * vh * 0.3));
        /* the run lives inside the wrap, after the block, so the block has room to hold and then lets go
           exactly when the section ends */
        var runEl = sec.querySelector('.stages__run');
        if (runEl) runEl.style.height = run + 'px';
        sec._stage = { cards: cards, n: n, pileH: pileH, run: run, wait: pileH + 40, step: step, heights: heights, list: list, wide: wide };
      });
      paintStages();
    };
    /* a photograph that arrives after the first measurement makes its card taller, so the pile is
       measured again when it lands; without this the card's words sit outside the clipped area */
    var stageWatch = function () {
      Array.prototype.forEach.call(stageSections, function (sec) {
        Array.prototype.forEach.call(sec.querySelectorAll('.scards__img'), function (im) {
          if (im._stageWatched) return;
          im._stageWatched = true;
          if (!im.complete) im.addEventListener('load', function () { layoutStages(); });
          else layoutStages();
        });
      });
    };
    var stageFrame = 0;
    var onStageScroll = function () {
      if (stageFrame) return;
      stageFrame = requestAnimationFrame(function () { stageFrame = 0; paintStages(); });
    };
    if (stageSections.length) {
      layoutStages();
      stageWatch();
      window.addEventListener('scroll', onStageScroll, { passive: true });
      window.addEventListener('resize', function () { layoutStages(); stageWatch(); });
      window.addEventListener('load', function () { layoutStages(); stageWatch(); });
      /* the words are set in a web font that can arrive after the first measurement, and the heading
         and the paragraph above the cards then take more room: measure again once the font is ready */
      if (document.fonts && document.fonts.ready && document.fonts.ready.then) {
        document.fonts.ready.then(function () { layoutStages(); stageWatch(); });
      }
    }

    /* one tap between two states */
    Array.prototype.forEach.call(document.querySelectorAll('[data-toggle]'), function (box) {
      var btns = Array.prototype.slice.call(box.querySelectorAll('.toggle__btn'));
      var panes = Array.prototype.slice.call(box.querySelectorAll('.toggle__pane'));
      var pick = function (side) {
        btns.forEach(function (b) {
          var on = b.getAttribute('data-side') === side;
          b.classList.toggle('is-on', on);
          b.setAttribute('aria-pressed', on ? 'true' : 'false');
        });
        panes.forEach(function (p) {
          var on = p.getAttribute('data-pane') === side;
          p.hidden = !on;
          p.classList.remove('is-in');
          if (on) { void p.offsetWidth; p.classList.add('is-in'); }
        });
      };
      btns.forEach(function (b) {
        b.addEventListener('click', function () { pick(b.getAttribute('data-side')); });
      });
    });

    /* action stepper: choose one, do it, then a plain thank you */
    Array.prototype.forEach.call(document.querySelectorAll('[data-stepper]'), function (st) {
      var picks = Array.prototype.slice.call(st.querySelectorAll('[data-pick]'));
      var acts = Array.prototype.slice.call(st.querySelectorAll('.stepper__act'));
      var pickBox = st.querySelector('.stepper__pick');
      var doneBox = st.querySelector('.stepper__done');
      var dots = Array.prototype.slice.call(st.querySelectorAll('.stepper__dots li'));
      var at = 0;
      var step = function (n, focus) {
        var choosing = n === 0;
        var finishing = n === 2;
        pickBox.hidden = !choosing;
        acts.forEach(function (a, i) { a.hidden = !(n === 1 && i === at); });
        doneBox.hidden = !finishing;
        dots.forEach(function (d, i) {
          d.classList.toggle('is-on', i === n);
          d.classList.toggle('is-past', i < n);
        });
        if (!focus) return;
        var target = finishing ? doneBox.querySelector('.stepper__done-title')
          : (choosing ? picks[at] : acts[at].querySelector('.stepper__go'));
        if (target && target.focus) {
          if (/^(H|P)$/.test(target.tagName.charAt(0)) && target.tagName !== 'BUTTON') {
            target.setAttribute('tabindex', '-1');
          }
          target.focus();
        }
      };
      picks.forEach(function (p, i) {
        p.addEventListener('click', function () { at = i; step(1, true); });
      });
      Array.prototype.forEach.call(st.querySelectorAll('[data-done]'), function (b) {
        b.addEventListener('click', function () { step(2, true); });
      });
      var again = st.querySelector('[data-again]');
      if (again) again.addEventListener('click', function () { step(0, true); });
      step(0, false);
    });


    /* the phone menu: the bar keeps one row, and the five words open under it on a tap */
    var barBtn = document.querySelector('.bar-menu__btn');
    var barEl = document.querySelector('.site-bar');
    if (barBtn && barEl) {
      var setMenu = function (on) {
        barEl.classList.toggle('is-menu', on);
        barBtn.setAttribute('aria-expanded', on ? 'true' : 'false');
      };
      barBtn.addEventListener('click', function () { setMenu(!barEl.classList.contains('is-menu')); });
      document.addEventListener('click', function (ev) {
        var picked = ev.target.closest && ev.target.closest('.site-bar__nav a[href]');
        if (barEl.classList.contains('is-menu') && (!barEl.contains(ev.target) || (picked && barEl.contains(picked)))) setMenu(false);
      });
      document.addEventListener('keydown', function (ev) { if (ev.key === 'Escape') setMenu(false); });
    }

    /* a bar that sticks gets a soft edge once it leaves its place, so it reads as a layer over the page */
    var stuckBar = document.querySelector('.site-bar[data-stick="on"]');
    if (stuckBar) {
      var markStuck = function () {
        stuckBar.classList.toggle('is-stuck', stuckBar.getBoundingClientRect().top < 1);
      };
      window.addEventListener('scroll', markStuck, { passive: true });
      window.addEventListener('resize', markStuck);
      markStuck();
    }

    /* back to the top: it only appears once the page has been scrolled, so it is never in the way
       of the first screen, and it returns without a jump for anyone who asked for less motion */
    var toTop = document.querySelector('[data-to-top]');
    if (toTop) {
      var calmScroll = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
      var showTop = function () {
        var y = window.pageYOffset || document.documentElement.scrollTop || 0;
        toTop.hidden = y < 420;
      };
      window.addEventListener('scroll', showTop, { passive: true });
      toTop.addEventListener('click', function () {
        try { window.scrollTo({ top: 0, behavior: calmScroll ? 'auto' : 'smooth' }); }
        catch (e) { window.scrollTo(0, 0); }
      });
      showTop();
    }

    /* Every row starts at the left edge. A last row with two cards or one used to be shifted
       towards the middle; it is not any more. The cards read down one left margin at every width,
       and the height of the tallest card in a section still sets the height of all of them. */
    var gridLists = document.querySelectorAll('.stake__cards, .stages__grid, .cards__grid, .voices__list');
    function evenCards(list) {
      Array.prototype.forEach.call(list.children, function (el) { el.style.transform = ''; });
    }
    function evenAllCards() {
      Array.prototype.forEach.call(gridLists, evenCards);
    }
    if (gridLists.length) {
      evenAllCards();
      if (document.readyState !== 'complete') window.addEventListener('load', evenAllCards);
      var evenTimer = null;
      window.addEventListener('resize', function () {
        clearTimeout(evenTimer);
        evenTimer = setTimeout(evenAllCards, 120);
      });
      Array.prototype.forEach.call(document.querySelectorAll('.stake__cards img, .stages__grid img, .cards__grid img, .voices__list img'), function (img) {
        if (!img.complete) img.addEventListener('load', evenAllCards);
      });
    }

    /* the DP maker: draw the campaign photo into a 1080 square, let the visitor add a name or their
       own photo, and download the result. Everything happens in this page; nothing is uploaded. */
    Array.prototype.forEach.call(document.querySelectorAll('[data-dp]'), function (root) {
      /* a copied snippet carries its own copy of this script, so a page that already ran it must not
         wire the same block twice */
      if (root.getAttribute('data-dp-ready')) return;
      root.setAttribute('data-dp-ready', '1');
      var canvas = root.querySelector('.dp__canvas');
      if (!canvas || !canvas.getContext) return;
      var ctx = canvas.getContext('2d');
      if (!ctx) return;
      var SIZE = 1080;
      var lineText = root.getAttribute('data-dp-line') || '';
      var bandColor = root.getAttribute('data-dp-band') || '#1a1613';
      var onColor = root.getAttribute('data-dp-on') || '#ffffff';
      var lineColor = root.getAttribute('data-dp-line-color') || '#ffffff';
      var accentColor = root.getAttribute('data-dp-accent') || bandColor;
      var slug = root.getAttribute('data-dp-slug') || 'campaign';
      var input = root.querySelector('[data-dp-name]');
      var button = root.querySelector('[data-dp-download]');
      var note = root.querySelector('[data-dp-note]');
      var ready = false;
      var look = window.getComputedStyle ? window.getComputedStyle(root) : null;
      var bodyFont = (look && look.getPropertyValue('--sans') || '').trim() || 'sans-serif';
      var headFont = (look && look.getPropertyValue('--serif') || '').trim() || bodyFont;
      /* the line's own type: the size the panel set, in the page's pixels, then the weight, the
         slant and the face. Empty means the design's own: the paragraph size, upright, not bold. */
      var lineCss = parseFloat(root.getAttribute('data-dp-line-size')) || 0;
      if (!(lineCss > 0)) lineCss = parseFloat(root.getAttribute('data-dp-line-default')) || 17;
      lineCss = Math.max(10, Math.min(200, lineCss));
      var framePx = parseFloat(root.getAttribute('data-dp-frame')) || 320;
      var linePx = lineCss * (SIZE / framePx);
      var lineWeight = root.getAttribute('data-dp-line-bold') === '1' ? 700 : 400;
      var lineSlant = root.getAttribute('data-dp-line-italic') === '1' ? 'italic' : 'normal';
      var lineFont = (root.getAttribute('data-dp-line-font') || '').trim() || headFont;
      function lineFontCss(px) { return lineSlant + ' ' + lineWeight + ' ' + px + 'px ' + lineFont; }

      function say(msg, bad) {
        if (!note) return;
        note.textContent = msg || '';
        if (bad) note.className = 'dp__note is-bad'; else note.className = 'dp__note';
      }
      function rounded(x, y, w, h, r) {
        var rr = Math.max(0, Math.min(r, Math.min(w, h) / 2));
        ctx.beginPath();
        ctx.moveTo(x + rr, y);
        ctx.lineTo(x + w - rr, y);
        ctx.arcTo(x + w, y, x + w, y + rr, rr);
        ctx.lineTo(x + w, y + h - rr);
        ctx.arcTo(x + w, y + h, x + w - rr, y + h, rr);
        ctx.lineTo(x + rr, y + h);
        ctx.arcTo(x, y + h, x, y + h - rr, rr);
        ctx.lineTo(x, y + rr);
        ctx.arcTo(x, y, x + rr, y, rr);
        ctx.closePath();
      }
      function fitTo(text, maxWidth, startPx, minPx, weight, family) {
        var px = startPx;
        for (; px > minPx; px -= 2) {
          ctx.font = weight + ' ' + px + 'px ' + family;
          if (ctx.measureText(text).width <= maxWidth) break;
        }
        return Math.max(px, minPx);
      }
      function typedName() {
        return input && input.value ? input.value.replace(/\s+/g, ' ').trim().slice(0, 40) : '';
      }
      function paint(img) {
        var w = img.naturalWidth || img.width, h = img.naturalHeight || img.height;
        if (!w || !h) return false;
        var m = Math.min(w, h);
        ctx.drawImage(img, (w - m) / 2, (h - m) / 2, m, m, 0, 0, SIZE, SIZE);
        return true;
      }
      /* How much shade the top of the picture needs. It reads the picture itself: the brightest part
         of the area the words sit in decides it, so a bright photo gets a real band and a dark one
         keeps its picture. The floor keeps white text off a busy mid-tone, the ceiling keeps the photo
         clearly visible even when it is white. */
      /* The ring of text around the rim: the name and the campaign line read as one sentence,
         drawn along the circle the profile picture is cropped to. Its size comes from the words:
         the letters grow until the run fills the arc, and never past the point where a glyph would
         touch the crop. */
      function ringWords(name) {
        var a = String(name || '').replace(/\s+/g, ' ').trim();
        var b = String(lineText || '').replace(/\s+/g, ' ').trim();
        return (a + ' ' + b).replace(/\s+/g, ' ').trim().toUpperCase();
      }
      var RING_LIMIT = SIZE * 0.462;   /* glyph tops stop here, inside the 540 circle */
      /* How much of the rim the run may use. It stops short of the bottom, because the campaign
         title sits there: a long name runs round the top and both sides and opens out over the
         title instead of closing on it. A run that does not fill the arc is simply centred on top
         at the size the panel set, so a short name looks exactly as it did. */
      var RING_SWEEP = Math.PI * 1.24;
      var RING_GAP = 0.055;            /* space between letters, as a share of the font size */
      function ringMetrics(words) {
        var chars = words.split('');
        function widthAt(px) {
          ctx.font = lineFontCss(px);
          var sum = 0;
          for (var i = 0; i < chars.length; i++) sum += ctx.measureText(chars[i]).width;
          return sum + px * RING_GAP * (chars.length - 1);
        }
        function ascentAt(px) {
          ctx.font = lineFontCss(px);
          var mm = ctx.measureText('H');
          return mm.actualBoundingBoxAscent || px * 0.72;
        }
        function place(px) {
          var asc = ascentAt(px);
          var rBase = RING_LIMIT - asc;
          return { px: px, asc: asc, rBase: rBase, rMid: rBase + asc * 0.55, width: widthAt(px) };
        }
        var m = place(linePx);
        /* the size the panel sets is the size that is drawn. It only comes down when the words
           would run past the crop, so a long line still cannot touch the edge of the picture. */
        if (m.width > RING_SWEEP * m.rMid) {
          m = place(Math.max(SIZE * 0.016, linePx * (RING_SWEEP * m.rMid) / m.width));
        }
        m.chars = chars;
        return m;
      }
      /* The shade, taken from the Save Kaziranga DP and deepened for these pictures: a soft black
         fall from the top edge, and one down each outer edge. Nothing behind the letters but these,
         no arc and no shape around the ring, so nothing is drawn that is not a fade. */
      var SHADE_TOP = 0.85, SHADE_TOP_END = 520;
      var SHADE_SIDE = 0.55, SHADE_SIDE_END = 302;
      function dpShade() {
        var top = ctx.createLinearGradient(0, 0, 0, SHADE_TOP_END);
        top.addColorStop(0, 'rgba(0,0,0,' + SHADE_TOP + ')');
        top.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = top;
        ctx.fillRect(0, 0, SIZE, SHADE_TOP_END);
        var left = ctx.createLinearGradient(0, 0, SHADE_SIDE_END, 0);
        left.addColorStop(0, 'rgba(0,0,0,' + SHADE_SIDE + ')');
        left.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = left;
        ctx.fillRect(0, 0, SHADE_SIDE_END, SIZE);
        var right = ctx.createLinearGradient(SIZE, 0, SIZE - SHADE_SIDE_END, 0);
        right.addColorStop(0, 'rgba(0,0,0,' + SHADE_SIDE + ')');
        right.addColorStop(1, 'rgba(0,0,0,0)');
        ctx.fillStyle = right;
        ctx.fillRect(SIZE - SHADE_SIDE_END, 0, SHADE_SIDE_END, SIZE);
        root.setAttribute('data-dp-shade', SHADE_TOP + '|' + SHADE_TOP_END + '|' + SHADE_SIDE + '|' + SHADE_SIDE_END);
      }
      function drawArc(name) {
        var words = ringWords(name);
        if (!words) return;
        var m = ringMetrics(words);
        root.setAttribute('data-dp-ring', Math.round(m.px) + '|' + Math.round(m.rBase) + '|' + Math.round(RING_SWEEP * 180 / Math.PI));
        var cx = SIZE / 2, cy = SIZE / 2;
        ctx.save();
        ctx.textAlign = 'center';
        ctx.textBaseline = 'alphabetic';
        ctx.fillStyle = '#f3f5f9';
        ctx.font = lineFontCss(m.px);
        /* the letters carry their own shadow, which is what keeps them legible on the fade */
        ctx.shadowColor = 'rgba(0,0,0,0.9)';
        ctx.shadowBlur = 15;
        ctx.shadowOffsetY = 2;
        /* the run sits centred on the top of the arc, whatever its size */
        var cursor = -Math.PI / 2 - (m.width / m.rMid) / 2;
        for (var i = 0; i < m.chars.length; i++) {
          var cw = ctx.measureText(m.chars[i]).width;
          var adv = (cw + m.px * RING_GAP) / m.rMid;
          var mid = cursor + adv / 2;
          ctx.save();
          ctx.translate(cx + Math.cos(mid) * m.rBase, cy + Math.sin(mid) * m.rBase);
          ctx.rotate(mid + Math.PI / 2);
          ctx.fillText(m.chars[i], 0, 0);
          ctx.restore();
          cursor += adv;
        }
        ctx.restore();
      }
      /* what a screen reader hears: the same sentence the picture carries, with the name in it */
      function describe() {
        var said = (typedName() + ' ' + String(lineText || '')).replace(/\s+/g, ' ').trim();
        canvas.setAttribute('aria-label', said
          ? 'A square picture made from the campaign photo, with the words "' + said + '" around its edge.'
          : 'A square picture made from the campaign photo.');
      }
      function draw() {
        var img = base;
        if (!img || !(img.complete || img.naturalWidth)) return;
        ctx.clearRect(0, 0, SIZE, SIZE);
        if (!paint(img)) return;
        dpShade();
        ready = true;
        describe();
        /* no text means no ring at all: the picture and the shade are the whole DP */
        drawArc(typedName());
      }
      function download() {
        if (!ready) { say('The campaign photo has not loaded yet. Wait a moment and try again.', true); return; }
        var name = typedName();
        /* The DP with a name on it needs a name. An empty box, or one holding only spaces, stops
           here: nothing is drawn or saved, the block's own note line says what is missing, and the
           cursor goes back into the box. Typing anything clears the line again. The default DP has
           no name box at all, so it is never asked and keeps saving with no name on it. */
        if (input && !name) {
          say('Put your name in the box first, then press the button again.', true);
          input.setAttribute('aria-invalid', 'true');
          try { input.focus(); } catch (focusErr) { }
          return;
        }
        /* the second, default DP gets a word of its own in the file name, so pressing both never
           leaves one download in place of the other */
        var isDefault = !!(root.closest && root.closest('.dp--default'));
        var fileName = (name ? name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '') + '-' : '') + slug + (isDefault ? '-default' : '') + '-dp.jpg';
        function save(url, revoke) {
          /* a save started inside the editor's preview frame is swallowed there, so the frame hands
             the picture to the window that holds it, and the visitor's own page saves as before */
          var framed = false;
          try { framed = !!window.parent && window.parent !== window; } catch (err) { framed = false; }
          if (framed) {
            var posted = '';
            try { posted = canvas.toDataURL('image/jpeg', 0.92); } catch (err2) { posted = ''; }
            if (posted) {
              try { window.parent.postMessage({ ce: 'save-dp', name: fileName, data: posted }, '*'); } catch (err3) { }
              if (revoke && String(url).indexOf('blob:') === 0) setTimeout(function () { URL.revokeObjectURL(url); }, 2000);
              say('Saved ' + fileName + ' to your downloads.');
              return;
            }
          }
          var a = document.createElement('a');
          a.href = url;
          a.download = fileName;
          a.rel = 'noopener';
          document.body.appendChild(a);
          a.click();
          document.body.removeChild(a);
          if (revoke) setTimeout(function () { URL.revokeObjectURL(url); }, 5000);
          say('Saved ' + fileName + ' to your downloads.');
        }
        if (canvas.toBlob) {
          try {
            canvas.toBlob(function (blob) {
              if (!blob) { say('The picture could not be saved. Reload the page and try again.', true); return; }
              save(URL.createObjectURL(blob), true);
            }, 'image/jpeg', 0.92);
          } catch (err) { say('The picture could not be saved. Reload the page and try again.', true); }
          return;
        }
        try { save(canvas.toDataURL('image/jpeg', 0.92), false); }
        catch (err2) { say('The picture could not be saved. Reload the page and try again.', true); }
      }
      var base = new Image();
      base.onload = function () { say(''); draw(); };
      base.onerror = function () { say('The campaign photo could not be loaded, so the DP cannot be built here.', true); };
      var source = root.getAttribute('data-dp-photo') || '';
      if (source) base.src = source;
      if (input) input.addEventListener('input', function () { say(''); input.removeAttribute('aria-invalid'); draw(); });
      if (button) button.addEventListener('click', download);
      if (document.fonts && document.fonts.ready && document.fonts.ready.then) {
        document.fonts.ready.then(function () { if (ready) draw(); });
      }
    });
  })();
