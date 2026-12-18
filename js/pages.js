(function () {
    'use strict';

    window.TW = window.TW || {};
    window.TW.components = window.TW.components || {};

    var components = window.TW.components;
    var ref = Vue.ref;
    var computed = Vue.computed;
    var watch = Vue.watch;
    var nextTick = Vue.nextTick;
    var onMounted = Vue.onMounted;
    var onBeforeUnmount = Vue.onBeforeUnmount;
    var useRoute = VueRouter.useRoute;
    var useRouter = VueRouter.useRouter;

    function pad2(number) {
        return String(number).padStart(2, '0');
    }

    /* =====================================================================
     * Главная
     * =================================================================== */
    components['home-page'] = {
        setup: function () {
            var route = useRoute();
            var router = useRouter();

            var slides = window.TW.SLIDES;
            var lineup = window.TW.LINEUP;
            var quickLinks = window.TW.QUICK_LINKS;
            var autoplayMs = 7000;

            var active = ref(0);
            var hover = ref(false);
            var focusWithin = ref(false);
            var dragging = ref(false);
            var pageVisible = ref(true);
            var reducedMotion = ref(false);
            var progressKey = ref(0);
            var sliderEl = ref(null);
            var heroVideo = ref(null);

            var timer = null;
            var pointerStart = null;

            var paused = computed(function () {
                return hover.value || focusWithin.value || dragging.value || !pageVisible.value || reducedMotion.value;
            });

            function stopTimer() {
                if (timer) {
                    window.clearInterval(timer);
                    timer = null;
                }
            }

            function startTimer() {
                stopTimer();
                if (paused.value || slides.length < 2) {
                    return;
                }
                timer = window.setInterval(function () {
                    active.value = (active.value + 1) % slides.length;
                    progressKey.value += 1;
                }, autoplayMs);
            }

            function go(index) {
                active.value = (index + slides.length) % slides.length;
                progressKey.value += 1;
                startTimer();
            }

            function next() {
                go(active.value + 1);
            }

            function prev() {
                go(active.value - 1);
            }

            function onPointerDown(event) {
                if (event.button !== undefined && event.button !== 0) {
                    return;
                }
                pointerStart = { x: event.clientX, y: event.clientY, time: Date.now() };
                dragging.value = true;
            }

            function onPointerUp(event) {
                if (!pointerStart) {
                    dragging.value = false;
                    return;
                }
                var dx = event.clientX - pointerStart.x;
                var dy = event.clientY - pointerStart.y;
                var elapsed = Date.now() - pointerStart.time;
                pointerStart = null;
                dragging.value = false;

                if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.4 && elapsed < 900) {
                    if (dx < 0) {
                        next();
                    } else {
                        prev();
                    }
                }
            }

            function onPointerCancel() {
                pointerStart = null;
                dragging.value = false;
            }

            function onFocusIn(event) {
                /* Пауза только при клавиатурной навигации: клик мышью не должен
                   останавливать автопрокрутку после ухода курсора со слайдера. */
                var target = event.target;
                try {
                    focusWithin.value = Boolean(target && target.matches && target.matches(':focus-visible'));
                } catch (error) {
                    focusWithin.value = true;
                }
            }

            function onFocusOut(event) {
                if (!sliderEl.value || !event.relatedTarget || !sliderEl.value.contains(event.relatedTarget)) {
                    focusWithin.value = false;
                }
            }

            function onVisibilityChange() {
                pageVisible.value = !document.hidden;
            }

            watch(paused, function (isPaused) {
                if (isPaused) {
                    stopTimer();
                } else {
                    progressKey.value += 1;
                    startTimer();
                }
            });

            onMounted(function () {
                var media = window.matchMedia ? window.matchMedia('(prefers-reduced-motion: reduce)') : null;
                reducedMotion.value = Boolean(media && media.matches);

                if (media && typeof media.addEventListener === 'function') {
                    media.addEventListener('change', function (event) {
                        reducedMotion.value = event.matches;
                    });
                }

                if (heroVideo.value && reducedMotion.value) {
                    heroVideo.value.pause();
                }

                document.addEventListener('visibilitychange', onVisibilityChange);
                startTimer();
            });

            onBeforeUnmount(function () {
                stopTimer();
                document.removeEventListener('visibilitychange', onVisibilityChange);
            });

            function openContact(event) {
                window.TW.openContactFlow(event, router, route);
            }

            return {
                slides: slides,
                lineup: lineup,
                quickLinks: quickLinks,
                social: window.TW.SOCIAL,
                active: active,
                paused: paused,
                hover: hover,
                focusWithin: focusWithin,
                reducedMotion: reducedMotion,
                progressKey: progressKey,
                autoplayMs: autoplayMs,
                sliderEl: sliderEl,
                heroVideo: heroVideo,
                go: go,
                next: next,
                prev: prev,
                onPointerDown: onPointerDown,
                onPointerUp: onPointerUp,
                onPointerCancel: onPointerCancel,
                onFocusIn: onFocusIn,
                onFocusOut: onFocusOut,
                openContact: openContact,
                pad2: pad2
            };
        },
        template:
            '<div class="page page--home">' +
                /* ------------------------------ HERO ------------------------------ */
                '<section class="hero" aria-labelledby="hero-title">' +
                    '<div class="hero__media" aria-hidden="true">' +
                        '<video ref="heroVideo" class="hero__video" autoplay muted loop playsinline preload="metadata" poster="assets/media/poster.jpg" tabindex="-1">' +
                            '<source src="assets/media/video.mp4" type="video/mp4">' +
                        '</video>' +
                    '</div>' +
                    '<div class="hero__veil" aria-hidden="true"></div>' +
                    '<div class="hero__scan" aria-hidden="true"></div>' +
                    '<div class="container hero__inner">' +
                        '<div class="hero__content">' +
                            '<p class="hero__kicker"><span class="pulse-dot" aria-hidden="true"></span><span>WIKI-САЙТ СЕРВЕРА SPACE STATION 14</span></p>' +
                            '<h1 class="hero__title" id="hero-title">' +
                                '<span class="hero__title-line hero__title-line--outline">TOTAL</span>' +
                                '<span class="hero__title-line hero__title-line--solid">WAR<i>.</i></span>' +
                            '</h1>' +
                            '<p class="hero__tags"><span>ДАЛЁКИЙ СЕКТОР</span><span>ХРОНИКИ КОНФЛИКТА</span><span>ВЫБОР СТОРОНЫ</span></p>' +
                            '<p class="hero__lead"><strong>Total War</strong> — это конкретный период времени в&nbsp;отдалённой части планетарной системы, где сталкиваются несколько враждующих фракций и&nbsp;одна условно нейтральная, которая может выбрать свою сторону.</p>' +
                            '<div class="hero__actions">' +
                                '<button type="button" class="btn btn--primary btn--lg" @click="openContact"><span>Связь с&nbsp;нами</span><ui-icon name="send" :size="18"/></button>' +
                                '<router-link to="/roles" class="btn btn--ghost btn--lg"><span>Роли и&nbsp;отделы</span><ui-icon name="arrow-right" :size="18"/></router-link>' +
                            '</div>' +
                        '</div>' +
                        '<aside class="hero__brief" aria-label="Краткая сводка о конфликте">' +
                            '<div class="brief-card">' +
                                '<div class="brief-card__head"><span>ОПЕРАТИВНАЯ СВОДКА</span><span class="live"><i></i>LIVE</span></div>' +
                                '<div class="brief-card__map" aria-hidden="true">' +
                                    '<svg viewBox="0 0 320 190" role="presentation">' +
                                        '<defs><radialGradient id="brief-glow" cx="50%" cy="50%" r="50%"><stop offset="0%" stop-color="#ffb35c" stop-opacity=".32"/><stop offset="100%" stop-color="#ffb35c" stop-opacity="0"/></radialGradient></defs>' +
                                        '<circle cx="160" cy="95" r="84" fill="url(#brief-glow)"/>' +
                                        '<circle cx="160" cy="95" r="78" fill="none" stroke="rgba(255,255,255,.14)" stroke-dasharray="3 7"/>' +
                                        '<circle cx="160" cy="95" r="52" fill="none" stroke="rgba(255,255,255,.09)"/>' +
                                        '<path d="M160 22 226 132 94 132Z" fill="none" stroke="rgba(255,179,92,.68)" stroke-width="1.4"/>' +
                                        '<path d="M160 95 160 22M160 95 226 132M160 95 94 132" stroke="rgba(255,255,255,.16)" stroke-width="1"/>' +
                                        '<circle cx="160" cy="22" r="5" fill="#ffb35c"/>' +
                                        '<circle cx="226" cy="132" r="5" fill="#ff5c4d"/>' +
                                        '<circle cx="94" cy="132" r="5" fill="#57bde8"/>' +
                                        '<circle cx="160" cy="95" r="8" fill="#0b0e14" stroke="#f5efe4" stroke-width="2"/>' +
                                        '<circle cx="160" cy="95" r="3" fill="#f5efe4"/>' +
                                        '<text x="160" y="130" text-anchor="middle" fill="rgba(245,239,228,.58)" font-size="8.5" letter-spacing="1.5" font-family="JetBrains Mono, monospace">ТОЧКА ВЫБОРА</text>' +
                                        '<text x="160" y="14" text-anchor="middle" fill="rgba(245,239,228,.58)" font-size="7.5" letter-spacing="1.2" font-family="JetBrains Mono, monospace">ФРАКЦИЯ A</text>' +
                                        '<text x="254" y="150" text-anchor="middle" fill="rgba(245,239,228,.58)" font-size="7.5" letter-spacing="1.2" font-family="JetBrains Mono, monospace">ФРАКЦИЯ B</text>' +
                                        '<text x="66" y="150" text-anchor="middle" fill="rgba(245,239,228,.58)" font-size="7.5" letter-spacing="1.2" font-family="JetBrains Mono, monospace">ФРАКЦИЯ C</text>' +
                                    '</svg>' +
                                '</div>' +
                                '<dl class="brief-card__list">' +
                                    '<div><dt>Стороны</dt><dd>Несколько фракций</dd></div>' +
                                    '<div><dt>Нейтральная сила</dt><dd>Одна. Пока что.</dd></div>' +
                                    '<div><dt>Ставка</dt><dd>Будущее сектора</dd></div>' +
                                '</dl>' +
                                '<p class="brief-card__foot"><span>//</span> КАНАЛ ЗАЩИЩЁН <span>·</span> ПЕРЕДАЧА 01</p>' +
                            '</div>' +
                        '</aside>' +
                    '</div>' +
                    '<div class="container hero__bottom">' +
                        '<div class="hero__scroll"><span class="hero__scroll-line" aria-hidden="true"></span><span>ЛИСТАЙТЕ ВНИЗ</span></div>' +
                        '<div class="hero__coords"><span>SECTOR // FAR REACH</span><span>FEED 01</span><span>LOOP 00:16</span></div>' +
                    '</div>' +
                '</section>' +

                /* --------------------------- QUICK LINKS -------------------------- */
                '<section class="quick-nav section" aria-labelledby="quick-title">' +
                    '<div class="container">' +
                        '<div class="section-head section-head--row">' +
                            '<div>' +
                                '<p class="kicker"><span>01</span> НАВИГАЦИЯ ПО&nbsp;АРХИВУ</p>' +
                                '<h2 class="section-title" id="quick-title">Куда дальше?</h2>' +
                            '</div>' +
                            '<p class="section-head__side">{{ $typo(\'Пять разделов, которые открывают вики: правила, корпоративный закон, антагонисты, рабочие процедуры и роли.\') }}</p>' +
                        '</div>' +
                        '<nav class="quick-nav__grid" aria-label="Разделы вики">' +
                            '<router-link v-for="(item, index) in quickLinks" :key="item.to" :to="item.to" class="quick-tile" :style="{ \'--tile-accent\': item.accent }">' +
                                '<span class="quick-tile__top"><span class="quick-tile__num">{{ pad2(index + 1) }}</span><span class="quick-tile__icon"><ui-icon :name="item.icon" :size="22"/></span></span>' +
                                '<span class="quick-tile__title">{{ item.label }}</span>' +
                                '<span class="quick-tile__desc">{{ item.description }}</span>' +
                                '<span class="quick-tile__more"><span>Открыть раздел</span><ui-icon name="arrow-up-right" :size="16"/></span>' +
                            '</router-link>' +
                        '</nav>' +
                    '</div>' +
                '</section>' +

                /* ------------------------------ SLIDER ---------------------------- */
                '<section class="slider-section section" aria-labelledby="slider-title">' +
                    '<div class="container">' +
                        '<div class="section-head section-head--row">' +
                            '<div>' +
                                '<p class="kicker"><span>02</span> ОПЕРАТИВНАЯ СВОДКА</p>' +
                                '<h2 class="section-title" id="slider-title">Сектор говорит</h2>' +
                            '</div>' +
                            '<p class="section-head__side">{{ $typo(\'Четыре досье о том, чем живёт Total War: лор, стороны, тактика и роли. Листайте стрелками, свайпом или клавишами ← →.\') }}</p>' +
                        '</div>' +
                        '<div ref="sliderEl" class="slider" role="region" aria-roledescription="карусель" aria-label="Сводки из сектора" tabindex="0" @keydown.left.prevent="prev" @keydown.right.prevent="next" @mouseenter="hover = true" @mouseleave="hover = false" @focusin="onFocusIn" @focusout="onFocusOut" @pointerdown="onPointerDown" @pointerup="onPointerUp" @pointercancel="onPointerCancel" @pointerleave="onPointerCancel">' +
                            '<div class="slider__viewport">' +
                                '<article v-for="(slide, index) in slides" :key="slide.id" class="slide" :class="[\'slide--\' + slide.kind, \'slide--\' + slide.id, { \'is-active\': index === active }]" role="group" aria-roledescription="слайд" :aria-label="(index + 1) + \' из \' + slides.length" :aria-hidden="index === active ? \'false\' : \'true\'" :inert="index !== active">' +
                                    '<div class="slide__art" aria-hidden="true">' +
                                        '<template v-if="slide.kind === \'choice\'">' +
                                            '<div class="art-choice">' +
                                                '<span class="art-choice__beam art-choice__beam--a"></span>' +
                                                '<span class="art-choice__beam art-choice__beam--b"></span>' +
                                                '<span class="art-choice__ring"></span>' +
                                                '<span class="art-choice__ring art-choice__ring--inner"></span>' +
                                                '<img class="art-choice__logo" src="assets/media/logo.jpg" alt="" width="320" height="320" draggable="false">' +
                                                '<span class="art-choice__tag art-choice__tag--a">СТОРОНА A</span>' +
                                                '<span class="art-choice__tag art-choice__tag--b">СТОРОНА B</span>' +
                                                '<span class="art-choice__tag art-choice__tag--c">СТОРОНА C</span>' +
                                                '<span class="art-choice__question">?</span>' +
                                            '</div>' +
                                        '</template>' +
                                        '<template v-else-if="slide.kind === \'lineup\'">' +
                                            '<div class="art-lineup">' +
                                                '<div v-for="unit in lineup" :key="unit.file" class="art-lineup__unit">' +
                                                    '<img :src="\'assets/jobs/\' + unit.file" alt="" width="32" height="32" draggable="false">' +
                                                    '<span>{{ unit.name }}</span>' +
                                                '</div>' +
                                            '</div>' +
                                        '</template>' +
                                        '<template v-else>' +
                                            '<img class="slide__img" :src="slide.image" alt="" draggable="false">' +
                                        '</template>' +
                                    '</div>' +
                                    '<div class="slide__shade" aria-hidden="true"></div>' +
                                    '<div class="slide__content">' +
                                        '<p class="slide__tag"><span>{{ slide.tag }}</span> ДОСЬЕ {{ slide.index }} / {{ pad2(slides.length) }}</p>' +
                                        '<h3 class="slide__title">{{ slide.title }}</h3>' +
                                        '<p class="slide__text">{{ slide.text }}</p>' +
                                        '<router-link v-if="slide.cta" :to="slide.cta.to" class="text-link slide__link"><span>{{ slide.cta.label }}</span><ui-icon name="arrow-right" :size="17"/></router-link>' +
                                    '</div>' +
                                '</article>' +
                            '</div>' +
                            '<div class="slider__bar">' +
                                '<div class="slider__dots" role="group" aria-label="Выбор слайда">' +
                                    '<button v-for="(slide, index) in slides" :key="slide.id" type="button" class="slider__dot" :class="{ \'is-active\': index === active }" :aria-label="$typo(\'Слайд\') + \' \' + (index + 1) + \': \' + slide.title" :aria-current="index === active ? \'true\' : \'false\'" @click="go(index)"><span></span></button>' +
                                '</div>' +
                                '<div class="slider__meta">' +
                                    '<div class="slider__counter" aria-live="polite"><strong>{{ pad2(active + 1) }}</strong><span>/ {{ pad2(slides.length) }}</span></div>' +
                                    '<div class="slider__arrows">' +
                                        '<button type="button" class="icon-btn" :aria-label="$typo(\'Предыдущий слайд\')" @click="prev"><ui-icon name="arrow-left" :size="20"/></button>' +
                                        '<button type="button" class="icon-btn" :aria-label="$typo(\'Следующий слайд\')" @click="next"><ui-icon name="arrow-right" :size="20"/></button>' +
                                    '</div>' +
                                '</div>' +
                            '</div>' +
                            '<div class="slider__progress" aria-hidden="true"><span :key="progressKey" :class="{ \'is-paused\': paused }" :style="{ animationDuration: autoplayMs + \'ms\' }"></span></div>' +
                        '</div>' +
                    '</div>' +
                '</section>' +

                /* ------------------------------ TICKER ---------------------------- */
                '<div class="ticker" aria-hidden="true">' +
                    '<div class="ticker__track">' +
                        '<div v-for="n in 2" :key="n" class="ticker__group">' +
                            '<span>TOTAL WAR</span><i>◆</i><span>SPACE STATION 14</span><i>◆</i><span>ЛОР</span><i>◆</i><span>ТАКТИКА</span><i>◆</i><span>ВЫБОР СТОРОНЫ</span><i>◆</i><span>ОДИН СЕКТОР</span><i>◆</i>' +
                        '</div>' +
                    '</div>' +
                '</div>' +

                /* ------------------------------- LORE ----------------------------- */
                '<section class="lore section" id="about" aria-labelledby="lore-title">' +
                    '<div class="container lore__grid">' +
                        '<div class="lore__intro">' +
                            '<p class="kicker"><span>03</span> МАНИФЕСТ</p>' +
                            '<h2 class="display-xl" id="lore-title">Не&nbsp;просто раунд.<br><span class="text-accent">Хроника войны.</span></h2>' +
                            '<blockquote class="lore__quote">' +
                                '<span class="lore__quote-mark" aria-hidden="true">«</span>' +
                                '<p>{{ $typo(\'Total War — это конкретный период времени в отдалённой части планетарной системы, где сталкиваются несколько враждующих фракций и одна условно нейтральная, которая может выбрать свою сторону.\') }}»</p>' +
                            '</blockquote>' +
                            '<router-link to="/roles" class="text-link"><span>Посмотреть роли сторон</span><ui-icon name="arrow-right" :size="17"/></router-link>' +
                        '</div>' +
                        '<div class="lore__body">' +
                            '<p class="lore__lead">{{ $typo(\'Философия Total War — обновить представление о Space Station 14, минимально меняя базовые механики. Новые возможности рождаются не из переписанных правил, а из взаимодействия нескольких сторон.\') }}</p>' +
                            '<p>{{ $typo(\'Лор здесь — не декорация, а часть игры. Тактическая составляющая добавляет свежести: у каждого решения есть цена, а у каждой стороны — собственный интерес.\') }}</p>' +
                            '<div class="pillars">' +
                                '<article class="pillar">' +
                                    '<span class="pillar__num">01</span>' +
                                    '<h3 class="pillar__title">Лор</h3>' +
                                    '<p>{{ $typo(\'Сектор живёт по своим законам: у фракций есть история, интересы и счёт друг к другу. Вики собирает эти сведения в одном месте.\') }}</p>' +
                                '</article>' +
                                '<article class="pillar">' +
                                    '<span class="pillar__num">02</span>' +
                                    '<h3 class="pillar__title">Тактика</h3>' +
                                    '<p>{{ $typo(\'Побеждает не тот, кто больше стреляет, а тот, кто лучше читает обстановку, держит связь и умеет договариваться.\') }}</p>' +
                                '</article>' +
                                '<article class="pillar">' +
                                    '<span class="pillar__num">03</span>' +
                                    '<h3 class="pillar__title">Минимум изменений</h3>' +
                                    '<p>{{ $typo(\'Знакомые механики Space Station 14 остаются на месте. Total War надстраивает над ними новый контекст и новые связи.\') }}</p>' +
                                '</article>' +
                            '</div>' +
                        '</div>' +
                    '</div>' +
                '</section>' +

                /* ----------------------------- CONTACT ---------------------------- */
                '<section class="contact-section section" id="contact" aria-labelledby="contact-title">' +
                    '<div class="container">' +
                        '<div class="contact-section__grid">' +
                            '<div class="contact-section__info">' +
                                '<p class="kicker"><span>04</span> ОБРАТНАЯ СВЯЗЬ</p>' +
                                '<h2 class="display-xl" id="contact-title">Выйти на&nbsp;связь</h2>' +
                                '<p class="contact-section__lead">{{ $typo(\'Вопрос по серверу, ошибка на вики, идея для лора или жалоба? Напишите штабу — сигнал уйдёт напрямую команде проекта.\') }}</p>' +
                                '<div class="contact-channels">' +
                                    '<a :href="social.discord" class="channel-card" target="_blank" rel="noopener noreferrer">' +
                                        '<span class="channel-card__icon"><ui-icon name="discord" :size="24"/></span>' +
                                        '<span class="channel-card__text"><small>Discord</small><strong>Оперативный штаб сообщества</strong></span>' +
                                        '<ui-icon name="arrow-up-right" :size="18"/>' +
                                    '</a>' +
                                    '<a :href="social.github" class="channel-card" target="_blank" rel="noopener noreferrer">' +
                                        '<span class="channel-card__icon"><ui-icon name="github" :size="24"/></span>' +
                                        '<span class="channel-card__text"><small>GitHub</small><strong>Исходный код проекта</strong></span>' +
                                        '<ui-icon name="arrow-up-right" :size="18"/>' +
                                    '</a>' +
                                '</div>' +
                                '<ul class="contact-facts">' +
                                    '<li><span class="contact-facts__mark" aria-hidden="true"></span>{{ $typo(\'Черновик формы сохраняется в браузере автоматически.\') }}</li>' +
                                    '<li><span class="contact-facts__mark" aria-hidden="true"></span>{{ $typo(\'Окно «Связь с нами» открывается из любой точки сайта.\') }}</li>' +
                                    '<li><span class="contact-facts__mark" aria-hidden="true"></span>{{ $typo(\'Нажимая «Отправить сигнал», вы соглашаетесь на обработку данных.\') }}</li>' +
                                '</ul>' +
                            '</div>' +
                            '<div class="contact-section__form">' +
                                '<div class="form-panel">' +
                                    '<div class="form-panel__head">' +
                                        '<span class="form-panel__title">ФОРМА СВЯЗИ</span>' +
                                        '<span class="live"><i></i>КАНАЛ ОТКРЫТ</span>' +
                                    '</div>' +
                                    '<contact-form variant="section" />' +
                                '</div>' +
                            '</div>' +
                        '</div>' +
                    '</div>' +
                '</section>' +
            '</div>'
    };

    /* =====================================================================
     * Страница документа (Правила, Закон, Антагонисты, СОП)
     * =================================================================== */
    components['document-page'] = {
        setup: function () {
            var route = useRoute();

            var doc = computed(function () {
                return window.TW.getDocument(route.params.doc) || window.TW.DOCUMENTS[0];
            });
            var docIndex = computed(function () {
                for (var i = 0; i < window.TW.DOCUMENTS.length; i += 1) {
                    if (window.TW.DOCUMENTS[i].id === doc.value.id) {
                        return i;
                    }
                }
                return 0;
            });
            var prevDoc = computed(function () {
                var list = window.TW.DOCUMENTS;
                return list[(docIndex.value - 1 + list.length) % list.length];
            });
            var nextDoc = computed(function () {
                var list = window.TW.DOCUMENTS;
                return list[(docIndex.value + 1) % list.length];
            });
            var accentStyle = computed(function () {
                return { '--accent': doc.value.accent, '--accent-rgb': doc.value.accentRgb };
            });

            return {
                documents: window.TW.DOCUMENTS,
                doc: doc,
                docIndex: docIndex,
                prevDoc: prevDoc,
                nextDoc: nextDoc,
                accentStyle: accentStyle,
                catImage: 'assets/media/cat.png'
            };
        },
        template:
            '<div class="page page--doc">' +
                '<section class="page-hero page-hero--doc" :style="accentStyle">' +
                    '<div class="page-hero__bg" aria-hidden="true">' +
                        '<span class="page-hero__code">{{ doc.code }}</span>' +
                        '<span class="page-hero__lines"></span>' +
                    '</div>' +
                    '<div class="container page-hero__inner">' +
                        '<nav class="breadcrumbs" aria-label="Хлебные крошки">' +
                            '<router-link to="/">Главная</router-link><span aria-hidden="true">/</span>' +
                            '<router-link to="/rules/server">Документы</router-link><span aria-hidden="true">/</span>' +
                            '<span aria-current="page">{{ doc.short }}</span>' +
                        '</nav>' +
                        '<p class="kicker"><span>{{ doc.code }}</span> ДОКУМЕНТЫ СЕРВЕРА</p>' +
                        '<h1 class="page-hero__title">{{ doc.title }}</h1>' +
                        '<p class="page-hero__lead">{{ doc.lead }}</p>' +
                    '</div>' +
                '</section>' +
                '<section class="doc-body section">' +
                    '<div class="container">' +
                        '<nav class="doc-tabs" aria-label="Документы сервера">' +
                            '<router-link v-for="item in documents" :key="item.id" :to="item.path" class="doc-tab" :class="{ \'is-active\': item.id === doc.id }" :style="{ \'--tab-accent\': item.accent }">' +
                                '<span class="doc-tab__code">{{ item.code.replace(\'DOC-\', \'\') }}</span><span>{{ item.short }}</span>' +
                            '</router-link>' +
                        '</nav>' +
                        '<div class="empty-doc">' +
                            '<div class="empty-doc__meta">' +
                                '<span class="status-chip"><i aria-hidden="true"></i>СТАТУС: ПУБЛИКАЦИЯ ОЖИДАЕТСЯ</span>' +
                                '<span class="empty-doc__code">{{ doc.code }} // 00 СТРАНИЦ</span>' +
                            '</div>' +
                            '<div class="empty-doc__content">' +
                                '<p class="empty-doc__label">// ЧЕРНОВИК ДОКУМЕНТА</p>' +
                                '<h2 class="empty-doc__title">{{ $typo(\'Пока что правил нет, но вы отыгрывайте.\') }}</h2>' +
                                '<figure class="cat-frame">' +
                                    '<div class="cat-frame__bar"><span>ФОТО ПРИЛАГАЕТСЯ</span><span>cat.png</span></div>' +
                                    '<div class="cat-frame__img">' +
                                        '<img :src="catImage" alt="Рыже-белый котёнок пьёт воду из стакана через синюю трубочку" width="740" height="555">' +
                                        '<span class="cat-frame__corner cat-frame__corner--tl" aria-hidden="true"></span>' +
                                        '<span class="cat-frame__corner cat-frame__corner--br" aria-hidden="true"></span>' +
                                    '</div>' +
                                    '<figcaption><span>КОТ-ИНСПЕКТОР</span><span>НАБЛЮДАЕТ ЗА&nbsp;ОТЫГРЫШЕМ</span></figcaption>' +
                                '</figure>' +
                                '<p class="empty-doc__note">{{ $typo(\'Документ появится позже. А пока — отыгрывайте: это единственное, что мы просим твёрдо.\') }}</p>' +
                            '</div>' +
                        '</div>' +
                        '<nav class="doc-pager" aria-label="Другие документы">' +
                            '<router-link :to="prevDoc.path" class="doc-pager__link">' +
                                '<ui-icon name="arrow-left" :size="20"/>' +
                                '<span><small>Предыдущий документ</small><strong>{{ prevDoc.short }}</strong></span>' +
                            '</router-link>' +
                            '<router-link :to="nextDoc.path" class="doc-pager__link doc-pager__link--next">' +
                                '<span><small>Следующий документ</small><strong>{{ nextDoc.short }}</strong></span>' +
                                '<ui-icon name="arrow-right" :size="20"/>' +
                            '</router-link>' +
                        '</nav>' +
                    '</div>' +
                '</section>' +
            '</div>'
    };

    /* =====================================================================
     * Страница ролей
     * =================================================================== */
    components['roles-page'] = {
        setup: function () {
            var route = useRoute();
            var tabsEl = ref(null);

            var departments = window.TW.DEPARTMENTS;
            var dept = computed(function () {
                return window.TW.getDepartment(route.params.department) || departments[0];
            });
            var deptIndex = computed(function () {
                for (var i = 0; i < departments.length; i += 1) {
                    if (departments[i].id === dept.value.id) {
                        return i;
                    }
                }
                return 0;
            });
            var prevDept = computed(function () {
                return departments[(deptIndex.value - 1 + departments.length) % departments.length];
            });
            var nextDept = computed(function () {
                return departments[(deptIndex.value + 1) % departments.length];
            });
            var accentStyle = computed(function () {
                return { '--accent': dept.value.accent, '--accent-rgb': dept.value.accentRgb };
            });

            function centerActiveTab() {
                nextTick(function () {
                    if (!tabsEl.value) {
                        return;
                    }
                    var activeTab = tabsEl.value.querySelector('.dept-tab.is-active');
                    if (!activeTab) {
                        return;
                    }
                    var target = activeTab.offsetLeft - (tabsEl.value.clientWidth - activeTab.offsetWidth) / 2;
                    var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
                    tabsEl.value.scrollTo({ left: Math.max(0, target), behavior: reduced ? 'auto' : 'smooth' });
                });
            }

            watch(function () { return dept.value.id; }, centerActiveTab);
            onMounted(centerActiveTab);

            return {
                departments: departments,
                dept: dept,
                prevDept: prevDept,
                nextDept: nextDept,
                accentStyle: accentStyle,
                tabsEl: tabsEl,
                pad2: pad2
            };
        },
        template:
            '<div class="page page--roles" :style="accentStyle">' +
                '<section class="page-hero page-hero--roles" :style="accentStyle">' +
                    '<div class="page-hero__bg" aria-hidden="true">' +
                        '<span class="page-hero__code">{{ dept.code }}</span>' +
                        '<span class="page-hero__lines"></span>' +
                    '</div>' +
                    '<div class="container page-hero__inner">' +
                        '<nav class="breadcrumbs" aria-label="Хлебные крошки">' +
                            '<router-link to="/">Главная</router-link><span aria-hidden="true">/</span>' +
                            '<router-link to="/roles">Роли</router-link><span aria-hidden="true">/</span>' +
                            '<span aria-current="page">{{ dept.name }}</span>' +
                        '</nav>' +
                        '<div class="page-hero__row">' +
                            '<div class="page-hero__main">' +
                                '<p class="kicker"><span>РОЛИ</span> ОТДЕЛ {{ dept.index }} / {{ pad2(departments.length) }}</p>' +
                                '<h1 class="page-hero__title page-hero__title--dept">{{ dept.name }}</h1>' +
                                '<p class="page-hero__lead">{{ dept.description }}</p>' +
                            '</div>' +
                            '<dl class="dept-stats">' +
                                '<div><dt>Ролей в&nbsp;отделе</dt><dd>{{ pad2(dept.roles.length) }}</dd></div>' +
                                '<div><dt>Код отдела</dt><dd>{{ dept.code }}</dd></div>' +
                                '<div><dt>Статус</dt><dd class="dept-stats__live"><i aria-hidden="true"></i>Активен</dd></div>' +
                            '</dl>' +
                        '</div>' +
                    '</div>' +
                '</section>' +
                '<nav class="dept-tabs" aria-label="Отделы">' +
                    '<div ref="tabsEl" class="container dept-tabs__inner">' +
                        '<router-link v-for="item in departments" :key="item.id" :to="\'/roles/\' + item.id" class="dept-tab" :class="{ \'is-active\': item.id === dept.id }" :style="{ \'--tab-accent\': item.accent }" :aria-current="item.id === dept.id ? \'page\' : null">' +
                            '<span class="dept-tab__num">{{ item.index }}</span><span>{{ item.name }}</span>' +
                        '</router-link>' +
                    '</div>' +
                '</nav>' +
                '<section class="roles-body section" aria-label="Роли отдела">' +
                    '<div class="container">' +
                        '<transition name="dept" mode="out-in">' +
                            '<div :key="dept.id" class="roles-dept">' +
                                '<div class="roles-dept__intro">' +
                                    '<p class="kicker"><span>{{ dept.code }}</span> СОСТАВ ОТДЕЛА</p>' +
                                    '<p class="roles-dept__note">{{ $typo(\'Каждая роль — отдельный блок досье: слева название, описание и задачи, справа — портрет сотрудника из спрайтов проекта.\') }}</p>' +
                                '</div>' +
                                '<article v-for="(role, index) in dept.roles" :key="role.id" :id="role.id" class="role-card">' +
                                    '<div class="role-card__text">' +
                                        '<div class="role-card__meta">' +
                                            '<span class="role-card__index">{{ pad2(index + 1) }} / {{ pad2(dept.roles.length) }}</span>' +
                                            '<span class="role-card__code">{{ role.code }}</span>' +
                                        '</div>' +
                                        '<h2 class="role-card__name">{{ role.name }}</h2>' +
                                        '<p class="role-card__tagline">{{ role.tagline }}</p>' +
                                        '<p class="role-card__desc">{{ role.description }}</p>' +
                                        '<div class="role-card__tags" aria-label="Теги роли">' +
                                            '<span v-for="tag in role.tags" :key="tag" class="tag">{{ tag }}</span>' +
                                        '</div>' +
                                        '<div class="role-card__duties">' +
                                            '<h3 class="role-card__duties-title">Задачи на&nbsp;смене</h3>' +
                                            '<ul>' +
                                                '<li v-for="duty in role.duties" :key="duty">{{ duty }}</li>' +
                                            '</ul>' +
                                        '</div>' +
                                    '</div>' +
                                    '<figure class="role-card__photo">' +
                                        '<div class="role-card__photo-head"><span>PERSONNEL FILE</span><span>{{ role.code }}</span></div>' +
                                        '<div class="role-card__portrait">' +
                                            '<span class="role-card__scan" aria-hidden="true"></span>' +
                                            '<img :src="role.image" :alt="$typo(\'Спрайт роли\') + \' «\' + role.name + \'»\'" width="32" height="32">' +
                                            '<span class="role-card__corner role-card__corner--tl" aria-hidden="true"></span>' +
                                            '<span class="role-card__corner role-card__corner--tr" aria-hidden="true"></span>' +
                                            '<span class="role-card__corner role-card__corner--bl" aria-hidden="true"></span>' +
                                            '<span class="role-card__corner role-card__corner--br" aria-hidden="true"></span>' +
                                        '</div>' +
                                        '<figcaption class="role-card__caption"><span class="role-card__photo-name">{{ role.name }}</span><span class="role-card__photo-sub">SPRITE // 32×32</span></figcaption>' +
                                    '</figure>' +
                                '</article>' +
                                '<nav class="dept-pager" aria-label="Соседние отделы">' +
                                    '<router-link :to="\'/roles/\' + prevDept.id" class="dept-pager__link">' +
                                        '<ui-icon name="arrow-left" :size="22"/>' +
                                        '<span><small>Предыдущий отдел</small><strong>{{ prevDept.name }}</strong></span>' +
                                    '</router-link>' +
                                    '<router-link :to="\'/roles/\' + nextDept.id" class="dept-pager__link dept-pager__link--next">' +
                                        '<span><small>Следующий отдел</small><strong>{{ nextDept.name }}</strong></span>' +
                                        '<ui-icon name="arrow-right" :size="22"/>' +
                                    '</router-link>' +
                                '</nav>' +
                            '</div>' +
                        '</transition>' +
                    '</div>' +
                '</section>' +
            '</div>'
    };

    /* =====================================================================
     * 404
     * =================================================================== */
    components['not-found-page'] = {
        template:
            '<div class="page page--404">' +
                '<section class="page-hero page-hero--404">' +
                    '<div class="page-hero__bg" aria-hidden="true"><span class="page-hero__code">404</span><span class="page-hero__lines"></span></div>' +
                    '<div class="container page-hero__inner">' +
                        '<nav class="breadcrumbs" aria-label="Хлебные крошки"><router-link to="/">Главная</router-link><span aria-hidden="true">/</span><span aria-current="page">Ошибка 404</span></nav>' +
                        '<p class="kicker"><span>СИГНАЛ ПОТЕРЯН</span> ОШИБКА 404</p>' +
                        '<h1 class="page-hero__title">Сектор не&nbsp;найден</h1>' +
                        '<p class="page-hero__lead">{{ $typo(\'Такой страницы нет в архиве: возможно, документ ещё не опубликован или адрес был изменён.\') }}</p>' +
                        '<div class="not-found__actions">' +
                            '<router-link to="/" class="btn btn--primary btn--lg"><ui-icon name="arrow-left" :size="18"/><span>На&nbsp;главную</span></router-link>' +
                            '<router-link to="/roles" class="btn btn--ghost btn--lg"><span>Роли и&nbsp;отделы</span><ui-icon name="arrow-right" :size="18"/></router-link>' +
                        '</div>' +
                    '</div>' +
                '</section>' +
            '</div>'
    };
}());
