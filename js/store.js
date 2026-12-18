(function () {
    'use strict';

    window.TW = window.TW || {};

    var reactive = Vue.reactive;
    var ref = Vue.ref;
    var watch = Vue.watch;
    var defineStore = Pinia.defineStore;

    var STORAGE_KEYS = {
        contactDraft: 'totalwar.contact.draft.v1',
        quickDraft: 'totalwar.quick.draft.v1'
    };

    var EMPTY_DRAFT = {
        name: '',
        email: '',
        topic: '',
        message: '',
        consent: false
    };

    var EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

    function cloneEmpty() {
        return {
            name: '',
            email: '',
            topic: '',
            message: '',
            consent: false
        };
    }

    function sanitizeDraft(raw) {
        var draft = cloneEmpty();
        if (!raw || typeof raw !== 'object') {
            return draft;
        }
        draft.name = typeof raw.name === 'string' ? raw.name.slice(0, 60) : '';
        draft.email = typeof raw.email === 'string' ? raw.email.slice(0, 120) : '';
        draft.topic = TW.TOPICS.some(function (topic) { return topic.value === raw.topic; }) ? raw.topic : '';
        draft.message = typeof raw.message === 'string' ? raw.message.slice(0, 1200) : '';
        draft.consent = raw.consent === true;
        return draft;
    }

    function loadDraft(key) {
        try {
            var raw = window.localStorage.getItem(key);
            if (!raw) {
                return cloneEmpty();
            }
            return sanitizeDraft(JSON.parse(raw));
        } catch (error) {
            return cloneEmpty();
        }
    }

    function saveDraft(key, draft) {
        try {
            window.localStorage.setItem(key, JSON.stringify(draft));
        } catch (error) {
            /* Приватный режим или переполненное хранилище — просто работаем без сохранения. */
        }
    }

    function removeDraft(key) {
        try {
            window.localStorage.removeItem(key);
        } catch (error) {
            /* ignore */
        }
    }

    function validateDraft(draft) {
        var errors = {};
        var name = (draft.name || '').trim();
        var email = (draft.email || '').trim();
        var message = (draft.message || '').trim();

        if (name.length < 2) {
            errors.name = 'Укажите позывной — хотя бы 2 символа.';
        } else if (name.length > 60) {
            errors.name = 'Позывной не должен быть длиннее 60 символов.';
        }

        if (!email) {
            errors.email = 'Укажите email для ответа.';
        } else if (!EMAIL_RE.test(email)) {
            errors.email = 'Введите корректный email, например name@example.com.';
        }

        if (!draft.topic || !TW.TOPICS.some(function (topic) { return topic.value === draft.topic; })) {
            errors.topic = 'Выберите тему обращения.';
        }

        if (message.length < 10) {
            errors.message = 'Опишите вопрос подробнее — хотя бы 10 символов.';
        } else if (message.length > 1200) {
            errors.message = 'Сообщение не должно быть длиннее 1200 символов.';
        }

        if (!draft.consent) {
            errors.consent = 'Нужно согласие на обработку данных.';
        }

        return errors;
    }

    /* ---------------------------------------------------------------------
     * UI store: меню, модальное окно, позиция нажатой кнопки
     * ------------------------------------------------------------------- */
    var useUiStore = defineStore('ui', function () {
        var menuOpen = ref(false);
        var scrolled = ref(false);
        var contactOpen = ref(false);
        var contactOrigin = reactive({
            x: 0,
            y: 0,
            source: 'center',
            triggerWidth: 120,
            triggerHeight: 44
        });
        var contactSeq = ref(0);

        var triggerEl = null;

        function toggleMenu() {
            menuOpen.value = !menuOpen.value;
            if (menuOpen.value) {
                contactOpen.value = false;
            }
        }

        function closeMenu() {
            menuOpen.value = false;
        }

        function setScrolled(value) {
            scrolled.value = Boolean(value);
        }

        function openContact(payload) {
            var options = payload || {};
            var point = options.point || null;
            var trigger = options.trigger || null;
            var rect = null;
            var vw = window.innerWidth || 1280;
            var vh = window.innerHeight || 800;

            menuOpen.value = false;
            triggerEl = trigger || document.activeElement || null;

            if (trigger && typeof trigger.getBoundingClientRect === 'function') {
                rect = trigger.getBoundingClientRect();
                contactOrigin.triggerWidth = rect.width || 120;
                contactOrigin.triggerHeight = rect.height || 44;
            }

            if (point && isFinite(point.x) && isFinite(point.y)) {
                contactOrigin.x = Math.max(0, Math.min(vw, point.x));
                contactOrigin.y = Math.max(0, Math.min(vh, point.y));
                contactOrigin.source = 'point';
            } else if (rect && (rect.width || rect.height)) {
                contactOrigin.x = rect.left + rect.width / 2;
                contactOrigin.y = rect.top + rect.height / 2;
                contactOrigin.source = 'trigger';
            } else {
                contactOrigin.x = vw / 2;
                contactOrigin.y = vh / 2;
                contactOrigin.source = 'center';
            }

            contactSeq.value += 1;
            contactOpen.value = true;
        }

        function closeContact() {
            contactOpen.value = false;
        }

        function getTriggerEl() {
            return triggerEl;
        }

        function clearTriggerEl() {
            triggerEl = null;
        }

        return {
            menuOpen: menuOpen,
            scrolled: scrolled,
            contactOpen: contactOpen,
            contactOrigin: contactOrigin,
            contactSeq: contactSeq,
            toggleMenu: toggleMenu,
            closeMenu: closeMenu,
            setScrolled: setScrolled,
            openContact: openContact,
            closeContact: closeContact,
            getTriggerEl: getTriggerEl,
            clearTriggerEl: clearTriggerEl
        };
    });

    /* ---------------------------------------------------------------------
     * Contact store: черновики, LocalStorage, отправка через fetch
     * ------------------------------------------------------------------- */
    var useContactStore = defineStore('contact', function () {
        var contactDraft = reactive(loadDraft(STORAGE_KEYS.contactDraft));
        var quickDraft = reactive(loadDraft(STORAGE_KEYS.quickDraft));

        var status = reactive({
            contact: { state: 'idle', detail: '' },
            quick: { state: 'idle', detail: '' }
        });

        var submitting = reactive({
            contact: false,
            quick: false
        });

        watch(contactDraft, function () {
            saveDraft(STORAGE_KEYS.contactDraft, contactDraft);
        }, { deep: true, flush: 'sync' });

        watch(quickDraft, function () {
            saveDraft(STORAGE_KEYS.quickDraft, quickDraft);
        }, { deep: true, flush: 'sync' });

        function getDraft(type) {
            return type === 'quick' ? quickDraft : contactDraft;
        }

        function setStatus(type, state, detail) {
            if (!status[type]) {
                return;
            }
            status[type].state = state;
            status[type].detail = detail || '';
        }

        function resetStatus(type) {
            setStatus(type, 'idle', '');
        }

        function resetDraft(type) {
            var draft = getDraft(type);
            Object.assign(draft, cloneEmpty());
            removeDraft(type === 'quick' ? STORAGE_KEYS.quickDraft : STORAGE_KEYS.contactDraft);
        }

        function extractError(payload, fallback) {
            if (!payload) {
                return fallback;
            }
            if (typeof payload.error === 'string') {
                return payload.error;
            }
            if (typeof payload.message === 'string') {
                return payload.message;
            }
            if (Array.isArray(payload.errors) && payload.errors.length) {
                return payload.errors.map(function (item) {
                    return item.message || item.title || '';
                }).filter(Boolean).join('; ');
            }
            return fallback;
        }

        async function submit(type, options) {
            var draft = getDraft(type);
            var opts = options || {};
            var errors = validateDraft(draft);

            if (Object.keys(errors).length) {
                return { ok: false, errors: errors };
            }

            if (submitting[type]) {
                return { ok: false, busy: true };
            }

            /* Скрытое поле-ловушка для ботов: делаем вид, что всё отправлено. */
            if (opts.gotcha) {
                resetDraft(type);
                setStatus(type, 'success', '');
                return { ok: true };
            }

            var isQuick = type === 'quick';
            var endpoint = isQuick ? TW.ENDPOINTS.formspree : TW.ENDPOINTS.formcarry;
            var topic = TW.TOPICS.filter(function (item) {
                return item.value === draft.topic;
            })[0];

            var payload = {
                name: draft.name.trim(),
                email: draft.email.trim(),
                topic: topic ? topic.label : '',
                message: draft.message.trim(),
                consent: draft.consent ? 'Да' : 'Нет',
                _subject: isQuick
                    ? 'Total War Wiki — быстрый сигнал из меню'
                    : 'Total War Wiki — сообщение с сайта',
                source: isQuick ? 'wiki-menu-quick-form' : 'wiki-contact-form'
            };

            if (!isQuick) {
                payload._replyto = payload.email;
            }

            submitting[type] = true;
            setStatus(type, 'sending', '');

            var controller = typeof AbortController !== 'undefined' ? new AbortController() : null;
            var timeoutId = window.setTimeout(function () {
                if (controller) {
                    controller.abort();
                }
            }, 20000);

            try {
                var response = await fetch(endpoint, {
                    method: 'POST',
                    headers: {
                        'Accept': 'application/json',
                        'Content-Type': 'application/json'
                    },
                    body: JSON.stringify(payload),
                    signal: controller ? controller.signal : undefined
                });

                var text = await response.text();
                var data = null;
                if (text) {
                    try {
                        data = JSON.parse(text);
                    } catch (parseError) {
                        data = null;
                    }
                }

                if (!response.ok) {
                    throw new Error(extractError(data, 'Сервер ответил ошибкой ' + response.status + '.'));
                }

                if (data && data.status && data.status !== 'success' && data.ok !== true) {
                    throw new Error(extractError(data, 'Сервис не принял сообщение.'));
                }

                window.clearTimeout(timeoutId);
                resetDraft(type);
                setStatus(type, 'success', '');
                return { ok: true };
            } catch (error) {
                window.clearTimeout(timeoutId);
                var detail = '';
                if (error && error.name === 'AbortError') {
                    detail = 'Сервер не ответил вовремя.';
                } else if (error && typeof error.message === 'string' && error.message) {
                    detail = error.message.slice(0, 180);
                }
                setStatus(type, 'error', detail);
                return { ok: false, error: detail || 'network' };
            } finally {
                submitting[type] = false;
            }
        }

        return {
            contactDraft: contactDraft,
            quickDraft: quickDraft,
            status: status,
            submitting: submitting,
            validateDraft: validateDraft,
            getDraft: getDraft,
            submit: submit,
            resetStatus: resetStatus,
            resetDraft: resetDraft
        };
    });

    /* ---------------------------------------------------------------------
     * Сценарии открытия/закрытия окна связи + History API через роутер
     * ------------------------------------------------------------------- */
    function openContactFlow(event, router, route) {
        var ui = useUiStore();
        var trigger = event && event.currentTarget ? event.currentTarget : null;
        var point = null;

        if (event && typeof event.clientX === 'number' && typeof event.clientY === 'number' &&
                (event.clientX !== 0 || event.clientY !== 0) && event.detail !== 0) {
            point = { x: event.clientX, y: event.clientY };
        }

        ui.openContact({ point: point, trigger: trigger });

        if (route.query.contact !== '1') {
            var query = Object.assign({}, route.query, { contact: '1' });
            router.push({ path: route.path, query: query, hash: route.hash });
        }
    }

    function closeContactFlow(router, route) {
        var ui = useUiStore();
        ui.closeContact();

        if (route.query.contact !== undefined) {
            var query = Object.assign({}, route.query);
            delete query.contact;
            router.push({ path: route.path, query: query, hash: route.hash });
        }
    }

    TW.STORAGE_KEYS = STORAGE_KEYS;
    TW.useUiStore = useUiStore;
    TW.useContactStore = useContactStore;
    TW.validateContactDraft = validateDraft;
    TW.openContactFlow = openContactFlow;
    TW.closeContactFlow = closeContactFlow;
}());
