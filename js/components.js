(function () {
    'use strict';

    window.TW = window.TW || {};
    window.TW.components = window.TW.components || {};

    var components = window.TW.components;
    var ref = Vue.ref;
    var computed = Vue.computed;
    var reactive = Vue.reactive;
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
     * Иконки
     * =================================================================== */
    components['ui-icon'] = {
        props: {
            name: { type: String, required: true },
            size: { type: [Number, String], default: 20 }
        },
        computed: {
            markup: function () {
                return window.TW.ICONS[this.name] || '';
            }
        },
        template:
            '<svg class="ui-icon" :class="\'ui-icon--\' + name" :width="size" :height="size" ' +
            'viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" ' +
            'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false" ' +
            'v-html="markup"></svg>'
    };

    /* =====================================================================
     * Форма обратной связи (секция внизу, модальное окно, быстрое меню)
     * =================================================================== */
    components['contact-form'] = {
        props: {
            variant: {
                type: String,
                default: 'section',
                validator: function (value) {
                    return ['section', 'modal', 'quick'].indexOf(value) !== -1;
                }
            }
        },
        setup: function (props) {
            var store = window.TW.useContactStore();
            var isQuick = computed(function () { return props.variant === 'quick'; });
            var uid = 'cf-' + props.variant;
            var statusKey = isQuick.value ? 'quick' : 'contact';
            var draft = computed(function () {
                return isQuick.value ? store.quickDraft : store.contactDraft;
            });
            var state = computed(function () { return store.status[statusKey]; });
            var isSending = computed(function () { return store.submitting[statusKey]; });
            var errors = computed(function () { return store.validateDraft(draft.value); });
            var touched = reactive({});
            var attempted = ref(false);
            var gotcha = ref('');
            var formEl = ref(null);

            function showError(field) {
                return Boolean((touched[field] || attempted.value) && errors.value[field]);
            }

            function touch(field) {
                touched[field] = true;
            }

            function clearTouched() {
                Object.keys(touched).forEach(function (key) {
                    delete touched[key];
                });
            }

            function onInput() {
                if (state.value.state === 'error') {
                    store.resetStatus(statusKey);
                }
            }

            function focusField(field) {
                nextTick(function () {
                    if (!formEl.value) {
                        return;
                    }
                    var target = formEl.value.querySelector('[name="' + field + '"]');
                    if (target) {
                        target.focus();
                    }
                });
            }

            async function onSubmit() {
                attempted.value = true;
                if (state.value.state === 'error') {
                    store.resetStatus(statusKey);
                }

                var currentErrors = errors.value;
                var keys = Object.keys(currentErrors);
                if (keys.length) {
                    focusField(keys[0]);
                    return;
                }

                var result = await store.submit(statusKey, { gotcha: gotcha.value });
                if (result && result.errors) {
                    attempted.value = true;
                    focusField(Object.keys(result.errors)[0]);
                    return;
                }
                if (result && result.ok) {
                    attempted.value = false;
                    clearTouched();
                    gotcha.value = '';
                }
            }

            function writeAnother() {
                store.resetStatus(statusKey);
                attempted.value = false;
                clearTouched();
                focusField('name');
            }

            return {
                store: store,
                isQuick: isQuick,
                uid: uid,
                draft: draft,
                state: state,
                isSending: isSending,
                errors: errors,
                touched: touched,
                attempted: attempted,
                gotcha: gotcha,
                formEl: formEl,
                topics: window.TW.TOPICS,
                showError: showError,
                touch: touch,
                onInput: onInput,
                onSubmit: onSubmit,
                writeAnother: writeAnother
            };
        },
        template:
            '<div class="contact-form-wrap" :class="\'contact-form-wrap--\' + variant">' +
                '<transition name="form-swap" mode="out-in">' +
                    '<div v-if="state.state === \'success\'" key="success" class="form-success" role="status">' +
                        '<span class="form-success__icon"><ui-icon name="check" :size="30"/></span>' +
                        '<p class="kicker">СИГНАЛ ПРИНЯТ</p>' +
                        '<h3 class="form-success__title">Сообщение отправлено</h3>' +
                        '<p class="form-success__text">Спасибо! Сигнал ушёл команде проекта. Ответ придёт на указанный email.</p>' +
                        '<button type="button" class="btn btn--ghost btn--sm" @click="writeAnother">' +
                            '<ui-icon name="retry" :size="16"/><span>Написать ещё&nbsp;одно</span>' +
                        '</button>' +
                    '</div>' +
                    '<form v-else key="form" ref="formEl" class="contact-form" :class="[\'contact-form--\' + variant, { \'is-sending\': isSending }]" novalidate @submit.prevent="onSubmit" :aria-busy="isSending ? \'true\' : \'false\'">' +
                        '<span v-if="isSending" class="contact-form__progress" aria-hidden="true"></span>' +
                        '<div class="form-grid">' +
                            '<div class="field" :class="{ \'has-error\': showError(\'name\') }">' +
                                '<label class="field__label" :for="uid + \'-name\'">Позывной <span class="field__req" aria-hidden="true">*</span></label>' +
                                '<input :id="uid + \'-name\'" v-model="draft.name" class="field__control" type="text" name="name" autocomplete="name" maxlength="60" placeholder="Как к вам обращаться" :aria-invalid="showError(\'name\') ? \'true\' : \'false\'" :aria-describedby="showError(\'name\') ? uid + \'-name-error\' : null" @blur="touch(\'name\')" @input="onInput">' +
                                '<p v-if="showError(\'name\')" :id="uid + \'-name-error\'" class="field__error">{{ errors.name }}</p>' +
                            '</div>' +
                            '<div class="field" :class="{ \'has-error\': showError(\'email\') }">' +
                                '<label class="field__label" :for="uid + \'-email\'">Email <span class="field__req" aria-hidden="true">*</span></label>' +
                                '<input :id="uid + \'-email\'" v-model="draft.email" class="field__control" type="email" name="email" inputmode="email" autocomplete="email" maxlength="120" placeholder="name@example.com" :aria-invalid="showError(\'email\') ? \'true\' : \'false\'" :aria-describedby="showError(\'email\') ? uid + \'-email-error\' : null" @blur="touch(\'email\')" @input="onInput">' +
                                '<p v-if="showError(\'email\')" :id="uid + \'-email-error\'" class="field__error">{{ errors.email }}</p>' +
                            '</div>' +
                            '<div class="field field--full" :class="{ \'has-error\': showError(\'topic\') }">' +
                                '<label class="field__label" :for="uid + \'-topic\'">Тема обращения <span class="field__req" aria-hidden="true">*</span></label>' +
                                '<div class="select-wrap">' +
                                    '<select :id="uid + \'-topic\'" v-model="draft.topic" class="field__control field__select" name="topic" :aria-invalid="showError(\'topic\') ? \'true\' : \'false\'" :aria-describedby="showError(\'topic\') ? uid + \'-topic-error\' : null" @blur="touch(\'topic\')" @change="onInput">' +
                                        '<option value="" disabled>Выберите тему</option>' +
                                        '<option v-for="topic in topics" :key="topic.value" :value="topic.value">{{ topic.label }}</option>' +
                                    '</select>' +
                                    '<ui-icon name="chevron-down" :size="16"/>' +
                                '</div>' +
                                '<p v-if="showError(\'topic\')" :id="uid + \'-topic-error\'" class="field__error">{{ errors.topic }}</p>' +
                            '</div>' +
                            '<div class="field field--full" :class="{ \'has-error\': showError(\'message\') }">' +
                                '<div class="field__label-row">' +
                                    '<label class="field__label" :for="uid + \'-message\'">Сообщение <span class="field__req" aria-hidden="true">*</span></label>' +
                                    '<span class="field__counter" aria-hidden="true">{{ draft.message.length }} / 1200</span>' +
                                '</div>' +
                                '<textarea :id="uid + \'-message\'" v-model="draft.message" class="field__control field__textarea" name="message" :rows="isQuick ? 3 : 5" maxlength="1200" placeholder="Опишите ситуацию или вопрос…" :aria-invalid="showError(\'message\') ? \'true\' : \'false\'" :aria-describedby="showError(\'message\') ? uid + \'-message-error\' : null" @blur="touch(\'message\')" @input="onInput"></textarea>' +
                                '<p v-if="showError(\'message\')" :id="uid + \'-message-error\'" class="field__error">{{ errors.message }}</p>' +
                            '</div>' +
                            '<div class="field field--full field--consent" :class="{ \'has-error\': showError(\'consent\') }">' +
                                '<label class="checkbox" :for="uid + \'-consent\'">' +
                                    '<input :id="uid + \'-consent\'" v-model="draft.consent" class="checkbox__input" type="checkbox" name="consent" :aria-invalid="showError(\'consent\') ? \'true\' : \'false\'" :aria-describedby="showError(\'consent\') ? uid + \'-consent-error\' : null" @blur="touch(\'consent\')" @change="onInput">' +
                                    '<span class="checkbox__box" aria-hidden="true"><ui-icon name="check" :size="13"/></span>' +
                                    '<span class="checkbox__text">Согласен на&nbsp;обработку персональных данных для&nbsp;ответа на&nbsp;обращение.</span>' +
                                '</label>' +
                                '<p v-if="showError(\'consent\')" :id="uid + \'-consent-error\'" class="field__error">{{ errors.consent }}</p>' +
                            '</div>' +
                        '</div>' +
                        '<div class="hp-field" aria-hidden="true">' +
                            '<label :for="uid + \'-company\'">Компания</label>' +
                            '<input :id="uid + \'-company\'" v-model="gotcha" type="text" name="company" tabindex="-1" autocomplete="off">' +
                        '</div>' +
                        '<transition name="status">' +
                            '<div v-if="state.state === \'error\'" class="form-status form-status--error" role="alert">' +
                                '<span class="form-status__icon"><ui-icon name="alert" :size="20"/></span>' +
                                '<div class="form-status__body">' +
                                    '<strong>Не удалось отправить форму</strong>' +
                                    '<p>Проверьте соединение и&nbsp;попробуйте отправить её&nbsp;ещё&nbsp;раз.</p>' +
                                    '<small v-if="state.detail">Техническая деталь: {{ state.detail }}</small>' +
                                '</div>' +
                            '</div>' +
                        '</transition>' +
                        '<div class="contact-form__footer">' +
                            '<button class="btn btn--primary contact-form__submit" type="submit" :disabled="isSending">' +
                                '<span v-if="isSending" class="spinner" aria-hidden="true"></span>' +
                                '<ui-icon v-else name="send" :size="18"/>' +
                                '<span>{{ isSending ? \'Отправляем…\' : \'Отправить сигнал\' }}</span>' +
                            '</button>' +
                            '<p class="contact-form__hint">{{ isQuick ? \'Ответ придёт на&nbsp;указанный email.\' : \'Черновик сохраняется в&nbsp;этом браузере.\' }}</p>' +
                        '</div>' +
                    '</form>' +
                '</transition>' +
            '</div>'
    };

    /* =====================================================================
     * Шапка сайта и выпадающее меню
     * =================================================================== */
    components['site-header'] = {
        setup: function () {
            var ui = window.TW.useUiStore();
            var route = useRoute();
            var router = useRouter();
            var menuButton = ref(null);

            var isHome = computed(function () { return route.name === 'home'; });
            var solid = computed(function () {
                return ui.scrolled || !isHome.value || ui.menuOpen;
            });

            function openContact(event) {
                window.TW.openContactFlow(event, router, route);
            }

            function closeMenuAndFocus() {
                if (ui.menuOpen) {
                    ui.closeMenu();
                    nextTick(function () {
                        if (menuButton.value) {
                            menuButton.value.focus();
                        }
                    });
                }
            }

            function onKeydown(event) {
                if (event.key === 'Escape') {
                    closeMenuAndFocus();
                }
            }

            watch(function () { return route.fullPath; }, function () {
                ui.closeMenu();
            });

            onMounted(function () {
                window.addEventListener('keydown', onKeydown);
            });

            onBeforeUnmount(function () {
                window.removeEventListener('keydown', onKeydown);
            });

            return {
                ui: ui,
                route: route,
                menuButton: menuButton,
                solid: solid,
                links: window.TW.MENU_LINKS,
                social: window.TW.SOCIAL,
                openContact: openContact
            };
        },
        template:
            '<header class="site-header" :class="{ \'is-solid\': solid, \'is-menu-open\': ui.menuOpen, \'is-home\': route.name === \'home\' }">' +
                '<div class="topbar">' +
                    '<div class="container topbar__inner">' +
                        '<router-link to="/" class="brand" aria-label="Total War Wiki — на главную" @click="ui.closeMenu()">' +
                            '<img class="brand__logo" src="assets/media/logo.jpg" alt="" width="44" height="44">' +
                            '<span class="brand__text"><span class="brand__name">TOTAL WAR</span><span class="brand__sub">WIKI // SS14</span></span>' +
                        '</router-link>' +
                        '<nav class="topbar__nav" aria-label="Основная навигация">' +
                            '<router-link to="/" class="topbar__link" :class="{ \'is-active\': route.name === \'home\' }">Главная</router-link>' +
                            '<router-link to="/roles" class="topbar__link" :class="{ \'is-active\': route.path.indexOf(\'/roles\') === 0 }">Роли</router-link>' +
                            '<router-link to="/rules/server" class="topbar__link" :class="{ \'is-active\': route.path.indexOf(\'/rules\') === 0 }">Документы</router-link>' +
                        '</nav>' +
                        '<div class="topbar__actions">' +
                            '<button type="button" class="btn btn--primary btn--sm topbar__cta" aria-label="Связь с нами" @click="openContact">' +
                                '<ui-icon name="send" :size="16"/>' +
                                '<span class="topbar__cta-label">Связь с&nbsp;нами</span>' +
                            '</button>' +
                            '<button ref="menuButton" type="button" class="menu-toggle" :class="{ \'is-open\': ui.menuOpen }" :aria-expanded="ui.menuOpen ? \'true\' : \'false\'" aria-controls="site-menu" :aria-label="ui.menuOpen ? \'Закрыть меню\' : \'Открыть меню\'" @click="ui.toggleMenu()">' +
                                '<span class="menu-toggle__label">{{ ui.menuOpen ? \'Закрыть\' : \'Меню\' }}</span>' +
                                '<span class="menu-toggle__icon" aria-hidden="true"><i></i><i></i><i></i></span>' +
                            '</button>' +
                        '</div>' +
                    '</div>' +
                '</div>' +
                '<transition name="scrim">' +
                    '<div v-if="ui.menuOpen" class="menu-scrim" aria-hidden="true" @click="ui.closeMenu()"></div>' +
                '</transition>' +
                '<div id="site-menu" class="site-menu" :class="{ \'is-open\': ui.menuOpen }" :aria-hidden="ui.menuOpen ? \'false\' : \'true\'">' +
                    '<div class="site-menu__inner container">' +
                        '<div class="site-menu__col site-menu__nav">' +
                            '<p class="site-menu__label"><span>01</span> РАЗДЕЛЫ ВИКИ</p>' +
                            '<nav aria-label="Разделы вики">' +
                                '<router-link v-for="(item, index) in links" :key="item.to" :to="item.to" class="site-menu__link" :style="{ \'--i\': index }" @click="ui.closeMenu()">' +
                                    '<span class="site-menu__num">{{ String(index + 1).padStart(2, \'0\') }}</span>' +
                                    '<span class="site-menu__link-text"><strong>{{ item.label }}</strong><small>{{ item.note }}</small></span>' +
                                    '<ui-icon name="arrow-up-right" :size="18"/>' +
                                '</router-link>' +
                            '</nav>' +
                        '</div>' +
                        '<div class="site-menu__col site-menu__community">' +
                            '<p class="site-menu__label"><span>02</span> КОМЬЮНИТИ</p>' +
                            '<a :href="social.discord" class="community-card community-card--discord" target="_blank" rel="noopener noreferrer">' +
                                '<span class="community-card__icon"><ui-icon name="discord" :size="26"/></span>' +
                                '<span class="community-card__text"><strong>Discord</strong><small>Оперативный штаб, сборы на&nbsp;смену и&nbsp;живое общение</small></span>' +
                                '<ui-icon name="arrow-up-right" :size="18"/>' +
                            '</a>' +
                            '<a :href="social.github" class="community-card community-card--github" target="_blank" rel="noopener noreferrer">' +
                                '<span class="community-card__icon"><ui-icon name="github" :size="26"/></span>' +
                                '<span class="community-card__text"><strong>GitHub</strong><small>Исходный код вики и&nbsp;разработка проекта</small></span>' +
                                '<ui-icon name="arrow-up-right" :size="18"/>' +
                            '</a>' +
                            '<div class="site-menu__note">' +
                                '<span class="pulse-dot" aria-hidden="true"></span>' +
                                '<p>Связь с&nbsp;сообществом — вне&nbsp;очереди. Заходите, даже если просто хотите посмотреть, чем живёт сектор.</p>' +
                            '</div>' +
                        '</div>' +
                        '<div class="site-menu__col site-menu__quick">' +
                            '<p class="site-menu__label"><span>03</span> БЫСТРАЯ СВЯЗЬ <em>FORMSPREE</em></p>' +
                            '<contact-form variant="quick" />' +
                        '</div>' +
                    '</div>' +
                '</div>' +
            '</header>'
    };

    /* =====================================================================
     * Подвал
     * =================================================================== */
    components['site-footer'] = {
        setup: function () {
            var route = useRoute();
            var router = useRouter();
            var year = new Date().getFullYear();

            function openContact(event) {
                window.TW.openContactFlow(event, router, route);
            }

            return {
                year: year,
                social: window.TW.SOCIAL,
                documents: window.TW.DOCUMENTS,
                openContact: openContact
            };
        },
        template:
            '<footer class="site-footer">' +
                '<div class="site-footer__watermark" aria-hidden="true">TOTAL WAR</div>' +
                '<div class="container site-footer__inner">' +
                    '<div class="site-footer__top">' +
                        '<router-link to="/" class="brand brand--footer" aria-label="Total War Wiki — на главную">' +
                            '<img class="brand__logo" src="assets/media/logo.jpg" alt="" width="48" height="48">' +
                            '<span class="brand__text"><span class="brand__name">TOTAL WAR</span><span class="brand__sub">WIKI // SS14</span></span>' +
                        '</router-link>' +
                        '<p class="site-footer__tag">{{ $typo(\'Хроники сектора, где у каждой стороны есть собственный интерес, а у каждого решения — цена.\') }}</p>' +
                        '<div class="site-footer__socials">' +
                            '<a :href="social.discord" class="social-link" target="_blank" rel="noopener noreferrer" :aria-label="$typo(\'Discord сообщества\')"><ui-icon name="discord" :size="20"/><span>Discord</span></a>' +
                            '<a :href="social.github" class="social-link" target="_blank" rel="noopener noreferrer" :aria-label="$typo(\'GitHub проекта\')"><ui-icon name="github" :size="20"/><span>GitHub</span></a>' +
                        '</div>' +
                    '</div>' +
                    '<div class="site-footer__grid">' +
                        '<div class="site-footer__col">' +
                            '<p class="site-footer__heading">НАВИГАЦИЯ</p>' +
                            '<router-link to="/">Главная</router-link>' +
                            '<router-link to="/roles">Роли и&nbsp;отделы</router-link>' +
                            '<router-link to="/rules/server">Документы сервера</router-link>' +
                        '</div>' +
                        '<div class="site-footer__col">' +
                            '<p class="site-footer__heading">ДОКУМЕНТЫ</p>' +
                            '<router-link v-for="doc in documents" :key="doc.id" :to="doc.path">{{ doc.short }}</router-link>' +
                        '</div>' +
                        '<div class="site-footer__col site-footer__col--contact">' +
                            '<p class="site-footer__heading">ОБРАТНАЯ СВЯЗЬ</p>' +
                            '<p class="site-footer__note">{{ $typo(\'Нашли ошибку, хотите предложить идею или задать вопрос? Напишите штабу вики.\') }}</p>' +
                            '<button type="button" class="btn btn--primary btn--sm" @click="openContact"><ui-icon name="send" :size="16"/><span>Связь с&nbsp;нами</span></button>' +
                        '</div>' +
                    '</div>' +
                    '<div class="site-footer__bottom">' +
                        '<span>© {{ year }} TOTAL WAR WIKI</span>' +
                        '<span>{{ $typo(\'Фанатский проект. Не связан с разработчиками Space Station 14.\') }}</span>' +
                    '</div>' +
                '</div>' +
            '</footer>'
    };

    /* =====================================================================
     * Модальное окно связи с rAF-анимацией из точки нажатия
     * =================================================================== */
    components['contact-modal'] = {
        setup: function () {
            var ui = window.TW.useUiStore();
            var router = useRouter();
            var route = useRoute();

            var rendered = ref(false);
            var phase = ref('closed');
            var rootEl = ref(null);
            var dialogEl = ref(null);
            var backdropEl = ref(null);

            var rafId = 0;
            var runToken = 0;
            var anim = null;
            var geometry = null;
            var lastFocused = null;
            var reduced = false;

            var FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

            function clamp(value, min, max) {
                return Math.max(min, Math.min(max, value));
            }

            function easeOutCubic(t) {
                return 1 - Math.pow(1 - t, 3);
            }

            function easeOutQuint(t) {
                return 1 - Math.pow(1 - t, 5);
            }

            function easeInOutCubic(t) {
                return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
            }

            function setDialogFrame(tx, ty, scale, opacity) {
                var dialog = dialogEl.value;
                if (!dialog) {
                    return;
                }
                dialog.style.transform = 'translate3d(' + tx.toFixed(2) + 'px, ' + ty.toFixed(2) + 'px, 0) scale(' + scale.toFixed(4) + ')';
                dialog.style.opacity = opacity.toFixed(3);
            }

            function setBackdropFrame(radius) {
                var backdrop = backdropEl.value;
                if (!backdrop || !geometry) {
                    return;
                }
                backdrop.style.clipPath = 'circle(' + Math.max(0, radius).toFixed(2) + 'px at ' +
                    geometry.ox.toFixed(2) + 'px ' + geometry.oy.toFixed(2) + 'px)';
            }

            function clearInlineStyles() {
                [dialogEl.value, backdropEl.value].forEach(function (element) {
                    if (!element) {
                        return;
                    }
                    element.style.transform = '';
                    element.style.opacity = '';
                    element.style.clipPath = '';
                    element.style.transition = '';
                });
            }

            function setAppInert(value) {
                var app = document.getElementById('app');
                if (app) {
                    app.inert = value;
                }
            }

            function focusDialog() {
                if (dialogEl.value) {
                    dialogEl.value.focus({ preventScroll: true });
                }
            }

            function focusableInDialog() {
                if (!dialogEl.value) {
                    return [];
                }
                return Array.prototype.slice.call(dialogEl.value.querySelectorAll(FOCUSABLE)).filter(function (element) {
                    return !element.hasAttribute('disabled') && (element.offsetWidth > 0 || element.offsetHeight > 0);
                });
            }

            async function openModal() {
                var token = ++runToken;
                window.cancelAnimationFrame(rafId);
                reduced = Boolean(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches);

                if (!rendered.value) {
                    lastFocused = ui.getTriggerEl() || document.activeElement;
                }
                rendered.value = true;
                phase.value = 'opening';
                setAppInert(true);

                await nextTick();
                if (token !== runToken) {
                    return;
                }

                var dialog = dialogEl.value;
                var backdrop = backdropEl.value;
                if (!dialog || !backdrop) {
                    phase.value = 'open';
                    return;
                }

                focusDialog();

                var vw = window.innerWidth || 1280;
                var vh = window.innerHeight || 800;
                var rect = dialog.getBoundingClientRect();
                var source = ui.contactOrigin.source;

                var ox = source === 'center' ? vw / 2 : clamp(ui.contactOrigin.x, 0, vw);
                var oy = source === 'center' ? vh / 2 : clamp(ui.contactOrigin.y, 0, vh);
                var triggerWidth = Math.max(40, ui.contactOrigin.triggerWidth || 120);
                var startScale = source === 'center' ? 0.9 : clamp(triggerWidth / Math.max(rect.width, 1), 0.1, 0.24);
                var dx = ox - (rect.left + rect.width / 2);
                var dy = oy - (rect.top + rect.height / 2);
                var maxR = Math.hypot(Math.max(ox, vw - ox), Math.max(oy, vh - oy)) + 32;

                geometry = {
                    ox: ox,
                    oy: oy,
                    dx: dx,
                    dy: dy,
                    startScale: startScale,
                    maxR: maxR
                };
                anim = { tx: dx, ty: dy, sc: startScale, opacity: 0, radius: 0 };

                dialog.style.transition = 'none';
                backdrop.style.transition = 'none';
                backdrop.style.opacity = '1';
                setBackdropFrame(0);
                setDialogFrame(dx, dy, startScale, 0);

                var duration = reduced ? 1 : 640;
                var startTime = null;

                var step = function (now) {
                    if (token !== runToken) {
                        return;
                    }
                    if (startTime === null) {
                        startTime = now;
                    }

                    var t = duration <= 1 ? 1 : Math.min(1, (now - startTime) / duration);
                    var backP = easeOutCubic(Math.min(1, t / 0.78));
                    var dialogRaw = clamp((t - 0.06) / 0.94, 0, 1);
                    var dialogP = easeOutQuint(dialogRaw);

                    anim.radius = geometry.maxR * backP;
                    anim.tx = geometry.dx * (1 - dialogP);
                    anim.ty = geometry.dy * (1 - dialogP);
                    anim.sc = geometry.startScale + (1 - geometry.startScale) * dialogP;
                    anim.opacity = Math.min(1, dialogRaw * 3.6);

                    setBackdropFrame(anim.radius);
                    setDialogFrame(anim.tx, anim.ty, anim.sc, anim.opacity);

                    if (t < 1) {
                        rafId = window.requestAnimationFrame(step);
                        return;
                    }

                    clearInlineStyles();
                    anim = { tx: 0, ty: 0, sc: 1, opacity: 1, radius: geometry.maxR };
                    phase.value = 'open';
                };

                rafId = window.requestAnimationFrame(step);
            }

            function finishClose() {
                clearInlineStyles();
                rendered.value = false;
                phase.value = 'closed';
                anim = null;
                geometry = null;
                setAppInert(false);

                var trigger = ui.getTriggerEl() || lastFocused;
                ui.clearTriggerEl();
                lastFocused = null;
                if (trigger && typeof trigger.focus === 'function' && document.contains(trigger)) {
                    trigger.focus({ preventScroll: true });
                }
            }

            function closeModal() {
                if (!rendered.value || phase.value === 'closing') {
                    return;
                }

                var token = ++runToken;
                window.cancelAnimationFrame(rafId);
                phase.value = 'closing';

                var dialog = dialogEl.value;
                var backdrop = backdropEl.value;
                if (!dialog || !backdrop || !geometry || !anim) {
                    finishClose();
                    return;
                }

                var from = { tx: anim.tx, ty: anim.ty, sc: anim.sc, opacity: anim.opacity, radius: anim.radius };
                var to = { tx: geometry.dx, ty: geometry.dy, sc: geometry.startScale, opacity: 0, radius: 0 };
                var duration = reduced ? 1 : 380;
                var startTime = null;

                dialog.style.transition = 'none';
                backdrop.style.transition = 'none';
                backdrop.style.opacity = '1';

                var step = function (now) {
                    if (token !== runToken) {
                        return;
                    }
                    if (startTime === null) {
                        startTime = now;
                    }

                    var t = duration <= 1 ? 1 : Math.min(1, (now - startTime) / duration);
                    var p = easeInOutCubic(t);

                    anim.tx = from.tx + (to.tx - from.tx) * p;
                    anim.ty = from.ty + (to.ty - from.ty) * p;
                    anim.sc = from.sc + (to.sc - from.sc) * p;
                    anim.opacity = from.opacity + (to.opacity - from.opacity) * Math.min(1, p * 1.35);
                    anim.radius = from.radius + (to.radius - from.radius) * p;

                    setBackdropFrame(anim.radius);
                    setDialogFrame(anim.tx, anim.ty, anim.sc, anim.opacity);

                    if (t < 1) {
                        rafId = window.requestAnimationFrame(step);
                        return;
                    }

                    finishClose();
                };

                rafId = window.requestAnimationFrame(step);
            }

            function requestClose() {
                if (phase.value === 'closing') {
                    return;
                }
                window.TW.closeContactFlow(router, route);
                if (!ui.contactOpen) {
                    closeModal();
                }
            }

            function trapFocus(event) {
                if (!dialogEl.value) {
                    return;
                }
                var items = focusableInDialog();
                if (!items.length) {
                    event.preventDefault();
                    focusDialog();
                    return;
                }
                var first = items[0];
                var last = items[items.length - 1];
                var active = document.activeElement;

                if (event.shiftKey) {
                    if (active === first || !dialogEl.value.contains(active)) {
                        event.preventDefault();
                        last.focus();
                    }
                } else if (active === last || !dialogEl.value.contains(active)) {
                    event.preventDefault();
                    first.focus();
                }
            }

            function onWindowKeydown(event) {
                if (!rendered.value) {
                    return;
                }
                if (event.key === 'Escape') {
                    if (ui.contactOpen || phase.value === 'opening' || phase.value === 'open') {
                        event.preventDefault();
                        requestClose();
                    }
                    return;
                }
                if (event.key === 'Tab' && phase.value !== 'closing') {
                    trapFocus(event);
                }
            }

            watch(function () { return ui.contactOpen; }, function (isOpen) {
                if (isOpen) {
                    openModal();
                } else if (rendered.value) {
                    closeModal();
                }
            });

            onMounted(function () {
                window.addEventListener('keydown', onWindowKeydown);
                if (ui.contactOpen) {
                    openModal();
                }
            });

            onBeforeUnmount(function () {
                window.cancelAnimationFrame(rafId);
                runToken += 1;
                window.removeEventListener('keydown', onWindowKeydown);
                setAppInert(false);
            });

            return {
                ui: ui,
                rendered: rendered,
                phase: phase,
                rootEl: rootEl,
                dialogEl: dialogEl,
                backdropEl: backdropEl,
                requestClose: requestClose
            };
        },
        template:
            '<teleport to="body">' +
                '<div v-if="rendered" ref="rootEl" class="contact-modal" :class="\'contact-modal--\' + phase">' +
                    '<div ref="backdropEl" class="contact-modal__backdrop" aria-hidden="true" @click="requestClose"></div>' +
                    '<div ref="dialogEl" class="contact-modal__dialog" role="dialog" aria-modal="true" aria-labelledby="contact-modal-title" aria-describedby="contact-modal-desc" tabindex="-1">' +
                        '<div class="contact-modal__hud">' +
                            '<span class="contact-modal__hud-label"><span class="pulse-dot" aria-hidden="true"></span>ПРЯМАЯ СВЯЗЬ&nbsp;// КАНАЛ ОТКРЫТ</span>' +
                            '<button type="button" class="icon-btn contact-modal__close" aria-label="Закрыть окно связи" @click="requestClose"><ui-icon name="close" :size="20"/></button>' +
                        '</div>' +
                        '<div class="contact-modal__body">' +
                            '<div class="contact-modal__intro">' +
                                '<p class="kicker">ОБРАТНАЯ СВЯЗЬ</p>' +
                                '<h2 id="contact-modal-title" class="contact-modal__title">Связь с&nbsp;нами</h2>' +
                                '<p id="contact-modal-desc" class="contact-modal__lead">{{ $typo(\'Напишите штабу вики: вопрос, ошибка, идея или жалоба. Сигнал уйдёт напрямую команде проекта.\') }}</p>' +
                                '<ul class="contact-modal__notes">' +
                                    '<li><ui-icon name="check" :size="15"/><span>{{ $typo(\'Черновик сохраняется автоматически.\') }}</span></li>' +
                                    '<li><ui-icon name="check" :size="15"/><span>{{ $typo(\'Ответ придёт на указанный email.\') }}</span></li>' +
                                    '<li><ui-icon name="check" :size="15"/><span>{{ $typo(\'Окно можно закрыть клавишей Escape.\') }}</span></li>' +
                                '</ul>' +
                                '<div class="contact-modal__signal" aria-hidden="true"><span></span><span></span><span></span><span></span><span></span><span></span><span></span><span></span><span></span><span></span><span></span><span></span></div>' +
                            '</div>' +
                            '<div class="contact-modal__form">' +
                                '<contact-form variant="modal" />' +
                            '</div>' +
                        '</div>' +
                    '</div>' +
                '</div>' +
            '</teleport>'
    };
}());
