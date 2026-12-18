(function () {
    'use strict';

    window.TW = window.TW || {};

    var createApp = Vue.createApp;
    var ref = Vue.ref;
    var watch = Vue.watch;
    var onMounted = Vue.onMounted;
    var onBeforeUnmount = Vue.onBeforeUnmount;
    var useRoute = VueRouter.useRoute;
    var useRouter = VueRouter.useRouter;

    var BASE_PATH = window.TW_BASE_PATH || '/';
    var IS_FILE = window.location.protocol === 'file:';

    function pageKey(route) {
        if (route.name === 'roles') {
            return 'roles-shell';
        }
        if (route.name === 'home') {
            return 'home';
        }
        return route.fullPath;
    }

    var routes = [
        {
            path: '/',
            name: 'home',
            component: window.TW.components['home-page']
        },
        {
            path: '/rules',
            redirect: '/rules/server'
        },
        {
            path: '/rules/:doc',
            name: 'document',
            component: window.TW.components['document-page'],
            beforeEnter: function (to) {
                return window.TW.getDocument(to.params.doc) ? true : '/rules/server';
            }
        },
        {
            path: '/roles',
            redirect: '/roles/command'
        },
        {
            path: '/roles/:department',
            name: 'roles',
            component: window.TW.components['roles-page'],
            beforeEnter: function (to) {
                return window.TW.getDepartment(to.params.department) ? true : '/roles/command';
            }
        },
        {
            path: '/:pathMatch(.*)*',
            name: 'not-found',
            component: window.TW.components['not-found-page']
        }
    ];

    var router = VueRouter.createRouter({
        history: IS_FILE
            ? VueRouter.createWebHashHistory(window.location.pathname)
            : VueRouter.createWebHistory(BASE_PATH),
        routes: routes,
        scrollBehavior: function (to, from, savedPosition) {
            if (to.path === from.path) {
                return false;
            }
            if (savedPosition) {
                return savedPosition;
            }
            return { top: 0 };
        }
    });

    var Root = {
        setup: function () {
            var ui = window.TW.useUiStore();
            var route = useRoute();
            var router = useRouter();

            function syncContactFromRoute() {
                var wantsModal = route.query.contact === '1';
                if (wantsModal && !ui.contactOpen) {
                    ui.openContact({});
                } else if (!wantsModal && ui.contactOpen) {
                    ui.closeContact();
                }
            }

            watch(function () { return route.query.contact; }, syncContactFromRoute, { immediate: true });

            watch([function () { return ui.menuOpen; }, function () { return ui.contactOpen; }], function (values) {
                var locked = Boolean(values[0] || values[1]);
                document.documentElement.classList.toggle('is-locked', locked);
            }, { immediate: true });

            var ticking = false;
            function onScroll() {
                if (ticking) {
                    return;
                }
                ticking = true;
                window.requestAnimationFrame(function () {
                    ui.setScrolled(window.scrollY > 24);
                    ticking = false;
                });
            }

            function scrollToTop() {
                var reduced = window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches;
                window.scrollTo({ top: 0, behavior: reduced ? 'auto' : 'smooth' });
            }

            onMounted(function () {
                onScroll();
                window.addEventListener('scroll', onScroll, { passive: true });
            });

            onBeforeUnmount(function () {
                window.removeEventListener('scroll', onScroll);
                document.documentElement.classList.remove('is-locked');
            });

            return {
                ui: ui,
                route: route,
                router: router,
                pageKey: pageKey,
                scrollToTop: scrollToTop
            };
        },
        template:
            '<div class="site-shell" :class="{ \'is-menu-open\': ui.menuOpen }">' +
                '<a class="skip-link" href="#main">К&nbsp;содержимому</a>' +
                '<site-header />' +
                '<main id="main" class="site-main" tabindex="-1">' +
                    '<router-view v-slot="{ Component, route: currentRoute }">' +
                        '<transition name="page" mode="out-in">' +
                            '<component :is="Component" :key="pageKey(currentRoute)" />' +
                        '</transition>' +
                    '</router-view>' +
                '</main>' +
                '<site-footer />' +
                '<contact-modal />' +
                '<transition name="to-top">' +
                    '<button v-if="ui.scrolled" type="button" class="to-top" :aria-label="$typo(\'Наверх\')" @click="scrollToTop"><ui-icon name="arrow-right" :size="18"/></button>' +
                '</transition>' +
            '</div>'
    };

    var pinia = Pinia.createPinia();
    var app = createApp(Root);

    Object.keys(window.TW.components).forEach(function (name) {
        app.component(name, window.TW.components[name]);
    });

    app.config.globalProperties.$typo = window.TW.typo;
    app.use(pinia);
    app.use(router);

    router.afterEach(function (to) {
        var title = 'Total War Wiki';

        if (to.name === 'home') {
            title = 'Total War — вики сервера Space Station 14';
        } else if (to.name === 'roles') {
            var dept = window.TW.getDepartment(to.params.department);
            title = (dept ? dept.name : 'Роли') + ' — Роли — Total War Wiki';
        } else if (to.name === 'document') {
            var doc = window.TW.getDocument(to.params.doc);
            title = (doc ? doc.short : 'Документы') + ' — Total War Wiki';
        } else if (to.name === 'not-found') {
            title = 'Сектор не найден — Total War Wiki';
        }

        document.title = title;

        var ui = window.TW.useUiStore(pinia);
        ui.closeMenu();
    });

    router.isReady().then(function () {
        app.mount('#app');
    });
}());
