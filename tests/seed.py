"""Helper dos testes: grava um estado padrão quando não há nada, para a página não abrir no primeiro uso.
Chame depois dos add_init_script do próprio teste, para não passar na frente do que ele semeia."""

DEFAULT_STATE = '{"v":2,"settings":{},"plan":{},"logs":{},"weights":[]}'


def skip_onboarding(page):
    page.add_init_script("try { if (localStorage.getItem('forja.v1') === null) "
                         "localStorage.setItem('forja.v1', '%s'); } catch (error) {}" % DEFAULT_STATE)
